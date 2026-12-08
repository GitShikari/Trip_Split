import assert from 'node:assert/strict';

const BASE_URL = (process.argv[2] || 'http://127.0.0.1:3099').replace(/\/+$/, '');

let passedChecks = 0;

function logStep(label) {
  console.log(`\n[CHECK] ${label}`);
}

function pass(detail) {
  passedChecks += 1;
  console.log(`  PASS: ${detail}`);
}

async function fetchWithCheck(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  return res;
}

const RUN_TAG = Date.now().toString(36);
let userSeq = 1;

function extractSessionCookie(res) {
  const rawList =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : res.headers.get('set-cookie')
        ? [res.headers.get('set-cookie')]
        : [];
  for (const raw of rawList) {
    const match = /tripsplit_session=([^;]+)/.exec(String(raw));
    if (match) {
      return `tripsplit_session=${match[1]}`;
    }
  }
  return '';
}

async function requestJsonWithRes(path, expectedStatus, options = {}) {
  const res = await fetchWithCheck(path, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    assert.fail(
      `Expected JSON from ${options.method || 'GET'} ${path} (status ${res.status}), got non-JSON: ${text.slice(0, 300)}`
    );
  }
  assert.equal(
    res.status,
    expectedStatus,
    `HTTP status mismatch for ${options.method || 'GET'} ${path}: expected ${expectedStatus}, got ${res.status}. Body: ${text.slice(0, 400)}`
  );
  return { json, res, cookie: extractSessionCookie(res) };
}

async function requestJson(path, expectedStatus, options = {}) {
  const { json } = await requestJsonWithRes(path, expectedStatus, options);
  return json;
}

async function signupTestUser({ fullName, username, password = 'Password123!', upiId } = {}) {
  const idx = userSeq++;
  const uname =
    username || `${String(fullName || 'user').toLowerCase().replace(/[^a-z0-9]/g, '')}_${RUN_TAG}_${idx}`;
  const { json, cookie } = await requestJsonWithRes('/api/auth/signup', 201, {
    method: 'POST',
    body: JSON.stringify({
      fullName: fullName || `Traveler ${idx}`,
      username: uname,
      password,
      ...(upiId !== undefined ? { upiId } : {}),
    }),
  });
  assert.ok(cookie, `Expected session cookie on signup for ${uname}`);
  assert.equal(json.user.username, uname);
  return { user: json.user, cookie, headers: { Cookie: cookie } };
}

async function demoLoginUser(username) {
  const { json, cookie } = await requestJsonWithRes('/api/auth/demo', 200, {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
  assert.ok(cookie, `Expected session cookie on demo login for ${username}`);
  return { user: json.user, cookie, headers: { Cookie: cookie } };
}

async function requestHtml(path) {
  const res = await fetchWithCheck(path, { method: 'GET' });
  const html = await res.text();
  assert.equal(
    res.status,
    200,
    `SSR page ${path} returned status ${res.status} instead of 200`
  );
  const contentType = res.headers.get('content-type') || '';
  assert.ok(
    contentType.includes('text/html'),
    `SSR page ${path} expected text/html content-type, got: ${contentType}`
  );
  assert.ok(html.length > 500, `SSR page ${path} returned unexpectedly short HTML (${html.length} chars)`);
  assert.ok(html.includes('TripSplit'), `SSR page ${path} HTML missing "TripSplit" brand`);
  assert.ok(
    !html.includes('Internal Server Error') &&
      !html.includes('Application error: a server-side exception'),
    `SSR page ${path} rendered server error text`
  );
  return html;
}

async function createTrip(payload, headers = {}) {
  return requestJson('/api/trips', 201, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

async function joinTrip(payload, headers = {}) {
  return requestJson('/api/trips/join', 200, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

function getBalance(payload, memberId) {
  const found = payload.analytics.memberBalances.find((b) => b.memberId === memberId);
  assert.ok(found, `Missing balance entry for memberId=${memberId}`);
  return found;
}

async function runSuite1Ssr() {
  logStep('Suite 1: SSR Page Checks (200 OK, no server crash)');
  const pages = [
    '/',
    '/join/RAJ2026',
    '/trips/trip-rajasthan-demo',
    '/trips/trip-goa-demo',
  ];
  for (const pagePath of pages) {
    const html = await requestHtml(pagePath);
    pass(`SSR ${pagePath} -> 200 OK (${html.length} bytes)`);
  }
}

async function runSuite2HealthAndDemos() {
  logStep('Suite 2: API Health, Seeded Demos, & Stop Suggestions');

  const health = await requestJson('/api/health', 200);
  assert.equal(health.ok, true);
  assert.equal(health.connected, true);
  assert.ok(
    health.database === 'local-fallback' || health.database === 'mongodb',
    `Unexpected health.database: ${health.database}`
  );
  assert.equal(typeof health.timestamp, 'string');
  pass(`/api/health -> 200 OK (database=${health.database}, connected=${health.connected})`);

  const tripsList = await requestJson('/api/trips', 200);
  assert.ok(Array.isArray(tripsList.trips), '/api/trips must return trips array');
  const rajDemo = tripsList.trips.find((t) => t.tripId === 'trip-rajasthan-demo');
  const goaDemo = tripsList.trips.find((t) => t.tripId === 'trip-goa-demo');
  assert.ok(rajDemo, 'Seeded trip-rajasthan-demo missing from /api/trips');
  assert.ok(goaDemo, 'Seeded trip-goa-demo missing from /api/trips');
  assert.equal(rajDemo.joinCode, 'RAJ2026');
  assert.equal(rajDemo.status, 'active');
  assert.equal(rajDemo.totalTripCostMinor, 1260000);
  assert.equal(goaDemo.joinCode, 'GOA2026');
  assert.equal(goaDemo.status, 'closed');
  pass(`/api/trips -> 200 OK (${tripsList.trips.length} trips, Rajasthan ₹12,600 active & Goa closed)`);

  // Missing stopId/stopName returns 400
  await requestJson('/api/trips/trip-rajasthan-demo/suggestions', 400);
  const suggestions = await requestJson(
    '/api/trips/trip-rajasthan-demo/suggestions?stopId=stop-raj-jaipur',
    200
  );
  assert.equal(suggestions.stopName, 'Jaipur');
  assert.ok(Array.isArray(suggestions.placesToVisit) && suggestions.placesToVisit.length > 0);
  assert.ok(Array.isArray(suggestions.localFood) && suggestions.localFood.length > 0);
  assert.ok(Array.isArray(suggestions.travelTips) && suggestions.travelTips.length > 0);
  assert.equal(suggestions.estimatedLegFromPrev?.fromName, 'Delhi');
  assert.equal(suggestions.estimatedLegFromPrev?.mode, 'train');
  pass(
    `/api/trips/trip-rajasthan-demo/suggestions?stopId=stop-raj-jaipur -> 200 OK (source=${suggestions.source}, leg=${suggestions.estimatedLegFromPrev.fromName}->Jaipur via ${suggestions.estimatedLegFromPrev.mode})`
  );
}

async function runSuite3RajasthanScenario() {
  logStep('Suite 3: Full 9-Step Section 9 Rajasthan Trip Created Fresh Over HTTP');

  const amanAuth = await demoLoginUser('aman');
  const riyaAuth = await demoLoginUser('riya');
  const karanAuth = await demoLoginUser('karan');
  const nehaAuth = await demoLoginUser('neha');

  // Step 1: Aman creates Rajasthan Trip (Delhi -> Udaipur, initialTravelMode: bus), adds Jaipur (train) & Pushkar (car)
  const created = await createTrip(
    {
      name: 'Rajasthan Trip Fresh E2E',
      origin: 'Delhi',
      destination: 'Udaipur',
      startDate: '2026-12-10',
      endDate: '2026-12-15',
      baseCurrency: 'INR',
      creatorName: 'Aman',
      initialTravelMode: 'bus',
    },
    amanAuth.headers
  );
  const tripId = created.trip.tripId;
  const joinCode = created.trip.joinCode;
  const amanId = created.trip.members[0].memberId;
  assert.equal(created.trip.members[0].role, 'admin');
  assert.equal(created.trip.stops.length, 2);

  const delhiStopId = created.trip.stops[0].stopId;
  const withJaipur = await requestJson(`/api/trips/${tripId}/stops`, 201, {
    method: 'POST',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      name: 'Jaipur',
      afterStopId: delhiStopId,
      travelModeFromPrev: 'train',
    }),
  });
  const jaipurStopId = withJaipur.trip.stops[1].stopId;
  assert.equal(withJaipur.trip.stops[1].name, 'Jaipur');

  const withPushkar = await requestJson(`/api/trips/${tripId}/stops`, 201, {
    method: 'POST',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      name: 'Pushkar',
      afterStopId: jaipurStopId,
      travelModeFromPrev: 'car',
    }),
  });
  const pushkarStopId = withPushkar.trip.stops[2].stopId;
  assert.deepEqual(
    withPushkar.trip.stops.map((s) => s.name),
    ['Delhi', 'Jaipur', 'Pushkar', 'Udaipur']
  );
  pass(`Step 1: Created fresh trip ${tripId} (${joinCode}) with Delhi->Jaipur(train)->Pushkar(car)->Udaipur(bus)`);

  // Step 2: Riya & Karan join Day 1 (2026-12-10)
  const riyaJoined = await joinTrip(
    {
      joinCode,
      name: 'Riya',
      joinedAt: '2026-12-10',
    },
    riyaAuth.headers
  );
  const riyaId = riyaJoined.joinedMember.memberId;
  assert.equal(riyaJoined.alreadyMember, false);
  assert.equal(riyaJoined.joinedMember.joinedAt, '2026-12-10');

  const karanJoined = await joinTrip(
    {
      joinCode,
      name: 'Karan',
      joinedAt: '2026-12-10',
    },
    karanAuth.headers
  );
  const karanId = karanJoined.joinedMember.memberId;
  assert.equal(karanJoined.alreadyMember, false);
  assert.equal(karanJoined.joinedMember.joinedAt, '2026-12-10');
  pass(`Step 2: Riya (${riyaId}) & Karan (${karanId}) joined Day 1 (2026-12-10)`);

  // Step 3: Aman logs ₹9,000 fixed hotel (900000 paise) split equally among Aman, Riya, Karan
  const afterHotel = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
    method: 'POST',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      title: 'Jaipur Heritage Stay',
      amountMinor: 900000,
      category: 'stay',
      expenseDate: '2026-12-10',
      isFixedCost: true,
      paidByMemberId: amanId,
      splitType: 'equal',
      participantMemberIds: [amanId, riyaId, karanId],
    }),
  });
  assert.equal(afterHotel.analytics.totalTripCostMinor, 900000);
  assert.equal(getBalance(afterHotel, amanId).netMinor, 600000);
  assert.equal(getBalance(afterHotel, riyaId).netMinor, -300000);
  assert.equal(getBalance(afterHotel, karanId).netMinor, -300000);
  pass('Step 3: ₹9,000 fixed hotel logged -> Aman +600000, Riya -300000, Karan -300000');

  // Step 4: Riya logs ₹2,400 dinner (240000 paise) split equally among Aman, Riya, Karan
  const afterDinner = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
    method: 'POST',
    headers: riyaAuth.headers,
    body: JSON.stringify({
      actorMemberId: riyaId,
      title: 'Chokhi Dhani Dinner',
      amountMinor: 240000,
      category: 'food',
      expenseDate: '2026-12-11',
      isFixedCost: false,
      paidByMemberId: riyaId,
      splitType: 'equal',
      participantMemberIds: [amanId, riyaId, karanId],
    }),
  });
  assert.equal(afterDinner.analytics.totalTripCostMinor, 1140000);
  assert.equal(getBalance(afterDinner, amanId).netMinor, 520000);
  assert.equal(getBalance(afterDinner, riyaId).netMinor, -140000);
  assert.equal(getBalance(afterDinner, karanId).netMinor, -380000);
  pass('Step 4: ₹2,400 dinner logged -> Aman +520000, Riya -140000, Karan -380000');

  // Step 5: Insert Ajmer after Jaipur + change travel mode
  const withAjmer = await requestJson(`/api/trips/${tripId}/stops`, 201, {
    method: 'POST',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      name: 'Ajmer',
      afterStopId: jaipurStopId,
      travelModeFromPrev: 'car',
    }),
  });
  const ajmerStop = withAjmer.trip.stops.find((s) => s.name === 'Ajmer');
  assert.ok(ajmerStop, 'Ajmer stop missing after insertion');
  assert.deepEqual(
    withAjmer.trip.stops.map((s) => s.name),
    ['Delhi', 'Jaipur', 'Ajmer', 'Pushkar', 'Udaipur']
  );

  // Change travel mode on Ajmer (car -> train) & verify Pushkar stop unchanged
  const withModeChanged = await requestJson(`/api/trips/${tripId}/stops`, 200, {
    method: 'PATCH',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      stopId: ajmerStop.stopId,
      travelModeFromPrev: 'train',
    }),
  });
  const reloadedStopsTrip = await requestJson(`/api/trips/${tripId}`, 200);
  assert.deepEqual(
    reloadedStopsTrip.trip.stops.map((s) => ({ name: s.name, order: s.order, type: s.type })),
    [
      { name: 'Delhi', order: 0, type: 'origin' },
      { name: 'Jaipur', order: 1, type: 'intermediate' },
      { name: 'Ajmer', order: 2, type: 'intermediate' },
      { name: 'Pushkar', order: 3, type: 'intermediate' },
      { name: 'Udaipur', order: 4, type: 'destination' },
    ]
  );
  assert.equal(
    withModeChanged.trip.stops.find((s) => s.stopId === ajmerStop.stopId).travelModeFromPrev,
    'train'
  );
  assert.equal(
    reloadedStopsTrip.trip.stops.find((s) => s.stopId === ajmerStop.stopId).travelModeFromPrev,
    'train'
  );
  assert.equal(
    reloadedStopsTrip.trip.stops.find((s) => s.stopId === pushkarStopId).travelModeFromPrev,
    'car'
  );
  pass('Step 5: Inserted Ajmer after Jaipur & changed travelModeFromPrev car -> train across reload');

  // Step 6: Neha joins Day 4 (2026-12-13)
  const nehaJoined = await joinTrip(
    {
      joinCode,
      name: 'Neha',
      joinedAt: '2026-12-13',
    },
    nehaAuth.headers
  );
  const nehaId = nehaJoined.joinedMember.memberId;
  assert.equal(nehaJoined.alreadyMember, false);
  assert.equal(nehaJoined.joinedMember.joinedAt, '2026-12-13');
  assert.equal(getBalance(nehaJoined, nehaId).consumedMinor, 0);
  assert.equal(getBalance(nehaJoined, nehaId).netMinor, 0);
  pass(`Step 6: Neha (${nehaId}) joined Day 4 (2026-12-13), prior balance 0`);

  // Step 7: Karan logs ₹1,200 scooter rental (120000 paise) split 4 ways on Day 4
  const afterScooter = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
    method: 'POST',
    headers: karanAuth.headers,
    body: JSON.stringify({
      actorMemberId: karanId,
      title: 'Scooter Rental in Pushkar',
      amountMinor: 120000,
      category: 'transport',
      expenseDate: '2026-12-13',
      isFixedCost: false,
      paidByMemberId: karanId,
      splitType: 'equal',
      participantMemberIds: [amanId, riyaId, karanId, nehaId],
    }),
  });
  assert.equal(afterScooter.expenses.length, 3);
  pass('Step 7: Karan logged ₹1,200 scooter rental split 4 ways on Day 4');

  // Step 8: Verify exact math on reloaded GET /api/trips/[tripId]
  const verified = await requestJson(`/api/trips/${tripId}`, 200);
  assert.equal(verified.analytics.totalTripCostMinor, 1260000);

  const balAman = getBalance(verified, amanId);
  const balRiya = getBalance(verified, riyaId);
  const balKaran = getBalance(verified, karanId);
  const balNeha = getBalance(verified, nehaId);

  assert.equal(balNeha.consumedMinor, 30000);
  assert.equal(balNeha.paidMinor, 0);
  assert.equal(balNeha.netMinor, -30000);

  assert.equal(balAman.paidMinor, 900000);
  assert.equal(balAman.consumedMinor, 410000);
  assert.equal(balAman.netMinor, 490000);

  assert.equal(balRiya.paidMinor, 240000);
  assert.equal(balRiya.consumedMinor, 410000);
  assert.equal(balRiya.netMinor, -170000);

  assert.equal(balKaran.paidMinor, 120000);
  assert.equal(balKaran.consumedMinor, 410000);
  assert.equal(balKaran.netMinor, -290000);

  const sumNet = verified.analytics.memberBalances.reduce((s, b) => s + b.netMinor, 0);
  assert.equal(sumNet, 0);
  pass(
    'Step 8: Exact math verified -> total=1260000, Aman=+490000, Riya=-170000, Karan=-290000, Neha=-30000 (consumed=30000)'
  );

  // Step 9: Admin closes trip -> verify exact 3 transfers & recipient UPI ID
  const closed = await requestJson(`/api/trips/${tripId}`, 200, {
    method: 'PATCH',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      status: 'closed',
    }),
  });
  assert.equal(closed.trip.status, 'closed');
  assert.equal(closed.analytics.settlements.length, 3);

  const simplified = closed.analytics.settlements.map((t) => ({
    fromMemberId: t.fromMemberId,
    toMemberId: t.toMemberId,
    amountMinor: t.amountMinor,
    toUpiId: t.toUpiId,
    status: t.status,
  }));
  assert.deepEqual(simplified, [
    {
      fromMemberId: karanId,
      toMemberId: amanId,
      amountMinor: 290000,
      toUpiId: 'aman.sharma@oksbi',
      status: 'pending',
    },
    {
      fromMemberId: riyaId,
      toMemberId: amanId,
      amountMinor: 170000,
      toUpiId: 'aman.sharma@oksbi',
      status: 'pending',
    },
    {
      fromMemberId: nehaId,
      toMemberId: amanId,
      amountMinor: 30000,
      toUpiId: 'aman.sharma@oksbi',
      status: 'pending',
    },
  ]);

  // Confirm closed trip rejects new expenses with 400
  await requestJson(`/api/trips/${tripId}/expenses`, 400, {
    method: 'POST',
    headers: amanAuth.headers,
    body: JSON.stringify({
      actorMemberId: amanId,
      title: 'Blocked After Close',
      amountMinor: 10000,
      category: 'other',
      expenseDate: '2026-12-15',
      paidByMemberId: amanId,
      splitType: 'equal',
      participantMemberIds: [amanId],
    }),
  });

  pass(
    'Step 9: Trip closed -> exact 3 transfers with Aman UPI (aman.sharma@oksbi) & closed trip blocks new expenses'
  );
}

async function runSuite4EdgeCases() {
  logStep('Suite 4: All 9 Section 5 Edge Cases Over HTTP');

  const u1 = await signupTestUser({ fullName: 'Edge User One', upiId: 'edge1@okicici' });
  const u2 = await signupTestUser({ fullName: 'Edge User Two', upiId: 'edge2@okaxis' });
  const u3 = await signupTestUser({ fullName: 'Edge User Three' });
  const u4 = await signupTestUser({ fullName: 'Edge User Four' });

  // -------------------------------------------------------------------------
  // Edge Case 1: Late joiner (Neha joined Day 4) -> non-admin 403, admin override 201 with isAdminOverride: true
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 1 Late Joiner',
        origin: 'Delhi',
        destination: 'Jaipur',
        startDate: '2026-12-10',
        endDate: '2026-12-15',
        baseCurrency: 'INR',
        creatorName: 'Aman',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const amanId = created.trip.members[0].memberId;

    const riyaRes = await joinTrip({ joinCode, name: 'Riya', joinedAt: '2026-12-10' }, u2.headers);
    const riyaId = riyaRes.joinedMember.memberId;

    const nehaRes = await joinTrip({ joinCode, name: 'Neha', joinedAt: '2026-12-13' }, u3.headers);
    const nehaId = nehaRes.joinedMember.memberId;

    // Non-admin Riya attempts to include late-joiner Neha in Day 1 expense -> 403
    const errNonAdmin = await requestJson(`/api/trips/${tripId}/expenses`, 403, {
      method: 'POST',
      headers: u2.headers,
      body: JSON.stringify({
        actorMemberId: riyaId,
        title: 'Day 1 Tea with Late Joiner',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-12-10',
        paidByMemberId: riyaId,
        splitType: 'equal',
        participantMemberIds: [amanId, riyaId, nehaId],
      }),
    });
    assert.ok(errNonAdmin.error.includes('late_joiner'));

    // Non-admin Riya attempting adminOverrideMemberIds -> still 403
    await requestJson(`/api/trips/${tripId}/expenses`, 403, {
      method: 'POST',
      headers: u2.headers,
      body: JSON.stringify({
        actorMemberId: riyaId,
        title: 'Day 1 Tea Override Spoof',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-12-10',
        paidByMemberId: riyaId,
        splitType: 'equal',
        participantMemberIds: [amanId, riyaId, nehaId],
        adminOverrideMemberIds: [nehaId],
      }),
    });

    // Admin Aman without explicit adminOverrideMemberIds -> 403
    await requestJson(`/api/trips/${tripId}/expenses`, 403, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: amanId,
        title: 'Day 1 Tea Without Override Flag',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-12-10',
        paidByMemberId: amanId,
        splitType: 'equal',
        participantMemberIds: [amanId, riyaId, nehaId],
      }),
    });

    // Admin Aman with explicit adminOverrideMemberIds -> 201 and isAdminOverride: true on Neha's split
    const overridden = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: amanId,
        title: 'Day 1 Pre-Booked Pass Override',
        amountMinor: 30000,
        category: 'activities',
        expenseDate: '2026-12-10',
        paidByMemberId: amanId,
        splitType: 'equal',
        participantMemberIds: [amanId, riyaId, nehaId],
        adminOverrideMemberIds: [nehaId],
      }),
    });
    const exp = overridden.expenses[0];
    const nehaSplit = exp.splits.find((s) => s.memberId === nehaId);
    const riyaSplit = exp.splits.find((s) => s.memberId === riyaId);
    assert.equal(nehaSplit?.isAdminOverride, true);
    assert.equal(nehaSplit?.amountMinor, 10000);
    assert.equal(riyaSplit?.isAdminOverride, undefined);
    pass('Edge Case 1: Late joiner Neha Day 1 non-admin -> 403; Admin explicit override -> 201 with isAdminOverride: true');
  }

  // -------------------------------------------------------------------------
  // Edge Case 2: Early leaver (PATCH /members/[id] setting leftAt Day 3) -> blocked 403 Day 4 unless Admin overrides
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 2 Early Leaver',
        origin: 'Mumbai',
        destination: 'Goa',
        startDate: '2026-11-20',
        endDate: '2026-11-24',
        baseCurrency: 'INR',
        creatorName: 'Vikram',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const vikramId = created.trip.members[0].memberId;

    const ananyaRes = await joinTrip({ joinCode, name: 'Ananya', joinedAt: '2026-11-20' }, u2.headers);
    const ananyaId = ananyaRes.joinedMember.memberId;

    const meeraRes = await joinTrip({ joinCode, name: 'Meera', joinedAt: '2026-11-20' }, u3.headers);
    const meeraId = meeraRes.joinedMember.memberId;

    // Admin marks Meera left on Day 3 (2026-11-22) while debts = 0
    const afterLeave = await requestJson(`/api/trips/${tripId}/members/${meeraId}`, 200, {
      method: 'PATCH',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: vikramId,
        leftAt: '2026-11-22',
        isActive: false,
      }),
    });
    const updatedMeera = afterLeave.trip.members.find((m) => m.memberId === meeraId);
    assert.equal(updatedMeera.leftAt, '2026-11-22');
    assert.equal(updatedMeera.isActive, false);

    // Day 3 (2026-11-22) inclusive bound -> allowed (201)
    await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: vikramId,
        title: 'Day 3 Farewell Brunch',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-11-22',
        paidByMemberId: vikramId,
        splitType: 'equal',
        participantMemberIds: [vikramId, ananyaId, meeraId],
      }),
    });

    // Day 4 (2026-11-23) non-admin including Meera -> 403
    const errNonAdminDay4 = await requestJson(`/api/trips/${tripId}/expenses`, 403, {
      method: 'POST',
      headers: u2.headers,
      body: JSON.stringify({
        actorMemberId: ananyaId,
        title: 'Day 4 Dinner Including Meera',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-11-23',
        paidByMemberId: ananyaId,
        splitType: 'equal',
        participantMemberIds: [vikramId, ananyaId, meeraId],
      }),
    });
    assert.ok(errNonAdminDay4.error.includes('early_leaver'));

    // Day 4 admin WITHOUT override -> 403
    await requestJson(`/api/trips/${tripId}/expenses`, 403, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: vikramId,
        title: 'Day 4 Dinner Without Override',
        amountMinor: 30000,
        category: 'food',
        expenseDate: '2026-11-23',
        paidByMemberId: vikramId,
        splitType: 'equal',
        participantMemberIds: [vikramId, ananyaId, meeraId],
      }),
    });

    // Day 4 admin WITH override -> 201 and isAdminOverride: true
    const overrideRes = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: vikramId,
        title: 'Day 4 Shared Damage Deposit',
        amountMinor: 30000,
        category: 'other',
        expenseDate: '2026-11-23',
        paidByMemberId: vikramId,
        splitType: 'equal',
        participantMemberIds: [vikramId, ananyaId, meeraId],
        adminOverrideMemberIds: [meeraId],
      }),
    });
    const day4Exp = overrideRes.expenses.find((e) => e.title === 'Day 4 Shared Damage Deposit');
    assert.equal(
      day4Exp.splits.find((s) => s.memberId === meeraId)?.isAdminOverride,
      true
    );
    pass('Edge Case 2: Early leaver leftAt Day 3 -> Day 4 blocked 403 unless Admin overrides (201 with isAdminOverride: true)');
  }

  // -------------------------------------------------------------------------
  // Edge Case 3: Partial subset split -> non-participants have 0 impact
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 3 Subset Split',
        origin: 'Pune',
        destination: 'Lonavala',
        startDate: '2026-12-01',
        endDate: '2026-12-03',
        baseCurrency: 'INR',
        creatorName: 'A',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const aId = created.trip.members[0].memberId;
    const bId = (await joinTrip({ joinCode, name: 'B', joinedAt: '2026-12-01' }, u2.headers)).joinedMember.memberId;
    const cId = (await joinTrip({ joinCode, name: 'C', joinedAt: '2026-12-01' }, u3.headers)).joinedMember.memberId;
    const dId = (await joinTrip({ joinCode, name: 'D', joinedAt: '2026-12-01' }, u4.headers)).joinedMember.memberId;

    const afterSubset = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: aId,
        title: 'Two-person Kayak Rental',
        amountMinor: 60000,
        category: 'activities',
        expenseDate: '2026-12-01',
        paidByMemberId: aId,
        splitType: 'equal',
        participantMemberIds: [aId, bId],
      }),
    });
    assert.equal(afterSubset.expenses[0].splits.length, 2);
    assert.equal(getBalance(afterSubset, aId).netMinor, 30000);
    assert.equal(getBalance(afterSubset, bId).netMinor, -30000);
    assert.equal(getBalance(afterSubset, cId).paidMinor, 0);
    assert.equal(getBalance(afterSubset, cId).consumedMinor, 0);
    assert.equal(getBalance(afterSubset, cId).netMinor, 0);
    assert.equal(getBalance(afterSubset, dId).paidMinor, 0);
    assert.equal(getBalance(afterSubset, dId).consumedMinor, 0);
    assert.equal(getBalance(afterSubset, dId).netMinor, 0);
    pass('Edge Case 3: Partial subset split [A,B] -> C and D have 0 paid/consumed/net impact');
  }

  // -------------------------------------------------------------------------
  // Edge Case 4: Same person pays & included in split -> self-share cancels cleanly
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 4 Self Share',
        origin: 'Bengaluru',
        destination: 'Mysuru',
        startDate: '2026-12-01',
        endDate: '2026-12-03',
        baseCurrency: 'INR',
        creatorName: 'A',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const aId = created.trip.members[0].memberId;
    const bId = (await joinTrip({ joinCode, name: 'B', joinedAt: '2026-12-01' }, u2.headers)).joinedMember.memberId;
    const cId = (await joinTrip({ joinCode, name: 'C', joinedAt: '2026-12-01' }, u3.headers)).joinedMember.memberId;

    const afterShared = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: aId,
        title: 'Highway Toll & Fuel',
        amountMinor: 30000,
        category: 'transport',
        expenseDate: '2026-12-01',
        paidByMemberId: aId,
        splitType: 'equal',
        participantMemberIds: [aId, bId, cId],
      }),
    });
    assert.equal(getBalance(afterShared, aId).paidMinor, 30000);
    assert.equal(getBalance(afterShared, aId).consumedMinor, 10000);
    assert.equal(getBalance(afterShared, aId).netMinor, 20000);
    assert.equal(getBalance(afterShared, bId).netMinor, -10000);
    assert.equal(getBalance(afterShared, cId).netMinor, -10000);

    // Pure self-paid self-split -> zero net change and zero settlement transfers created
    const afterSolo = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: aId,
        title: 'Solo Coffee',
        amountMinor: 15000,
        category: 'food',
        expenseDate: '2026-12-01',
        paidByMemberId: aId,
        splitType: 'equal',
        participantMemberIds: [aId],
      }),
    });
    assert.equal(getBalance(afterSolo, aId).paidMinor, 45000);
    assert.equal(getBalance(afterSolo, aId).consumedMinor, 25000);
    assert.equal(getBalance(afterSolo, aId).netMinor, 20000);
    assert.equal(afterSolo.analytics.settlements.length, 2);
    pass('Edge Case 4: Payer included in split -> self-share cancels cleanly (net=20000, zero self-transfer)');
  }

  // -------------------------------------------------------------------------
  // Edge Case 5: Uneven amount 10000 (₹100) split among 3 -> splits sum === 10000 (3334+3333+3333)
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 5 Uneven Rounding',
        origin: 'Kochi',
        destination: 'Munnar',
        startDate: '2026-12-01',
        endDate: '2026-12-03',
        baseCurrency: 'INR',
        creatorName: 'M1',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const m1Id = created.trip.members[0].memberId;
    const m2Id = (await joinTrip({ joinCode, name: 'M2', joinedAt: '2026-12-01' }, u2.headers)).joinedMember.memberId;
    const m3Id = (await joinTrip({ joinCode, name: 'M3', joinedAt: '2026-12-01' }, u3.headers)).joinedMember.memberId;

    const afterUneven = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: m1Id,
        title: 'Tea Plantation Snacks',
        amountMinor: 10000,
        category: 'food',
        expenseDate: '2026-12-01',
        paidByMemberId: m1Id,
        splitType: 'equal',
        participantMemberIds: [m1Id, m2Id, m3Id],
      }),
    });
    const splitAmounts = afterUneven.expenses[0].splits.map((s) => s.amountMinor);
    assert.deepEqual(splitAmounts, [3334, 3333, 3333]);
    assert.equal(
      splitAmounts.reduce((sum, n) => sum + n, 0),
      10000
    );
    assert.equal(
      afterUneven.analytics.memberBalances.reduce((sum, b) => sum + b.netMinor, 0),
      0
    );
    pass('Edge Case 5: 10000 paise split among 3 -> [3334, 3333, 3333], exact sum === 10000');
  }

  // -------------------------------------------------------------------------
  // Edge Case 6: Circular debts A->B->C->A (₹500 each) -> analytics.settlements.length === 0
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 6 Circular Debts',
        origin: 'Chennai',
        destination: 'Pondicherry',
        startDate: '2026-12-01',
        endDate: '2026-12-03',
        baseCurrency: 'INR',
        creatorName: 'A',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const aId = created.trip.members[0].memberId;
    const bId = (await joinTrip({ joinCode, name: 'B', joinedAt: '2026-12-01' }, u2.headers)).joinedMember.memberId;
    const cId = (await joinTrip({ joinCode, name: 'C', joinedAt: '2026-12-01' }, u3.headers)).joinedMember.memberId;

    // A owes B ₹500
    await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u2.headers,
      body: JSON.stringify({
        actorMemberId: bId,
        title: 'B pays for A',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-01',
        paidByMemberId: bId,
        splitType: 'equal',
        participantMemberIds: [aId],
      }),
    });
    // B owes C ₹500
    await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u3.headers,
      body: JSON.stringify({
        actorMemberId: cId,
        title: 'C pays for B',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-01',
        paidByMemberId: cId,
        splitType: 'equal',
        participantMemberIds: [bId],
      }),
    });
    // C owes A ₹500
    const afterCircle = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: aId,
        title: 'A pays for C',
        amountMinor: 50000,
        category: 'food',
        expenseDate: '2026-12-01',
        paidByMemberId: aId,
        splitType: 'equal',
        participantMemberIds: [cId],
      }),
    });

    assert.equal(afterCircle.analytics.rawPairwiseDebtCount, 3);
    assert.equal(getBalance(afterCircle, aId).netMinor, 0);
    assert.equal(getBalance(afterCircle, bId).netMinor, 0);
    assert.equal(getBalance(afterCircle, cId).netMinor, 0);
    assert.equal(afterCircle.analytics.settlements.length, 0);
    pass('Edge Case 6: Circular debt A->B->C->A (₹500 each, rawPairwiseDebtCount=3) -> settlements.length === 0');
  }

  // -------------------------------------------------------------------------
  // Edge Case 7: Concurrent Promise.all (6 expenses + 2 stop mutations simultaneously) -> 0 failures
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 7 Concurrency',
        origin: 'Delhi',
        destination: 'Udaipur',
        startDate: '2026-12-01',
        endDate: '2026-12-05',
        baseCurrency: 'INR',
        creatorName: 'U1',
        initialTravelMode: 'car',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const joinCode = created.trip.joinCode;
    const u1Id = created.trip.members[0].memberId;
    const u2Id = (await joinTrip({ joinCode, name: 'U2', joinedAt: '2026-12-01' }, u2.headers)).joinedMember.memberId;
    const u3Res = await joinTrip({ joinCode, name: 'U3', joinedAt: '2026-12-01' }, u3.headers);
    const u3Id = u3Res.joinedMember.memberId;
    const delhiStopId = created.trip.stops[0].stopId;
    const udaipurStopId = created.trip.stops[1].stopId;
    const initialRev = u3Res.trip.revision;

    const expenseRequests = [1, 2, 3, 4, 5, 6].map((idx) =>
      requestJson(`/api/trips/${tripId}/expenses`, 201, {
        method: 'POST',
        headers: idx % 2 === 0 ? u2.headers : u1.headers,
        body: JSON.stringify({
          actorMemberId: idx % 2 === 0 ? u2Id : u1Id,
          title: `Concurrent Expense ${idx}`,
          amountMinor: idx * 10000,
          category: 'food',
          expenseDate: '2026-12-02',
          paidByMemberId: idx % 3 === 0 ? u3Id : u1Id,
          splitType: 'equal',
          participantMemberIds: [u1Id, u2Id, u3Id],
        }),
      })
    );

    const stopInsertRequest = requestJson(`/api/trips/${tripId}/stops`, 201, {
      method: 'POST',
      headers: u2.headers,
      body: JSON.stringify({
        actorMemberId: u2Id,
        name: 'Jaipur',
        afterStopId: delhiStopId,
        travelModeFromPrev: 'train',
      }),
    });

    const stopModePatchRequest = requestJson(`/api/trips/${tripId}/stops`, 200, {
      method: 'PATCH',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: u1Id,
        stopId: udaipurStopId,
        travelModeFromPrev: 'flight',
      }),
    });

    await Promise.all([...expenseRequests, stopInsertRequest, stopModePatchRequest]);

    const finalState = await requestJson(`/api/trips/${tripId}`, 200);
    assert.equal(finalState.expenses.length, 6);
    for (let i = 1; i <= 6; i++) {
      assert.ok(
        finalState.expenses.some((e) => e.title === `Concurrent Expense ${i}`),
        `Missing Concurrent Expense ${i}`
      );
    }
    assert.equal(finalState.analytics.totalTripCostMinor, 210000);
    assert.deepEqual(
      finalState.trip.stops.map((s) => s.name),
      ['Delhi', 'Jaipur', 'Udaipur']
    );
    assert.equal(
      finalState.trip.stops.find((s) => s.stopId === udaipurStopId).travelModeFromPrev,
      'flight'
    );
    assert.equal(finalState.trip.revision, initialRev + 8);
    pass(
      `Edge Case 7: Concurrent Promise.all (6 expenses + 2 stop mutations) -> 0 failures, revision ${initialRev}->${finalState.trip.revision}, all 6 expenses (total 210000) & both stop mutations persisted`
    );
  }

  // -------------------------------------------------------------------------
  // Edge Case 8 & 9: Middle stop insertion (afterStopId) updates order & types,
  // and travel mode change between two stops persists across reloads
  // -------------------------------------------------------------------------
  {
    const created = await createTrip(
      {
        name: 'Edge Case 8 & 9 Route & Mode',
        origin: 'Delhi',
        destination: 'Udaipur',
        startDate: '2026-12-01',
        endDate: '2026-12-05',
        baseCurrency: 'INR',
        creatorName: 'Host',
        initialTravelMode: 'car',
      },
      u1.headers
    );
    const tripId = created.trip.tripId;
    const hostId = created.trip.members[0].memberId;
    const delhiId = created.trip.stops[0].stopId;
    const udaipurId = created.trip.stops[1].stopId;

    assert.equal(created.trip.stops[0].type, 'origin');
    assert.equal(created.trip.stops[1].type, 'destination');

    const withJaipur = await requestJson(`/api/trips/${tripId}/stops`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: hostId,
        name: 'Jaipur',
        afterStopId: delhiId,
        travelModeFromPrev: 'train',
      }),
    });
    const jaipurId = withJaipur.trip.stops[1].stopId;

    const withAjmer = await requestJson(`/api/trips/${tripId}/stops`, 201, {
      method: 'POST',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: hostId,
        name: 'Ajmer',
        afterStopId: jaipurId,
        travelModeFromPrev: 'bus',
      }),
    });
    const ajmerId = withAjmer.trip.stops[2].stopId;

    assert.deepEqual(
      withAjmer.trip.stops.map((s) => ({
        name: s.name,
        order: s.order,
        type: s.type,
        mode: s.travelModeFromPrev,
      })),
      [
        { name: 'Delhi', order: 0, type: 'origin', mode: null },
        { name: 'Jaipur', order: 1, type: 'intermediate', mode: 'train' },
        { name: 'Ajmer', order: 2, type: 'intermediate', mode: 'bus' },
        { name: 'Udaipur', order: 3, type: 'destination', mode: 'car' },
      ]
    );
    pass('Edge Case 8: Middle stop insertions via afterStopId updated order (0..3) & types (origin/intermediate/destination)');

    // Edge Case 9: Change travel mode from bus -> flight on Ajmer and train -> bike on Jaipur, verify across reload & sync
    const durationBefore = withAjmer.trip.stops.find((s) => s.stopId === ajmerId).durationFromPrevMin;
    await requestJson(`/api/trips/${tripId}/stops`, 200, {
      method: 'PATCH',
      headers: u1.headers,
      body: JSON.stringify({
        actorMemberId: hostId,
        stopId: ajmerId,
        travelModeFromPrev: 'flight',
      }),
    });

    const reloaded = await requestJson(`/api/trips/${tripId}`, 200);
    const ajmerReloaded = reloaded.trip.stops.find((s) => s.stopId === ajmerId);
    assert.equal(ajmerReloaded.travelModeFromPrev, 'flight');
    assert.ok(
      ajmerReloaded.durationFromPrevMin < durationBefore,
      `Expected flight duration (${ajmerReloaded.durationFromPrevMin}) < bus duration (${durationBefore})`
    );
    assert.equal(
      reloaded.trip.stops.find((s) => s.stopId === udaipurId).type,
      'destination'
    );

    const synced = await requestJson(`/api/trips/${tripId}/sync?sinceRev=1`, 200);
    assert.equal(synced.changed, true);
    assert.equal(
      synced.payload.trip.stops.find((s) => s.stopId === ajmerId).travelModeFromPrev,
      'flight'
    );
    pass(
      `Edge Case 9: Travel mode changed bus -> flight on Ajmer (duration ${durationBefore}m -> ${ajmerReloaded.durationFromPrevMin}m) and persisted across reload & /sync`
    );
  }
}

async function runSuite5AuthUpiTwoPartyAndDebtExit() {
  logStep('Suite 5: Auth Signup/Login, Anti-Impersonation, Per-User UPI, Two-Party Settlement & Debt Exit Guard');

  // 1. Signup, duplicate 409, wrong password 401, login, /api/auth/me GET/PATCH, logout
  const customUsername = `priya_${RUN_TAG}`;
  const priya = await signupTestUser({
    fullName: 'Priya Nair',
    username: customUsername,
    password: 'Secret@2026',
    upiId: 'priya.nair@oksbi',
  });
  assert.equal(priya.user.fullName, 'Priya Nair');
  assert.equal(priya.user.upiId, 'priya.nair@oksbi');

  await requestJson('/api/auth/signup', 409, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Duplicate Priya',
      username: customUsername,
      password: 'Secret@2026',
    }),
  });

  await requestJson('/api/auth/login', 401, {
    method: 'POST',
    body: JSON.stringify({
      username: customUsername,
      password: 'WrongPassword1',
    }),
  });

  const loggedIn = await requestJsonWithRes('/api/auth/login', 200, {
    method: 'POST',
    body: JSON.stringify({
      username: customUsername,
      password: 'Secret@2026',
    }),
  });
  assert.ok(loggedIn.cookie);

  const meRes = await requestJson('/api/auth/me', 200, { headers: priya.headers });
  assert.equal(meRes.user.username, customUsername);

  const updatedMe = await requestJson('/api/auth/me', 200, {
    method: 'PATCH',
    headers: priya.headers,
    body: JSON.stringify({ upiId: 'priya.pay@ybl' }),
  });
  assert.equal(updatedMe.user.upiId, 'priya.pay@ybl');

  const dev = await signupTestUser({
    fullName: 'Dev Patel',
    username: `dev_${RUN_TAG}`,
    password: 'Secret@2026',
  });

  const logoutRes = await requestJsonWithRes('/api/auth/logout', 200, {
    method: 'POST',
    headers: dev.headers,
  });
  assert.ok(logoutRes.json.ok);
  const reLoggedDev = await requestJsonWithRes('/api/auth/login', 200, {
    method: 'POST',
    body: JSON.stringify({
      username: `dev_${RUN_TAG}`,
      password: 'Secret@2026',
    }),
  });
  const devHeaders = { Cookie: reLoggedDev.cookie };
  pass('Auth lifecycle: signup, duplicate 409, wrong password 401, login, /api/auth/me PATCH UPI, and logout verified');

  // 2. Unauthenticated blocks & visibility isolation
  await requestJson('/api/trips', 401, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Unauth Blocked Trip',
      origin: 'Delhi',
      destination: 'Agra',
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      baseCurrency: 'INR',
      creatorName: 'Ghost',
    }),
  });

  const tripCreated = await createTrip(
    {
      name: 'Two-Party UPI Settlement Trip',
      origin: 'Mumbai',
      destination: 'Coorg',
      startDate: '2026-12-01',
      endDate: '2026-12-04',
      baseCurrency: 'INR',
    },
    priya.headers
  );
  const tripId = tripCreated.trip.tripId;
  const joinCode = tripCreated.trip.joinCode;
  const priyaMemberId = tripCreated.trip.members[0].memberId;
  assert.equal(tripCreated.trip.members[0].upiId, 'priya.pay@ybl');

  await requestJson('/api/trips/join', 401, {
    method: 'POST',
    body: JSON.stringify({
      joinCode,
      name: 'Unauth Guest',
      joinedAt: '2026-12-01',
    }),
  });

  // Priya sees her private trip, Dev does not before joining
  const devTripsBefore = await requestJson('/api/trips', 200, { headers: devHeaders });
  assert.equal(devTripsBefore.trips.some((t) => t.tripId === tripId), false);

  const devJoined = await joinTrip(
    { joinCode, joinedAt: '2026-12-01' },
    devHeaders
  );
  const devMemberId = devJoined.joinedMember.memberId;

  // Impersonation check: Dev passing actorMemberId = Priya -> 403
  await requestJson(`/api/trips/${tripId}/expenses`, 403, {
    method: 'POST',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      title: 'Impersonation Attempt',
      amountMinor: 50000,
      category: 'food',
      expenseDate: '2026-12-01',
      paidByMemberId: priyaMemberId,
      splitType: 'equal',
      participantMemberIds: [priyaMemberId, devMemberId],
    }),
  });
  pass('Security & isolation: 401 unauth create/join, private trip list scoping, and 403 anti-impersonation enforced');

  // 3. Expense creates ₹500 debt (Dev -> Priya) with Priya's UPI ID
  const afterExpense = await requestJson(`/api/trips/${tripId}/expenses`, 201, {
    method: 'POST',
    headers: priya.headers,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      title: 'Coorg Homestay',
      amountMinor: 100000,
      category: 'stay',
      expenseDate: '2026-12-01',
      paidByMemberId: priyaMemberId,
      splitType: 'equal',
      participantMemberIds: [priyaMemberId, devMemberId],
    }),
  });
  const transfer = afterExpense.analytics.settlements[0];
  assert.equal(transfer.fromMemberId, devMemberId);
  assert.equal(transfer.toMemberId, priyaMemberId);
  assert.equal(transfer.amountMinor, 50000);
  assert.equal(transfer.toUpiId, 'priya.pay@ybl');
  assert.equal(transfer.status, 'pending');
  assert.equal(transfer.isPaid, false);

  // 4. Debt-clearance exit guard blocks exit while debt is 'pending' (self & admin)
  await requestJson(`/api/trips/${tripId}/members/${devMemberId}`, 400, {
    method: 'PATCH',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      leftAt: '2026-12-03',
      isActive: false,
    }),
  });
  await requestJson(`/api/trips/${tripId}/members/${devMemberId}`, 400, {
    method: 'PATCH',
    headers: priya.headers,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      leftAt: '2026-12-03',
      isActive: false,
    }),
  });

  // 5. Two-party settlement state machine + exit guard during 'in_review'
  // Creditor cannot mark_paid
  await requestJson(`/api/trips/${tripId}/settlements`, 403, {
    method: 'POST',
    headers: priya.headers,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      transferKey: transfer.key,
      action: 'mark_paid',
    }),
  });

  // Debtor marks paid -> 'in_review'
  const afterMarkPaid = await requestJson(`/api/trips/${tripId}/settlements`, 200, {
    method: 'POST',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      transferKey: transfer.key,
      action: 'mark_paid',
    }),
  });
  assert.equal(afterMarkPaid.analytics.settlements[0].status, 'in_review');
  assert.equal(afterMarkPaid.analytics.settlements[0].isPaid, false);

  // Debtor cannot self-confirm receipt
  await requestJson(`/api/trips/${tripId}/settlements`, 403, {
    method: 'POST',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      transferKey: transfer.key,
      action: 'confirm_received',
    }),
  });

  // Debt-clearance exit guard STILL blocks while 'in_review'
  await requestJson(`/api/trips/${tripId}/members/${devMemberId}`, 400, {
    method: 'PATCH',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      leftAt: '2026-12-03',
      isActive: false,
    }),
  });

  // Creditor rejects -> back to 'pending', then debtor marks paid again -> 'in_review', then creditor confirms -> 'settled'
  const afterReject = await requestJson(`/api/trips/${tripId}/settlements`, 200, {
    method: 'POST',
    headers: priya.headers,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      transferKey: transfer.key,
      action: 'reject_payment',
    }),
  });
  assert.equal(afterReject.analytics.settlements[0].status, 'pending');

  await requestJson(`/api/trips/${tripId}/settlements`, 200, {
    method: 'POST',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      transferKey: transfer.key,
      action: 'mark_paid',
    }),
  });

  const afterConfirm = await requestJson(`/api/trips/${tripId}/settlements`, 200, {
    method: 'POST',
    headers: priya.headers,
    body: JSON.stringify({
      actorMemberId: priyaMemberId,
      transferKey: transfer.key,
      action: 'confirm_received',
    }),
  });
  assert.equal(afterConfirm.analytics.settlements[0].status, 'settled');
  assert.equal(afterConfirm.analytics.settlements[0].isPaid, true);

  // 6. Now Dev's debts are settled -> leaving succeeds (200)
  const afterClearedExit = await requestJson(`/api/trips/${tripId}/members/${devMemberId}`, 200, {
    method: 'PATCH',
    headers: devHeaders,
    body: JSON.stringify({
      actorMemberId: devMemberId,
      leftAt: '2026-12-03',
      isActive: false,
    }),
  });
  const devExited = afterClearedExit.trip.members.find((m) => m.memberId === devMemberId);
  assert.equal(devExited.isActive, false);
  assert.equal(devExited.leftAt, '2026-12-03');
  pass('Per-user UPI, two-party settlement (pending -> in_review -> settled), and debt-clearance exit guard verified end-to-end');
}

async function main() {
  console.log(`=== TripSplit Full HTTP E2E Verification (${BASE_URL}) ===`);
  await runSuite1Ssr();
  await runSuite2HealthAndDemos();
  await runSuite3RajasthanScenario();
  await runSuite4EdgeCases();
  await runSuite5AuthUpiTwoPartyAndDebtExit();
  console.log(`\nALL E2E CHECKS PASSED (${passedChecks} assertions/steps verified, 0 failures).`);
}

main().catch((err) => {
  console.error('\n[E2E VERIFICATION FAILED]');
  console.error(err);
  process.exit(1);
});
