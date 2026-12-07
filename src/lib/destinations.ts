import type { StopSuggestionFood, StopSuggestionPlace } from '../types/trip';

export interface CuratedDestination {
  name: string;
  lat: number;
  lng: number;
  summary: string;
  bestTimeToExplore: string;
  placesToVisit: StopSuggestionPlace[];
  localFood: StopSuggestionFood[];
  travelTips: string[];
}

export const DESTINATION_ALIASES: Record<string, string> = {
  'new delhi': 'delhi',
  'delhi ncr': 'delhi',
  'old delhi': 'delhi',
  bangalore: 'bengaluru',
  cochin: 'kochi',
  ernakulam: 'kochi',
  puducherry: 'pondicherry',
  pondy: 'pondicherry',
  bombay: 'mumbai',
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  calcutta: 'kolkata',
  madras: 'chennai',
  mysore: 'mysuru',
  alappuzha: 'alleppey',
  kodagu: 'coorg',
  madikeri: 'coorg',
  udagamandalam: 'ooty',
  udhagamandalam: 'ooty',
  trivandrum: 'thiruvananthapuram',
  vizag: 'visakhapatnam',
  ladakh: 'leh',
  mcleodganj: 'dharamshala',
  'mcleod ganj': 'dharamshala',
  bodhgaya: 'bodh gaya',
  portblair: 'port blair',
  'sri vijaya puram': 'port blair',
  'north goa': 'goa',
  'south goa': 'goa',
  panjim: 'panaji',
  sohra: 'cherrapunji',
  ubud: 'bali',
  denpasar: 'bali',
  nyc: 'new york',
  'new york city': 'new york',
  saigon: 'ho chi minh city',
  'chhatrapati sambhajinagar': 'aurangabad',
  kutch: 'bhuj',
  'rann of kutch': 'bhuj',
  maldives: 'male',
};

export const CURATED_DESTINATIONS: Record<string, CuratedDestination> = {
  delhi: {
    name: 'New Delhi',
    lat: 28.6139,
    lng: 77.209,
    summary:
      'India’s vibrant capital blends Mughal-era monuments, tree-lined Lutyens avenues, bustling Old Delhi bazaars, and acclaimed street food.',
    bestTimeToExplore: 'October to March (pleasant mornings & evenings); start monuments by 8:30 AM.',
    placesToVisit: [
      {
        name: 'Humayun’s Tomb & Sundar Nursery',
        tag: 'Heritage',
        description: '16th-century Persian-style garden tomb beside a restored heritage park.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Chandni Chowk & Red Fort',
        tag: 'Old City',
        description: 'Historic Mughal citadel followed by cycle-rickshaw lanes and spice markets.',
        estHours: '3 hrs',
      },
      {
        name: 'Qutub Minar & Mehrauli Park',
        tag: 'Architecture',
        description: '73-metre fluted victory tower surrounded by medieval Indo-Islamic ruins.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Chole Bhature',
        description: 'Spiced chickpea curry paired with crisp puffy fried bread and pickled onions.',
        priceRange: '₹120 - ₹250',
      },
      {
        name: 'Paranthe & Jalebi (Old Delhi)',
        description: 'Stuffed flaky flatbreads and syrup-soaked saffron spirals near Chandni Chowk.',
        priceRange: '₹100 - ₹220',
      },
      {
        name: 'Butter Chicken & Dal Makhani',
        description: 'Rich tomato-butter gravy with charred tandoori chicken and slow-simmered lentils.',
        priceRange: '₹450 - ₹850',
      },
    ],
    travelTips: [
      'Use the Delhi Metro (Airport Express & Yellow/Violet lines) to skip peak-hour road traffic.',
      'Book ASI monument tickets online via QR counters to bypass queues at Red Fort and Qutub Minar.',
      'Carry a light scarf and reusable water bottle when walking through Old Delhi bazaars.',
    ],
  },
  mumbai: {
    name: 'Mumbai',
    lat: 19.076,
    lng: 72.8777,
    summary:
      'India’s coastal financial powerhouse pairs Victorian Gothic seafronts and art-deco promenades with iconic Irani cafes and late-night street eats.',
    bestTimeToExplore: 'November to February; sunset along Marine Drive between 5:30 PM and 7:30 PM.',
    placesToVisit: [
      {
        name: 'Gateway of India & Colaba Causeway',
        tag: 'Waterfront',
        description: 'Basalt arch overlooking the Arabian Sea with colonial-era lanes nearby.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Marine Drive & Chowpatty',
        tag: 'Promenade',
        description: 'Sweeping 3.6 km seafront boulevard ideal for golden-hour strolls.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Kala Ghoda & Fort Art District',
        tag: 'Culture',
        description: 'Museums, independent galleries, and heritage Neo-Gothic architecture.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Vada Pav',
        description: 'Mumbai’s quintessential spiced potato fritter tucked inside soft ladi pav with garlic chutney.',
        priceRange: '₹30 - ₹80',
      },
      {
        name: 'Pav Bhaji',
        description: 'Buttery mashed vegetable medley served with toasted pav and chopped onions.',
        priceRange: '₹150 - ₹300',
      },
      {
        name: 'Bun Maska & Irani Chai',
        description: 'Sweet milk bread slathered with butter alongside spiced Irani tea.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Prefer AC local trains or Metro Line 3/Aqua Line for north-south commutes during rush hours.',
      'Take the morning ferry from Gateway of India if adding Elephanta Caves (closed Mondays).',
      'Keep small cash or UPI handy for kaali-peeli taxis and street food stalls.',
    ],
  },
  bengaluru: {
    name: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    summary:
      'Known as India’s Garden City and tech hub, Bengaluru combines shaded botanical parks, historic darshinis, craft breweries, and mild weather.',
    bestTimeToExplore: 'Year-round, especially October to March; mornings in Cubbon Park or Lalbagh.',
    placesToVisit: [
      {
        name: 'Lalbagh Botanical Garden',
        tag: 'Nature',
        description: '240-acre historic garden featuring a century-old Glass House and ancient trees.',
        estHours: '2 hrs',
      },
      {
        name: 'Cubbon Park & Vidhana Soudha',
        tag: 'Landmark',
        description: 'Lush urban green lung framed by grand Neo-Dravidian civic architecture.',
        estHours: '2 hrs',
      },
      {
        name: 'Church Street & Indiranagar',
        tag: 'Neighborhood',
        description: 'Bookstores, specialty coffee roasters, and lively dining streets.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Benne Masala Dosa',
        description: 'Crisp, butter-rich fermented crepe filled with spiced potato masala.',
        priceRange: '₹90 - ₹180',
      },
      {
        name: 'Filter Kaapi & Idli Vada',
        description: 'Steamed rice cakes, crisp lentil doughnuts, and frothy chicory-blend coffee.',
        priceRange: '₹70 - ₹150',
      },
      {
        name: 'Bisi Bele Bath',
        description: 'Warm, ghee-topped Karnataka lentil-rice comfort bowl with boondi.',
        priceRange: '₹100 - ₹200',
      },
    ],
    travelTips: [
      'Use Namma Metro Purple and Green lines to bypass Outer Ring Road and MG Road congestion.',
      'Visit classic darshinis like CTR or Vidyarthi Bhavan before 9:00 AM on weekends to beat queues.',
      'Carry a light jacket for breezy evenings or sudden afternoon showers.',
    ],
  },
  jaipur: {
    name: 'Jaipur',
    lat: 26.9124,
    lng: 75.7873,
    summary:
      'The Pink City dazzles with hilltop Rajputana forts, honeycomb palaces, astronomical observatories, and vibrant block-print bazaars.',
    bestTimeToExplore: 'October to March; visit Amber Fort at 8:00 AM opening to beat midday heat.',
    placesToVisit: [
      {
        name: 'Amber Fort & Panna Meena Stepwell',
        tag: 'Fortress',
        description: 'Hilltop sandstone-and-marble palace overlooking Maota Lake with geometric stepwells.',
        estHours: '3 hrs',
      },
      {
        name: 'Hawa Mahal & City Palace',
        tag: 'Palace',
        description: 'Iconic 953-window facade and royal courtyards in the heart of the walled city.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Nahargarh Fort Sunset Point',
        tag: 'Viewpoint',
        description: 'Panoramic Aravalli ridge views across the entire Pink City skyline.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Pyaaz Kachori & Mirchi Bada',
        description: 'Flaky deep-fried pastries stuffed with caramelized spiced onions.',
        priceRange: '₹50 - ₹120',
      },
      {
        name: 'Dal Baati Churma',
        description: 'Baked wheat dough balls soaked in ghee, served with five-lentil dal and sweet churma.',
        priceRange: '₹300 - ₹650',
      },
      {
        name: 'Lassi in Kulhad',
        description: 'Thick chilled yogurt topped with malai served in traditional earthen clay cups.',
        priceRange: '₹70 - ₹130',
      },
    ],
    travelTips: [
      'Buy the composite Jaipur monument ticket if visiting Amber, Hawa Mahal, Jantar Mantar, and Nahargarh.',
      'Hire auto-rickshaws or cabs via ride-hailing apps and agree on round-trip waiting fees at Amber Fort.',
      'Explore Johari and Bapu Bazaars in late afternoon for textiles, juttis, and blue pottery.',
    ],
  },
  udaipur: {
    name: 'Udaipur',
    lat: 24.5854,
    lng: 73.7125,
    summary:
      'Rajasthan’s City of Lakes enchants visitors with marble lake palaces, Aravalli hill sunsets, narrow whitewashed lanes, and rooftop dining.',
    bestTimeToExplore: 'September to March; boat rides on Lake Pichola are best 1 hour before sunset.',
    placesToVisit: [
      {
        name: 'City Palace & Crystal Gallery',
        tag: 'Palace',
        description: 'Sprawling lakeside royal complex with ornate balconies, museums, and courtyard views.',
        estHours: '3 hrs',
      },
      {
        name: 'Lake Pichola & Jag Mandir Boat Ride',
        tag: 'Lake',
        description: 'Scenic sunset cruise past Lake Palace with views of the surrounding Aravalli hills.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Sajjangarh (Monsoon Palace) & Fateh Sagar',
        tag: 'Viewpoint',
        description: 'Hilltop palace offering sweeping sunset vistas over Udaipur’s interconnected lakes.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Dal Baati & Gatte ki Sabzi',
        description: 'Traditional Mewari platter of gram-flour dumplings in spiced yogurt gravy.',
        priceRange: '₹280 - ₹600',
      },
      {
        name: 'Kachori & Kadhi Samosa',
        description: 'Crisp street samosas and dal kachoris drenched in tangy spiced kadhi.',
        priceRange: '₹40 - ₹100',
      },
      {
        name: 'Mawa Kachori & Malpua',
        description: 'Rich syrup-dipped sweet pastry filled with milk solids and pistachios.',
        priceRange: '₹80 - ₹160',
      },
    ],
    travelTips: [
      'Stay near Lal Ghat or Chandpole if you prefer walking between lakeside cafes and the City Palace.',
      'Old city lanes are narrow; use auto-rickshaws or walk rather than large SUVs inside the walled area.',
      'Book lakeside rooftop tables ahead of sunset during peak winter weekends.',
    ],
  },
  jodhpur: {
    name: 'Jodhpur',
    lat: 26.2389,
    lng: 73.0243,
    summary:
      'The Blue City rises beneath the mighty Mehrangarh Fort, offering indigo-painted old-town alleys, stepwells, and bold Marwari snacks.',
    bestTimeToExplore: 'October to March; climb to Mehrangarh in the morning and walk the Blue City at dusk.',
    placesToVisit: [
      {
        name: 'Mehrangarh Fort & Museum',
        tag: 'Fortress',
        description: 'Towering cliffside citadel housing palatial rooms, canons, and panoramic ramparts.',
        estHours: '3 hrs',
      },
      {
        name: 'Jaswant Thada & Rao Jodha Park',
        tag: 'Heritage',
        description: 'Intricately carved white marble cenotaph beside a volcanic-rock desert flora trail.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Toorji Ka Jhalra & Clock Tower Market',
        tag: 'Old Town',
        description: 'Restored 18th-century red-sandstone stepwell surrounded by spice shops and cafes.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mirchi Vada & Mawa Kachori',
        description: 'Stuffed green chili fritter and sweet saffron-drenched pastry near Ghanta Ghar.',
        priceRange: '₹50 - ₹130',
      },
      {
        name: 'Makhaniya Lassi',
        description: 'Thick saffron-cardamom lassi crowned with creamy white butter.',
        priceRange: '₹60 - ₹110',
      },
      {
        name: 'Ker Sangri & Bajra Roti',
        description: 'Desert berries and wild beans cooked with dry spices and millet flatbread.',
        priceRange: '₹300 - ₹550',
      },
    ],
    travelTips: [
      'Use the Mehrangarh Fort elevator if traveling with elders or looking to save energy for the museum.',
      'Morning light hits the blue-washed Brahmpuri neighborhood best for photography.',
      'Sample spices at Sardar Market but compare prices before buying bulk saffron or textiles.',
    ],
  },
  jaisalmer: {
    name: 'Jaisalmer',
    lat: 26.9157,
    lng: 70.9083,
    summary:
      'The Golden City glows in honey-colored sandstone, anchored by a living medieval fort and starlit Thar Desert dunes.',
    bestTimeToExplore: 'November to February; desert excursions run late afternoon into night.',
    placesToVisit: [
      {
        name: 'Jaisalmer Fort (Sonar Quila)',
        tag: 'Living Fort',
        description: 'UNESCO sandstone citadel still home to Jain temples, havelis, and rooftop cafes.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Patwon Ki Haveli',
        tag: 'Architecture',
        description: 'Cluster of five ornate merchant mansions showcasing lattice-carved yellow sandstone.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Sam or Khuri Sand Dunes',
        tag: 'Desert',
        description: 'Rolling Thar Desert dunes for sunset camel/jeep rides and folk performances.',
        estHours: '4 hrs',
      },
    ],
    localFood: [
      {
        name: 'Dal Pakwan & Ghotua Ladoo',
        description: 'Crisp fried flatbread with spiced chana dal and traditional gram-flour sweets.',
        priceRange: '₹60 - ₹150',
      },
      {
        name: 'Ker Sangri Thali',
        description: 'Classic desert platter with spiced desert beans, papad, and bajra rotis.',
        priceRange: '₹300 - ₹600',
      },
      {
        name: 'Bhang or Masala Chai (Fort Cafes)',
        description: 'Cardamom-infused tea enjoyed on fort ramparts overlooking the desert plain.',
        priceRange: '₹40 - ₹120',
      },
    ],
    travelTips: [
      'Choose Khuri or lesser-crowded dune camps if you want quieter stargazing away from loud DJs.',
      'Pack warm layers for winter desert nights when temperatures drop sharply after sunset.',
      'Wear sturdy closed shoes for fort cobblestones and hot sand.',
    ],
  },
  ajmer: {
    name: 'Ajmer',
    lat: 26.4499,
    lng: 74.6399,
    summary:
      'A historic Aravalli-ringed pilgrimage city famed for the Ajmer Sharif Dargah, Indo-Islamic monuments, and serene Ana Sagar Lake.',
    bestTimeToExplore: 'October to March; visit the Dargah early morning or late evening for calmer crowds.',
    placesToVisit: [
      {
        name: 'Ajmer Sharif Dargah',
        tag: 'Spiritual',
        description: 'Revered 13th-century Sufi shrine of Khwaja Moinuddin Chishti with ornate marble courtyards.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Adhai Din Ka Jhonpra',
        tag: 'Heritage',
        description: '12th-century Indo-Islamic mosque renowned for finely carved sandstone arches and pillars.',
        estHours: '1 hr',
      },
      {
        name: 'Ana Sagar Lake & Baradari',
        tag: 'Lakefront',
        description: '12th-century artificial lake lined with white marble pavilions and walking promenades.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kadhi Kachori',
        description: 'Crispy Ajmer-style dal kachori topped with steaming tangy gram-flour kadhi.',
        priceRange: '₹40 - ₹90',
      },
      {
        name: 'Sohan Halwa',
        description: 'Rich caramelized wheat-and-ghee sweet studded with almonds and pistachios.',
        priceRange: '₹150 - ₹350',
      },
      {
        name: 'Nalli Nihari & Kebabs (Dargah Bazaar)',
        description: 'Slow-cooked spiced stews and tandoori breads in the bustling shrine market.',
        priceRange: '₹200 - ₹450',
      },
    ],
    travelTips: [
      'Cover your head before entering the Dargah sanctum and leave shoes at the designated stalls.',
      'Combine Ajmer easily with Pushkar (just 30 minutes across the Nag Pahar pass).',
      'Watch out for unauthorized touts near the Dargah entrance; use official donation boxes only.',
    ],
  },
  pushkar: {
    name: 'Pushkar',
    lat: 26.4897,
    lng: 74.5511,
    summary:
      'Laid-back sacred oasis built around a holy lake with 52 bathing ghats, the rare Brahma Temple, rooftop bakeries, and desert hills.',
    bestTimeToExplore: 'October to March (November hosts the famous Camel Fair); sunrise/sunset at the ghats.',
    placesToVisit: [
      {
        name: 'Pushkar Lake & 52 Ghats',
        tag: 'Spiritual',
        description: 'Sacred bathing steps glowing with evening aarti lamps and temple bells.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Brahma Temple',
        tag: 'Temple',
        description: 'One of the world’s few dedicated Lord Brahma temples with red-spired architecture.',
        estHours: '1 hr',
      },
      {
        name: 'Savitri Mata Hilltop Temple',
        tag: 'Viewpoint',
        description: 'Ropeway or stair climb to sweeping panoramic views of Pushkar Lake and desert ridges.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Malpua & Rabri',
        description: 'Crispy-edged saffron pancakes topped with thick reduced milk.',
        priceRange: '₹60 - ₹140',
      },
      {
        name: 'Falafel & Hummus Platters',
        description: 'Middle Eastern-inspired vegetarian wraps popular at Pushkar’s lakefront cafes.',
        priceRange: '₹180 - ₹380',
      },
      {
        name: 'Poha & Masala Chai',
        description: 'Light flattened rice breakfast with peanuts, lemon, and spiced tea.',
        priceRange: '₹40 - ₹90',
      },
    ],
    travelTips: [
      'Pushkar is strictly vegetarian and alcohol-free inside town limits—respect local customs.',
      'Remove footwear before stepping onto the ghats and be mindful of photography etiquette.',
      'Take the Savitri Temple cable car for sunset to skip the steep climb back in the dark.',
    ],
  },
  agra: {
    name: 'Agra',
    lat: 27.1767,
    lng: 78.0081,
    summary:
      'Home to the Taj Mahal and monumental Mughal heritage along the Yamuna River, easily explored as a day stop or overnight cultural retreat.',
    bestTimeToExplore: 'October to March; enter Taj Mahal at sunrise (around 6:00 AM) for soft light and smaller crowds.',
    placesToVisit: [
      {
        name: 'Taj Mahal',
        tag: 'Wonder',
        description: 'Iconic white-marble mausoleum inlaid with semi-precious stones along reflecting pools.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Agra Fort',
        tag: 'Fortress',
        description: 'Massive red-sandstone Mughal fortress with palaces framing distant Taj views.',
        estHours: '2 hrs',
      },
      {
        name: 'Mehtab Bagh & Itimad-ud-Daulah',
        tag: 'Sunset',
        description: 'Yamuna riverbank gardens and the delicate "Baby Taj" marble inlay tomb.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bedai & Jalebi',
        description: 'Puffed spiced pooris served with tangy potato curry and hot crisp jalebis.',
        priceRange: '₹60 - ₹130',
      },
      {
        name: 'Agra Petha',
        description: 'Translucent ash-gourd confection in kesar, paan, and dry-fruit varieties.',
        priceRange: '₹120 - ₹300',
      },
      {
        name: 'Mughlai Galouti & Biryani',
        description: 'Fragrant saffron rice and melt-in-mouth kebabs around Sadar Bazaar.',
        priceRange: '₹300 - ₹650',
      },
    ],
    travelTips: [
      'Remember the Taj Mahal is closed every Friday—plan your itinerary accordingly.',
      'Book the Taj Mahal + Mausoleum combo ticket online; tripods, chargers, and food are restricted inside.',
      'Use battery shuttles or e-rickshaws from Shilpgram parking to the East Gate.',
    ],
  },
  goa: {
    name: 'Goa',
    lat: 15.2993,
    lng: 74.124,
    summary:
      'India’s sun-soaked coastal gem pairs Portuguese-era churches and spice plantations with lively North Goa beaches and tranquil South Goa coves.',
    bestTimeToExplore: 'November to February for beach shacks & festivals; June to September for lush monsoon waterfalls.',
    placesToVisit: [
      {
        name: 'Fort Aguada & Candolim Coast',
        tag: 'Coastline',
        description: '17th-century Portuguese sea fort and lighthouse overlooking the Arabian Sea.',
        estHours: '2 hrs',
      },
      {
        name: 'Basilica of Bom Jesus & Fontainhas',
        tag: 'Heritage',
        description: 'UNESCO Old Goa cathedral and pastel Latin Quarter streets in nearby Panaji.',
        estHours: '3 hrs',
      },
      {
        name: 'Palolem & Cabo de Rama (South Goa)',
        tag: 'Beach',
        description: 'Crescent palm-lined bay ideal for kayaking and dramatic cliffside sunsets.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Goan Fish Curry & Rice',
        description: 'Tangy coconut-kokum curry with fresh kingfish or pomfret and steamed rice.',
        priceRange: '₹280 - ₹550',
      },
      {
        name: 'Prawn Balchao & Poi',
        description: 'Fiery pickled prawn masala served with hollow local Goan wheat bread.',
        priceRange: '₹320 - ₹600',
      },
      {
        name: 'Bebinca & Serradura',
        description: 'Traditional multi-layered coconut pudding and Portuguese sawdust cream dessert.',
        priceRange: '₹140 - ₹280',
      },
    ],
    travelTips: [
      'Rent a licensed two-wheeler (carry original DL & wear helmets) or pre-book GoaMiles app cabs.',
      'Split your stay if time allows: North Goa for nightlife/cafes, South Goa for serene beaches.',
      'Carry cash/UPI for beach shacks and avoid swimming past red warning flags during rough tides.',
    ],
  },
  panaji: {
    name: 'Panaji',
    lat: 15.4909,
    lng: 73.8278,
    summary:
      'Goa’s riverside capital features pastel Portuguese villas in Fontainhas, Mandovi riverfront promenades, bakeries, and easy access to Old Goa.',
    bestTimeToExplore: 'November to March; Fontainhas walking tours are coolest between 8:30 AM and 10:30 AM.',
    placesToVisit: [
      {
        name: 'Fontainhas Latin Quarter',
        tag: 'Heritage Walk',
        description: 'Ochre, cobalt, and terracotta heritage homes, art galleries, and vintage bakeries.',
        estHours: '2 hrs',
      },
      {
        name: 'Our Lady of the Immaculate Conception',
        tag: 'Landmark',
        description: 'Iconic white hillside church with zigzag staircases above Panaji Square.',
        estHours: '1 hr',
      },
      {
        name: 'Miramar & Dona Paula Jetty',
        tag: 'Waterfront',
        description: 'Golden-sand estuary beach and scenic bay viewpoint where Mandovi meets the sea.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Ros Omelette & Poi',
        description: 'Fluffy omelette drenched in spiced chicken xacuti gravy served with crusty poi.',
        priceRange: '₹90 - ₹180',
      },
      {
        name: 'Goan Thali (Ritz Classic)',
        description: 'Abundant seafood platter with solkadhi, fried rava fish, clams, and kokum curry.',
        priceRange: '₹250 - ₹480',
      },
      {
        name: 'Pastel de Nata & Dodol',
        description: 'Portuguese custard tarts and caramelized coconut jaggery fudge from heritage bakeries.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Park near Campal or Patto and walk through Fontainhas quietly as it is a residential quarter.',
      'Combine morning Old Goa churches (15 min east) with lunch and an afternoon walk in Panaji.',
      'Carry sunscreen and check Mandovi ferry timings if crossing to Divar Island.',
    ],
  },
  gokarna: {
    name: 'Gokarna',
    lat: 14.5479,
    lng: 74.3188,
    summary:
      'A laid-back Karnataka coastal town mixing ancient temple traditions with cliffside beach treks linking Kudle, Om, Half Moon, and Paradise beaches.',
    bestTimeToExplore: 'October to March; hike the beach trail starting early morning around 7:30 AM.',
    placesToVisit: [
      {
        name: 'Om Beach & Kudle Beach Trail',
        tag: 'Beach Hike',
        description: 'Scenic coastal headland walk linking golden coves and clifftop cafes.',
        estHours: '3 hrs',
      },
      {
        name: 'Mahabaleshwar Temple',
        tag: 'Spiritual',
        description: '4th-century Dravidian granite shrine steps away from Main Beach.',
        estHours: '1 hr',
      },
      {
        name: 'Mirjan Fort & Yana Caves (Day Trip)',
        tag: 'Nature',
        description: 'Moss-covered laterite fort and dramatic black karst limestone rock spires.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Karwar-Style Fish Fry & Curry',
        description: 'Fresh mackerel or kingfish pan-fried in coastal masala with coconut rice.',
        priceRange: '₹220 - ₹450',
      },
      {
        name: 'Neer Dosa & Coconut Chutney',
        description: 'Delicate lacy rice crepes served hot for breakfast near temple street.',
        priceRange: '₹60 - ₹120',
      },
      {
        name: 'Banana Nutella Pancakes & Smoothies',
        description: 'Relaxed cliff-cafe staples overlooking Kudle and Om beach sunsets.',
        priceRange: '₹160 - ₹320',
      },
    ],
    travelTips: [
      'Wear gripping sandals or trail shoes for rocky paths between Om, Half Moon, and Paradise beaches.',
      'Take a local boat ride back to Om Beach if returning after dusk instead of hiking in the dark.',
      'Respect temple dress codes (traditional/modest attire) inside Mahabaleshwar Temple.',
    ],
  },
  karwar: {
    name: 'Karwar',
    lat: 14.8185,
    lng: 74.1416,
    summary:
      'A tranquil coastal town where the Kali River meets the Arabian Sea, known for uncrowded beaches, naval heritage, and mangrove islands.',
    bestTimeToExplore: 'October to March; visit Rabindranath Tagore Beach around sunset.',
    placesToVisit: [
      {
        name: 'Rabindranath Tagore Beach & Warship Museum',
        tag: 'Coast & Museum',
        description: 'Sweeping palm-fringed bay featuring the decommissioned INS Chapal missile boat.',
        estHours: '2 hrs',
      },
      {
        name: 'Devbagh Beach & Oyster Rock Lighthouse',
        tag: 'Island',
        description: 'Casuarina-shaded peninsula with boat trips for dolphin spotting and lighthouse views.',
        estHours: '3 hrs',
      },
      {
        name: 'Sadashivgad Hill Fort',
        tag: 'Viewpoint',
        description: 'River-mouth fort ruins offering dramatic views of the Kali Bridge and sea.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Karwari Bangda Curry',
        description: 'Mackerel simmered in roasted coconut, tamarind, and Tirphal peppercorn gravy.',
        priceRange: '₹180 - ₹360',
      },
      {
        name: 'Tisrya Sukka (Clam Masala)',
        description: 'Spiced coastal clams cooked with grated coconut and curry leaves.',
        priceRange: '₹220 - ₹400',
      },
      {
        name: 'Solkadhi & Surmai Rava Fry',
        description: 'Cooling kokum-coconut drink paired with semolina-crusted seer fish.',
        priceRange: '₹250 - ₹450',
      },
    ],
    travelTips: [
      'Karwar makes a calm base just 1 hour south of South Goa and 1 hour north of Gokarna.',
      'Check Warship Museum opening hours (typically 10 AM–1 PM & 4:30 PM–6 PM).',
      'Pre-arrange boat charters at Kodibag jetty for Devbagh or Kurumgad Island.',
    ],
  },
  manali: {
    name: 'Manali',
    lat: 32.2432,
    lng: 77.1892,
    summary:
      'A high-altitude Himalayan valley town surrounded by deodar forests, apple orchards, snow passes, and bohemian riverside cafes in Old Manali.',
    bestTimeToExplore: 'March to June for pleasant valleys; December to February for snow around Solang and Sissu.',
    placesToVisit: [
      {
        name: 'Hadimba Devi Temple & Cedar Forest',
        tag: 'Heritage',
        description: '16th-century pagoda-style wooden shrine nestled inside towering deodar woods.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Solang Valley & Atal Tunnel (to Sissu)',
        tag: 'Mountains',
        description: 'Alpine meadows, gondola views, and dramatic Lahaul valley vistas past the tunnel.',
        estHours: '4.5 hrs',
      },
      {
        name: 'Old Manali & Vashisht Hot Springs',
        tag: 'Village',
        description: 'Relaxed mountain cafes along the Manalsu river and natural sulfur spring baths.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Himachali Siddu',
        description: 'Steamed stuffed wheat bun served piping hot with clarified butter and walnut chutney.',
        priceRange: '₹100 - ₹200',
      },
      {
        name: 'Fresh River Trout',
        description: 'Pan-grilled Himalayan rainbow trout seasoned with herbs, garlic, and lemon butter.',
        priceRange: '₹400 - ₹750',
      },
      {
        name: 'Thukpa & Wood-Fired Pizza (Old Manali)',
        description: 'Hearty Tibetan noodle soup and mountain cafe comfort food.',
        priceRange: '₹220 - ₹450',
      },
    ],
    travelTips: [
      'Leave before 7:30 AM for Solang Valley and Atal Tunnel to avoid long highway bottlenecks.',
      'Check Rohtang Pass permit rules online in advance if traveling beyond Atal Tunnel.',
      'Pack thermal layers and waterproof shoes even in spring/autumn as evenings drop near freezing.',
    ],
  },
  shimla: {
    name: 'Shimla',
    lat: 31.1048,
    lng: 77.1734,
    summary:
      'A classic Himalayan hill station featuring pedestrian colonial promenades, pine-clad ridges, heritage toy-train tracks, and crisp mountain air.',
    bestTimeToExplore: 'March to June & December to January; stroll Mall Road & The Ridge around sunset.',
    placesToVisit: [
      {
        name: 'The Ridge & Christ Church',
        tag: 'Promenade',
        description: 'Open mountain-top esplanade with Neo-Gothic church spire and valley views.',
        estHours: '2 hrs',
      },
      {
        name: 'Jakhoo Temple & Hilltop Trail',
        tag: 'Viewpoint',
        description: 'Shimla’s highest peak accessible via ropeway or shaded cedar-forest walk.',
        estHours: '2 hrs',
      },
      {
        name: 'Viceregal Lodge (IIAS)',
        tag: 'Heritage',
        description: '1888 Scottish baronial estate with manicured lawns and guided history tours.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Chana Madra & Dham',
        description: 'Slow-cooked yogurt chickpea curry served as part of a traditional Himachali feast.',
        priceRange: '₹220 - ₹450',
      },
      {
        name: 'Babru & Chole',
        description: 'Black-gram stuffed fried bread paired with tangy tamarind chutney on Lakkar Bazaar.',
        priceRange: '₹60 - ₹130',
      },
      {
        name: 'Apple Crumble & Filter Coffee (Mall Road)',
        description: 'Warm orchard-apple pastries at heritage bakeries along Scandal Point.',
        priceRange: '₹150 - ₹320',
      },
    ],
    travelTips: [
      'Take the Kalka–Shimla UNESCO toy train (book Vistadome seats weeks ahead) for scenic valley views.',
      'Mall Road is pedestrian-only; use lifts from Cart Road parking to reach the Ridge effortlessly.',
      'Keep bags zipped near Jakhoo Temple where monkeys are bold around glasses and snacks.',
    ],
  },
  kasol: {
    name: 'Kasol',
    lat: 32.01,
    lng: 77.315,
    summary:
      'Set along the rushing Parvati River, Kasol is a backpacker favorite for pine-forest hikes to Chalal and Tosh, hot springs at Manikaran, and cozy cafes.',
    bestTimeToExplore: 'March to June & September to November; morning hikes along the Parvati River trail.',
    placesToVisit: [
      {
        name: 'Chalal Riverside Trail',
        tag: 'Nature Walk',
        description: 'Easy 30-minute suspension-bridge forest walk from Kasol to a quiet pine hamlet.',
        estHours: '2 hrs',
      },
      {
        name: 'Manikaran Sahib Gurudwara',
        tag: 'Spiritual',
        description: 'Renowned pilgrimage site with natural geothermal hot springs and community langar.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Tosh or Kheerganga Day Hike',
        tag: 'Trek',
        description: 'High Parvati valley village views of snow-capped peaks and waterfall trails.',
        estHours: '5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Shakshuka & Wood-Fired Pita',
        description: 'Spiced poached eggs in tomato-pepper sauce served with fresh warm pita.',
        priceRange: '₹220 - ₹400',
      },
      {
        name: 'Steaming Momos & Thukpa',
        description: 'Juicy Himalayan dumplings and ginger-garlic noodle broth.',
        priceRange: '₹120 - ₹240',
      },
      {
        name: 'Nutella Waffle & Ginger Lemon Honey Tea',
        description: 'Classic Parvati Valley cafe comfort after river hikes.',
        priceRange: '₹150 - ₹300',
      },
    ],
    travelTips: [
      'Carry enough cash—ATMs in Kasol and Tosh frequently run dry during long weekends.',
      'Start Kheerganga or Tosh hikes early with proper trekking shoes and a rain shell.',
      'Mobile data can be patchy deeper in the valley; download offline maps before arriving.',
    ],
  },
  leh: {
    name: 'Leh',
    lat: 34.1526,
    lng: 77.5771,
    summary:
      'Perched at 3,500 metres in Ladakh, Leh unveils stark trans-Himalayan passes, centuries-old cliffside monasteries, and turquoise alpine lakes.',
    bestTimeToExplore: 'May to September when high mountain passes (Khardung La, Chang La) are open.',
    placesToVisit: [
      {
        name: 'Shanti Stupa & Leh Palace',
        tag: 'Landmark',
        description: 'Hilltop white dome and nine-story royal palace with golden-hour Stok Kangri views.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Thiksey & Hemis Monasteries',
        tag: 'Monastery',
        description: 'Dramatic Tibetan Buddhist gompas perched on Indus Valley ridges.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Pangong Tso / Nubra Valley Excursion',
        tag: 'High Altitude',
        description: 'Color-shifting high-altitude lake and silver sand dunes across Khardung La.',
        estHours: 'Full day',
      },
    ],
    localFood: [
      {
        name: 'Skyu & Thukpa',
        description: 'Traditional Ladakhi thumb-pressed pasta stew with root vegetables.',
        priceRange: '₹180 - ₹350',
      },
      {
        name: 'Tigmo & Mokthuk',
        description: 'Fluffy steamed spiral buns served with rich vegetable or mutton momo soup.',
        priceRange: '₹160 - ₹320',
      },
      {
        name: 'Apricot Juice & Butter Tea',
        description: 'Sweet Ladakh orchard apricot nectar and warming salted yak-butter tea.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Rest and hydrate for a full 24–48 hours upon flying into Leh to acclimatize safely to 3,500 m.',
      'Arrange Inner Line Permits online/via local agents before visiting Pangong, Nubra, or Hanle.',
      'Postpaid SIM cards (BSNL/Airtel/Jio) work in Ladakh; prepaid SIMs from outside states do not roam.',
    ],
  },
  srinagar: {
    name: 'Srinagar',
    lat: 34.0837,
    lng: 74.7973,
    summary:
      'Kashmir’s summer capital is famous for cedar houseboats on Dal Lake, terraced Mughal gardens, walnut-wood crafts, and fragrant Kahwa.',
    bestTimeToExplore: 'April to October (April for Tulip Garden, May–June for lush gardens, October for Chinar autumn colors).',
    placesToVisit: [
      {
        name: 'Dal Lake Shikara Ride & Floating Market',
        tag: 'Lake',
        description: 'Glide past lotus gardens, cedar houseboats, and dawn vegetable boats.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Nishat Bagh & Shalimar Bagh',
        tag: 'Gardens',
        description: '17th-century terraced Mughal gardens framed by Zabarwan mountains and fountains.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Pari Mahal & Hazratbal',
        tag: 'Viewpoint',
        description: 'Seven-terraced hillside monument overlooking all of Dal Lake.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kashmiri Wazwan (Rogan Josh & Gushtaba)',
        description: 'Aromatic saffron-spiced lamb dishes slow-cooked with local Kashmiri chilies.',
        priceRange: '₹450 - ₹900',
      },
      {
        name: 'Nadru Yakhni & Haak',
        description: 'Crisp lotus stem simmered in yogurt-fennel gravy with steamed rice.',
        priceRange: '₹280 - ₹500',
      },
      {
        name: 'Kashmiri Kahwa & Sheermal',
        description: 'Saffron-almond green tea served with lightly sweetened saffron flatbread.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Agree on official J&K Tourism shikara rates before boarding along Boulevard Road.',
      'Carry a postpaid SIM card as out-of-state prepaid mobile connections do not function in J&K.',
      'Book houseboats with verified heating if visiting in early spring or late autumn.',
    ],
  },
  rishikesh: {
    name: 'Rishikesh',
    lat: 30.0869,
    lng: 78.2676,
    summary:
      'The Yoga Capital of the World straddles emerald Ganga rapids in the Himalayan foothills, blending riverside evening aarti, cafes, and river rafting.',
    bestTimeToExplore: 'September to November & February to May; Ganga Aarti at Triveni Ghat or Parmarth Niketan at dusk.',
    placesToVisit: [
      {
        name: 'Parmarth Niketan & Ram Jhula',
        tag: 'Spiritual',
        description: 'Iconic riverfront ghats hosting serene sunset Ganga Aarti with lamps and chants.',
        estHours: '2 hrs',
      },
      {
        name: 'Beatles Ashram (Chaurasi Kutia)',
        tag: 'Culture',
        description: 'Jungle-fringed meditation domes decorated with vibrant murals inside Rajaji reserve.',
        estHours: '2 hrs',
      },
      {
        name: 'Shivpuri Ganga Rafting & Neer Garh Waterfall',
        tag: 'Adventure',
        description: 'Class II–III white-water rafting stretches followed by a refreshing forest waterfall.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Aloo Puri & Chole (Chotiwala)',
        description: 'Classic North Indian vegetarian breakfast near Ram Jhula ghats.',
        priceRange: '₹90 - ₹180',
      },
      {
        name: 'Smoothie Bowls & Avocado Toast (Tapovan)',
        description: 'Wholesome riverside cafe fare overlooking the Ganga.',
        priceRange: '₹220 - ₹420',
      },
      {
        name: 'Garhwali Thali',
        description: 'Wholesome mountain meal featuring kafuli spinach curry, bhang chutney, and mandua roti.',
        priceRange: '₹200 - ₹380',
      },
    ],
    travelTips: [
      'Rishikesh is strictly vegetarian and alcohol-free; respect ashram zones and quiet hours.',
      'Check bridge status (Lakshman Jhula / Janaki Setu) and use Tapovan ferries or Janaki Setu on foot.',
      'Choose certified outfitters in Shivpuri/Tapovan for river rafting and check monsoon closures.',
    ],
  },
  haridwar: {
    name: 'Haridwar',
    lat: 29.9457,
    lng: 78.1642,
    summary:
      'One of India’s seven holiest cities where the sacred Ganga enters the plains, renowned for the glowing evening aarti at Har Ki Pauri.',
    bestTimeToExplore: 'October to April; arrive at Har Ki Pauri by 5:15 PM to find good seats for evening aarti.',
    placesToVisit: [
      {
        name: 'Har Ki Pauri Ghat',
        tag: 'Spiritual',
        description: 'Sacred riverside steps illuminated by hundreds of floating marigold leaf diyas at dusk.',
        estHours: '2 hrs',
      },
      {
        name: 'Mansa Devi & Chandi Devi Ropeways',
        tag: 'Hilltop Temples',
        description: 'Twin Shivalik hill shrines linked by cable cars overlooking the Ganga.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Bara Bazaar & Shantikunj',
        tag: 'Culture',
        description: 'Traditional market lanes lined with rudraksha shops, brassware, and sweet makers.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Aloo Poori & Kachori (Mohan Ji)',
        description: 'Piping hot crisp pooris with spiced potato curry served in leaf bowls near the ghat.',
        priceRange: '₹60 - ₹130',
      },
      {
        name: 'Kesar Milk & Rabri',
        description: 'Slow-simmered saffron milk topped with pistachios served in clay kulhads.',
        priceRange: '₹70 - ₹140',
      },
      {
        name: 'Chole Tikki & Kanji Vada',
        description: 'Crisp potato patties and tangy fermented mustard lentil snacks in Moti Bazaar.',
        priceRange: '₹60 - ₹120',
      },
    ],
    travelTips: [
      'Secure footwear at official shoe stands before stepping onto Har Ki Pauri.',
      'Hold onto chains if taking a dip at the ghats—Ganga currents are swift.',
      'Combine Haridwar with Rishikesh just 45 minutes upriver.',
    ],
  },
  mussoorie: {
    name: 'Mussoorie',
    lat: 30.4598,
    lng: 78.0644,
    summary:
      'The Queen of the Hills overlooks the Doon Valley and Garhwal snow peaks, offering misty walking paths, vintage bakeries, and quiet Landour.',
    bestTimeToExplore: 'March to June & September to December; early morning walks on Camel’s Back Road.',
    placesToVisit: [
      {
        name: 'Landour & Lal Tibba Scenic Point',
        tag: 'Hill Walk',
        description: 'Pine-scented British-era enclave with iconic bakeries and Himalayan viewpoints.',
        estHours: '3 hrs',
      },
      {
        name: 'Camel’s Back Road & Gun Hill',
        tag: 'Viewpoint',
        description: 'Peaceful 3 km ridge loop and cable car ride for sunset over the Doon Valley.',
        estHours: '2 hrs',
      },
      {
        name: 'George Everest House & Cloud’s End',
        tag: 'Nature',
        description: 'Historic colonial estate surrounded by deodar forests and wide valley panoramas.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bun Omelette & Cinnamon Rolls (Landour)',
        description: 'Famous Char Dukaan and Landour Bakehouse breakfast classics.',
        priceRange: '₹150 - ₹320',
      },
      {
        name: 'Tibetan Momos & Tingmo (Mall Road)',
        description: 'Steamed dumplings with fiery red chili garlic dip.',
        priceRange: '₹120 - ₹240',
      },
      {
        name: 'Hot Chocolate & Apple Pie',
        description: 'Warm mountain-cafe desserts along Library Chowk.',
        priceRange: '₹200 - ₹380',
      },
    ],
    travelTips: [
      'Walk or take shuttle taxis up to Landour’s Char Dukaan as weekend parking is very limited.',
      'Leave Dehradun early morning to avoid weekend traffic bottlenecks on Mall Road.',
      'Pack light rainwear during late summer and crisp woolens from October onward.',
    ],
  },
  nainital: {
    name: 'Nainital',
    lat: 29.3919,
    lng: 79.4542,
    summary:
      'A charming Kumaon lake town nestled inside an emerald bowl of oak and pine hills, centered around pear-shaped Naini Lake.',
    bestTimeToExplore: 'March to June & October to December; paddle boating on Naini Lake in late afternoon.',
    placesToVisit: [
      {
        name: 'Naini Lake & Naina Devi Temple',
        tag: 'Lakefront',
        description: 'Rowboat cruises across emerald waters beside the revered lakeside shrine.',
        estHours: '2 hrs',
      },
      {
        name: 'Snow View Point & Tiffin Top',
        tag: 'Viewpoint',
        description: 'Aerial ropeway and forest hike offering clear morning views of Nanda Devi.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Bhimtal & Sattal Lakes',
        tag: 'Nature',
        description: 'Quieter cluster of freshwater Kumaon lakes surrounded by bird-rich forests.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bal Mithai & Singori',
        description: 'Roasted khoya fudge coated in white sugar pearls and cone-wrapped spiced sweets.',
        priceRange: '₹120 - ₹260',
      },
      {
        name: 'Bhatt ki Churkani & Aloo Ke Gutke',
        description: 'Authentic Kumaoni black-soybean curry and spiced hill potatoes.',
        priceRange: '₹180 - ₹340',
      },
      {
        name: 'Bun Tikki & Momos (Bhotia Market)',
        description: 'Hot griddle-fried potato patties in toasted buns along Tibetan Market.',
        priceRange: '₹70 - ₹150',
      },
    ],
    travelTips: [
      'Mall Road is restricted to vehicles during evening stroll hours (typically 6–9 PM in season).',
      'Consider staying near Bhimtal or Pangot if you want peaceful views away from Mall Road crowds.',
      'Visit Snow View early in the morning before valley mist covers the distant peaks.',
    ],
  },
  patna: {
    name: 'Patna',
    lat: 25.5941,
    lng: 85.1376,
    summary:
      'One of the world’s oldest continuously inhabited cities along the Ganga, preserving ancient Mauryan history, Sikh heritage, and Bihari cuisine.',
    bestTimeToExplore: 'October to March; visit Bihar Museum by midday and Ganga Path at sunset.',
    placesToVisit: [
      {
        name: 'Bihar Museum',
        tag: 'Museum',
        description: 'World-class contemporary museum showcasing Didarganj Yakshi and Mauryan artifacts.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Takht Sri Patna Sahib',
        tag: 'Heritage',
        description: 'Sacred white-marble Gurudwara marking the birthplace of Guru Gobind Singh Ji.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Golghar & Sabhyata Dwar (Ganga Path)',
        tag: 'Landmark',
        description: '18th-century beehive granary and riverside promenade overlooking the Ganga.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Litti Chokha',
        description: 'Charcoal-roasted sattu-stuffed wheat balls dipped in ghee with roasted brinjal mash.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Champaran Mutton / Paneer Handi',
        description: 'Slow-cooked clay-pot curry sealed with dough and whole garlic bulbs.',
        priceRange: '₹280 - ₹550',
      },
      {
        name: 'Khaja & Tilkut',
        description: 'Flaky layered crisp sweet pastry and toasted sesame-jaggery brittle.',
        priceRange: '₹100 - ₹240',
      },
    ],
    travelTips: [
      'Check Bihar Museum’s closed day (Mondays) before scheduling your visit.',
      'Evening drives along Marine Drive (JP Ganga Path) offer breezy views of the river.',
      'Use Patna as a rail/air gateway for day trips to Nalanda, Rajgir, and Bodh Gaya.',
    ],
  },
  'bodh gaya': {
    name: 'Bodh Gaya',
    lat: 24.6961,
    lng: 84.987,
    summary:
      'The most sacred pilgrimage site in Buddhism, where Gautama Buddha attained enlightenment beneath the Bodhi Tree amidst serene international monasteries.',
    bestTimeToExplore: 'November to February; early morning (5:30–8:00 AM) inside the Mahabodhi Temple complex.',
    placesToVisit: [
      {
        name: 'Mahabodhi Temple & Bodhi Tree',
        tag: 'UNESCO Heritage',
        description: '55-metre ancient brick temple surrounding the sacred descendant Bodhi Tree.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Great Buddha Statue',
        tag: 'Landmark',
        description: '25-metre sandstone-and-granite meditative Buddha flanked by disciple statues.',
        estHours: '1 hr',
      },
      {
        name: 'International Monasteries Circuit',
        tag: 'Culture',
        description: 'Distinctive Thai, Japanese, Bhutanese, and Tibetan temples in peaceful gardens.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Tibetan Thukpa & Butter Tea',
        description: 'Comforting noodle soup and steamed momos at monastery-row cafes.',
        priceRange: '₹120 - ₹250',
      },
      {
        name: 'Litti Chokha & Sattu Paratha',
        description: 'Authentic roasted gram-flour flatbreads with spiced mashed vegetables.',
        priceRange: '₹80 - ₹160',
      },
      {
        name: 'Khaja & Anarsa',
        description: 'Traditional Magadh-region rice-flour and sesame sweets.',
        priceRange: '₹90 - ₹180',
      },
    ],
    travelTips: [
      'Cameras, bags, and phones must sometimes be deposited at the Mahabodhi Temple locker counter.',
      'Dress modestly and maintain silence in meditation zones around the Bodhi Tree.',
      'Hire an e-rickshaw for a half-day loop covering the international monasteries and Sujata Stupa.',
    ],
  },
  kolkata: {
    name: 'Kolkata',
    lat: 22.5726,
    lng: 88.3639,
    summary:
      'India’s cultural capital pairs grand colonial marble architecture, yellow taxis, and literary coffeehouses with unmatched Bengali sweets and street rolls.',
    bestTimeToExplore: 'October to March (Durga Puja in Oct is extraordinary); morning walks in North Kolkata.',
    placesToVisit: [
      {
        name: 'Victoria Memorial & Maidan',
        tag: 'Landmark',
        description: 'White Makrana marble dome museum set amidst sprawling emerald lawns.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Howrah Bridge & Prinsep Ghat',
        tag: 'Riverfront',
        description: 'Iconic cantilever steel bridge and Palladian Hooghly riverside pavilion at sunset.',
        estHours: '2 hrs',
      },
      {
        name: 'College Street & Indian Coffee House',
        tag: 'Heritage',
        description: 'World’s largest secondhand book market and storied intellectuals’ cafe.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kathi Roll (Park Street)',
        description: 'Flaky paratha wrapped around spiced egg, paneer, or charcoal-grilled fillings.',
        priceRange: '₹90 - ₹200',
      },
      {
        name: 'Kosha Mangsho & Luchi',
        description: 'Slow-braised dark Bengali spiced curry paired with golden puffed luchis.',
        priceRange: '₹320 - ₹600',
      },
      {
        name: 'Mishti Doi & Nolen Gur Rosogolla',
        description: 'Caramelized earthen-pot yogurt and date-palm jaggery syrupy cottage-cheese dumplings.',
        priceRange: '₹60 - ₹150',
      },
    ],
    travelTips: [
      'Ride the Kolkata Metro (Blue & Green lines) to zip quickly across North, Central, and Howrah.',
      'Take a wooden boat ride at Prinsep Ghat right before sunset for views of Vidyasagar Setu.',
      'Visit Mallick Ghat flower market near Howrah Bridge before 8:00 AM for vibrant scenes.',
    ],
  },
  darjeeling: {
    name: 'Darjeeling',
    lat: 27.041,
    lng: 88.2663,
    summary:
      'Perched on a misty Eastern Himalayan ridge, Darjeeling is celebrated for emerald tea estates, heritage toy trains, and Kanchenjunga dawn views.',
    bestTimeToExplore: 'March to May & October to December; Tiger Hill sunrise requires a 4:00 AM start.',
    placesToVisit: [
      {
        name: 'Tiger Hill & Batasia Loop',
        tag: 'Sunrise',
        description: 'First-light panorama of Mount Kanchenjunga and the spiral toy-train war memorial.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Darjeeling Himalayan Railway & Chowrasta',
        tag: 'Heritage',
        description: 'UNESCO narrow-gauge steam joyride followed by Mall Road bookshops and tea lounges.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Happy Valley Tea Estate & HMI Zoo',
        tag: 'Tea & Wildlife',
        description: 'Tour aromatic first-flush tea processing and see red pandas and snow leopards.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Darjeeling First-Flush Tea & Bakery Buns',
        description: 'Delicate floral muscatel tea with warm cheese croissants at heritage Glenary’s.',
        priceRange: '₹180 - ₹400',
      },
      {
        name: 'Steamed Pork/Veg Momos & Thukpa',
        description: 'Juicy Himalayan dumplings served with spicy tomato-chilli achar.',
        priceRange: '₹100 - ₹220',
      },
      {
        name: 'Aloo Dum & Sel Roti',
        description: 'Spiced street potatoes and ring-shaped sweet Nepali rice bread.',
        priceRange: '₹60 - ₹140',
      },
    ],
    travelTips: [
      'Book Darjeeling Joy Ride train tickets on IRCTC weeks ahead during peak spring/autumn months.',
      'Pack warm fleece and windproof layers—dawn at Tiger Hill can feel near 0°C.',
      'Shop for single-estate Darjeeling tea directly at verified tea boutiques near Chowrasta.',
    ],
  },
  gangtok: {
    name: 'Gangtok',
    lat: 27.3314,
    lng: 88.6138,
    summary:
      'Sikkim’s spotless hilltop capital combines pedestrian MG Marg promenades, Tibetan monasteries, cable cars, and excursions to glacial Tsomgo Lake.',
    bestTimeToExplore: 'March to May & October to December; clear Kanchenjunga skies appear best before 9:00 AM.',
    placesToVisit: [
      {
        name: 'MG Marg & Ropeway',
        tag: 'Promenade',
        description: 'Litter-free pedestrian boulevard lined with cafes, bakeries, and valley cable car views.',
        estHours: '2 hrs',
      },
      {
        name: 'Rumtek Monastery & Namgyal Institute',
        tag: 'Culture',
        description: 'Grand Tibetan Buddhist seat of the Karmapa and museum of rare thankas.',
        estHours: '3 hrs',
      },
      {
        name: 'Tsomgo Lake & Nathula Pass',
        tag: 'Alpine Excursion',
        description: 'High-altitude glacial lake at 3,753 m surrounded by snow-dusted peaks.',
        estHours: '5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Phagshapa & Momos',
        description: 'Sikkimese stewed dishes or steamed dumplings paired with fiery Dalle Khursani chili paste.',
        priceRange: '₹140 - ₹320',
      },
      {
        name: 'Thukpa & Gyathuk',
        description: 'Hand-pulled Himalayan noodle soup loaded with greens and herbs.',
        priceRange: '₹140 - ₹260',
      },
      {
        name: 'Sael Roti & Gundruk Soup',
        description: 'Traditional crisp rice rings with tangy fermented leafy greens broth.',
        priceRange: '₹100 - ₹220',
      },
    ],
    travelTips: [
      'Protected Area Permits (PAP) are required for Tsomgo Lake, Nathula, and North Sikkim—carry 2 passport photos & ID.',
      'Smoking and littering in public carry strict fines in Gangtok.',
      'Book shared or private Sikkim-registered cabs through official taxi stands for mountain trips.',
    ],
  },
  shillong: {
    name: 'Shillong',
    lat: 25.5788,
    lng: 91.8933,
    summary:
      'The Scotland of the East charms travelers with rolling Khasi pine hills, roaring waterfalls, live indie music cafes, and nearby Cherrapunji canyons.',
    bestTimeToExplore: 'October to May for clear skies; June to September for thundering waterfalls.',
    placesToVisit: [
      {
        name: 'Laitlum Canyons & Ward’s Lake',
        tag: 'Viewpoint',
        description: 'Dramatic cloud-swept gorge ridges paired with tranquil colonial lakeside gardens.',
        estHours: '3 hrs',
      },
      {
        name: 'Elephant Falls & Shillong Peak',
        tag: 'Waterfalls',
        description: 'Three-tiered forest cascade and highest vantage point over the city.',
        estHours: '2 hrs',
      },
      {
        name: 'Don Bosco Museum & Police Bazar',
        tag: 'Culture',
        description: 'Seven-story skywalk museum celebrating Northeast India’s diverse tribes and crafts.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Jadoh & Dohneiiong',
        description: 'Fragrant Khasi red rice cooked with turmeric, ginger, and rich black-sesame curries.',
        priceRange: '₹180 - ₹360',
      },
      {
        name: 'Tungrymbai & Bamboo Shoot Stir-Fry',
        description: 'Traditional fermented soybean delicacy with local greens and smoked spices.',
        priceRange: '₹160 - ₹300',
      },
      {
        name: 'Café Shillong Coffee & Red Rice Cake',
        description: 'Locally roasted Meghalaya coffee paired with artisanal bakes.',
        priceRange: '₹160 - ₹340',
      },
    ],
    travelTips: [
      'Shillong gets dark early (around 4:45–5:30 PM); start day trips to Laitlum or Sohra by 7:30 AM.',
      'Carry a compact rain jacket year-round as Khasi Hills weather shifts rapidly.',
      'Most shops close earlier than metro cities—plan dinner by 8:30–9:00 PM.',
    ],
  },
  guwahati: {
    name: 'Guwahati',
    lat: 26.1445,
    lng: 91.7362,
    summary:
      'The gateway to Northeast India sits along the mighty Brahmaputra River, uniting ancient hilltop shrines, river islands, and Assamese cuisine.',
    bestTimeToExplore: 'October to April; sunset Brahmaputra river cruises or ropeway rides across to Umananda.',
    placesToVisit: [
      {
        name: 'Kamakhya Temple (Nilachal Hill)',
        tag: 'Spiritual',
        description: 'Ancient Shakti Peetha complex offering sweeping views of the Brahmaputra valley.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Umananda Island & River Ropeway',
        tag: 'River Island',
        description: 'World’s smallest inhabited river island accessible via scenic cable car or ferry.',
        estHours: '2 hrs',
      },
      {
        name: 'Srimanta Sankardeva Kalakshetra',
        tag: 'Culture',
        description: 'Cultural complex showcasing Assamese Sattriya traditions, masks, and textiles.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Assamese Thali (Masor Tenga & Khar)',
        description: 'Tangy elephant-apple fish curry, alkaline papaya khar, and sticky Joha rice.',
        priceRange: '₹260 - ₹520',
      },
      {
        name: 'Duck Curry with Ash Gourd & Black Sesame',
        description: 'Festive slow-cooked Assamese specialty richly spiced with whole herbs.',
        priceRange: '₹350 - ₹650',
      },
      {
        name: 'Pitha & Assam Orthodox Tea',
        description: 'Roasted rice-flour cakes stuffed with black sesame and jaggery.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Arrive at Kamakhya Temple by 6:00 AM or book VIP darshan passes online to save hours in queues.',
      'Guwahati is the ideal transport hub for Kaziranga (4.5 hrs) and Shillong (2.5–3 hrs).',
      'Catch a Brahmaputra sunset ferry from Fancy Bazar or Kachari Ghat.',
    ],
  },
  mysuru: {
    name: 'Mysuru',
    lat: 12.2958,
    lng: 76.6394,
    summary:
      'The City of Palaces exudes royal heritage, sandalwood-scented markets, yoga studios, and the illuminated grandeur of Mysore Palace.',
    bestTimeToExplore: 'October to March (Dasara in Oct is iconic); Sunday 7–8 PM for palace illumination.',
    placesToVisit: [
      {
        name: 'Mysore Palace (Amba Vilas)',
        tag: 'Palace',
        description: 'Opulent Indo-Saracenic royal residence lit by nearly 100,000 bulbs on Sunday nights.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Chamundi Hill & Nandi Statue',
        tag: 'Viewpoint',
        description: 'Hilltop temple and monolithic stone bull overlooking the entire city.',
        estHours: '2 hrs',
      },
      {
        name: 'Devaraja Market & Brindavan Gardens',
        tag: 'Market & Garden',
        description: '130-year-old spice, silk, and kumkum market followed by musical evening fountains.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mysore Pak (Guru Sweet Mart)',
        description: 'Melt-in-mouth gram-flour, sugar, and pure ghee fudge invented in Mysore kitchens.',
        priceRange: '₹120 - ₹280',
      },
      {
        name: 'Mysore Masala Dosa',
        description: 'Crisp crepe smeared inside with fiery red garlic chutney and potato palya.',
        priceRange: '₹80 - ₹150',
      },
      {
        name: 'Maddur Vada & Filter Coffee',
        description: 'Crunchy onion-curry-leaf semolina disc served piping hot with strong coffee.',
        priceRange: '₹50 - ₹110',
      },
    ],
    travelTips: [
      'Schedule Mysore Palace for Sunday or public holidays if you want to see the full 7:00 PM lighting.',
      'Buy authentic sandalwood oil and Mysore silk sarees only from government-certified KSDL/KSIC outlets.',
      'Rent bicycles or use the Trin Trin bike-share network around heritage boulevards.',
    ],
  },
  coorg: {
    name: 'Coorg',
    lat: 12.4244,
    lng: 75.7382,
    summary:
      'Misty coffee and cardamom estates blanket Kodagu’s Western Ghats hills, offering waterfall hikes, golden Tibetan temples, and bold Kodava cuisine.',
    bestTimeToExplore: 'October to May for coffee-estate walks; June to September for misty monsoon hills.',
    placesToVisit: [
      {
        name: 'Abbey Falls & Raja’s Seat',
        tag: 'Nature',
        description: 'Roaring coffee-estate waterfall and sunset garden overlooking layered valleys.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Namdroling Monastery (Golden Temple)',
        tag: 'Culture',
        description: 'Resplendent Tibetan settlement in Bylakuppe housing towering golden Buddha statues.',
        estHours: '2 hrs',
      },
      {
        name: 'Dubare Elephant Camp & Coffee Estate Tour',
        tag: 'Experience',
        description: 'Kaveri riverside sanctuary and guided bean-to-cup spice plantation walks.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Pandi Curry & Akki Roti',
        description: 'Rich dark-tamarind Kodava specialty served with soft rice-flour flatbreads.',
        priceRange: '₹260 - ₹520',
      },
      {
        name: 'Kadambuttu & Bamboo Shoot Curry',
        description: 'Steamed rice dumplings paired with earthy spiced wild bamboo shoots.',
        priceRange: '₹200 - ₹400',
      },
      {
        name: 'Single-Estate Coorg Filter Coffee & Homemade Chocolates',
        description: 'Shade-grown Arabica roast and cardamom-spiced artisan truffles.',
        priceRange: '₹90 - ₹250',
      },
    ],
    travelTips: [
      'Book homestays inside working coffee plantations around Madikeri, Pollibetta, or Virajpet.',
      'Carry leech socks and rain gear if trekking Tadiandamol during monsoon months.',
      'Roads are winding and poorly lit at night—wrap up inter-sight drives before 7:00 PM.',
    ],
  },
  ooty: {
    name: 'Ooty',
    lat: 11.4102,
    lng: 76.695,
    summary:
      'Set high in the Nilgiri Blue Mountains, Ooty blends manicured botanical gardens, eucalyptus-scented tea slopes, and the historic Nilgiri Mountain Railway.',
    bestTimeToExplore: 'March to June & September to November; ride the morning toy train to Coonoor.',
    placesToVisit: [
      {
        name: 'Government Botanical Garden & Ooty Lake',
        tag: 'Gardens',
        description: '55-acre tiered Victorian garden with fossilized tree trunks and pedal boating.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Doddabetta Peak & Tea Factory',
        tag: 'Viewpoint',
        description: 'Highest summit of the Nilgiris at 2,637 m followed by aromatic orthodox tea tasting.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Nilgiri Mountain Railway to Coonoor',
        tag: 'UNESCO Train',
        description: 'Scenic rack-and-pinion rail ride winding through tunnels, tea estates, and bridges.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Homemade Nilgiri Chocolates & Varkey',
        description: 'Crisp flaky tea-time biscuits and nutty fudge from Charing Cross bakeries.',
        priceRange: '₹120 - ₹280',
      },
      {
        name: 'Nilgiri Masala Tea & Fresh Carrot Halwa',
        description: 'Brisk high-grown mountain tea paired with warm winter sweets.',
        priceRange: '₹60 - ₹140',
      },
      {
        name: 'Kothu Parotta & Chettinad Meals',
        description: 'Flaky shredded parotta griddled with spices and rich pepper gravies.',
        priceRange: '₹150 - ₹320',
      },
    ],
    travelTips: [
      'Expect weekend e-pass rules or heavy ghat traffic during April–May summer holidays—start early.',
      'Reserve Nilgiri Mountain Railway tickets from Mettupalayam or Ooty–Coonoor well in advance.',
      'Temperatures dip below 10°C at night in winter; pack a warm sweater.',
    ],
  },
  wayanad: {
    name: 'Wayanad',
    lat: 11.6854,
    lng: 76.132,
    summary:
      'A lush northern Kerala highland district packed with prehistoric cave carvings, heart-shaped crater lakes, bamboo forests, and wildlife sanctuaries.',
    bestTimeToExplore: 'October to May for trekking Chembra and Edakkal; July to September for misty waterfalls.',
    placesToVisit: [
      {
        name: 'Edakkal Caves',
        tag: 'Prehistoric',
        description: 'Natural rock shelter featuring 6,000-year-old Neolithic petroglyphs high on Ambukuthi Hill.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Banasura Sagar Dam & Pookode Lake',
        tag: 'Nature',
        description: 'India’s largest earthen dam surrounded by mist-wrapped islands and forest trails.',
        estHours: '3 hrs',
      },
      {
        name: 'Chembra Peak Trail / Soochipara Falls',
        tag: 'Trek',
        description: 'Emerald tea-slope trek to a heart-shaped lake or three-tiered forest waterfall.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Malabar Parotta & Nadan Beef/Vegetable Stew',
        description: 'Flaky layered flatbreads paired with fragrant pepper-coconut curry.',
        priceRange: '₹160 - ₹350',
      },
      {
        name: 'Puttu & Kadala Curry (Bamboo Rice)',
        description: 'Steamed Wayanad bamboo-rice cylinders with spiced black chickpea gravy.',
        priceRange: '₹90 - ₹180',
      },
      {
        name: 'Nannari Sharbat & Spiced Banana Chips',
        description: 'Cooling sarsaparilla root cooler and crisp coconut-oil plantain chips.',
        priceRange: '₹60 - ₹140',
      },
    ],
    travelTips: [
      'Edakkal Caves closes on Mondays and restricts daily visitors—arrive before 9:30 AM.',
      'No plastic bottles are allowed at Soochipara or Chembra entry checkpoints; carry steel flasks.',
      'Book Muthanga or Tholpetty morning jeep safaris early at the forest counter.',
    ],
  },
  munnar: {
    name: 'Munnar',
    lat: 10.0889,
    lng: 77.0595,
    summary:
      'Endless undulating carpets of emerald tea plantations, cloud-kissed valleys, and endangered Nilgiri tahr habitats define Kerala’s premier hill station.',
    bestTimeToExplore: 'September to May; visit Eravikulam National Park at 7:30 AM before mist rolls in.',
    placesToVisit: [
      {
        name: 'Eravikulam National Park (Rajamalai)',
        tag: 'Wildlife',
        description: 'Rolling shola grasslands sheltering the rare Nilgiri tahr and sweeping valley views.',
        estHours: '3 hrs',
      },
      {
        name: 'Kolukkumalai Tea Estate Sunrise',
        tag: 'Tea & Sunrise',
        description: 'World’s highest organic tea plantation reached via thrilling 4x4 ridge trails.',
        estHours: '4 hrs',
      },
      {
        name: 'Mattupetty Dam & Tata Tea Museum',
        tag: 'Sightseeing',
        description: 'Mirror-still mountain reservoir and heritage tea-processing exhibits.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Appam & Vegetable/Chicken Stew',
        description: 'Lacy fermented rice hoppers soaked in mild coconut-milk cardamom stew.',
        priceRange: '₹120 - ₹260',
      },
      {
        name: 'Puttu & Spicy Egg Roast',
        description: 'Steamed rice-coconut cakes paired with caramelized onion-tomato masala.',
        priceRange: '₹100 - ₹220',
      },
      {
        name: 'Cardamom Black Tea & Fresh Strawberries',
        description: 'Fragrant estate brews and locally grown hill berries along Top Station road.',
        priceRange: '₹60 - ₹160',
      },
    ],
    travelTips: [
      'Book Eravikulam National Park tickets online ahead of weekends (closed Feb–Mar calving season).',
      'Hire local 4x4 jeeps from Suryanelli for the bumpy Kolukkumalai sunrise track.',
      'Carry motion-sickness tablets for the hairpin bends climbing up from Kochi.',
    ],
  },
  alleppey: {
    name: 'Alleppey',
    lat: 9.4981,
    lng: 76.3388,
    summary:
      'Known as the Venice of the East, Alleppey glides through palm-fringed backwater canals, emerald paddy fields below sea level, and tranquil houseboats.',
    bestTimeToExplore: 'November to February; early-morning canoe rides (6:30 AM) reveal narrow village canals.',
    placesToVisit: [
      {
        name: 'Vembanad Backwaters Houseboat / Shikara',
        tag: 'Backwaters',
        description: 'Slow-paced cruise through Kuttanad canals watching toddy tappers and village life.',
        estHours: '4 hrs',
      },
      {
        name: 'Marari Beach',
        tag: 'Beach',
        description: 'Serene coconut-lined fisherman coast 25 minutes north of Alleppey town.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Alappuzha Lighthouse & Mullakkal Street',
        tag: 'Landmark',
        description: '1862 red-and-white coastal beacon with panoramic sea views.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Karimeen Pollichathu',
        description: 'Pearl-spot fish marinated in shallots and spices, slow-roasted in banana leaf.',
        priceRange: '₹350 - ₹650',
      },
      {
        name: 'Kerala Sadya (Banana Leaf Meal)',
        description: 'Traditional vegetarian feast with sambar, avial, thoran, papadam, and payasam.',
        priceRange: '₹180 - ₹350',
      },
      {
        name: 'Kappa & Meen Curry',
        description: 'Steamed tapioca mashed with turmeric served alongside fiery tamarind fish curry.',
        priceRange: '₹200 - ₹400',
      },
    ],
    travelTips: [
      'A 3–4 hour morning shikara or kayak tour accesses tiny village canals that large houseboats cannot enter.',
      'Inspect houseboat AC hours and cleanliness ratings (DTPC-approved) before booking overnight stays.',
      'Carry mosquito repellent for dusk along calm backwater channels.',
    ],
  },
  varkala: {
    name: 'Varkala',
    lat: 8.7379,
    lng: 76.7163,
    summary:
      'India’s only dramatic red-laterite cliff town overlooking the Arabian Sea blends sunset cafes, surf schools, black-sand coves, and coastal temples.',
    bestTimeToExplore: 'November to March; walk the North Cliff promenade from 4:30 PM through sunset.',
    placesToVisit: [
      {
        name: 'Varkala North Cliff & Papanasam Beach',
        tag: 'Cliff & Beach',
        description: '15-metre red sedimentary cliffs lined with breezy cafes above golden sands.',
        estHours: '3 hrs',
      },
      {
        name: 'Kappil Beach & Backwaters',
        tag: 'Scenic Drive',
        description: 'Narrow strip of sand separating serene Edava Lake from crashing Arabian Sea waves.',
        estHours: '2 hrs',
      },
      {
        name: 'Jatayu Earth’s Center (Day Trip)',
        tag: 'Landmark',
        description: 'Colossal hilltop bird sculpture accessed by cable car 45 minutes inland.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Grilled Catch of the Day (Cliff Cafes)',
        description: 'Fresh red snapper or king prawns brushed with garlic-butter and Kerala pepper.',
        priceRange: '₹400 - ₹800',
      },
      {
        name: 'Puttu, Kadala & Pazham Pori',
        description: 'Classic Kerala breakfast and crisp caramelized banana fritters.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Fresh Tender Coconut & Passionfruit Mocktails',
        description: 'Cliffside sunset refreshers overlooking surfers below.',
        priceRange: '₹120 - ₹250',
      },
    ],
    travelTips: [
      'Book a morning beginner surf lesson on North Cliff or Edava Beach when swells are gentler.',
      'Stay along North Cliff for walkable cafes, or South Cliff for quieter boutique stays.',
      'Carry a flashlight when walking cliff paths late at night.',
    ],
  },
  chennai: {
    name: 'Chennai',
    lat: 13.0827,
    lng: 80.2707,
    summary:
      'Tamil Nadu’s coastal capital celebrates Carnatic music, vibrant Dravidian gopurams, historic Mylapore alleys, Marina Beach breezes, and unmatched South Indian tiffin.',
    bestTimeToExplore: 'November to February (December Music Season); early sunrise on Marina or Elliot’s Beach.',
    placesToVisit: [
      {
        name: 'Kapaleeshwarar Temple & Mylapore',
        tag: 'Heritage',
        description: 'Colorful 7th-century Dravidian shrine surrounded by bustling flower and brass alleys.',
        estHours: '2 hrs',
      },
      {
        name: 'Marina Beach & Santhome Basilica',
        tag: 'Coastline',
        description: 'One of the world’s longest urban beaches paired with neo-Gothic seaside cathedral.',
        estHours: '2 hrs',
      },
      {
        name: 'Dakshinachitra / Mahabalipuram Corridor',
        tag: 'Culture',
        description: 'Living heritage village and UNESCO shore temples along scenic East Coast Road.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Ghee Podi Idli & Medu Vada',
        description: 'Pillowy steamed rice cakes tossed in spiced gunpowder lentil mix and sizzling ghee.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Madras Filter Coffee & Pongal',
        description: 'Creamy pepper-cumin rice-lentil pongal served with brass-tumbler filter coffee.',
        priceRange: '₹90 - ₹190',
      },
      {
        name: 'Chettinad Chicken & Banana-Leaf Meals',
        description: 'Aromatic black-pepper and star-anise curries served with unlimited rice and rasam.',
        priceRange: '₹220 - ₹480',
      },
    ],
    travelTips: [
      'Start outdoor sightseeing early (6:30–10:30 AM) as midday coastal humidity stays warm year-round.',
      'Use Chennai Metro and suburban rail for Airport–Central–Mylapore connections.',
      'Plan a half-day drive down East Coast Road to Mahabalipuram’s Shore Temple.',
    ],
  },
  madurai: {
    name: 'Madurai',
    lat: 9.9252,
    lng: 78.1198,
    summary:
      'One of South Asia’s oldest temple cities pulses around the towering sculpted gopurams of Meenakshi Amman Temple, jasmine markets, and midnight street food.',
    bestTimeToExplore: 'October to March; visit Meenakshi Temple at 6:00 AM or stay for the 9:00 PM night ceremony.',
    placesToVisit: [
      {
        name: 'Meenakshi Amman Temple',
        tag: 'Monumental Temple',
        description: 'Fourteen jewel-toned sculpted towers, Thousand-Pillar Hall, and sacred Golden Lotus Tank.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Thirumalai Nayakkar Mahal',
        tag: 'Palace',
        description: '17th-century Indo-Saracenic palace famed for colossal stucco pillars and courtyards.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Gandhi Memorial Museum & Flower Market',
        tag: 'Culture',
        description: 'Poignant historic museum and fragrant dawn Madurai Malli jasmine auction.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Jigarthanda (Famous Jigarthanda)',
        description: 'Chilled almond-gum, sarsaparilla, reduced milk, and ice-cream signature drink.',
        priceRange: '₹70 - ₹140',
      },
      {
        name: 'Kari Dosa & Bun Parotta',
        description: 'Thick crispy dosa topped with spiced egg/mince and fluffy layered bun parotta.',
        priceRange: '₹120 - ₹250',
      },
      {
        name: 'Idli & Five Chutneys (Murugan Idli)',
        description: 'Cotton-soft idlis served with mint, coconut, garlic, and coriander chutneys.',
        priceRange: '₹90 - ₹180',
      },
    ],
    travelTips: [
      'Phones and cameras are restricted inside Meenakshi Temple—leave them at official cloakrooms.',
      'Dress modestly (shoulders and knees covered) for temple entry.',
      'Try Madurai’s vibrant late-evening street food scene around Simmakkal and KK Nagar.',
    ],
  },
  hyderabad: {
    name: 'Hyderabad',
    lat: 17.385,
    lng: 78.4867,
    summary:
      'The City of Pearls unites Qutb Shahi fortresses and bustling Charminar bazaars with booming HITEC dining and world-famous dum biryani.',
    bestTimeToExplore: 'October to February; visit Charminar early morning and Golconda Fort before sunset.',
    placesToVisit: [
      {
        name: 'Charminar & Laad Bazaar',
        tag: 'Landmark',
        description: 'Iconic 1591 four-minaret arch surrounded by lac-bangle shops and pearl stalls.',
        estHours: '2 hrs',
      },
      {
        name: 'Golconda Fort',
        tag: 'Fortress',
        description: 'Acoustic granite citadel where hand-claps echo to the hilltop Bala Hisar pavilion.',
        estHours: '3 hrs',
      },
      {
        name: 'Salar Jung Museum & Chowmahalla Palace',
        tag: 'Heritage',
        description: 'Grand Nizam-era chandelier halls and one of India’s largest art collections.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Hyderabadi Kacche Gosht / Veg Dum Biryani',
        description: 'Long-grain saffron basmati slow-sealed with caramelized onions, mint, and spices.',
        priceRange: '₹280 - ₹550',
      },
      {
        name: 'Irani Chai & Osmania Biscuits (Nimrah Cafe)',
        description: 'Creamy spiced tea paired with sweet-salty melt-in-mouth biscuits beside Charminar.',
        priceRange: '₹50 - ₹120',
      },
      {
        name: 'Double Ka Meetha & Qubani Ka Meetha',
        description: 'Saffron bread pudding and stewed apricot dessert topped with malai.',
        priceRange: '₹120 - ₹240',
      },
    ],
    travelTips: [
      'Use Hyderabad Metro Red/Blue lines between Old City approaches, Necklace Road, and HITEC City.',
      'Visit Chowmahalla Palace (closed Fridays) in the morning, then walk 5 minutes to Charminar.',
      'Test Golconda Fort’s acoustic clap dome at Fateh Darwaza with a guide or audio tour.',
    ],
  },
  hampi: {
    name: 'Hampi',
    lat: 15.335,
    lng: 76.46,
    summary:
      'A surreal UNESCO boulder-strewn landscape along the Tungabhadra River showcasing the 14th-century Vijayanagara Empire’s stone chariots and ruins.',
    bestTimeToExplore: 'October to February; catch sunrise on Matanga Hill and sunset at Hemakuta Hill.',
    placesToVisit: [
      {
        name: 'Vittala Temple & Stone Chariot',
        tag: 'UNESCO Heritage',
        description: 'Marvel at musical granite pillars and the iconic sculpted Garuda stone chariot.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Virupaksha Temple & Hemakuta Hill',
        tag: 'Temple & Sunset',
        description: 'Living 7th-century temple complex framed by golden granite boulders at dusk.',
        estHours: '2 hrs',
      },
      {
        name: 'Royal Enclosure & Lotus Mahal',
        tag: 'Ruins',
        description: 'Stepped Pushkarani tank, Elephant Stables, and delicate Indo-Islamic pavilion.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'South Indian Banana-Leaf Thali (Hampi Bazaar)',
        description: 'Wholesome rice, sambar, rasam, curd, and crisp papad near Virupaksha.',
        priceRange: '₹120 - ₹240',
      },
      {
        name: 'Wood-Fired Thin Crust Pizza & Lassi',
        description: 'Backpackers’ favorite rooftop meals across Hampi Island / Sanapur.',
        priceRange: '₹220 - ₹450',
      },
      {
        name: 'Jolada Roti & Yennegai',
        description: 'North Karnataka sorghum flatbread served with stuffed spiced brinjal curry.',
        priceRange: '₹150 - ₹280',
      },
    ],
    travelTips: [
      'Rent a bicycle, scooter, or full-day auto-rickshaw—Hampi’s ruins span over 25 sq km.',
      'Carry plenty of water, a wide-brimmed hat, and socks (temple stone floors get scorching hot).',
      'Cross the river or drive via bridge to Sanapur Lake for a peaceful coracle boat ride.',
    ],
  },
  'port blair': {
    name: 'Port Blair',
    lat: 11.6234,
    lng: 92.7265,
    summary:
      'The gateway to the Andaman Islands blends poignant freedom-struggle history at Cellular Jail with coral reefs, mangrove creeks, and turquoise island ferries.',
    bestTimeToExplore: 'November to May for calm seas and clear snorkeling visibility.',
    placesToVisit: [
      {
        name: 'Cellular Jail & Light-and-Sound Show',
        tag: 'Heritage',
        description: 'National memorial preserving colonial-era wings with an evocative evening narration.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Ross Island (Netaji Subhas Chandra Bose Island)',
        tag: 'Island Ruins',
        description: '15-minute ferry ride to Banyan-draped British ruins and roaming spotted deer.',
        estHours: '3 hrs',
      },
      {
        name: 'Chidiya Tapu Sunset Point & Corbyn’s Cove',
        tag: 'Coastline',
        description: 'Bird-rich mangrove headland famous for vivid Andaman sunsets.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Andaman Grilled Lobster & Red Snapper',
        description: 'Catch-of-the-day seafood seasoned with lime, garlic, and island chilies.',
        priceRange: '₹450 - ₹950',
      },
      {
        name: 'Coconut Prawn Curry',
        description: 'Creamy coastal curry simmered with curry leaves and mustard seeds.',
        priceRange: '₹350 - ₹650',
      },
      {
        name: 'Fresh Tender Coconut & Bengali Fish Thali',
        description: 'Sweet island coconut water and comforting coastal rice platters.',
        priceRange: '₹180 - ₹360',
      },
    ],
    travelTips: [
      'Book private high-speed ferries (Makruzz/Nautika) to Havelock & Neil Islands weeks in advance.',
      'Note Cellular Jail is closed on Mondays and national holidays.',
      'Download offline maps—mobile data slows down across outer Andaman beaches.',
    ],
  },
  amritsar: {
    name: 'Amritsar',
    lat: 31.634,
    lng: 74.8723,
    summary:
      'Punjab’s spiritual and culinary heartland centers around the shimmering Golden Temple, moving historic memorials, and unbeatable tandoori breakfasts.',
    bestTimeToExplore: 'October to March; visit the Golden Temple before dawn (4:30 AM) and again illuminated at night.',
    placesToVisit: [
      {
        name: 'Sri Harmandir Sahib (Golden Temple)',
        tag: 'Spiritual',
        description: 'Gilded sanctum floating in the sacred Amrit Sarovar with 24/7 community langar.',
        estHours: '3 hrs',
      },
      {
        name: 'Jallianwala Bagh & Partition Museum',
        tag: 'History',
        description: 'Moving memorials chronicling India’s independence movement and 1947 stories.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Attari–Wagah Border Ceremony',
        tag: 'Ceremony',
        description: 'High-energy sunset flag-lowering parade 30 km west of Amritsar.',
        estHours: '3.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Amritsari Kulcha & Chole',
        description: 'Crisp tandoor-baked potato-stuffed flatbread drenched in butter with tangy chickpeas.',
        priceRange: '₹120 - ₹250',
      },
      {
        name: 'Peday Wali Lassi (Ahuja / Gian)',
        description: 'Rich sweetened yogurt topped with thickened milk fudge.',
        priceRange: '₹70 - ₹130',
      },
      {
        name: 'Langar Dal & Kada Prasad',
        description: 'Humble, deeply comforting community meal served inside the Golden Temple.',
        priceRange: 'Free (Seva)',
      },
    ],
    travelTips: [
      'Cover your head, remove shoes/socks, and wash feet at the entry pools before entering the Golden Temple.',
      'Reach Wagah Border by 3:30 PM to clear security and get good stadium seating before sunset.',
      'Heritage Street near Golden Temple is pedestrian-only and spotless for evening walks.',
    ],
  },
  chandigarh: {
    name: 'Chandigarh',
    lat: 30.7333,
    lng: 76.7794,
    summary:
      'Designed by Le Corbusier, India’s best-planned city delights with geometric modernist monuments, the whimsical Rock Garden, and tranquil Sukhna Lake.',
    bestTimeToExplore: 'October to March; lakeside morning walks or cycling along Sukhna Lake.',
    placesToVisit: [
      {
        name: 'Rock Garden of Chandigarh',
        tag: 'Art Park',
        description: '40-acre labyrinth of sculptures crafted entirely from industrial and home scrap.',
        estHours: '2 hrs',
      },
      {
        name: 'Sukhna Lake & Capitol Complex',
        tag: 'Architecture',
        description: 'Serene reservoir promenade paired with UNESCO modernist Open Hand Monument.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Zakir Hussain Rose Garden',
        tag: 'Gardens',
        description: '30-acre park blooming with over 1,600 varieties of roses and shaded paths.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Rajma Chawal & Chole Bhature (Sector 17/22)',
        description: 'Comforting Punjabi kidney-bean curry over fragrant basmati rice.',
        priceRange: '₹120 - ₹260',
      },
      {
        name: 'Tandoori Momos & Butter Chicken (Sector 26)',
        description: 'Lively dining district famed for smoky tandoori platters.',
        priceRange: '₹300 - ₹650',
      },
      {
        name: 'Ganne Ka Ras & Kulhad Chai',
        description: 'Fresh pressed sugarcane juice with ginger and black salt.',
        priceRange: '₹40 - ₹100',
      },
    ],
    travelTips: [
      'Book free guided Capitol Complex tours in advance via Chandigarh Tourism at Sector 1.',
      'Rent public Smart Bikes along Sukhna Lake and Sector 17 plazas.',
      'Traffic rules and speed cameras are strictly enforced across all sector roundabouts.',
    ],
  },
  dharamshala: {
    name: 'Dharamshala',
    lat: 32.219,
    lng: 76.3234,
    summary:
      'Backed by towering snow-capped Dhauladhar cliffs, Dharamshala and McLeod Ganj blend Tibetan exile culture, cedar forest hikes, and cliffside cafes.',
    bestTimeToExplore: 'March to June & September to December; morning walks around Tsuglagkhang & Bhagsu.',
    placesToVisit: [
      {
        name: 'Tsuglagkhang Complex (Dalai Lama Temple)',
        tag: 'Culture',
        description: 'Peaceful Tibetan monastery, prayer wheels, and museum in McLeod Ganj.',
        estHours: '2 hrs',
      },
      {
        name: 'Triund Ridge Day Trek',
        tag: 'Trek',
        description: 'Classic 9 km forest hike culminating in dramatic Dhauladhar wall panoramas.',
        estHours: '6 hrs',
      },
      {
        name: 'HPCA Cricket Stadium & Norbulingka Institute',
        tag: 'Landmark',
        description: 'World’s most scenic high-altitude cricket ground and Tibetan arts conservatory.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Laphing & Tibetan Tingmo',
        description: 'Chilled spicy mung-bean noodle rolls and fluffy steamed spiral buns.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Kangri Dham & Siddu',
        description: 'Slow-cooked Himachali festive yogurt curries with walnut-stuffed steamed bread.',
        priceRange: '₹200 - ₹400',
      },
      {
        name: 'Bhagsu Cake & Mint Tea (Dharamkot)',
        description: 'Crunchy biscuit-caramel chocolate slice famous across mountain cafes.',
        priceRange: '₹140 - ₹280',
      },
    ],
    travelTips: [
      'Take the Dharamshala Skyway cable car from Lower Dharamshala up to McLeod Ganj to skip hairpin traffic.',
      'Stay in quiet Dharamkot or Naddi for peaceful pine trails away from McLeod Main Square.',
      'Check Triund trek forest permit rules and carry rain shells for sudden afternoon showers.',
    ],
  },
  dehradun: {
    name: 'Dehradun',
    lat: 30.3165,
    lng: 78.0322,
    summary:
      'Set in a leafy valley between the Ganga and Yamuna, Dehradun pairs heritage colonial campuses, Robber’s Cave streams, and legendary bakeries.',
    bestTimeToExplore: 'March to June & September to December; morning hikes at Malsi or Robber’s Cave.',
    placesToVisit: [
      {
        name: 'Forest Research Institute (FRI)',
        tag: 'Heritage',
        description: 'Grand Greco-Roman red-brick campus framed by sprawling botanical lawns.',
        estHours: '2 hrs',
      },
      {
        name: 'Robber’s Cave (Guchhupani)',
        tag: 'Nature',
        description: 'Narrow limestone canyon where cool shallow streams wind between high rock walls.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Mindrolling Monastery & Tapkeshwar Temple',
        tag: 'Culture',
        description: 'Towering golden Buddha stupa in Clement Town and natural cave shrine.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bun Tikki & Ellora’s Stick Jaws / Rusk',
        description: 'Iconic Rajpur Road bakery treats and spiced street-corner potato buns.',
        priceRange: '₹80 - ₹200',
      },
      {
        name: 'Kandali Ka Saag & Garhwali Thali',
        description: 'Earthy mountain greens, lentils, and red rice.',
        priceRange: '₹200 - ₹380',
      },
      {
        name: 'Steamed Momos & Thukpa (Rajpur Road)',
        description: 'Beloved Tibetan student-town staples along Jakhan.',
        priceRange: '₹100 - ₹220',
      },
    ],
    travelTips: [
      'Carry spare sandals for wading through Robber’s Cave water stream.',
      'Dehradun is just 1 hour below Mussoorie—ideal for easy rail/air connections.',
      'Avoid peak weekend evening traffic along Rajpur Road toward Mussoorie diversion.',
    ],
  },
  pune: {
    name: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    summary:
      'Maharashtra’s cultural and university capital blends Maratha fort history, tree-lined Koregaon Park cafes, and Sahyadri weekend getaways.',
    bestTimeToExplore: 'October to February for crisp evenings; July to September for lush Sahyadri treks.',
    placesToVisit: [
      {
        name: 'Shaniwar Wada & Dagdusheth Halwai',
        tag: 'Heritage',
        description: '18th-century Peshwa citadel gateway and vibrant historic Ganesh temple.',
        estHours: '2 hrs',
      },
      {
        name: 'Aga Khan Palace',
        tag: 'History',
        description: 'Italian-arched heritage mansion set inside tranquil landscaped gardens.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Sinhagad Fort / Vetal Tekdi',
        tag: 'Hill Hike',
        description: 'Breezy Sahyadri hill fort famed for misty views and rustic pitla-bhakri.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Misal Pav',
        description: 'Fiery sprouted moth-bean curry topped with crunchy farsan, onions, and lemon.',
        priceRange: '₹80 - ₹160',
      },
      {
        name: 'Bhakarwadi & Shrewsbury Biscuits',
        description: 'Pune’s iconic spicy-sweet pinwheels (Chitale) and buttery Kayani Bakery biscuits.',
        priceRange: '₹120 - ₹280',
      },
      {
        name: 'Kanda Bhaji & Pitla Bhakri (Sinhagad)',
        description: 'Crisp onion fritters and spiced gram-flour curry on millet flatbread.',
        priceRange: '₹120 - ₹240',
      },
    ],
    travelTips: [
      'Use Pune Metro Purple and Aqua lines across Shivajinagar, Deccan, and Kalyani Nagar.',
      'Visit Kayani Bakery early morning before Shrewsbury biscuits sell out for the day.',
      'Start Sinhagad Fort climbs before 7:00 AM on weekends to beat parking queues.',
    ],
  },
  lonavala: {
    name: 'Lonavala',
    lat: 18.7557,
    lng: 73.4091,
    summary:
      'A classic Sahyadri ridge escape between Mumbai and Pune known for monsoon waterfalls, ancient rock-cut Buddhist caves, and peanut chikki.',
    bestTimeToExplore: 'July to September for emerald waterfalls; November to February for cool ridge hikes.',
    placesToVisit: [
      {
        name: 'Karla & Bhaja Buddhist Caves',
        tag: 'Ancient Caves',
        description: '2nd-century BCE rock-cut chaitya prayer halls overlooking valley plains.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Lohagad Fort & Tiger’s Leap',
        tag: 'Trek & Viewpoint',
        description: 'Accessible stone-step hill fort and dramatic cliff drop over misty gorges.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Bhushi Dam & Pawna Lake',
        tag: 'Waterfront',
        description: 'Popular monsoon cascades and serene lakeside camping spots.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Lonavala Chikki & Fudge',
        description: 'Crisp jaggery-peanut and cashew brittle alongside chocolate walnut fudge.',
        priceRange: '₹150 - ₹350',
      },
      {
        name: 'Hot Corn & Masala Maggi',
        description: 'Steaming monsoon staples enjoyed overlooking Tiger’s Leap clouds.',
        priceRange: '₹70 - ₹150',
      },
      {
        name: 'Kanda Bhaji & Vada Pav',
        description: 'Crispy hot onion fritters with green chutney.',
        priceRange: '₹60 - ₹130',
      },
    ],
    travelTips: [
      'Book expressway travel early on Saturdays to avoid Mumbai–Pune ghat traffic.',
      'Wear non-slip shoes on wet moss-covered steps at Bhushi Dam and Lohagad.',
      'Buy chikki from original Maganlal Chikki outlets near the market.',
    ],
  },
  mahabaleshwar: {
    name: 'Mahabaleshwar',
    lat: 17.9307,
    lng: 73.6477,
    summary:
      'High in the Western Ghats, Mahabaleshwar charms with red-berry strawberry farms, dramatic valley cliffs like Arthur’s Seat, and misty forests.',
    bestTimeToExplore: 'October to May (December–March is peak strawberry harvest season).',
    placesToVisit: [
      {
        name: 'Arthur’s Seat & Elphinstone Point',
        tag: 'Viewpoint',
        description: 'Sweeping Savitri valley cliff drops often carpeted in rolling valley mist.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Venna Lake & Mapro Garden',
        tag: 'Family & Farms',
        description: 'Rowboat lake rides followed by strawberry tastings in nearby Panchgani.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Pratapgad Fort',
        tag: 'Fortress',
        description: 'Historic 17th-century Maratha mountain stronghold perched above dense forest.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Fresh Strawberries with Cream',
        description: 'Farm-picked Mahabaleshwar berries topped with chilled whipped cream.',
        priceRange: '₹150 - ₹280',
      },
      {
        name: 'Mulberry & Corn Pakora',
        description: 'Crisp sweet-corn fritters served hot around Mapro Garden.',
        priceRange: '₹120 - ₹220',
      },
      {
        name: 'Zunka Bhakri & Thecha',
        description: 'Rustic spiced gram-flour meal with fiery green-chili garlic relish.',
        priceRange: '₹150 - ₹300',
      },
    ],
    travelTips: [
      'Combine Mahabaleshwar with Panchgani’s Table Land plateau on the same day loop.',
      'Start Arthur’s Seat early morning before fog thickens or parking fills.',
      'Bring a warm hoodie for breezy evenings at 1,350 metres.',
    ],
  },
  ahmedabad: {
    name: 'Ahmedabad',
    lat: 23.0225,
    lng: 72.5714,
    summary:
      'India’s first UNESCO World Heritage City pairs intricately carved stepwells, Sabarmati heritage, and textile museums with legendary Gujarati farsan.',
    bestTimeToExplore: 'November to February; join the 7:45 AM Old City Heritage Walk from Swaminarayan Temple.',
    placesToVisit: [
      {
        name: 'Sabarmati Ashram & Riverfront',
        tag: 'History',
        description: 'Tranquil riverside residence of Mahatma Gandhi and landscaped Sabarmati promenade.',
        estHours: '2 hrs',
      },
      {
        name: 'Adalaj Stepwell & Sidi Saiyyed Mosque',
        tag: 'Architecture',
        description: 'Five-story subterranean sandstone stepwell and iconic stone-lattice Tree of Life window.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Manek Chowk Night Food Market',
        tag: 'Street Food',
        description: 'Bustling jewelry bazaar transforming after 9 PM into an open-air food carnival.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Fafda, Jalebi & Khaman Dhokla',
        description: 'Crisp gram-flour strips with fried green chilies, papaya chutney, and fluffy dhokla.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Gujarati Thali (Agashiye / Gordhan)',
        description: 'Unlimited seasonal platter of farsan, dal, rotis, undhiyu, and shrikhand.',
        priceRange: '₹400 - ₹950',
      },
      {
        name: 'Maska Bun & Ghughra Sandwich',
        description: 'Late-night Manek Chowk street specialties served sizzling hot.',
        priceRange: '₹120 - ₹250',
      },
    ],
    travelTips: [
      'Book Calico Museum of Textiles weeks ahead if interested in heritage Indian weaves.',
      'Use Ahmedabad Metro for fast cross-Sabarmati travel between Old City and western districts.',
      'Note Manek Chowk food stalls really come alive only after 9:00 PM.',
    ],
  },
  bhuj: {
    name: 'Bhuj (Rann of Kutch)',
    lat: 23.242,
    lng: 69.6669,
    summary:
      'The cultural heart of Kutch leads to gleaming white salt flats at Dhordo, intricate artisan embroidery villages, and historic sandstone palaces.',
    bestTimeToExplore: 'November to February (Rann Utsav season); full-moon nights on the White Rann are magical.',
    placesToVisit: [
      {
        name: 'White Rann of Kutch (Dhordo)',
        tag: 'Salt Desert',
        description: 'Endless blinding-white salt desert glowing crimson at sunset and silver under moonlight.',
        estHours: '4 hrs',
      },
      {
        name: 'Aina Mahal & Prag Mahal',
        tag: 'Palace',
        description: '18th-century Hall of Mirrors and Gothic clocktower palace in central Bhuj.',
        estHours: '2 hrs',
      },
      {
        name: 'Bhujodi & Hodka Craft Villages',
        tag: 'Artisans',
        description: 'Meet master weavers, Rogan painters, and Kutchi mirror-work artisans.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kutchi Dabeli',
        description: 'Sweet-spicy mashed potato bun stuffed with pomegranate, roasted peanuts, and sev.',
        priceRange: '₹30 - ₹70',
      },
      {
        name: 'Bajra Rotlo, Ringan Bharta & Chaas',
        description: 'Millet flatbread with smoky brinjal mash, white butter, and spiced buttermilk.',
        priceRange: '₹180 - ₹340',
      },
      {
        name: 'Pakwan & Gulab Pak',
        description: 'Rose-scented rich milk fudge unique to Kutch sweet shops.',
        priceRange: '₹120 - ₹250',
      },
    ],
    travelTips: [
      'Apply online for the mandatory White Rann border permit (carry original photo ID) before reaching Bhirandiyara.',
      'Carry sunglasses for midday salt glare and a warm jacket for cold desert evenings.',
      'Stay in traditional Bhunga mud-huts in Hodka or Dhordo for an authentic Kutchi experience.',
    ],
  },
  puri: {
    name: 'Puri',
    lat: 19.8135,
    lng: 85.8312,
    summary:
      'One of India’s sacred Char Dham pilgrimage towns along the Bay of Bengal, famed for Jagannath Temple, Golden Beach, and nearby Chilika Lagoon.',
    bestTimeToExplore: 'October to March; sunrise walks along Blue Flag Golden Beach.',
    placesToVisit: [
      {
        name: 'Shree Jagannath Temple',
        tag: 'Spiritual',
        description: '12th-century Kalinga sandstone temple famed for its monumental Nilachakra wheel.',
        estHours: '2 hrs',
      },
      {
        name: 'Puri Golden Beach & Marine Drive',
        tag: 'Beach',
        description: 'Clean Blue Flag shoreline ideal for dawn walks and sand-art displays.',
        estHours: '2 hrs',
      },
      {
        name: 'Raghurajpur Heritage Crafts Village',
        tag: 'Artisan Village',
        description: 'Colorful living Pattachitra scroll-painting village 25 minutes north of Puri.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mahaprasad (Ananda Bazaar)',
        description: 'Sacred 56-item earthen-pot vegetarian feast cooked on temple wood fires.',
        priceRange: '₹100 - ₹220',
      },
      {
        name: 'Khaja & Chhena Poda',
        description: 'Crisp layered syrup pastry and Odisha’s signature caramelized baked cheese cake.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Dalma & Chungdi Malai',
        description: 'Roasted-cumin lentil vegetable stew or creamy coastal prawn curry.',
        priceRange: '₹200 - ₹420',
      },
    ],
    travelTips: [
      'Leave phones, leather belts, and cameras at official temple counters—strictly prohibited inside Jagannath Temple.',
      'Note non-Hindus are not permitted inside the main Jagannath sanctum, though Raghurajpur, Konark, and beaches welcome everyone.',
      'Drive the scenic Puri–Konark Marine Drive early morning for Chandrabhaga sunrise.',
    ],
  },
  konark: {
    name: 'Konark',
    lat: 19.8876,
    lng: 86.0945,
    summary:
      'Home to the monumental 13th-century Sun Temple sculpted like a stone chariot of Surya, framed by casuarina forests and Chandrabhaga coast.',
    bestTimeToExplore: 'November to February; visit the Sun Temple right at 6:00 AM sunrise.',
    placesToVisit: [
      {
        name: 'Konark Sun Temple',
        tag: 'UNESCO Heritage',
        description: 'Masterpiece of Kalinga architecture featuring 24 intricately carved stone chariot wheels.',
        estHours: '2 hrs',
      },
      {
        name: 'Chandrabhaga Beach',
        tag: 'Beach',
        description: 'Quiet golden beach minutes east of the temple, ideal for sunrise.',
        estHours: '1.5 hrs',
      },
      {
        name: 'ASI Archaeological Museum',
        tag: 'Museum',
        description: 'Curated collection of fallen Sun Temple friezes and ancient maritime sculptures.',
        estHours: '1 hr',
      },
    ],
    localFood: [
      {
        name: 'Chhena Poda & Rasabali',
        description: 'Caramelized cottage-cheese dessert and flattened paneer patties in thickened milk.',
        priceRange: '₹70 - ₹150',
      },
      {
        name: 'Odia Dalma & Pakhala Bhata',
        description: 'Cooling fermented rice platter with roasted chili and fried greens.',
        priceRange: '₹120 - ₹240',
      },
      {
        name: 'Fresh Tender Coconut & Roasted Corn',
        description: 'Light coastal refreshments along the Marine Drive promenade.',
        priceRange: '₹40 - ₹90',
      },
    ],
    travelTips: [
      'Hire an ASI-licensed guide at the Sun Temple to decode the sundial wheels and astronomical motifs.',
      'Konark makes an easy half-day trip from either Puri (35 km) or Bhubaneswar (65 km).',
      'Carry sunglasses and hats as the sandstone courtyard has little shade after 10 AM.',
    ],
  },
  bhubaneswar: {
    name: 'Bhubaneswar',
    lat: 20.2961,
    lng: 85.8245,
    summary:
      'Odisha’s Temple City blends centuries-old Kalinga sandstone shrines, 2nd-century BCE Jain rock caves, and leafy modern avenues.',
    bestTimeToExplore: 'October to March; explore Old Town temples before 9:30 AM.',
    placesToVisit: [
      {
        name: 'Lingaraj, Mukteswara & Rajarani Temples',
        tag: 'Kalinga Architecture',
        description: 'Exquisite carved sandstone toranas and towering curvilinear spires in Old Town.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Udayagiri & Khandagiri Caves',
        tag: 'Ancient Caves',
        description: '2nd-century BCE rock-cut Jain monastery caves with Kharavela inscriptions.',
        estHours: '2 hrs',
      },
      {
        name: 'Kala Bhoomi Odisha Crafts Museum',
        tag: 'Museum',
        description: 'Stunning courtyard museum showcasing stone carving, silver filigree, and ikat textiles.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Chhena Poda & Dahibara Aloodum',
        description: 'Caramelized baked cheese cake and tangy spiced lentil-dumpling street favorite.',
        priceRange: '₹70 - ₹160',
      },
      {
        name: 'Odia Thali (Dalma & Santula)',
        description: 'Wholesome lightly spiced vegetables, mango-infused dal, and rice.',
        priceRange: '₹220 - ₹420',
      },
      {
        name: 'Kora Khai',
        description: 'Crispy caramelized puffed rice flavored with cardamom and coconut.',
        priceRange: '₹60 - ₹140',
      },
    ],
    travelTips: [
      'Check Kala Bhoomi’s closed days (Mondays) before planning your museum visit.',
      'Complete the Golden Triangle loop (Bhubaneswar–Konark–Puri) comfortably over 2–3 days.',
      'Visit Ekamra Haat in the evening for authentic handloom ikat weaves and Pattachitra art.',
    ],
  },
  varanasi: {
    name: 'Varanasi',
    lat: 25.3176,
    lng: 82.9739,
    summary:
      'One of humanity’s oldest living cities unfolds along 84 stone Ganga ghats—where dawn boat rides, temple bells, silk looms, and evening aarti feel timeless.',
    bestTimeToExplore: 'October to March; take a sunrise rowboat at 5:45 AM and watch evening aarti at Dashashwamedh.',
    placesToVisit: [
      {
        name: 'Dashashwamedh & Assi Ghat',
        tag: 'Ghats',
        description: 'Sunrise Subah-e-Banaras chants and monumental brass-lamp evening Ganga Aarti.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Kashi Vishwanath Corridor',
        tag: 'Spiritual',
        description: 'Historic golden-spired shrine linked seamlessly to the Ganga riverbank.',
        estHours: '2 hrs',
      },
      {
        name: 'Sarnath Stupa & Museum',
        tag: 'Buddhist Heritage',
        description: 'Peaceful deer park 10 km north where Buddha delivered his first sermon.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kachori Sabzi & Malaiyyo (Winter)',
        description: 'Crisp pooris with spicy potato curry and cloud-light saffron milk foam.',
        priceRange: '₹60 - ₹140',
      },
      {
        name: 'Tamatar Chaat & Palak Patta Chaat',
        description: 'Varanasi’s iconic spiced mashed tomato street snack topped with crisp sev.',
        priceRange: '₹60 - ₹130',
      },
      {
        name: 'Blue Lassi & Banarasi Paan',
        description: 'Creamy earthen-cup lassi topped with seasonal fruit and sweet rose-betel leaf.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Book a wooden morning rowboat (avoid loud motorboats) at Assi Ghat for peaceful dawn views.',
      'Use offline maps inside Old Kashi’s labyrinthine galis as GPS signals bounce off narrow walls.',
      'Do not take photographs at Manikarnika or Harishchandra cremation ghats out of respect.',
    ],
  },
  lucknow: {
    name: 'Lucknow',
    lat: 26.8467,
    lng: 80.9462,
    summary:
      'The City of Nawabs combines monumental Awadhi architecture, labyrinthine Bara Imambara corridors, chikankari embroidery, and melt-in-mouth kebabs.',
    bestTimeToExplore: 'October to March; visit Bara Imambara before noon and Chowk food lanes after sunset.',
    placesToVisit: [
      {
        name: 'Bara Imambara & Bhool Bhulaiya',
        tag: 'Heritage',
        description: '18th-century vaulted hall famous for its gravity-defying roof and mysterious maze.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Rumi Darwaza & Chota Imambara',
        tag: 'Architecture',
        description: '60-foot grand gateway leading toward chandelier-filled Awadhi domes.',
        estHours: '1.5 hrs',
      },
      {
        name: 'The Residency & Hazratganj',
        tag: 'History & Stroll',
        description: '1857 historic garden ruins followed by Lucknow’s classic Victorian shopping arcade.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Galouti Kebab & Ulta Tawa Paratha',
        description: 'Velvety spice-infused kebabs from Chowk served with saffron-scented flatbread.',
        priceRange: '₹180 - ₹380',
      },
      {
        name: 'Awadhi Dum Biryani & Basket Chaat',
        description: 'Subtly fragrant rosewater biryani and crisp potato-basket chaat in Hazratganj.',
        priceRange: '₹200 - ₹450',
      },
      {
        name: 'Makhan Malai & Shahi Tukda',
        description: 'Airy saffron-dew morning milk foam and fried bread soaked in rabri.',
        priceRange: '₹80 - ₹180',
      },
    ],
    travelTips: [
      'Hire an official ASI guide at Bara Imambara—the Bhool Bhulaiya upper maze requires a guide.',
      'Shop for authentic hand-stitched Chikankari near Janpath Market or SEWA outlets.',
      'Use the Lucknow Metro Red Line for swift travel between Charbagh, Hazratganj, and Munshipulia.',
    ],
  },
  ayodhya: {
    name: 'Ayodhya',
    lat: 26.7922,
    lng: 82.1998,
    summary:
      'An ancient sacred city along the Saryu River celebrated for the grand Ram Janmabhoomi Temple, illuminated riverside ghats, and peaceful evening aarti.',
    bestTimeToExplore: 'October to March; visit the temple early morning and Ram Ki Paidi at sunset.',
    placesToVisit: [
      {
        name: 'Shri Ram Janmabhoomi Mandir',
        tag: 'Spiritual',
        description: 'Monumental Nagara-style pink sandstone temple complex in central Ayodhya.',
        estHours: '2 hrs',
      },
      {
        name: 'Hanuman Garhi & Kanak Bhawan',
        tag: 'Temples',
        description: 'Fortress-like hilltop shrine and intricately decorated courtyard temple.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Ram Ki Paidi & Saryu Aarti',
        tag: 'Riverfront',
        description: 'Illuminated stone steps along the Saryu River hosting serene evening lamps.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bedai, Kachori & Jalebi',
        description: 'Warm breakfast pooris and syrup-soaked jalebis near Naya Ghat.',
        priceRange: '₹60 - ₹140',
      },
      {
        name: 'Sattvik North Indian Thali',
        description: 'Wholesome pure-vegetarian meal with paneer, dal tadka, and jeera rice.',
        priceRange: '₹180 - ₹360',
      },
      {
        name: 'Kulhad Lassi & Rabri',
        description: 'Thick chilled yogurt and sweet saffron milk sold along Ram Path.',
        priceRange: '₹60 - ₹130',
      },
    ],
    travelTips: [
      'Leave phones, smartwatches, and bags at official temple lockers—only wallets are allowed inside.',
      'Pre-register free Darshan/Aarti slots online through the official Trust portal during peak weekends.',
      'E-autos operate smoothly along Ram Path and Bhakti Path pedestrian corridors.',
    ],
  },
  ranthambore: {
    name: 'Ranthambore',
    lat: 26.0173,
    lng: 76.5026,
    summary:
      'One of India’s premier Bengal tiger reserves combines a 10th-century hilltop fortress, lakeside crocodile-spotted ruins, and dry deciduous forests.',
    bestTimeToExplore: 'October to June (April–May offers highest tiger sightings near waterholes; closed July–Sept).',
    placesToVisit: [
      {
        name: 'Ranthambore Tiger Safari (Zones 1–5)',
        tag: 'Wildlife Safari',
        description: 'Morning or afternoon Gypsy/Canter drives past lakes Padam Talao and Rajbagh ruins.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Ranthambore Fort & Trinetra Ganesh',
        tag: 'UNESCO Fort',
        description: '10th-century ridge fortress inside the park with panoramic views over forest lakes.',
        estHours: '2 hrs',
      },
      {
        name: 'Dastkar Craft Centre',
        tag: 'Local Crafts',
        description: 'Community-run collective selling block prints and handmade textiles near Sawai Madhopur.',
        estHours: '1 hr',
      },
    ],
    localFood: [
      {
        name: 'Rajasthani Dal Baati & Gatte',
        description: 'Hearty spiced desert meal served at lodge buffets and Sawai Madhopur kitchens.',
        priceRange: '₹280 - ₹550',
      },
      {
        name: 'Pyaaz Kachori & Masala Chai',
        description: 'Pre-safari morning warm-up snacks near station road.',
        priceRange: '₹50 - ₹120',
      },
      {
        name: 'Bajra Khichdi & Kadhi',
        description: 'Comforting winter millet porridge cooked with ghee and cumin.',
        priceRange: '₹200 - ₹380',
      },
    ],
    travelTips: [
      'Book Gypsy safaris on the official Rajasthan Forest portal up to 90 days ahead—carry the exact ID used.',
      'Layer up in windproof jackets for open-top winter morning safaris (it gets freezing before sunrise).',
      'Wear muted earth tones (olive, beige, khaki) and keep voices low during safaris.',
    ],
  },
  'mount abu': {
    name: 'Mount Abu',
    lat: 24.5926,
    lng: 72.7156,
    summary:
      'Rajasthan’s only hill station sits atop a forested granite plateau in the Aravallis, famed for the breathtakingly carved marble Dilwara Jain Temples.',
    bestTimeToExplore: 'October to March & April to June; sunset from Guru Shikhar or Sunset Point.',
    placesToVisit: [
      {
        name: 'Dilwara Jain Temples',
        tag: 'Marble Marvel',
        description: '11th–13th century white marble temples showcasing translucent floral ceiling carvings.',
        estHours: '2 hrs',
      },
      {
        name: 'Nakki Lake & Toad Rock',
        tag: 'Lakefront',
        description: 'Breezy hill lake surrounded by granite boulders and evening promenade stalls.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Guru Shikhar Peak',
        tag: 'Viewpoint',
        description: 'Highest summit of the Aravalli Range (1,722 m) offering vast desert-mountain views.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Dal Baati & Rabri (Nakki Market)',
        description: 'Warm ghee-soaked baati and sweet reduced milk after evening lake walks.',
        priceRange: '₹180 - ₹350',
      },
      {
        name: 'Garam Bhutta & Hot Chocolate',
        description: 'Charcoal-roasted corn with lime and chili at Sunset Point.',
        priceRange: '₹50 - ₹140',
      },
      {
        name: 'Gujarati-Rajasthani Veg Thali',
        description: 'Abundant home-style vegetarian platters along Abu’s main bazaar.',
        priceRange: '₹220 - ₹420',
      },
    ],
    travelTips: [
      'Dilwara Temples allow visitors only after 12:00 PM (mornings are reserved for worship); photography is prohibited.',
      'Leave electronic gadgets and leather items in lockers at the temple gate.',
      'Reach Abu Road railway station or drive up the 28 km ghat road during daylight.',
    ],
  },
  khajuraho: {
    name: 'Khajuraho',
    lat: 24.8318,
    lng: 79.9199,
    summary:
      'A peaceful Bundelkhand town celebrated for its UNESCO 10th-century Chandela sandstone temples covered in astonishingly detailed sculptures.',
    bestTimeToExplore: 'October to March; cycle between the Western, Eastern, and Southern temple groups in early morning.',
    placesToVisit: [
      {
        name: 'Western Group of Temples (Kandariya Mahadeva)',
        tag: 'UNESCO Heritage',
        description: 'Masterwork Chandela temples set inside manicured gardens with evening sound-and-light show.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Eastern Group & Jain Temples',
        tag: 'Architecture',
        description: 'Intricately sculpted Parsvanatha and Adinatha temples in a quiet village lane.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Raneh Falls Canyon',
        tag: 'Nature',
        description: 'Dramatic volcanic crystalline granite canyon carved by the Ken River 20 km away.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bundelkhandi Thali (Maharaja / Raja Cafe)',
        description: 'Spiced millet rotis, kadi, and seasonal vegetable curries near the Western gate.',
        priceRange: '₹220 - ₹450',
      },
      {
        name: 'Poha Jalebi & Samosa',
        description: 'Crisp morning breakfast along Temple Road.',
        priceRange: '₹50 - ₹120',
      },
      {
        name: 'Masala Chai & Fresh Lemon Soda',
        description: 'Refreshing terrace cafe breaks overlooking Western Group spires.',
        priceRange: '₹60 - ₹150',
      },
    ],
    travelTips: [
      'Hire an ASI-approved guide or audio guide to appreciate the symbolism across the sculptures.',
      'Rent a bicycle to explore the spread-out Eastern and Southern temples at your own pace.',
      'Combine Khajuraho with Panna Tiger Reserve just 40 minutes away.',
    ],
  },
  kanyakumari: {
    name: 'Kanyakumari',
    lat: 8.0883,
    lng: 77.5385,
    summary:
      'India’s southernmost mainland tip where the Arabian Sea, Indian Ocean, and Bay of Bengal converge beneath twin offshore island memorials.',
    bestTimeToExplore: 'October to March; sunrise and sunset over the sea are both visible in winter months.',
    placesToVisit: [
      {
        name: 'Vivekananda Rock Memorial & Thiruvalluvar Statue',
        tag: 'Island Monument',
        description: 'Ferry across crashing swells to granite-carved offshore memorials connected by glass bridge.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Triveni Sangam & Bhagavathy Amman Temple',
        tag: 'Coast & Temple',
        description: 'Sacred confluence beach and 3,000-year-old coastal shrine.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Padmanabhapuram Palace (Day Trip)',
        tag: 'Heritage',
        description: 'Asia’s largest traditional carved-teak Travancore wooden palace 45 minutes northwest.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kothu Parotta & Coastal Fish Fry',
        description: 'Shredded flaky parotta tossed with spicy gravy and crisp fresh seer fish.',
        priceRange: '₹150 - ₹340',
      },
      {
        name: 'Nendran Banana Chips & Halwa',
        description: 'Golden coconut-oil plantain chips and glossy Tirunelveli wheat halwa.',
        priceRange: '₹100 - ₹240',
      },
      {
        name: 'Appam & Kadalai Curry',
        description: 'Soft hoppers served with dark peppery black chickpea gravy.',
        priceRange: '₹90 - ₹180',
      },
    ],
    travelTips: [
      'Queue for Poompuhar Ferry tickets before 8:00 AM as midday sun and crowds peak quickly.',
      'Check Padmanabhapuram Palace’s Monday closure if driving toward Kovalam/Trivandrum.',
      'Carry sunglasses and wind-resistant hats along the breezy shoreline.',
    ],
  },
  rameswaram: {
    name: 'Rameswaram',
    lat: 9.2876,
    lng: 79.3129,
    summary:
      'An emerald island pilgrimage town connected via the iconic Pamban sea bridge, famed for the world’s longest pillared temple corridor and Dhanushkodi’s sandbar.',
    bestTimeToExplore: 'October to April; reach Dhanushkodi at sunrise before winds and sun intensify.',
    placesToVisit: [
      {
        name: 'Ramanathaswamy Temple',
        tag: 'Sacred Architecture',
        description: 'Famed for its breathtaking 1,200-metre painted stone-pillared corridor and 22 holy wells.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Dhanushkodi & Arichal Munai',
        tag: 'Ghost Town & Sandbar',
        description: 'Dramatic spit of land bordered by calm Bay of Bengal on one side and rough Indian Ocean on the other.',
        estHours: '3 hrs',
      },
      {
        name: 'Pamban Bridge & APJ Abdul Kalam Memorial',
        tag: 'Landmark',
        description: 'Sweeping ocean rail/road crossing and tribute to India’s beloved scientist-president.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'South Indian Temple Meals & Idli',
        description: 'Traditional banana-leaf vegetarian meals and crispy vadas near Agni Theertham.',
        priceRange: '₹100 - ₹200',
      },
      {
        name: 'Rameswaram Crab Masala & Prawn Roast',
        description: 'Fresh Gulf of Mannar seafood cooked with crushed black pepper and curry leaves.',
        priceRange: '₹280 - ₹550',
      },
      {
        name: 'Karupatti (Palm Jaggery) Coffee',
        description: 'Earthy mineral-rich palm-sweetened filter coffee.',
        priceRange: '₹40 - ₹90',
      },
    ],
    travelTips: [
      'Entry to Dhanushkodi closes around 5:30 PM—visit in the morning.',
      'Pack spare dry clothes if bathing in the 22 sacred temple wells (theerthams).',
      'Pause on the Pamban road bridge viewpoint safely for classic railway-over-sea photos.',
    ],
  },
  kodaikanal: {
    name: 'Kodaikanal',
    lat: 10.2381,
    lng: 77.4892,
    summary:
      'Known as the Princess of Hill Stations, Kodaikanal rests in the Palani Hills around a star-shaped lake, pine forests, and dramatic cloud-filled cliffs.',
    bestTimeToExplore: 'October to June; morning walks along Coaker’s Walk and cycling around Kodai Lake.',
    placesToVisit: [
      {
        name: 'Coaker’s Walk & Pillar Rocks',
        tag: 'Viewpoint',
        description: '1 km cliffside walkway and trio of 122-metre vertical granite boulders rising from mist.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Kodai Lake & Bryant Park',
        tag: 'Lakefront',
        description: 'Cycling loop around the star-shaped manmade lake and blooming botanical garden.',
        estHours: '2 hrs',
      },
      {
        name: 'Guna Caves & Pine Forest (Vattakanal)',
        tag: 'Forest',
        description: 'Moss-draped shola root trails and serene valley views in Vattakanal.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Homemade Dark Chocolate & Cheese (Kodai Cheese)',
        description: 'Artisanal hill cheeses, truffles, and eucalyptus honey.',
        priceRange: '₹150 - ₹350',
      },
      {
        name: 'Hot Mushroom Soup & Tibetan Thukpa',
        description: 'Steaming hillside bowls perfect when evening fog sweeps over the lake.',
        priceRange: '₹120 - ₹260',
      },
      {
        name: 'Shakshuka & Wood-Fired Pizza (Vattakanal)',
        description: 'Cozy cliffside cafe brunches overlooking the Dolphin’s Nose valley.',
        priceRange: '₹220 - ₹440',
      },
    ],
    travelTips: [
      'Walk Coaker’s Walk before 10:00 AM for clear plains views before midday mist rolls in.',
      'Avoid feeding wild bison/gaur along quiet Vattakanal roads—keep a respectful distance.',
      'Check if seasonal e-pass registration is active before driving up the ghat.',
    ],
  },
  thiruvananthapuram: {
    name: 'Thiruvananthapuram',
    lat: 8.5241,
    lng: 76.9366,
    summary:
      'Kerala’s coastal capital combines the gold-vaulted Padmanabhaswamy Temple, Napier Museum heritage, and nearby crescent beaches at Kovalam.',
    bestTimeToExplore: 'October to March; sunset along Kovalam Lighthouse Beach or Shanghumugham.',
    placesToVisit: [
      {
        name: 'Sree Padmanabhaswamy Temple',
        tag: 'Heritage',
        description: 'Towering Dravidian shrine adorned with gold-plated gopuram and stone corridors.',
        estHours: '2 hrs',
      },
      {
        name: 'Napier Museum & Kuthiramalika Palace',
        tag: 'Museum',
        description: '19th-century Indo-Saracenic art gallery and Travancore palace of carved horses.',
        estHours: '2 hrs',
      },
      {
        name: 'Kovalam Lighthouse Beach',
        tag: 'Beach',
        description: 'Crescent coastal bay crowned by a striped red-and-white lighthouse 30 min south.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kerala Sadya (Mothers Veg Plaza)',
        description: '20+ traditional vegetarian dishes served piping hot on a fresh banana leaf.',
        priceRange: '₹200 - ₹380',
      },
      {
        name: 'Appam, Mutton Stew & Boli Payasam',
        description: 'Sweet lentil-filled flatbread paired with warm vermicelli milk pudding.',
        priceRange: '₹140 - ₹300',
      },
      {
        name: 'Kovalam Grilled Pomfret',
        description: 'Freshly caught coastal fish grilled with Kerala spices overlooking the surf.',
        priceRange: '₹400 - ₹750',
      },
    ],
    travelTips: [
      'Traditional dress (mundu/dhoti for men, saree/long skirt for women) is mandatory inside Padmanabhaswamy Temple.',
      'Check Napier Museum’s closed day (Mondays) before visiting.',
      'Combine Kovalam and Poovar mangrove backwaters in one relaxed southern loop.',
    ],
  },
  visakhapatnam: {
    name: 'Visakhapatnam',
    lat: 17.6868,
    lng: 83.2185,
    summary:
      'Andhra’s scenic port city sits between Eastern Ghats hills and the Bay of Bengal, boasting submarine museums, clifftop parks, and Araku coffee valleys.',
    bestTimeToExplore: 'October to March; sunrise walks along RK Beach and sunset from Kailasagiri.',
    placesToVisit: [
      {
        name: 'RK Beach & INS Kursura Submarine Museum',
        tag: 'Coast & Museum',
        description: 'Walk inside a real decommissioned Indian Navy submarine right on the beach road.',
        estHours: '2 hrs',
      },
      {
        name: 'Kailasagiri Hilltop Park & Rushikonda',
        tag: 'Viewpoint & Beach',
        description: 'Ropeway-linked coastal ridge overlooking sweeping golden bays.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Borra Caves & Araku Valley (Day Trip)',
        tag: 'Highlands',
        description: 'Million-year-old limestone stalactite caves and tribal coffee plantations.',
        estHours: 'Full day',
      },
    ],
    localFood: [
      {
        name: 'Bongulo Chicken & Bamboo Biryani',
        description: 'Araku-style tribal chicken and aromatic rice slow-cooked inside green bamboo.',
        priceRange: '₹260 - ₹480',
      },
      {
        name: 'Pesarattu Upma & Punugulu',
        description: 'Crispy green-gram dosa stuffed with semolina upma and evening batter fritters.',
        priceRange: '₹70 - ₹150',
      },
      {
        name: 'Muri Mixture (Beach Road)',
        description: 'Tangy puffed-rice street snack tossed with tomatoes, peanuts, and lemon.',
        priceRange: '₹40 - ₹80',
      },
    ],
    travelTips: [
      'Book the Vistadome coach on the Visakhapatnam–Araku morning train weeks ahead for breathtaking tunnels.',
      'Submarine Museum typically opens afternoons on weekdays and all day Sundays (closed Mondays).',
      'Rushikonda Beach offers clean waters and certified water-sports operators.',
    ],
  },
  kochi: {
    name: 'Kochi',
    lat: 9.9312,
    lng: 76.2673,
    summary:
      'Kerala’s historic spice port weaves Dutch palaces, Portuguese cottages, Chinese fishing nets, and vibrant contemporary art cafes across Fort Kochi.',
    bestTimeToExplore: 'November to March; stroll Fort Kochi and Mattancherry between 8:00 AM and sunset.',
    placesToVisit: [
      {
        name: 'Fort Kochi & Chinese Fishing Nets',
        tag: 'Waterfront',
        description: 'Cantilevered teak fishing nets silhouetted against harbor sunsets.',
        estHours: '2 hrs',
      },
      {
        name: 'Jew Town & Mattancherry Palace',
        tag: 'Heritage',
        description: 'Antiques, cardamom warehouses, 16th-century Paradesi Synagogue, and royal murals.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Kathakali Cultural Performance',
        tag: 'Performing Arts',
        description: 'Evening classical dance-drama featuring elaborate live makeup and percussion.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kerala Fish Molee & Appam',
        description: 'Delicate coconut-milk turmeric fish stew paired with lacy fermented hoppers.',
        priceRange: '₹280 - ₹520',
      },
      {
        name: 'Fort Kochi Pepper Crab & Prawns',
        description: 'Fresh harbor catch picked at fishing stalls and grilled at nearby kitchens.',
        priceRange: '₹350 - ₹750',
      },
      {
        name: 'Kashi Art Cafe Cakes & Cold Brew',
        description: 'Specialty Kerala Malabar coffee inside lush heritage courtyard cafes.',
        priceRange: '₹180 - ₹360',
      },
    ],
    travelTips: [
      'Take the sleek electric Kochi Water Metro between High Court, Vypin, and Fort Kochi.',
      'Mattancherry Palace closes Fridays and Synagogue closes Fridays/Saturdays—plan accordingly.',
      'Bring mosquito repellent for quiet evening garden cafes.',
    ],
  },
  pondicherry: {
    name: 'Pondicherry',
    lat: 11.9416,
    lng: 79.8083,
    summary:
      'A serene coastal enclave where mustard-yellow French Quarter villas, bougainvillea-draped lanes, seafront promenades, and Auroville bakeries meet Tamil heritage.',
    bestTimeToExplore: 'October to March; cycle or walk White Town between 7:00 AM and 10:00 AM.',
    placesToVisit: [
      {
        name: 'White Town & Promenade Beach',
        tag: 'Heritage Walk',
        description: 'Colonial French-quarter grid of ochre walls, boutique cafes, and rock-beach boardwalk.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Sri Aurobindo Ashram & Notre Dame',
        tag: 'Spiritual',
        description: 'Flower-decked meditation courtyard and soaring pale-blue Catholic basilica.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Auroville & Serenity Beach',
        tag: 'Community & Coast',
        description: 'Golden Matrimandir viewing path, artisan studios, and morning surf beaches.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Almond Croissants & Baguettes (Baker Street)',
        description: 'Authentic French-style pastries and flaky tarts in White Town.',
        priceRange: '₹150 - ₹320',
      },
      {
        name: 'Pondy Seafood Crepes & Bouillabaisse',
        description: 'Franco-Tamil coastal fusion served in leafy courtyard bistros.',
        priceRange: '₹350 - ₹700',
      },
      {
        name: 'Podi Dosa & Filter Coffee (Mission Street)',
        description: 'Crisp South Indian tiffin right outside the French Quarter.',
        priceRange: '₹90 - ₹180',
      },
    ],
    travelTips: [
      'Register online 2–3 days ahead if you want an Auroville Matrimandir viewing pass.',
      'Promenade (Rock Beach) is pedestrian-only in mornings and evenings—park parallel on Rue Suffren.',
      'Rent a bicycle or scooter to hop comfortably between White Town, Auroville, and Paradise Beach.',
    ],
  },
  // Popular Global Destinations
  kathmandu: {
    name: 'Kathmandu',
    lat: 27.7172,
    lng: 85.324,
    summary:
      'Nepal’s lively Himalayan capital weaves medieval brick Durbar Squares, fluttering prayer flags at Swayambhunath, and bustling Thamel trekking gear alleys.',
    bestTimeToExplore: 'October to December & March to April for crisp valley skies and mountain vistas.',
    placesToVisit: [
      {
        name: 'Boudhanath Stupa',
        tag: 'UNESCO Heritage',
        description: 'Colossal whitewashed Tibetan stupa encircled by butter lamps and rooftop cafes.',
        estHours: '2 hrs',
      },
      {
        name: 'Swayambhunath (Monkey Temple)',
        tag: 'Viewpoint',
        description: 'Hilltop golden spire offering 360-degree views across Kathmandu Valley.',
        estHours: '2 hrs',
      },
      {
        name: 'Patan & Kathmandu Durbar Squares',
        tag: 'Architecture',
        description: 'Intricately carved Newari wooden palaces, pagoda temples, and bronze museums.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Jhol Momos (Buff/Veg)',
        description: 'Steamed Nepali dumplings bathed in warm tangy sesame-tomato soup.',
        priceRange: 'NPR 200 - 450',
      },
      {
        name: 'Newari Samay Baji & Bara',
        description: 'Crisp black-lentil patties, beaten rice, and spiced pickles.',
        priceRange: 'NPR 350 - 700',
      },
      {
        name: 'Thakali Dal Bhat Set',
        description: 'Unlimited lentils, local greens, ghee, and buckwheat pickles.',
        priceRange: 'NPR 450 - 850',
      },
    ],
    travelTips: [
      'Carry a dust mask or buff for busy Kathmandu traffic and carry small NPR notes for taxis.',
      'Keep your Durbar Square entry ticket handy—some squares allow multi-day re-entry with passport stamp.',
      'Eat at Thamel or Jhamsikhel (Patan) for great post-trek bakeries and Nepali kitchens.',
    ],
  },
  pokhara: {
    name: 'Pokhara',
    lat: 28.2096,
    lng: 83.9856,
    summary:
      'Set beside mirror-calm Phewa Lake beneath the dramatic spire of Machapuchare (Fishtail), Pokhara is Nepal’s serene adventure capital.',
    bestTimeToExplore: 'October to April; sunrise at Sarangkot around 5:45 AM for golden Annapurna peaks.',
    placesToVisit: [
      {
        name: 'Phewa Lake & Tal Barahi Boat Ride',
        tag: 'Lake',
        description: 'Row colorful wooden doonga boats reflecting snow-covered Annapurna ridges.',
        estHours: '2 hrs',
      },
      {
        name: 'Sarangkot Sunrise & World Peace Pagoda',
        tag: 'Viewpoint',
        description: 'Twin panoramic ridges framing Pokhara valley and 8,000-metre peaks.',
        estHours: '3 hrs',
      },
      {
        name: 'International Mountain Museum & Devi’s Fall',
        tag: 'Culture & Nature',
        description: 'Fascinating Himalayan mountaineering history paired with subterranean waterfall gorges.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Thakali Khana Set (Lakeside)',
        description: 'Wholesome Himalayan platter with jimbu-tempered dal, mustard greens, and chutney.',
        priceRange: 'NPR 500 - 950',
      },
      {
        name: 'Steamed Momos & Tibetan Thukpa',
        description: 'Freshly handmade dumplings at Lakeside cafes.',
        priceRange: 'NPR 250 - 500',
      },
      {
        name: 'Apple Pie & Himalayan Coffee (AM/PM Cafe)',
        description: 'Freshly roasted Nepali Arabica paired with warm mountain bakery pastries.',
        priceRange: 'NPR 350 - 650',
      },
    ],
    travelTips: [
      'Mornings offer the clearest Annapurna views before afternoon valley clouds build up.',
      'Take the Annapurna Cable Car up to Sarangkot for effortless dawn access.',
      'If hiking short trails like Australian Camp or Poon Hill, arrange TIMS/ACAP permits in Pokhara first.',
    ],
  },
  bangkok: {
    name: 'Bangkok',
    lat: 13.7563,
    lng: 100.5018,
    summary:
      'Thailand’s electric capital blends gilded riverside temples, Chao Phraya ferries, skytrains, and world-leading night markets and street kitchens.',
    bestTimeToExplore: 'November to February; start Grand Palace at 8:30 AM and hit Chinatown after 6:00 PM.',
    placesToVisit: [
      {
        name: 'Grand Palace & Wat Pho (Reclining Buddha)',
        tag: 'Landmarks',
        description: 'Glittering royal temple spires and the 46-metre gold-plated Reclining Buddha.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Wat Arun (Temple of Dawn)',
        tag: 'Riverside',
        description: 'Porcelain-inlaid riverside khmer-style prang stunning at sunset from across the river.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Yaowarat (Chinatown) & Chatuchak Market',
        tag: 'Markets',
        description: 'Neon street-food paradise at night and sprawling weekend bazaar.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Pad Thai & Boat Noodles',
        description: 'Tamarind-glazed stir-fried rice noodles with crushed peanuts, lime, and chives.',
        priceRange: '฿60 - ฿180',
      },
      {
        name: 'Tom Yum Goong & Green Curry',
        description: 'Fragrant lemongrass-galangal shrimp broth and creamy Thai basil coconut curry.',
        priceRange: '฿150 - ฿350',
      },
      {
        name: 'Mango Sticky Rice (Khao Niao Mamuang)',
        description: 'Sweet Nam Dok Mai mango paired with warm coconut-milk glutinous rice.',
        priceRange: '฿80 - ฿160',
      },
    ],
    travelTips: [
      'Use BTS Skytrain, MRT Blue Line, and Chao Phraya orange-flag boats to beat gridlocked avenues.',
      'Cover shoulders and knees (no ripped jeans or tank tops) before entering the Grand Palace.',
      'Carry Thai Baht cash for street food stalls and Tuk-Tuk negotiations (or use Grab app).',
    ],
  },
  phuket: {
    name: 'Phuket',
    lat: 7.8804,
    lng: 98.3923,
    summary:
      'Thailand’s largest island mixes limestone-bay island-hopping to Phi Phi and Phang Nga, colorful Sino-Portuguese Old Town streets, and sunset beaches.',
    bestTimeToExplore: 'November to April for calm Andaman seas and sunny island boat trips.',
    placesToVisit: [
      {
        name: 'Phuket Old Town (Thalang Road)',
        tag: 'Heritage',
        description: 'Pastel Sino-Portuguese shophouses, specialty cafes, and Sunday Walking Street market.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Phi Phi or Phang Nga Bay Boat Tour',
        tag: 'Island Hopping',
        description: 'Emerald lagoons, dramatic karst sea cliffs, and clear snorkeling reefs.',
        estHours: 'Full day',
      },
      {
        name: 'Big Buddha & Promthep Cape',
        tag: 'Viewpoint',
        description: '45-metre white marble hilltop statue and southern Andaman sunset headland.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mee Hokkien & Moo Hong',
        description: 'Phuket’s signature wok-tossed yellow noodles and braised spiced belly dishes.',
        priceRange: '฿90 - ฿220',
      },
      {
        name: 'Som Tam & Grilled Seafood',
        description: 'Fiery green papaya salad paired with charcoal-grilled market prawns and squid.',
        priceRange: '฿180 - ฿450',
      },
      {
        name: 'Oh Aew (Shaved Ice Jelly)',
        description: 'Refreshing banana-seed jelly dessert with red beans on Thalang Road.',
        priceRange: '฿40 - ฿90',
      },
    ],
    travelTips: [
      'Book early-bird Phi Phi speedboats to arrive at Maya Bay before midday tour crowds.',
      'Stay in Kata, Karon, or Kamala for calmer beaches than bustling Patong.',
      'Use Grab or Bolt apps for transparent fixed taxi fares across island beaches.',
    ],
  },
  bali: {
    name: 'Bali',
    lat: -8.4095,
    lng: 115.1889,
    summary:
      'The Island of the Gods pairs terraced Ubud rice paddies and clifftop sea temples with surf breaks, beach clubs, and flower-petal hospitality.',
    bestTimeToExplore: 'April to October (dry season); split days between Ubud’s jungle hills and Uluwatu/Canggu coasts.',
    placesToVisit: [
      {
        name: 'Tegalalang Rice Terraces & Ubud Sacred Forest',
        tag: 'Nature',
        description: 'Iconic emerald stepped paddies, jungle swings, and ancient moss-covered temples.',
        estHours: '3 hrs',
      },
      {
        name: 'Uluwatu Temple & Kecak Fire Dance',
        tag: 'Cliff & Culture',
        description: 'Dramatic 70-metre sea-cliff shrine hosting hypnotic sunset chorus performances.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Nusa Penida / Tanah Lot Sunset',
        tag: 'Coastline',
        description: 'Sculpted coastal cliffs and wave-washed volcanic offshore sea temple.',
        estHours: '4 hrs',
      },
    ],
    localFood: [
      {
        name: 'Nasi Campur & Mie Goreng',
        description: 'Balinese mixed rice plate with tempeh, sambal matah, satay, and spiced greens.',
        priceRange: 'IDR 45k - 110k',
      },
      {
        name: 'Sate Lilit & Bebek Betutu',
        description: 'Lemongrass-skewered spiced minced skewers and slow-roasted Balinese spice dishes.',
        priceRange: 'IDR 70k - 180k',
      },
      {
        name: 'Smoothie Bowls & Balinese Kintamani Coffee',
        description: 'Vibrant tropical dragonfruit bowls at Ubud and Canggu cafes.',
        priceRange: 'IDR 60k - 130k',
      },
    ],
    travelTips: [
      'Traffic between Canggu, Seminyak, and Ubud is heavy—group sights by region each day.',
      'Carry sarongs or rent at temple entrances and guard sunglasses around Uluwatu monkeys.',
      'Install Grab or Gojek for easy rides and food delivery, and carry small IDR notes for parking.',
    ],
  },
  singapore: {
    name: 'Singapore',
    lat: 1.3521,
    lng: 103.8198,
    summary:
      'An ultra-clean futuristic garden city-state where Supertrees, colonial shophouses, world-class transit, and Michelin-recognized hawker centers coexist effortlessly.',
    bestTimeToExplore: 'Year-round; explore outdoor gardens early morning or after 5:30 PM to avoid tropical humidity.',
    placesToVisit: [
      {
        name: 'Gardens by the Bay & Marina Bay Sands',
        tag: 'Iconic',
        description: 'Cooled Cloud Forest dome, Skyway bridges, and nightly Supertree light symphony.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Jewel Changi & Merlion Waterfront',
        tag: 'Landmark',
        description: 'Indoor Rain Vortex waterfall and sweeping bay promenade walks.',
        estHours: '2 hrs',
      },
      {
        name: 'Chinatown, Little India & Kampong Glam',
        tag: 'Heritage',
        description: 'Colorful shophouse alleys, Sultan Mosque, and vibrant street murals on Haji Lane.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Hainanese Chicken Rice (Maxwell / Tian Tian)',
        description: 'Silky poached chicken over fragrant pandan-garlic rice with chili-ginger dips.',
        priceRange: 'SGD 5 - 10',
      },
      {
        name: 'Laksa & Char Kway Teow',
        description: 'Spicy coconut-curry noodle soup and smoky wok-fried flat rice noodles.',
        priceRange: 'SGD 6 - 12',
      },
      {
        name: 'Kaya Toast & Kopi (Ya Kun)',
        description: 'Crisp charcoal toast with coconut-egg jam, butter, soft eggs, and condensed coffee.',
        priceRange: 'SGD 5 - 9',
      },
    ],
    travelTips: [
      'Tap any contactless Visa/Mastercard directly at MRT gates and buses—no need for a separate transit card.',
      'Bring a light cardigan; malls and MRT trains are heavily air-conditioned.',
      'Eat at hawker centers (Maxwell, Lau Pa Sat, Old Airport Road) for extraordinary value and variety.',
    ],
  },
  dubai: {
    name: 'Dubai',
    lat: 25.2048,
    lng: 55.2708,
    summary:
      'A dazzling desert metropolis pairing record-shattering skyscrapers and futuristic museums with historic Al Fahidi wind-towers, spice souks, and golden dunes.',
    bestTimeToExplore: 'November to March; schedule outdoor souks and desert safaris in late afternoon.',
    placesToVisit: [
      {
        name: 'Burj Khalifa, Dubai Fountain & Dubai Mall',
        tag: 'Skyline',
        description: 'World’s tallest tower observation decks overlooking choreographed sunset fountains.',
        estHours: '3 hrs',
      },
      {
        name: 'Al Fahidi Historical District & Gold/Spice Souk',
        tag: 'Old Dubai',
        description: 'Traditional coral-stone lanes and AED 1 wooden abra boat crossings over Dubai Creek.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Museum of the Future & Desert Safari',
        tag: 'Innovation & Dunes',
        description: 'Calligraphy-clad architectural icon paired with red-dune sunset camp dinners.',
        estHours: '5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Shawarma & Al Ustad Kebabs',
        description: 'Garlic-drizzled shaved wraps and saffron-marinated Iranian charcoal skewers in Al Fahidi.',
        priceRange: 'AED 15 - 55',
      },
      {
        name: 'Emirati Luqaimat & Karak Chai',
        description: 'Crisp golden dough dumplings drizzled with date syrup alongside spiced cardamom tea.',
        priceRange: 'AED 12 - 30',
      },
      {
        name: 'Machboos & Kunafa',
        description: 'Spiced Gulf rice dish and warm cheese pastry soaked in orange-blossom syrup.',
        priceRange: 'AED 35 - 80',
      },
    ],
    travelTips: [
      'Book Museum of the Future and Burj Khalifa At The Top sunset slots 2–3 weeks in advance.',
      'Get a Nol Silver Card for fast Dubai Metro Red/Green line commutes across the city.',
      'Cross Dubai Creek via traditional abra ferry for just 1 AED cash.',
    ],
  },
  tokyo: {
    name: 'Tokyo',
    lat: 35.6762,
    lng: 139.6503,
    summary:
      'Japan’s mesmerizing capital seamlessly layers tranquil cedar-lined Meiji shrines and Edo alleys alongside neon crossings, precision rail, and world-best ramen.',
    bestTimeToExplore: 'March to May (sakura) & October to November (autumn foliage); start Tsukiji or Senso-ji early.',
    placesToVisit: [
      {
        name: 'Senso-ji Temple & Asakusa',
        tag: 'Historic Tokyo',
        description: 'Tokyo’s oldest Buddhist temple approached via lively Nakamise snack street.',
        estHours: '2 hrs',
      },
      {
        name: 'Meiji Jingu, Harajuku & Shibuya Crossing',
        tag: 'Culture & Neon',
        description: 'Forested Shinto sanctuary minutes away from the world’s busiest scramble crossing.',
        estHours: '3.5 hrs',
      },
      {
        name: 'TeamLab Planets / Tsukiji Outer Market',
        tag: 'Art & Food',
        description: 'Immersive barefoot digital art museum and bustling morning seafood market stalls.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Tonkotsu / Shoyu Ramen',
        description: 'Rich slow-simmered broth, springy wheat noodles, soft-boiled ajitama egg, and nori.',
        priceRange: '¥950 - ¥1,600',
      },
      {
        name: 'Fresh Conveyor / Counter Sushi',
        description: 'Seasonal nigiri from Toyosu fishermen served at standing bars or Tsukiji.',
        priceRange: '¥1,500 - ¥4,000',
      },
      {
        name: 'Matcha Soft Serve & Konbini Onigiri',
        description: 'Crisp seaweed rice triangles and intensely rich Uji green-tea parfaits.',
        priceRange: '¥200 - ¥800',
      },
    ],
    travelTips: [
      'Add a digital Suica or PASMO card to Apple/Google Wallet for effortless JR/Metro taps and vending machines.',
      'Book TeamLab and Shibuya Sky sunset slots weeks ahead online.',
      'Carry a small trash pouch in your daypack—public rubbish bins are rare on Tokyo streets.',
    ],
  },
  kyoto: {
    name: 'Kyoto',
    lat: 35.0116,
    lng: 135.7681,
    summary:
      'Japan’s imperial capital preserves over 1,600 Buddhist temples, vermilion torii mountain trails, Arashiyama bamboo groves, and wooden geisha quarters.',
    bestTimeToExplore: 'March–April & November; arrive at Fushimi Inari or Arashiyama before 7:30 AM.',
    placesToVisit: [
      {
        name: 'Fushimi Inari Taisha',
        tag: 'Shrine Trail',
        description: 'Thousands of vermilion torii gates winding smoothly up forested Mount Inari.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Arashiyama Bamboo Grove & Tenryu-ji',
        tag: 'Nature & Zen',
        description: 'Towering emerald bamboo stalks beside riverside bridges and Zen rock gardens.',
        estHours: '3 hrs',
      },
      {
        name: 'Kiyomizu-dera & Gion District',
        tag: 'Heritage',
        description: 'Wooden hillside temple stage overlooking Kyoto and lantern-lit wooden machiya lanes.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Matcha Sweets & Tofu Kaiseki',
        description: 'Silky Yudofu simmered tofu and roasted hojicha/matcha desserts in Uji and Gion.',
        priceRange: '¥1,200 - ¥3,200',
      },
      {
        name: 'Nishiki Market Skewers & Tamagoyaki',
        description: '400-year-old covered food alley featuring grilled mochi, yuba, and rolled omelette.',
        priceRange: '¥500 - ¥1,500',
      },
      {
        name: 'Katsudon & Kyoto Ramen',
        description: 'Comforting rice bowls and rich chicken-broth ramen around Kyoto Station.',
        priceRange: '¥1,000 - ¥1,800',
      },
    ],
    travelTips: [
      'Beat tour-bus crowds completely by visiting Fushimi Inari and Arashiyama at dawn (6:30–7:30 AM).',
      'Respect Gion private-alley signs and never photograph geiko/maiko without explicit permission.',
      'Prefer trains (JR/Keihan/Hankyu) over city buses during peak afternoon rush.',
    ],
  },
  paris: {
    name: 'Paris',
    lat: 48.8566,
    lng: 2.3522,
    summary:
      'The City of Light charms with Haussmannian boulevards, riverside bookstalls along the Seine, world-treasure art museums, and corner patisseries.',
    bestTimeToExplore: 'April to June & September to October; early morning Seine walks and Eiffel Tower twilight.',
    placesToVisit: [
      {
        name: 'Eiffel Tower & Champ de Mars',
        tag: 'Iconic',
        description: 'Iron lattice icon sparkling on the hour after dusk beside riverside walkways.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Louvre Museum & Tuileries Garden',
        tag: 'Art & History',
        description: 'Glass pyramid entrance into the world’s largest art collection and formal palace lawns.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Montmartre & Sacré-Cœur',
        tag: 'Neighborhood',
        description: 'Cobblestone artists’ hilltop village crowned by a white-domed basilica.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Butter Croissant & Pain au Chocolat',
        description: 'Flaky laminated pastries fresh from neighborhood boulangeries.',
        priceRange: '€2 - €5',
      },
      {
        name: 'Steak Frites / Ratatouille & Crêpes',
        description: 'Classic left-bank bistro plates and warm Nutella or buckwheat galettes.',
        priceRange: '€14 - €32',
      },
      {
        name: 'Macarons & French Onion Soup',
        description: 'Delicate meringue cookies and bubbling Gruyère-topped bistro soup.',
        priceRange: '€10 - €24',
      },
    ],
    travelTips: [
      'Reserve timed Louvre and Eiffel Tower summit tickets weeks online—walk-up queues sell out.',
      'Use the Paris Metro (Navigo Easy pass / contactless phone card) and keep bags zipped at major hubs.',
      'Greet shopkeepers with a polite "Bonjour" before asking questions in cafés and bakeries.',
    ],
  },
  london: {
    name: 'London',
    lat: 51.5072,
    lng: -0.1276,
    summary:
      'A historic yet fiercely modern metropolis uniting royal palaces, free world-class museums, West End theatres, Thames bridges, and vibrant food markets.',
    bestTimeToExplore: 'May to September for long daylight hours; December for festive Oxford Street lights.',
    placesToVisit: [
      {
        name: 'Tower of London & Tower Bridge',
        tag: 'Heritage',
        description: '1,000-year-old riverside fortress housing the Crown Jewels beside the iconic bascule bridge.',
        estHours: '3 hrs',
      },
      {
        name: 'British Museum & Covent Garden',
        tag: 'Museum & Plaza',
        description: 'Free global antiquities collection followed by lively street performers and boutiques.',
        estHours: '3 hrs',
      },
      {
        name: 'Westminster, Big Ben & South Bank',
        tag: 'River Walk',
        description: 'Thames-side stroll past Parliament, London Eye, and Tate Modern.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Borough Market Street Eats',
        description: 'Sizzling paella, artisanal grilled cheese, and fresh salt-beef bagels under railway arches.',
        priceRange: '£8 - £18',
      },
      {
        name: 'Fish & Chips with Mushy Peas',
        description: 'Crisp beer-battered cod and thick-cut chips with malt vinegar at classic pubs.',
        priceRange: '£14 - £24',
      },
      {
        name: 'Dishoom / Brick Lane Curries & Sunday Roast',
        description: 'Iconic London black daal, bacon naan rolls, or Yorkshire pudding roast dinners.',
        priceRange: '£16 - £30',
      },
    ],
    travelTips: [
      'Tap any contactless card or mobile wallet on Tube and red buses—daily fare caps apply automatically.',
      'Reserve free timed entry tickets online for the British Museum, Natural History Museum, and Sky Garden.',
      'Always pack a compact folding umbrella; London showers appear unexpectedly in any season.',
    ],
  },
  zurich: {
    name: 'Zurich',
    lat: 47.3769,
    lng: 8.5417,
    summary:
      'Set where the crystal Limmat River meets Lake Zurich against distant Alps, Switzerland’s financial hub delights with medieval guilds, cafes, and lakeside promenades.',
    bestTimeToExplore: 'May to September for lakeside swims & Alpine day trips; December for Christmas markets.',
    placesToVisit: [
      {
        name: 'Altstadt (Old Town) & Grossmünster',
        tag: 'Old Town',
        description: 'Cobblestone medieval alleys, Fraumünster Chagall stained glass, and twin cathedral towers.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Lake Zurich Promenade & Boat Cruise',
        tag: 'Lakefront',
        description: 'Swan-filled boardwalk and public ferries toward Lindt Home of Chocolate.',
        estHours: '2 hrs',
      },
      {
        name: 'Uetliberg Mountain Panorama',
        tag: 'Viewpoint',
        description: '20-minute S-Bahn ride up to Zurich’s house mountain overlooking city, lake, and Alps.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Zürcher Geschnetzeltes & Rösti',
        description: 'Creamy mushroom-and-herb sauce paired with golden crispy shredded potato cake.',
        priceRange: 'CHF 28 - 48',
      },
      {
        name: 'Swiss Cheese Fondue',
        description: 'Bubbling Gruyère and Emmental pot served with crusty bread cubes.',
        priceRange: 'CHF 28 - 42',
      },
      {
        name: 'Luxemburgerli & Hot Chocolate (Sprüngli)',
        description: 'Feather-light mini macarons and rich Swiss chocolate along Bahnhofstrasse.',
        priceRange: 'CHF 8 - 18',
      },
    ],
    travelTips: [
      'Drink freely from Zurich’s 1,200+ public fountains—the water is fresh alpine-quality drinking water.',
      'Use a Zurich Card or SBB EasyRide app for effortless trams, lake boats, and Uetliberg trains.',
      'Most supermarkets (Migros/Coop) offer great ready-to-eat salads and sandwiches for budget lunches.',
    ],
  },
  istanbul: {
    name: 'Istanbul',
    lat: 41.0082,
    lng: 28.9784,
    summary:
      'Straddling Europe and Asia across the Bosphorus Strait, Istanbul dazzles with Byzantine domes, Ottoman palaces, spice bazaars, and ferry-crossing culture.',
    bestTimeToExplore: 'April to May & September to November; take a sunset Bosphorus ferry between Karaköy and Kadıköy.',
    placesToVisit: [
      {
        name: 'Hagia Sophia & Blue Mosque (Sultanahmet)',
        tag: 'Monumental',
        description: 'Colossal sixth-century domes and exquisite blue Iznik-tiled imperial courtyards.',
        estHours: '3 hrs',
      },
      {
        name: 'Topkapi Palace & Basilica Cistern',
        tag: 'Imperial',
        description: 'Ottoman sultans’ jewel-filled pavilions and atmospheric underground Roman columns.',
        estHours: '3 hrs',
      },
      {
        name: 'Grand Bazaar & Bosphorus Ferry',
        tag: 'Bazaar & Strait',
        description: '4,000-shop vaulted labyrinth followed by breezy tea-sipping ferries to Asia.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Simit, Menemen & Turkish Tea',
        description: 'Sesame-crusted bread rings and spiced scrambled eggs with tulip-glass black tea.',
        priceRange: '₺120 - ₺300',
      },
      {
        name: 'Iskender Kebab & Balık Ekmek',
        description: 'Freshly grilled Bosphorus fish sandwiches at Eminönü and butter-tomato kebab platters.',
        priceRange: '₺220 - ₺550',
      },
      {
        name: 'Pistachio Baklava & Kunefe',
        description: 'Crisp honeyed phyllo pastry packed with Antep pistachios at Karaköy Güllüoğlu.',
        priceRange: '₺150 - ₺350',
      },
    ],
    travelTips: [
      'Pick up an Istanbulkart at tram stations to ride the T1 tram, Metro, Funicular, and public Bosphorus ferries.',
      'Women should carry a light headscarf for mosque entries; shoes are removed inside.',
      'Spend an evening across the water in Kadıköy (Asian side) for vibrant cafes and local pricing.',
    ],
  },
  // Additional popular Indian & Global destinations to exceed 75+ destinations
  'kuala lumpur': {
    name: 'Kuala Lumpur',
    lat: 3.139,
    lng: 101.6869,
    summary:
      'Malaysia’s vibrant capital blends soaring Petronas Twin Towers, limestone Batu Caves, colonial squares, and irresistible hawker night markets.',
    bestTimeToExplore: 'May to July & December to February; reach Batu Caves early at 8:00 AM.',
    placesToVisit: [
      {
        name: 'Petronas Twin Towers & KLCC Park',
        tag: 'Skyline',
        description: '88-story steel icons framed by tropical fountains and evening light shows.',
        estHours: '2 hrs',
      },
      {
        name: 'Batu Caves',
        tag: 'Landmark',
        description: '272 rainbow-painted steps climbing into towering limestone temple caverns.',
        estHours: '2 hrs',
      },
      {
        name: 'Jalan Alor & Chinatown (Petaling Street)',
        tag: 'Night Market',
        description: 'Sizzling street-food avenue and heritage murals at Kwai Chai Hong.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Nasi Lemak & Roti Canai',
        description: 'Fragrant coconut rice with sambal, crispy anchovies, and flaky griddled flatbread.',
        priceRange: 'MYR 8 - 20',
      },
      {
        name: 'Char Kway Teow & Satay',
        description: 'Smoky wok-charred rice noodles and peanut-sauced skewers on Jalan Alor.',
        priceRange: 'MYR 12 - 28',
      },
      {
        name: 'Teh Tarik & Cendol',
        description: 'Frothy pulled milk tea and shaved ice drizzled with palm sugar.',
        priceRange: 'MYR 5 - 12',
      },
    ],
    travelTips: [
      'Take the KTM Komuter train from KL Sentral straight to Batu Caves in 30 minutes.',
      'Download Grab for cheap, reliable city rides during afternoon tropical downpours.',
      'Dress modestly (cover knees and shoulders) before climbing Batu Caves.',
    ],
  },
  hanoi: {
    name: 'Hanoi',
    lat: 21.0278,
    lng: 105.8342,
    summary:
      'Vietnam’s thousand-year-old capital buzzes with Old Quarter scooter lanes, tranquil Hoan Kiem Lake, French-colonial villas, and aromatic egg coffee.',
    bestTimeToExplore: 'October to April; morning walks around Hoan Kiem Lake and evening Old Quarter dining.',
    placesToVisit: [
      {
        name: 'Hoan Kiem Lake & Old Quarter',
        tag: 'Historic Core',
        description: 'Jade lake pagoda and 36 traditional craft guilds filled with street food.',
        estHours: '3 hrs',
      },
      {
        name: 'Temple of Literature',
        tag: 'Heritage',
        description: 'Serene 11th-century courtyard university framed by lotus ponds and stone stelae.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Train Street & French Quarter',
        tag: 'Iconic',
        description: 'Narrow trackside cafes and grand opera-house avenues.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Pho Bo & Bun Cha',
        description: 'Star-anise beef noodle soup and charcoal-grilled patties dipped in sweet-tart herb broth.',
        priceRange: '₫45k - ₫90k',
      },
      {
        name: 'Banh Mi',
        description: 'Crisp airy Vietnamese baguette stuffed with pickled carrots, herbs, and savory fillings.',
        priceRange: '₫25k - ₫50k',
      },
      {
        name: 'Ca Phe Trung (Egg Coffee)',
        description: 'Velvety whipped egg-yolk cream layered over strong Vietnamese drip coffee.',
        priceRange: '₫35k - ₫65k',
      },
    ],
    travelTips: [
      'Cross busy Hanoi streets at a slow, steady pace—scooters smoothly steer around predictable movement.',
      'Weekend nights turn Hoan Kiem Lake perimeter into a lively car-free walking zone.',
      'Hanoi is the hub for Ha Long Bay, Ninh Binh, and Sapa excursions.',
    ],
  },
  rome: {
    name: 'Rome',
    lat: 41.9028,
    lng: 12.4964,
    summary:
      'The Eternal City layers 2,000-year-old Colosseum arches and Renaissance fountains beside lively Trastevere trattorias and artisanal gelato.',
    bestTimeToExplore: 'April to June & September to October; hit Trevi Fountain by 7:00 AM.',
    placesToVisit: [
      {
        name: 'Colosseum & Roman Forum',
        tag: 'Antiquity',
        description: 'Iconic gladiator amphitheatre overlooking ancient imperial temple ruins.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Vatican Museums & St. Peter’s Basilica',
        tag: 'Art & Faith',
        description: 'Sistine Chapel frescoes and Michelangelo’s soaring basilica dome.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Pantheon, Trevi Fountain & Trastevere',
        tag: 'Evening Stroll',
        description: 'Open-oculus Roman dome, baroque fountain, and ivy-covered dining alleys.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Cacio e Pepe & Carbonara',
        description: 'Silky Pecorino Romano and cracked black-pepper pasta classics.',
        priceRange: '€13 - €22',
      },
      {
        name: 'Supplì & Pizza al Taglio',
        description: 'Crispy fried tomato-mozzarella rice balls and Roman square-cut pizza slices.',
        priceRange: '€4 - €10',
      },
      {
        name: 'Artisanal Gelato',
        description: 'Rich pistachio and stracciatella scoops from historic gelaterias.',
        priceRange: '€3.5 - €6',
      },
    ],
    travelTips: [
      'Book Colosseum and Vatican Museums tickets on official sites at least 30 days ahead.',
      'Refill water bottles at Rome’s cold "nasoni" street drinking fountains.',
      'Wear cushioned walking shoes for Rome’s uneven cobblestone streets.',
    ],
  },
  amsterdam: {
    name: 'Amsterdam',
    lat: 52.3676,
    lng: 4.9041,
    summary:
      'A picturesque ring of 17th-century UNESCO canals lined with gabled townhouses, world-class Dutch masters museums, cycling bridges, and cozy brown cafes.',
    bestTimeToExplore: 'April to May (tulips) & June to September; sunset canal cruises.',
    placesToVisit: [
      {
        name: 'Rijksmuseum & Van Gogh Museum',
        tag: 'Museums',
        description: 'Rembrandt’s Night Watch and vibrant Van Gogh masterpieces at Museumplein.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Jordaan Canals & Anne Frank House',
        tag: 'Heritage',
        description: 'Tree-lined brick bridges, indie boutiques, and poignant wartime museum.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Canal Boat Cruise & Vondelpark',
        tag: 'Relax',
        description: 'Open-boat glides under illuminated bridges and green urban cycling trails.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Stroopwafel & Poffertjes',
        description: 'Warm caramel-filled wafer cookies and fluffy mini Dutch pancakes at Albert Cuyp Market.',
        priceRange: '€4 - €9',
      },
      {
        name: 'Bitterballen & Gouda Cheese',
        description: 'Crispy gravy croquettes with mustard and aged Dutch cheese wheels.',
        priceRange: '€9 - €16',
      },
      {
        name: 'Dutch Apple Pie (Winkel 43)',
        description: 'Thick cinnamon-apple tart topped with fresh whipped cream in Jordaan.',
        priceRange: '€6 - €10',
      },
    ],
    travelTips: [
      'Book Anne Frank House (Tuesday 10 AM CET drops 6 weeks out) and Van Gogh Museum strictly in advance.',
      'Never walk in red-paved bicycle lanes—look both ways before stepping off curbs.',
      'Use contactless cards on GVB trams, ferries, and Centraal Station trains.',
    ],
  },
  barcelona: {
    name: 'Barcelona',
    lat: 41.3874,
    lng: 2.1686,
    summary:
      'Catalonia’s sunlit Mediterranean hub pairs Antoni Gaudí’s surreal spires and Gothic Quarter alleys with lively tapas bars and city beaches.',
    bestTimeToExplore: 'May to June & September to October; morning light inside Sagrada Família.',
    placesToVisit: [
      {
        name: 'La Sagrada Família',
        tag: 'Architecture',
        description: 'Gaudí’s towering stained-glass basilica glowing with rainbow forest-like columns.',
        estHours: '2 hrs',
      },
      {
        name: 'Park Güell & Casa Batlló',
        tag: 'Modernisme',
        description: 'Mosaic-tiled hilltop park overlooking the Mediterranean and undulating facade.',
        estHours: '3 hrs',
      },
      {
        name: 'Gothic Quarter & Barceloneta Beach',
        tag: 'Old Town & Sea',
        description: 'Medieval stone plazas leading straight down to sandy seafront promenades.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Patatas Bravas & Pan con Tomate',
        description: 'Crisp fried potatoes with smoky paprika aioli and tomato-rubbed toasted bread.',
        priceRange: '€8 - €16',
      },
      {
        name: 'Seafood Paella & Fideuà',
        description: 'Saffron rice or toasted short noodles simmered with coastal prawns and mussels.',
        priceRange: '€18 - €30',
      },
      {
        name: 'Churros con Chocolate (El Xampanyet / Petritxol)',
        description: 'Crisp fried dough dipped in velvety thick hot chocolate.',
        priceRange: '€5 - €9',
      },
    ],
    travelTips: [
      'Reserve Sagrada Família and Park Güell tickets weeks ahead on official websites.',
      'Keep valuables secure in front pockets along Las Ramblas and Metro lines.',
      'Dinner in Spain starts late (around 8:30–9:30 PM)—enjoy afternoon vermouth & tapas meanwhile.',
    ],
  },
  seoul: {
    name: 'Seoul',
    lat: 37.5665,
    lng: 126.978,
    summary:
      'South Korea’s dynamic capital fuses Joseon-era royal palaces and hanok villages with late-night street food, indie design districts, and Namsan skyline views.',
    bestTimeToExplore: 'April to May & September to November; rent hanbok near Gyeongbokgung Palace.',
    placesToVisit: [
      {
        name: 'Gyeongbokgung Palace & Bukchon Hanok Village',
        tag: 'Heritage',
        description: 'Grand Joseon palace courtyards and preserved traditional tiled-roof hill alleys.',
        estHours: '3 hrs',
      },
      {
        name: 'Myeongdong & N Seoul Tower',
        tag: 'Skyline & Shopping',
        description: 'K-beauty flagship streets and cable car ridge overlooking Seoul’s neon sprawl.',
        estHours: '3 hrs',
      },
      {
        name: 'Gwangjang Market & Hongdae',
        tag: 'Food & Youth Culture',
        description: 'Century-old covered food stalls paired with lively busking lanes.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Bindaetteok & Tteokbokki (Gwangjang Market)',
        description: 'Sizzling mung-bean pancakes and chewy chili-glazed rice cakes.',
        priceRange: '₩6,000 - ₩14,000',
      },
      {
        name: 'Korean BBQ & Bibimbap',
        description: 'Charcoal-grilled cuts with kimchi banchan and sizzling stone-pot rice bowls.',
        priceRange: '₩14,000 - ₩32,000',
      },
      {
        name: 'Hotteok & Bingsu',
        description: 'Cinnamon-brown-sugar stuffed street pancakes and fluffy shaved milk ice.',
        priceRange: '₩3,000 - ₩12,000',
      },
    ],
    travelTips: [
      'Use Naver Map or KakaoMap instead of Google Maps for accurate walking and transit navigation in Korea.',
      'Grab a T-money card at any convenience store for Seoul Subway and buses.',
      'Note Gyeongbokgung Palace closes Tuesdays (Changdeokgung closes Mondays).',
    ],
  },
  'new york': {
    name: 'New York',
    lat: 40.7128,
    lng: -74.006,
    summary:
      'The City That Never Sleeps thrills with iconic skyscrapers, Central Park walks, Brooklyn Bridge skylines, Broadway lights, and global neighborhood eats.',
    bestTimeToExplore: 'April to June & September to November; walk the Brooklyn Bridge from Brooklyn toward Manhattan at dawn.',
    placesToVisit: [
      {
        name: 'Central Park & Metropolitan Museum of Art',
        tag: 'Park & Art',
        description: '843-acre green oasis beside one of the world’s greatest encyclopedic art museums.',
        estHours: '4 hrs',
      },
      {
        name: 'Brooklyn Bridge & DUMBO',
        tag: 'Skyline Walk',
        description: 'Historic gothic-arched pedestrian bridge framing Manhattan’s financial skyline.',
        estHours: '2 hrs',
      },
      {
        name: 'Top of the Rock / High Line & Chelsea',
        tag: 'Views & Walk',
        description: 'Elevated rail-line garden trail and panoramic Empire State skyline deck.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'NYC Thin-Crust Pizza Slice',
        description: 'Crisp foldable cheese or pepperoni slice from classic corner pizzerias.',
        priceRange: '$3 - $7',
      },
      {
        name: 'Everything Bagel with Lox & Cream Cheese',
        description: 'Chewy kettle-boiled New York bagel loaded with scallion schmear.',
        priceRange: '$8 - $16',
      },
      {
        name: 'Halal Cart Platter & Chinatown Dumplings',
        description: 'Late-night spiced rice platters and steaming pork/veg soup dumplings.',
        priceRange: '$8 - $15',
      },
    ],
    travelTips: [
      'Tap any contactless card or phone with OMNY at Subway turnstiles (weekly 7-day fare cap kicks in after 12 rides).',
      'Skip paid Staten Island tourist boats—the iconic orange Staten Island Ferry is free 24/7 with Statue of Liberty views.',
      'Wear comfortable sneakers; walking 15,000+ steps a day happens effortlessly in NYC.',
    ],
  },
  sydney: {
    name: 'Sydney',
    lat: -33.8688,
    lng: 151.2093,
    summary:
      'Australia’s sparkling harbor city blends sail-shaped Opera House architecture, golden surf beaches, coastal cliff trails, and vibrant waterside dining.',
    bestTimeToExplore: 'September to November & March to May; ride the Circular Quay–Manly ferry before sunset.',
    placesToVisit: [
      {
        name: 'Sydney Opera House & Royal Botanic Garden',
        tag: 'Harbor Icon',
        description: 'UNESCO sail shells and harbor-edge eucalyptus paths leading to Mrs Macquarie’s Chair.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Bondi to Coogee Coastal Walk',
        tag: 'Cliff Trail',
        description: 'Breathtaking 6 km ocean-cliff boardwalk linking golden bays and ocean pools.',
        estHours: '2.5 hrs',
      },
      {
        name: 'The Rocks & Harbour Bridge Pylon',
        tag: 'Heritage',
        description: 'Cobblestone colonial pubs, weekend artisan markets, and panoramic bridge lookouts.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Flat White & Smashed Avo Brunch',
        description: 'Specialty Aussie coffee paired with sourdough, poached eggs, and dukkah.',
        priceRange: 'AUD 18 - 28',
      },
      {
        name: 'Sydney Rock Oysters & Fish Tacos',
        description: 'Fresh harbor seafood served at Sydney Fish Market or waterfront pavilions.',
        priceRange: 'AUD 22 - 42',
      },
      {
        name: 'Lamington & Meat Pie',
        description: 'Sponge cake dipped in chocolate-coconut and flaky bakery pies.',
        priceRange: 'AUD 7 - 14',
      },
    ],
    travelTips: [
      'Tap a contactless bank card on ferries, trains, and light rail—Sunday travel has a low daily cap.',
      'Wear broad-spectrum SPF 50+ sunscreen even on breezy harbor days.',
      'Catch the public ferry from Circular Quay to Manly for the best harbor views in town.',
    ],
  },
  // Extra India favorites
  mathura: {
    name: 'Mathura',
    lat: 27.4924,
    lng: 77.6737,
    summary:
      'Set along the Yamuna River, the sacred Braj heartland celebrates ancient temples, vibrant evening Yamuna Aarti, and nearby Vrindavan shrines.',
    bestTimeToExplore: 'October to March; visit Dwarkadhish Temple at morning/evening darshan and Vishram Ghat at dusk.',
    placesToVisit: [
      {
        name: 'Shri Krishna Janmabhoomi & Dwarkadhish Temple',
        tag: 'Spiritual',
        description: 'Revered Braj temples framed by intricately painted Rajasthani arches.',
        estHours: '2 hrs',
      },
      {
        name: 'Vishram Ghat Yamuna Aarti',
        tag: 'Riverfront',
        description: 'Marble riverside steps glowing with evening lamps and devotional hymns.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Prem Mandir & Banke Bihari (Vrindavan)',
        tag: 'Illuminated Shrine',
        description: 'Intricately carved white-marble temple illuminated in shifting twilight colors.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mathura Peda',
        description: 'Caramelized brown-khoya cardamom fudge famous across India.',
        priceRange: '₹120 - ₹280',
      },
      {
        name: 'Bedai, Dubki Aloo & Jalebi',
        description: 'Crisp spiced pooris dipped in tangy potato gravy.',
        priceRange: '₹60 - ₹130',
      },
      {
        name: 'Kulhad Lassi & Thandai',
        description: 'Saffron-almond chilled milk drinks around Vishram Ghat.',
        priceRange: '₹60 - ₹130',
      },
    ],
    travelTips: [
      'Guard eyeglasses and phones tightly around monkeys in Vrindavan’s Banke Bihari lanes.',
      'Mobile phones and cameras are prohibited inside Janmabhoomi—use free cloakrooms.',
      'Combine Mathura & Vrindavan comfortably on a day stop along the Delhi–Agra highway.',
    ],
  },
  kaziranga: {
    name: 'Kaziranga',
    lat: 26.5775,
    lng: 93.1711,
    summary:
      'A UNESCO World Heritage wildlife sanctuary along the Brahmaputra floodplains protecting the world’s largest population of greater one-horned rhinoceroses.',
    bestTimeToExplore: 'November to April (park closes May to October during monsoon floods).',
    placesToVisit: [
      {
        name: 'Kohora (Central) & Bagori (Western) Jeep Safari',
        tag: 'Wildlife Safari',
        description: 'Tall elephant-grass plains teeming with rhinos, wild water buffalo, and swamp deer.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Kaziranga National Orchid Park',
        tag: 'Botanical',
        description: 'Hundreds of rare Northeast orchids alongside Assamese folk dances and bamboo crafts.',
        estHours: '2 hrs',
      },
      {
        name: 'Hathikuli Tea Gardens',
        tag: 'Tea Estate',
        description: 'Organic Assamese tea plantation views bordering the park highway.',
        estHours: '1 hr',
      },
    ],
    localFood: [
      {
        name: 'Assamese Thali (Masor Tenga & Aloo Pitika)',
        description: 'Comforting tangy tomato-fish curry, mashed spiced potatoes, and Joha rice.',
        priceRange: '₹240 - ₹450',
      },
      {
        name: 'Smoked Bamboo Shoot & Herb Curries',
        description: 'Authentic Karbi and Assamese rural flavors around Kohora lodges.',
        priceRange: '₹250 - ₹480',
      },
      {
        name: 'Strong Assam CTC & Orthodox Tea',
        description: 'Rich malty morning brews before 5:30 AM safaris.',
        priceRange: '₹40 - ₹100',
      },
    ],
    travelTips: [
      'Pre-book morning elephant or jeep safaris through your lodge or official Assam Forest counter.',
      'Carry binoculars and warm fleece jackets for breezy open-jeep dawn drives.',
      'Avoid driving fast on NH-715 animal corridors bordering the park.',
    ],
  },
  tawang: {
    name: 'Tawang',
    lat: 27.5861,
    lng: 91.8594,
    summary:
      'Nestled high in Arunachal Pradesh near Sela Pass, Tawang houses India’s largest Buddhist monastery, frozen alpine lakes, and sweeping eastern Himalayan ridges.',
    bestTimeToExplore: 'March to May & September to November; snow covers Sela Pass in winter/early spring.',
    placesToVisit: [
      {
        name: 'Tawang Monastery (Galden Namgey Lhatse)',
        tag: 'Monastery',
        description: '400-year-old hilltop monastic complex overlooking cloud-draped Himalayan valleys.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Sela Pass & Madhuri Lake (Sangetsar)',
        tag: 'Alpine Lakes',
        description: '4,170-metre mountain gateway and pine-trunk glacial lake.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Tawang War Memorial & Nuranang Falls',
        tag: 'Memorial & Cascade',
        description: 'Poignant 1962 monument and thundering 100-metre waterfall near Jang.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Monpa Thukpa & Zan',
        description: 'Hearty millet porridge and warm hand-rolled noodle soup.',
        priceRange: '₹140 - ₹280',
      },
      {
        name: 'Steamed Momos & Butter Tea',
        description: 'Comforting high-altitude snacks around Nehru Market.',
        priceRange: '₹100 - ₹220',
      },
      {
        name: 'Khura (Buckwheat Pancakes) & Churpi',
        description: 'Savory mountain crepes served with tangy fermented yak cheese.',
        priceRange: '₹120 - ₹240',
      },
    ],
    travelTips: [
      'Indian visitors require an Inner Line Permit (ILP) for Arunachal Pradesh—apply online days ahead.',
      'Break the journey from Guwahati at Dirang or Bomdila to acclimatize smoothly.',
      'Pack heavy thermals, lip balm, and postpaid BSNL/Airtel SIMs.',
    ],
  },
  cherrapunji: {
    name: 'Cherrapunji',
    lat: 25.2702,
    lng: 91.7323,
    summary:
      'Known locally as Sohra, this misty Khasi cliff plateau showcases living root bridges, plunging canyon waterfalls, and subterranean limestone caves.',
    bestTimeToExplore: 'October to May for clear cliff views and root-bridge hikes; June–September for dramatic waterfalls.',
    placesToVisit: [
      {
        name: 'Double Decker Living Root Bridge (Nongriat)',
        tag: 'Trek',
        description: 'Two-tiered Ficus elastica root bridge accessed via 3,500 scenic jungle stone steps.',
        estHours: '5 hrs',
      },
      {
        name: 'Nohkalikai Falls & Seven Sisters Falls',
        tag: 'Waterfalls',
        description: 'India’s tallest plunge waterfall dropping 340 metres into an emerald pool.',
        estHours: '2 hrs',
      },
      {
        name: 'Mawsmai Cave & Arwah Cave',
        tag: 'Limestone Caves',
        description: 'Illuminated fossil-rich karst caves winding beneath forested hills.',
        estHours: '1.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Jadoh, Red Rice & Pork/Veg Curry',
        description: 'Fragrant spiced Khasi rice dish served with local chutneys.',
        priceRange: '₹180 - ₹340',
      },
      {
        name: 'Sohra Khasi Mandarin Honey Tea',
        description: 'Warm local citrus-honey infusion after misty canyon treks.',
        priceRange: '₹60 - ₹120',
      },
      {
        name: 'Pukhlein & Dohneiiong',
        description: 'Sweet fried jaggery rice cakes and black-sesame curries.',
        priceRange: '₹120 - ₹260',
      },
    ],
    travelTips: [
      'Start the Nongriat Double Decker trek from Tyrna village by 7:30 AM with gripping shoes and walking poles.',
      'Carry rain ponchos and waterproof phone pouches regardless of season.',
      'Visit Nohkalikai viewpoint early morning before thick plateau fog rolls over the cliff.',
    ],
  },
  spiti: {
    name: 'Spiti Valley',
    lat: 32.2461,
    lng: 78.0349,
    summary:
      'A stark trans-Himalayan cold desert above 3,800 metres dotted with thousand-year-old cliffside monasteries, fossil villages, and blinding starry skies.',
    bestTimeToExplore: 'June to September via Manali–Kunzum Pass; May to October via Shimla–Kinnaur highway.',
    placesToVisit: [
      {
        name: 'Key Monastery & Kibber Village',
        tag: 'Monastery',
        description: 'Iconic whitewashed tiered gompa clinging to a conical hill above the Spiti River.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Chandratal Lake & Hikkim Post Office',
        tag: 'High Altitude',
        description: 'Crescent glacial lake and the world’s highest post office at 4,440 metres.',
        estHours: '4 hrs',
      },
      {
        name: 'Langza Buddha & Tabo Monastery',
        tag: 'Culture',
        description: 'Golden hillside Buddha surrounded by marine fossils and ancient mud murals.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Sea Buckthorn Juice & Thukpa',
        description: 'Tangy vitamin-rich Himalayan berry juice and warming noodle soups.',
        priceRange: '₹120 - ₹260',
      },
      {
        name: 'Tsampa & Butter Tea',
        description: 'Roasted barley flour porridge paired with salted mountain tea.',
        priceRange: '₹100 - ₹200',
      },
      {
        name: 'Steamed Momos & Rajma Chawal (Kaza)',
        description: 'Hearty high-altitude comfort food at Kaza cafes.',
        priceRange: '₹150 - ₹320',
      },
    ],
    travelTips: [
      'Ascend gradually via Shimla–Kalpa–Nako–Tabo to avoid acute mountain sickness instead of rushing from Manali.',
      'Carry sufficient cash from Reckong Peo or Manali—Kaza’s lone ATM is frequently offline.',
      'Pack zero-degree sleeping layers, sunscreen, and Diamox advice from a physician if needed.',
    ],
  },
  aurangabad: {
    name: 'Aurangabad',
    lat: 19.8762,
    lng: 75.3433,
    summary:
      'Gateway to the extraordinary UNESCO rock-cut Ajanta and Ellora Caves, paired with Mughal marble tombs and handwoven Himroo silk.',
    bestTimeToExplore: 'October to March; visit Ellora early morning and Ajanta on a dedicated full day.',
    placesToVisit: [
      {
        name: 'Ellora Caves (Kailasa Temple)',
        tag: 'UNESCO Heritage',
        description: 'Colossal monolithic Hindu, Buddhist, and Jain caves carved top-down from single basalt rock.',
        estHours: '3.5 hrs',
      },
      {
        name: 'Ajanta Caves',
        tag: 'UNESCO Murals',
        description: 'Horseshoe-cliff Buddhist caves preserving 2,000-year-old mineral fresco paintings.',
        estHours: '4 hrs',
      },
      {
        name: 'Bibi Ka Maqbara & Daulatabad Fort',
        tag: 'Monuments',
        description: 'Deccan marble mausoleum and impregnable moat-ringed hill fortress.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Naan Qalia',
        description: 'Signature Aurangabad slow-cooked spicy saffron mutton curry with fluffy tandoori naan.',
        priceRange: '₹260 - ₹520',
      },
      {
        name: 'Tahari & Dalcha',
        description: 'Fragrant spiced vegetable-rice platter cooked with tamarind lentils.',
        priceRange: '₹180 - ₹350',
      },
      {
        name: 'Puran Poli & Shrikhand',
        description: 'Sweet lentil-stuffed Maharashtrian flatbread.',
        priceRange: '₹120 - ₹240',
      },
    ],
    travelTips: [
      'Note Ajanta Caves close on Mondays and Ellora Caves close on Tuesdays—plan days carefully.',
      'Carry a flashlight inside Ajanta murals (flash photography is strictly banned).',
      'Wear easy slip-off shoes for entering cave shrines.',
    ],
  },
  daman: {
    name: 'Daman',
    lat: 20.3974,
    lng: 72.8328,
    summary:
      'A laid-back Arabian Sea coastal enclave blending Portuguese star forts, palm-shaded beaches, and colonial lighthouses within easy drive of Mumbai and Surat.',
    bestTimeToExplore: 'November to February; sunset strolls atop Moti Daman Fort ramparts.',
    placesToVisit: [
      {
        name: 'Moti Daman Fort & Lighthouse',
        tag: 'Heritage',
        description: '16th-century basalt sea fort housing churches, quiet lanes, and lighthouse views.',
        estHours: '2 hrs',
      },
      {
        name: 'St. Jerome Fort (Nani Daman)',
        tag: 'Landmark',
        description: 'Riverside stone fort gateway overlooking fishing boats along Daman Ganga.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Jampore & Devka Beaches',
        tag: 'Coastline',
        description: 'Casuarina-fringed tidal sands ideal for evening walks and sea breezes.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Damanese Prawn Curry & Chicken Xacuti',
        description: 'Coastal Indo-Portuguese coconut-and-spice curries served with soft pav.',
        priceRange: '₹260 - ₹500',
      },
      {
        name: 'Jetty Roll & Bhajia',
        description: 'Popular evening coastal wraps along Devka promenade.',
        priceRange: '₹80 - ₹180',
      },
      {
        name: 'Fresh Bombil Fry',
        description: 'Crispy semolina-crusted Bombay duck fillets with lime.',
        priceRange: '₹200 - ₹380',
      },
    ],
    travelTips: [
      'Daman’s beaches have gentle tides—check tide timings before walking far onto Jampore flats.',
      'Visit both Moti Daman and Nani Daman across the river bridge.',
      'Book seaside resorts well ahead for Gujarat/Maharashtra long weekends.',
    ],
  },
  diu: {
    name: 'Diu',
    lat: 20.7144,
    lng: 70.9874,
    summary:
      'A peaceful island off Gujarat’s coast adorned with a massive sea-lashed Portuguese fort, Hoka palm trees, limestone caves, and clean turquoise coves.',
    bestTimeToExplore: 'November to February; cycle the seafront road between Diu Fort and Nagoa Beach.',
    placesToVisit: [
      {
        name: 'Diu Fort & St. Paul’s Church',
        tag: 'Sea Fortress',
        description: 'Dramatic 16th-century oceanfront bastion cannons and baroque white stucco church.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Naida Caves & Chakratirth',
        tag: 'Nature',
        description: 'Sunbeam-lit golden rock chambers and scenic sunset cliffs.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Nagoa Beach & Ghoghla Beach',
        tag: 'Beach',
        description: 'Horseshoe bay lined with rare branching Hoka palms and calm swims.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Diu Grilled Pomfret & Lobster',
        description: 'Fresh Arabian Sea catch served at beachfront cafes near Nagoa.',
        priceRange: '₹350 - ₹750',
      },
      {
        name: 'Portuguese Seafood Rice',
        description: 'Tomato-garlic saffron rice simmered with squid, clams, and prawns.',
        priceRange: '₹300 - ₹580',
      },
      {
        name: 'Kathiyawadi Thali & Chaas',
        description: 'Comforting Gujarati millet rotla and spicy garlic chutney.',
        priceRange: '₹180 - ₹320',
      },
    ],
    travelTips: [
      'Rent a bicycle or electric scooter—Diu island is only 11 km long and easy to explore.',
      'Visit Naida Caves in late morning when sunlight beams straight through ceiling openings.',
      'Note that crossing back into Gujarat state boundaries prohibits carrying alcohol.',
    ],
  },
  dubrovnik: {
    name: 'Dubrovnik',
    lat: 42.6507,
    lng: 18.0944,
    summary:
      'The Pearl of the Adriatic encircles terracotta rooftops and polished limestone streets inside monumental medieval sea walls overlooking sapphire waters.',
    bestTimeToExplore: 'May to June & September to October; walk the City Walls right at 8:00 AM opening.',
    placesToVisit: [
      {
        name: 'Dubrovnik City Walls & Fort Lovrijenac',
        tag: 'UNESCO Walls',
        description: '2 km stone rampart loop above cobalt Adriatic cliffs and terracotta roofs.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Stradun & Old Town Alleys',
        tag: 'Old Town',
        description: 'Car-free marble promenade, Rector’s Palace, and cliffside sea bars.',
        estHours: '2 hrs',
      },
      {
        name: 'Mount Srđ Cable Car & Lokrum Island',
        tag: 'Viewpoint',
        description: 'Sweeping Adriatic island vistas and shaded peacock-filled botanical ruins.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Black Cuttlefish Risotto (Crni Rižot)',
        description: 'Rich Adriatic seafood risotto colored naturally with squid ink and garlic.',
        priceRange: '€18 - €28',
      },
      {
        name: 'Grilled Sea Bass & Dalmatian Chard',
        description: 'Fresh catch drizzled with local olive oil and parsley potatoes.',
        priceRange: '€22 - €36',
      },
      {
        name: 'Dubrovnik Rožata',
        description: 'Silky rose-liqueur caramel custard dessert.',
        priceRange: '€7 - €11',
      },
    ],
    travelTips: [
      'Start the City Walls walk at opening time before midday sun and cruise crowds arrive.',
      'A 24-hour Dubrovnik Pass covers the City Walls plus major museums and buses for the same price.',
      'Bring water shoes for Croatia’s scenic pebble beaches.',
    ],
  },
  cappadocia: {
    name: 'Cappadocia',
    lat: 38.6431,
    lng: 34.8289,
    summary:
      'Central Anatolia’s fairy-tale volcanic landscape sparkles at dawn with over 100 hot air balloons drifting above ancient cave dwellings and valleys.',
    bestTimeToExplore: 'April to June & September to October; dawn balloon viewing from Göreme ridges.',
    placesToVisit: [
      {
        name: 'Göreme Open-Air Museum',
        tag: 'UNESCO Caves',
        description: 'Rock-cut 10th-century Byzantine cave churches adorned with vivid frescoes.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Sunrise Hot Air Balloon Valley & Love Valley',
        tag: 'Iconic',
        description: 'Watch or float above honey-colored volcanic fairy chimneys at first light.',
        estHours: '3 hrs',
      },
      {
        name: 'Derinkuyu Underground City & Uçhisar Castle',
        tag: 'Underground',
        description: 'Multi-level subterranean refuge carved deep into soft volcanic tuff.',
        estHours: '3 hrs',
      },
    ],
    localFood: [
      {
        name: 'Testi Kebab (Pottery Kebab)',
        description: 'Slow-braised spiced stew sealed inside a clay jug cracked open tableside.',
        priceRange: '₺350 - ₺650',
      },
      {
        name: 'Gözleme & Turkish Breakfast Spread',
        description: 'Griddled stuffed flatbreads with Anatolian honey, kaymak, and olives.',
        priceRange: '₺220 - ₺450',
      },
      {
        name: 'Manti & Apple Tea',
        description: 'Tiny Turkish dumplings topped with garlic yogurt and sumac butter.',
        priceRange: '₺250 - ₺420',
      },
    ],
    travelTips: [
      'Schedule at least 2–3 mornings in Göreme in case winds cancel hot air balloon flights on day one.',
      'Pack warm fleece layers for pre-dawn balloon launch sites even in late spring.',
      'Stay in an authentic carved cave boutique hotel in Göreme or Uçhisar.',
    ],
  },
  colombo: {
    name: 'Colombo',
    lat: 6.9271,
    lng: 79.8612,
    summary:
      'Sri Lanka’s coastal capital weaves Dutch colonial hospital courtyards, oceanfront Galle Face sunsets, colorful Pettah markets, and fiery crab curries.',
    bestTimeToExplore: 'December to March; sunset promenade walks at Galle Face Green around 5:30 PM.',
    placesToVisit: [
      {
        name: 'Galle Face Green & Old Dutch Hospital',
        tag: 'Waterfront',
        description: 'Breezy Indian Ocean lawn for sunset kites and heritage courtyard dining.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Gangaramaya Temple & Beira Lake',
        tag: 'Culture',
        description: 'Eclectic Buddhist museum shrine and tranquil wooden lakefront pavilion.',
        estHours: '2 hrs',
      },
      {
        name: 'Pettah Floating Market & Red Mosque',
        tag: 'Market',
        description: 'Candy-striped Jami Ul-Alfar Mosque amidst bustling spice and tea lanes.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Kottu Roti & Egg Hoppers',
        description: 'Rhythmically chopped flatbread stir-fried with curry leaves and bowl-shaped rice crepes.',
        priceRange: 'LKR 900 - 2,200',
      },
      {
        name: 'Sri Lankan Mud Crab Curry',
        description: 'Fragrant black-pepper, moringa-leaf, and roasted-chili coastal crab.',
        priceRange: 'LKR 4,500 - 12,000',
      },
      {
        name: 'Isso Wade (Galle Face Prawn Cakes)',
        description: 'Crispy spiced lentil fritters topped with whole fried prawns.',
        priceRange: 'LKR 400 - 900',
      },
    ],
    travelTips: [
      'Use PickMe or Uber Tuk for metered fixed fares around Colombo instead of hailing unmetered tuk-tuks.',
      'Start the coastal railway journey from Colombo Fort down to Galle for unforgettable ocean-edge views.',
      'Pack light cottons and carry cash for Pettah street stalls.',
    ],
  },
  kandy: {
    name: 'Kandy',
    lat: 7.2906,
    lng: 80.6337,
    summary:
      'Ringed by misty tea-clad hills, Sri Lanka’s cultural capital protects the sacred Temple of the Tooth beside serene Kandy Lake and royal botanical gardens.',
    bestTimeToExplore: 'December to April; attend evening Puja at the Temple of the Tooth around 6:30 PM.',
    placesToVisit: [
      {
        name: 'Temple of the Sacred Tooth Relic',
        tag: 'UNESCO Sacred',
        description: 'Gilded royal palace complex housing Sri Lanka’s most revered Buddhist relic.',
        estHours: '2 hrs',
      },
      {
        name: 'Peradeniya Royal Botanical Gardens',
        tag: 'Gardens',
        description: '147-acre riverside park famed for giant Javan fig trees and orchid houses.',
        estHours: '2.5 hrs',
      },
      {
        name: 'Kandy Lake & Bahirawakanda Buddha',
        tag: 'Viewpoint',
        description: 'Shaded lakefront loop and hilltop giant white Buddha overlooking the valley.',
        estHours: '2 hrs',
      },
    ],
    localFood: [
      {
        name: 'Sri Lankan Rice & Curry (Hela Bojun)',
        description: 'Red rice with coconut sambol, jackfruit poloss, dhal, and spiced okra.',
        priceRange: 'LKR 700 - 1,800',
      },
      {
        name: 'Ceylon Milk Tea & Kalu Dodol',
        description: 'Rich highlands tea paired with dark jaggery-coconut fudge.',
        priceRange: 'LKR 300 - 800',
      },
      {
        name: 'String Hoppers (Idiyappam) & Kiri Hodi',
        description: 'Steamed rice-noodle nests served with turmeric coconut gravy.',
        priceRange: 'LKR 500 - 1,200',
      },
    ],
    travelTips: [
      'Cover knees and shoulders and remove footwear before entering the Temple of the Tooth.',
      'Book the scenic Kandy–Ella mountain train weeks ahead for lush tea-country views.',
      'Visit the local women-run Hela Bojun food center for authentic, spotless Sri Lankan snacks.',
    ],
  },
  galle: {
    name: 'Galle',
    lat: 6.0535,
    lng: 80.221,
    summary:
      'A sun-drenched UNESCO coral-stone Dutch fort jutting into the Indian Ocean, packed with boutique gelaterias, bookshops, rampart sunsets, and nearby surf bays.',
    bestTimeToExplore: 'December to April; walk the Flag Rock and Lighthouse ramparts at 5:30 PM.',
    placesToVisit: [
      {
        name: 'Galle Dutch Fort & Lighthouse',
        tag: 'UNESCO Fort',
        description: '17th-century sea-facing bastions enclosing cobblestone colonial lanes and cafés.',
        estHours: '3 hrs',
      },
      {
        name: 'Flag Rock Bastion Sunset',
        tag: 'Sunset Point',
        description: 'Oceanfront rampart watching local cliff jumpers and fiery Indian Ocean skies.',
        estHours: '1 hr',
      },
      {
        name: 'Unawatuna & Jungle Beach',
        tag: 'Beach',
        description: 'Sheltered turquoise swimming coves just 15 minutes southeast of the fort.',
        estHours: '2.5 hrs',
      },
    ],
    localFood: [
      {
        name: 'Coastal Curry & Coconut Roti',
        description: 'Spiced island fish curry served with flaky shredded-coconut flatbread.',
        priceRange: 'LKR 1,400 - 3,000',
      },
      {
        name: 'Passionfruit & Cinnamon Gelato (Pedlar Street)',
        description: 'Cool tropical scoops inside historic Dutch townhouses.',
        priceRange: 'LKR 700 - 1,400',
      },
      {
        name: 'King Coconut (Thambili) & Hoppers',
        description: 'Chilled golden island coconuts sold along the fort walls.',
        priceRange: 'LKR 250 - 600',
      },
    ],
    travelTips: [
      'Explore Galle Fort entirely on foot—streets are compact, shaded, and full of heritage architecture.',
      'Pair a morning train arrival with late afternoon rampart walks and dinner inside the fort.',
      'Carry sunscreen and hats as midday sea glare off white coral walls is bright.',
    ],
  },
  male: {
    name: 'Malé (Maldives)',
    lat: 4.1755,
    lng: 73.5093,
    summary:
      'The vibrant island capital of the Maldives links coral-stone mosques and bustling tuna markets with crystal lagoons and nearby local island escapes.',
    bestTimeToExplore: 'November to April (northeast dry monsoon) for glass-clear reef visibility.',
    placesToVisit: [
      {
        name: 'Old Friday Mosque & Sultan Park',
        tag: 'Heritage',
        description: '1656 intricately carved Porites coral-stone mosque in central Malé.',
        estHours: '1.5 hrs',
      },
      {
        name: 'Malé Fish Market & Local Bazaar',
        tag: 'Local Life',
        description: 'Lively waterfront market watching yellowfin tuna boats unload at dusk.',
        estHours: '1 hr',
      },
      {
        name: 'Maafushi / Hulhumalé Reef Snorkeling',
        tag: 'Lagoon',
        description: 'Turquoise sandbanks, nurse-shark reefs, and manta rays a short speedboat away.',
        estHours: '4 hrs',
      },
    ],
    localFood: [
      {
        name: 'Mas Huni & Roshi',
        description: 'Classic Maldivian breakfast of flaked smoked tuna, grated coconut, lime, and flatbread.',
        priceRange: 'MVR 60 - 140',
      },
      {
        name: 'Garudhiya & Steamed Rice',
        description: 'Clear aromatic tuna broth served with chili, onion, and fresh lime.',
        priceRange: 'MVR 90 - 180',
      },
      {
        name: 'Hedhikaa (Short Eats)',
        description: 'Bajiya tuna samosas and crispy gulha fish balls with evening black tea.',
        priceRange: 'MVR 40 - 90',
      },
    ],
    travelTips: [
      'Public ferries from Malé to nearby local islands (Maafushi, Thulusdhoo) cost a fraction of resort speedboats.',
      'Dress modestly outside designated resort islands or "bikini beaches" on inhabited islands.',
      'Carry reef-safe mineral sunscreen to protect delicate Maldivian corals.',
    ],
  },
};

function normalizeRaw(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function resolveKeyCandidate(candidate: string): CuratedDestination | null {
  if (!candidate) return null;
  if (CURATED_DESTINATIONS[candidate]) {
    return CURATED_DESTINATIONS[candidate];
  }
  const aliased = DESTINATION_ALIASES[candidate];
  if (aliased && CURATED_DESTINATIONS[aliased]) {
    return CURATED_DESTINATIONS[aliased];
  }
  return null;
}

/**
 * Looks up a curated offline destination by name, supporting case-insensitive
 * matches, common aliases (e.g., "New Delhi" -> "Delhi", "Bangalore" -> "Bengaluru"),
 * comma-stripped place strings (e.g., "Jaipur, Rajasthan" -> "Jaipur"), and
 * parenthetical tags (e.g., "Leh (Ladakh)" -> "Leh").
 */
export function lookupOfflineDestination(placeName: string): CuratedDestination | null {
  if (!placeName || typeof placeName !== 'string') return null;

  const normalized = normalizeRaw(placeName);
  if (!normalized) return null;

  // 1. Exact or alias match
  const exact = resolveKeyCandidate(normalized);
  if (exact) return exact;

  // 2. Strip parentheticals e.g. "Leh (Ladakh)" -> "leh"
  const withoutParens = normalizeRaw(normalized.replace(/\([^)]*\)/g, ' '));
  const parenMatch = resolveKeyCandidate(withoutParens);
  if (parenMatch) return parenMatch;

  // 3. Comma-stripped city e.g. "Jaipur, Rajasthan, India" -> "jaipur"
  const commaParts = withoutParens
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  for (const part of commaParts) {
    const partMatch = resolveKeyCandidate(part);
    if (partMatch) return partMatch;
  }

  // 4. Slash / hyphen split e.g. "Pondicherry / Puducherry" or "Kochi - Fort Kochi"
  const primarySegment = commaParts[0] ?? withoutParens;
  const separatorParts = primarySegment
    .split(/[\/|\-–—]/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const part of separatorParts) {
    const sepMatch = resolveKeyCandidate(part);
    if (sepMatch) return sepMatch;
  }

  // 5. Common travel hub suffixes (e.g., "Jaipur Junction", "Goa Airport")
  const strippedSuffix = normalizeRaw(
    primarySegment.replace(/\b(airport|railway station|station|junction|jn|bus stand|city|town)\b/g, ' ')
  );
  const suffixMatch = resolveKeyCandidate(strippedSuffix);
  if (suffixMatch) return suffixMatch;

  return null;
}

/**
 * Looks up offline coordinates for a place name using the curated dictionary.
 * Returns null if the destination is not in the curated dictionary.
 */
export function lookupOfflineCoords(placeName: string): { lat: number; lng: number } | null {
  const dest = lookupOfflineDestination(placeName);
  if (!dest) return null;
  return { lat: dest.lat, lng: dest.lng };
}
