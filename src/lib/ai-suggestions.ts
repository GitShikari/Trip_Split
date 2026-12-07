import { z } from 'zod';
import {
  TRAVEL_MODE_META,
  type StopSuggestionPayload,
  type TravelMode,
} from '../types/trip';
import { lookupOfflineDestination } from './destinations';
import { estimateLegMetrics } from './geocoding';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const GEMINI_TIMEOUT_MS = 4500;

export interface GetStopSuggestionsParams {
  stopName: string;
  prevStopName?: string | null;
  travelModeFromPrev?: TravelMode | null;
  prevCoords?: { lat: number | null; lng: number | null } | null;
  stopCoords?: { lat: number | null; lng: number | null } | null;
}

const GeminiGuideSchema = z.object({
  summary: z.string().trim().min(10).max(700),
  bestTimeToExplore: z.string().trim().min(5).max(350),
  placesToVisit: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        tag: z.string().trim().min(2).max(50),
        description: z.string().trim().min(5).max(260),
        estHours: z.string().trim().min(1).max(40),
      })
    )
    .min(1)
    .max(5),
  localFood: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        description: z.string().trim().min(5).max(260),
        priceRange: z.string().trim().min(1).max(50),
      })
    )
    .min(1)
    .max(5),
  travelTips: z.array(z.string().trim().min(5).max(260)).min(1).max(5),
});

type GeminiGuideData = z.infer<typeof GeminiGuideSchema>;

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function buildFallbackGuide(stopName: string): GeminiGuideData {
  const cleanName = stopName.trim() || 'this destination';
  return {
    summary: `${cleanName} offers a rewarding mix of local neighborhood culture, regional architecture, and memorable eateries worth exploring at an unhurried pace.`,
    bestTimeToExplore:
      'Early mornings (7:30 AM – 10:30 AM) for quiet landmarks and late afternoons through sunset for local markets.',
    placesToVisit: [
      {
        name: `${cleanName} Historic Core & Heritage Walk`,
        tag: 'Culture',
        description: `Stroll through the oldest quarters of ${cleanName} to take in local architecture, temples or civic squares, and artisan storefronts.`,
        estHours: '2 hrs',
      },
      {
        name: `${cleanName} Central Bazaar & Craft District`,
        tag: 'Local Life',
        description: `Browse bustling markets in ${cleanName} for regional textiles, handicrafts, spices, and lively street energy.`,
        estHours: '1.5 hrs',
      },
      {
        name: `${cleanName} Scenic Viewpoint / Waterfront`,
        tag: 'Sunset Spot',
        description: `Unwind at the town’s highest ridge, lakeside promenade, or park overlooking ${cleanName} during golden hour.`,
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: `Regional Breakfast Platter in ${cleanName}`,
        description: 'Start the day at a busy neighborhood spot favored by locals for fresh morning specialties.',
        priceRange: '₹80 - ₹200',
      },
      {
        name: 'Signature Local Street Snacks & Chai',
        description: 'Look for high-turnover evening stalls near central squares serving piping-hot savory bites.',
        priceRange: '₹50 - ₹150',
      },
      {
        name: `Traditional ${cleanName} Thali / Family Meal`,
        description: 'Enjoy seasonal local curries, breads, and regional sweets at an established family kitchen.',
        priceRange: '₹220 - ₹480',
      },
    ],
    travelTips: [
      `Download offline maps for ${cleanName} before arriving in case mobile data drops in busy or remote pockets.`,
      'Confirm local transit or auto-rickshaw fares upfront or use metered/app-based rides where available.',
      'Keep small cash denominations handy alongside UPI/cards for entry tickets, street snacks, and local tips.',
    ],
  };
}

async function fetchGeminiGuide(
  stopName: string,
  prevStopName?: string | null,
  travelModeFromPrev?: TravelMode | null
): Promise<GeminiGuideData | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const arrivalContext =
    prevStopName && travelModeFromPrev
      ? `The group is arriving from "${prevStopName}" via ${TRAVEL_MODE_META[travelModeFromPrev].label}.`
      : 'This is a key stop on their group itinerary.';

  const prompt = [
    `You are a concise, practical travel guide assistant for a group trip app.`,
    `Destination: "${stopName}". ${arrivalContext}`,
    `Provide strictly JSON (no markdown, no extra commentary) with these exact keys:`,
    `- "summary": 1-2 crisp sentences capturing the destination vibe.`,
    `- "bestTimeToExplore": concise seasonal and time-of-day guidance.`,
    `- "placesToVisit": array of exactly 3 items, each with { "name", "tag", "description", "estHours" }.`,
    `- "localFood": array of exactly 3 iconic local dishes, each with { "name", "description", "priceRange" } (approximate local dish price range only).`,
    `- "travelTips": array of exactly 3 short practical on-ground tips.`,
    `Do NOT compute trip budgets, expense splits, or currency settlements.`,
  ].join('\n');

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
          maxOutputTokens: 900,
        },
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: unknown }>;
        };
      }>;
    };

    const rawText = payload?.candidates?.[0]?.content?.parts
      ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!rawText) return null;

    const cleaned = stripJsonCodeFences(rawText);
    const parsedJson: unknown = JSON.parse(cleaned);
    const validated = GeminiGuideSchema.safeParse(parsedJson);
    if (!validated.success) return null;

    return {
      summary: validated.data.summary,
      bestTimeToExplore: validated.data.bestTimeToExplore,
      placesToVisit: validated.data.placesToVisit.slice(0, 3),
      localFood: validated.data.localFood.slice(0, 3),
      travelTips: validated.data.travelTips.slice(0, 3),
    };
  } catch {
    return null;
  }
}

/**
 * Generates travel intelligence for a route stop:
 * - Deterministically estimates distance & travel duration from the previous stop via OSRM/Haversine.
 * - Uses Gemini 2.0 Flash when GEMINI_API_KEY is configured for sightseeing, food, and tips (never expenses/money).
 * - Seamlessly falls back to the 100+ city curated offline dictionary or an intelligent template with `source: 'curated'`.
 */
export async function getStopSuggestions(
  params: GetStopSuggestionsParams
): Promise<StopSuggestionPayload> {
  const trimmedStop = params.stopName.trim() || 'Destination';
  const prevName = params.prevStopName?.trim() || null;
  const travelMode = params.travelModeFromPrev ?? null;

  const legPromise =
    prevName && travelMode
      ? estimateLegMetrics(
          {
            name: prevName,
            lat: params.prevCoords?.lat ?? null,
            lng: params.prevCoords?.lng ?? null,
          },
          {
            name: trimmedStop,
            lat: params.stopCoords?.lat ?? null,
            lng: params.stopCoords?.lng ?? null,
          },
          travelMode
        )
      : Promise.resolve(null);

  const [legMetrics, geminiGuide] = await Promise.all([
    legPromise,
    fetchGeminiGuide(trimmedStop, prevName, travelMode),
  ]);

  const curated = lookupOfflineDestination(trimmedStop);
  const displayStopName = curated?.name ?? trimmedStop;

  const estimatedLegFromPrev =
    prevName && travelMode && legMetrics
      ? {
          fromName: prevName,
          mode: travelMode,
          distanceKm: legMetrics.distanceKm,
          durationMinutes: legMetrics.durationMinutes,
          source: legMetrics.source,
        }
      : undefined;

  if (geminiGuide) {
    return {
      stopName: displayStopName,
      source: 'gemini',
      summary: geminiGuide.summary,
      placesToVisit: geminiGuide.placesToVisit,
      localFood: geminiGuide.localFood,
      travelTips: geminiGuide.travelTips,
      bestTimeToExplore: geminiGuide.bestTimeToExplore,
      ...(estimatedLegFromPrev ? { estimatedLegFromPrev } : {}),
    };
  }

  const offlineOrTemplate = curated ?? buildFallbackGuide(displayStopName);

  return {
    stopName: displayStopName,
    source: 'curated',
    summary: offlineOrTemplate.summary,
    placesToVisit: offlineOrTemplate.placesToVisit,
    localFood: offlineOrTemplate.localFood,
    travelTips: offlineOrTemplate.travelTips,
    bestTimeToExplore: offlineOrTemplate.bestTimeToExplore,
    ...(estimatedLegFromPrev ? { estimatedLegFromPrev } : {}),
  };
}
