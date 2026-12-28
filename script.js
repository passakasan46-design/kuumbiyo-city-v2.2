/* ==========================================================================
   KOOMBIYO CITY ROLEPLAY — script.js
   --------------------------------------------------------------------------
   00. CONFIG (edit these placeholders)
   01. Helpers
   02. Data: store categories & products (edit prices / names here)
   03. Data: staff, city map locations
   04. Icons (Lucide + graceful glyph fallback)
   05. Preloader & site start
   06. Navigation, scroll UI & smooth scrolling
   07. Hero (clock, spotlight)
   08. City Life chapter controller
   09. Interactive city map
   10. Gallery & lightbox
   11. Store (render, filter, search, modal)
   12. Cart & checkout
   13. Staff render
   14. Server status dashboard
   15. Accordions (rules + FAQ)
   16. Copy buttons, links, toasts
   17. Motion FX (cursor, particles, tilt, magnetic, GSAP reveals)
   18. Boot
   ========================================================================== */

(function () {
  'use strict';

  /* ========================================================================
     00. CONFIG — replace these placeholders with your real information
     ======================================================================== */
  const CONFIG = {
    // Official Discord invite (used by every "Join Discord" button)
    discordInvite: 'https://discord.gg/YOUR_INVITE_CODE',

    // Discord store ticket URL (ticket channel / ticket bot link). Often the same invite.
    storeTicketUrl: 'https://discord.gg/YOUR_INVITE_CODE',

    // Minecraft Java server address & version shown in "How to Join"
    serverIp: 'play.koombiyocity.lk',
    serverVersion: 'Java Edition 1.21.x',

    // Live status API. Leave as null until your real server is online.
    // Example: 'https://api.mcsrvstat.us/3/'  (the server IP is appended automatically)
    statusApi: null,

    // Currency label used across the store
    currency: 'LKR',

    // localStorage key for the cart
    cartKey: 'koombiyo_cart_v1'
  };

  /* ========================================================================
     01. HELPERS
     ======================================================================== */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtNum = (n) => Number(n).toLocaleString('en-US');
  const fmtLKR = (n) => CONFIG.currency + ' ' + fmtNum(n);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC_MAP[c]);

  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motionOK = !(motionQuery && motionQuery.matches);
  const finePointer = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);

  const PLACEHOLDER_RE = /YOUR_|placeholder|example\.com|changeme|your[-_]/i;
  const isRealUrl = (url) => typeof url === 'string' && /^https?:\/\//i.test(url) && !PLACEHOLDER_RE.test(url);

  function isApiConfigured() {
    return typeof CONFIG.statusApi === 'string' && CONFIG.statusApi.trim() !== '' && !PLACEHOLDER_RE.test(CONFIG.statusApi);
  }

  /* ========================================================================
     02. DATA — STORE CATEGORIES & PRODUCTS
     Edit names, prices, perks, durations, badges and images right here.
     Images live in ./assets/img/ — replace any file to refresh the artwork.
     ======================================================================== */
  const CATEGORIES = [
    { id: 'all', label: 'All Items', icon: 'layout-grid' },
    { id: 'first-buy', label: 'First-Buy', icon: 'sparkles' },
    { id: 'ranks', label: 'Ranks', icon: 'crown' },
    { id: 'bundles', label: 'Bundles', icon: 'package' },
    { id: 'guns', label: 'Guns &amp; Gear', icon: 'crosshair' },
    { id: 'vehicles', label: 'Vehicles', icon: 'car' },
    { id: 'properties', label: 'Properties', icon: 'house' },
    { id: 'cosmetics', label: 'Cosmetics', icon: 'palette' }
  ];

  const SHELVES = [
    {
      id: 'first-buy',
      index: '10.1',
      title: 'FIRST-BUY <em>SPECIAL</em>',
      note: 'One legendary starter offer for citizens making their very first purchase — <strong>limited to first-time buyers</strong>.'
    },
    {
      id: 'ranks',
      index: '10.2',
      title: 'RANKS <em>· 30-DAY PASSES</em>',
      note: '<span class="note-pill">NON-P2W</span> 30-day passes with cosmetic and quality-of-life perks only — <strong>never pay-to-win</strong>.'
    },
    {
      id: 'bundles',
      index: '10.3',
      title: 'BUNDLES <em>· BEST VALUE</em>',
      note: "Curated packages that combine the city's most wanted picks — <strong>save when you bundle</strong>."
    },
    {
      id: 'guns',
      index: '10.4',
      title: 'GUNS &amp; GEAR',
      note: 'Virtual roleplay game items and <strong>one-time RP drops</strong> — delivered in-game once staff verify your ticket.'
    },
    {
      id: 'vehicles',
      index: '10.5',
      title: 'VEHICLES <em>· IMMERSIVE VEHICLES</em>',
      note: 'A growing lineup of immersive rides built for the streets of Koombiyo.'
    },
    {
      id: 'properties',
      index: '10.6',
      title: 'LANDS &amp; PROPERTIES <em>· 30-DAY LEASE</em>',
      note: 'Cinematic real estate across the city — every property is a <strong>30-day lease</strong>.'
    },
    {
      id: 'cosmetics',
      index: '10.7',
      title: 'COSMETICS &amp; ADD-ONS',
      note: 'Finishing touches that make your character, ride and presence unmistakably yours.'
    }
  ];

  /*
    Product fields
    --------------
    id            unique key (also used in localStorage cart)
    category      first-buy | ranks | bundles | guns | vehicles | properties | cosmetics
    name          EXACT display name
    price         integer price in LKR
    badge         small label on the card (optional)
    tier          rank tier styling: silver | gold | elite
    availability  label shown on the card
    tagline       one-line hook
    description   longer copy for the detail popup
    perks         array of exact included benefits
    duration      duration / delivery note
    save          savings line for bundles (exact wording)
    image         path in ./assets/img/ (vehicles, properties, weapons, bundles)
    icon          Lucide icon for emblem cards / modals (cosmetics)
    accent        accent colour for emblem cards
    featured      true for spotlight treatments
  */
  const PRODUCTS = [
    /* ---------- 10.1 FIRST-BUY SPECIAL ---------- */
    {
      id: 'jehans-first-move',
      category: 'first-buy',
      name: "JEHAN'S FIRST MOVE",
      price: 150,
      badge: 'FIRST-BUY SPECIAL',
      badgeIcon: 'sparkles',
      badgeTone: 'gold',
      availability: 'Limited — first-time buyers only',
      availType: 'limited',
      tagline: 'Your first step into Koombiyo City.',
      description: 'The opening move for brand-new citizens. One curated starter pack that gets your first chapter on the streets looking sharp — available to first-time buyers only.',
      perks: ['Custom First-Buy Plate', 'Pettah Pocket Glock (1x Drop)', '14-Day Starter Tag'],
      duration: 'One-time first-buy offer',
      durationIcon: 'clock',
      note: 'Limited to first-time buyers.',
      image: './assets/img/gun-glock.jpg',
      watermark: 'FIRST MOVE',
      featured: true
    },

    /* ---------- 10.2 RANKS — 30-DAY PASSES (NON-P2W) ---------- */
    {
      id: 'citizen-plus',
      category: 'ranks',
      name: 'CITIZEN+',
      price: 350,
      tier: 'silver',
      tierLabel: 'TIER 01',
      tierIcon: 'badge-check',
      badge: '30-DAY PASS',
      badgeIcon: 'clock',
      badgeTone: 'silver',
      availability: 'Available',
      tagline: 'For citizens who want a little more from the city.',
      description: 'A 30-day pass for players who have found their feet and want their presence to show it. Purely cosmetic and quality-of-life perks — never pay-to-win.',
      perks: ['[CITIZEN+] tag', '+1 garage', 'Radio tag', '5% cosmetic discount'],
      duration: '30-day pass'
    },
    {
      id: 'hustler-vip',
      category: 'ranks',
      name: 'HUSTLER VIP',
      price: 750,
      tier: 'gold',
      tierLabel: 'TIER 02',
      tierIcon: 'flame',
      badge: '30-DAY PASS',
      badgeIcon: 'clock',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: 'For the go-getters who never stop moving.',
      description: 'Step up with the Hustler VIP 30-day pass: a sharper look and quality-of-life perks that keep your nightly grind flowing. No combat or stat advantages — ever.',
      perks: ['Gradient tag', '+2 garages', 'Priority queue', 'Faster RP pay cooldown'],
      duration: '30-day pass'
    },
    {
      id: 'syndicate-don',
      category: 'ranks',
      name: 'SYNDICATE DON',
      price: 1200,
      tier: 'elite',
      tierLabel: 'TIER 03',
      tierIcon: 'crown',
      badge: '30-DAY PASS',
      badgeIcon: 'clock',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: 'For the names that run the room.',
      description: 'The top-tier 30-day pass for players building a legacy. Register your crew and travel the city in style with quality-of-life and cosmetic perks — never pay-to-win.',
      perks: ['Crew registration', '+4 garages', 'Custom horn', 'Non-combat aura'],
      duration: '30-day pass'
    },

    /* ---------- 10.3 BUNDLES — BEST VALUE ---------- */
    {
      id: 'colombo-hustler',
      category: 'bundles',
      name: 'COLOMBO HUSTLER',
      price: 650,
      badge: 'BEST VALUE BUNDLE',
      badgeIcon: 'flame',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: 'The everyday starter bundle for busy streets.',
      description: 'A 30-day flat in the city, a Glock and a 14-day Tag bundled together — the essential Colombo hustle in one package.',
      perks: ['30-day Flat', 'Glock', '14-day Tag'],
      duration: 'Bundle offer',
      save: 'Save approximately LKR 150.',
      image: './assets/img/prop-flat.jpg'
    },
    {
      id: 'pettah-street-runner',
      category: 'bundles',
      name: 'PETTAH STREET RUNNER',
      price: 850,
      badge: 'BEST VALUE BUNDLE',
      badgeIcon: 'flame',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: 'Built for the fast lanes of Pettah.',
      description: 'A tuned Tuk/Drift, a custom plate and fuel and repair to keep you rolling. The street runner package, bundled for value.',
      perks: ['Tuk/Drift', 'Plate', 'Fuel/Repair'],
      duration: 'Bundle offer',
      save: 'Save approximately LKR 200.',
      image: './assets/img/veh-tuk.jpg'
    },
    {
      id: 'underworld-syndicate',
      category: 'bundles',
      name: 'UNDERWORLD SYNDICATE',
      price: 1350,
      badge: 'BEST VALUE BUNDLE',
      badgeIcon: 'flame',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: "Move like the syndicate you're building.",
      description: 'Roll with a crew SUV, a Shadow SMG and a 30-day Tag — the complete underworld starter kit at a bundled price.',
      perks: ['SUV', 'Shadow SMG', '30-day Tag'],
      duration: 'Bundle offer',
      save: 'Save approximately LKR 350.',
      image: './assets/img/veh-suv.jpg'
    },
    {
      id: 'koombiyo-empire',
      category: 'bundles',
      name: 'KOOMBIYO EMPIRE',
      price: 2150,
      badge: 'BEST VALUE',
      badgeIcon: 'crown',
      badgeTone: 'gold',
      availability: 'Available',
      tagline: 'Own the city — the complete empire package.',
      description: 'Our flagship bundle. A 30-day Villa (capped), an SUV, a Rifle and a 30-day Billboard — everything you need to live large and make sure the whole city knows your name.',
      perks: ['30-day Villa (capped)', 'SUV', 'Rifle', '30-day Billboard'],
      duration: 'Bundle offer',
      save: 'Save approximately LKR 700.',
      image: './assets/img/prop-villa.jpg',
      featured: true
    },

    /* ---------- 10.4 GUNS & GEAR (one-time RP drops) ---------- */
    {
      id: 'pettah-pocket-glock',
      category: 'guns',
      name: 'PETTAH POCKET GLOCK',
      price: 150,
      badge: 'ONE-TIME RP DROP',
      badgeIcon: 'crosshair',
      badgeTone: 'red',
      availability: 'Available',
      tagline: 'Compact, quiet and straight out of Pettah.',
      description: "A virtual roleplay weapon drop for your character's first chapter on the streets. Delivered in-game as a one-time RP drop.",
      perks: ['Pistol', '3x magazines', '5x bandages'],
      duration: 'One-time RP drop',
      image: './assets/img/gun-glock.jpg'
    },
    {
      id: 'colombo-shadow-smg',
      category: 'guns',
      name: 'COLOMBO SHADOW SMG',
      price: 400,
      badge: 'ONE-TIME RP DROP',
      badgeIcon: 'crosshair',
      badgeTone: 'red',
      availability: 'Available',
      tagline: 'Suppressed and made for the shadows.',
      description: 'A suppressed SMG drop for citizens who prefer their business kept quiet. Delivered in-game as a one-time RP drop.',
      perks: ['Suppressed SMG', 'Level 2 vest', '4x magazines', 'Smoke'],
      duration: 'One-time RP drop',
      image: './assets/img/gun-smg.jpg'
    },
    {
      id: 'fort-syndicate-rifle',
      category: 'guns',
      name: 'FORT SYNDICATE RIFLE',
      price: 800,
      badge: 'ONE-TIME RP DROP',
      badgeIcon: 'crosshair',
      badgeTone: 'red',
      availability: 'Available',
      tagline: 'Serious hardware for serious crews.',
      description: "A rifle drop built for the big leagues of Koombiyo's underworld. Delivered in-game as a one-time RP drop.",
      perks: ['Rifle', 'Reflex sight', 'Ammo crate', 'Armor plates'],
      duration: 'One-time RP drop',
      image: './assets/img/gun-rifle.jpg'
    },

    /* ---------- 10.5 VEHICLES — IMMERSIVE VEHICLES ---------- */
    {
      id: 'commuter-bike-hatch',
      category: 'vehicles',
      name: 'COMMUTER BIKE / HATCH',
      price: 250,
      badge: 'IMMERSIVE VEHICLE',
      badgeIcon: 'car',
      badgeTone: 'teal',
      availability: 'Available',
      tagline: 'Your first set of wheels in the city.',
      description: 'A dependable starter ride for the daily commute — pick it up, fuel it and start writing your story on the streets.',
      perks: ['Starter ride', '3x fuel', 'Repair kit'],
      duration: 'One-time vehicle delivery',
      image: './assets/img/veh-commuter.jpg'
    },
    {
      id: 'koombiyo-tuk-drift',
      category: 'vehicles',
      name: 'KOOMBIYO TUK / DRIFT',
      price: 500,
      badge: 'IMMERSIVE VEHICLE',
      badgeIcon: 'car',
      badgeTone: 'teal',
      availability: 'Available',
      tagline: 'A tuned three-wheeler that owns every corner.',
      description: 'The unmistakable sound of Koombiyo. A tuned three-wheeler/coupe with a custom horn and fresh paint to match your personality.',
      perks: ['Tuned three-wheeler/coupe', 'Custom horn', 'Paint'],
      duration: 'One-time vehicle delivery',
      image: './assets/img/veh-tuk.jpg'
    },
    {
      id: 'syndicate-suv',
      category: 'vehicles',
      name: 'SYNDICATE SUV',
      price: 650,
      badge: 'IMMERSIVE VEHICLE',
      badgeIcon: 'car',
      badgeTone: 'teal',
      availability: 'Available',
      tagline: 'A blacked-out crew SUV for big entrances.',
      description: 'Room for the whole crew and presence for every street. Comes with a fuel bundle and a garage token.',
      perks: ['Crew SUV', 'Fuel bundle', 'Garage token'],
      duration: 'One-time vehicle delivery',
      image: './assets/img/veh-suv.jpg'
    },
    {
      id: 'lanka-sports-cruiser',
      category: 'vehicles',
      name: 'LANKA SPORTS CRUISER',
      price: 750,
      badge: 'IMMERSIVE VEHICLE',
      badgeIcon: 'car',
      badgeTone: 'teal',
      availability: 'Available',
      tagline: 'A high-profile RP cruiser for the main character.',
      description: 'Turn heads on every boulevard. A high-profile RP cruiser finished with a paint preset that announces your arrival.',
      perks: ['High-profile RP cruiser', 'Paint preset'],
      duration: 'One-time vehicle delivery',
      image: './assets/img/veh-cruiser.jpg'
    },

    /* ---------- 10.6 LANDS & PROPERTIES — 30-DAY LEASE ---------- */
    {
      id: 'pettah-stash-room',
      category: 'properties',
      name: 'PETTAH STASH ROOM',
      price: 200,
      badge: '30-DAY LEASE',
      badgeIcon: 'key-round',
      badgeTone: 'blue',
      availability: 'Available',
      tagline: 'A quiet corner to keep your business.',
      description: "A discreet stash room in the heart of Pettah — 30-day lease. Somewhere the city's prying eyes don't reach.",
      perks: ['2x stash chests', 'Private lock'],
      duration: '30-day lease',
      durationIcon: 'key-round',
      image: './assets/img/prop-stash.jpg'
    },
    {
      id: 'colombo-flat',
      category: 'properties',
      name: 'COLOMBO FLAT',
      price: 450,
      badge: '30-DAY LEASE',
      badgeIcon: 'key-round',
      badgeTone: 'blue',
      availability: 'Available',
      tagline: 'A place to call home in the capital.',
      description: 'A Colombo flat with everything a citizen needs to reset and recharge — 30-day lease, interiors included.',
      perks: ['Respawn point', '1x parking', 'Interior'],
      duration: '30-day lease',
      durationIcon: 'key-round',
      image: './assets/img/prop-flat.jpg'
    },
    {
      id: 'crew-villa',
      category: 'properties',
      name: 'CREW VILLA (CAPPED)',
      price: 1200,
      badge: '30-DAY LEASE',
      badgeIcon: 'key-round',
      badgeTone: 'blue',
      availability: 'Available',
      tagline: 'Luxury living, capped and in demand.',
      description: "A Crew Villa compound with a vault and space for the crew — 30-day lease. Villas are capped, so availability can be restricted.",
      perks: ['Compound', '3–4x parking', 'Vault', 'ImageFrame'],
      duration: '30-day lease',
      durationIcon: 'key-round',
      note: 'Crew Villas are capped — limited offers may have availability restrictions.',
      image: './assets/img/prop-villa.jpg'
    },

    /* ---------- 10.7 COSMETICS & ADD-ONS ---------- */
    {
      id: 'first-buy-plate',
      category: 'cosmetics',
      name: 'FIRST-BUY PLATE',
      price: 100,
      badge: 'COSMETIC ADD-ON',
      badgeIcon: 'sparkles',
      badgeTone: 'silver',
      availability: 'Available',
      tagline: 'Mark your very first ride.',
      description: 'A cosmetic custom plate for your vehicle — the finishing touch for citizens who want their first chapter to stand out.',
      perks: [],
      duration: 'Cosmetic add-on',
      icon: 'badge',
      accent: '#f5b942'
    },
    {
      id: 'custom-plate',
      category: 'cosmetics',
      name: 'CUSTOM PLATE',
      price: 150,
      badge: 'COSMETIC ADD-ON',
      badgeIcon: 'sparkles',
      badgeTone: 'silver',
      availability: 'Available',
      tagline: 'Say it with a plate.',
      description: 'A cosmetic custom plate for your vehicle — your name, your crew or your favourite word, right on the bumper.',
      perks: [],
      duration: 'Cosmetic add-on',
      icon: 'gem',
      accent: '#7dd3fc'
    },
    {
      id: 'radio-chat-tag',
      category: 'cosmetics',
      name: 'RADIO/CHAT TAG',
      price: 150,
      badge: 'COSMETIC ADD-ON',
      badgeIcon: 'sparkles',
      badgeTone: 'silver',
      availability: 'Available',
      tagline: 'Stand out every time you speak.',
      description: 'A cosmetic Radio/Chat tag that gives your voice in the city a little extra presence.',
      perks: [],
      duration: 'Cosmetic add-on',
      icon: 'radio',
      accent: '#a78bfa'
    },
    {
      id: 'billboard-7-days',
      category: 'cosmetics',
      name: 'BILLBOARD (7 DAYS)',
      price: 300,
      badge: 'COSMETIC ADD-ON',
      badgeIcon: 'sparkles',
      badgeTone: 'silver',
      availability: 'Available',
      tagline: 'Put your name in lights.',
      description: 'A city billboard featuring your message for 7 days — cosmetic advertising for players who want the whole city to know their name.',
      perks: [],
      duration: '7 days',
      icon: 'megaphone',
      accent: '#fb923c'
    }
  ];

  const PRODUCT_MAP = {};
  CATEGORIES.forEach((c) => { PRODUCT_MAP[c.id] = c; });
  const CAT_MAP = {};
  CATEGORIES.forEach((c) => { CAT_MAP[c.id] = c; });
  const PRODUCTS_BY_ID = {};
  PRODUCTS.forEach((p) => {
    PRODUCTS_BY_ID[p.id] = p;
    const cat = CAT_MAP[p.category];
    p._search = [
      p.name, p.category, cat ? cat.label.replace(/&amp;/g, '&') : '', p.tagline, p.description,
      (p.perks || []).join(' '), p.badge || '', p.availability || '', p.duration || '', p.note || '', p.save || ''
    ].join(' ').toLowerCase();
  });
  const productById = (id) => PRODUCTS_BY_ID[id] || null;
  const productAccent = (p) => (p.accent || (p.category === 'ranks' ? (p.tier === 'elite' ? '#ffd479' : p.tier === 'gold' ? '#f5b942' : '#cbd5e1') : '#f5b942'));

  /* ========================================================================
     03. DATA — STAFF TEAM & CITY MAP LOCATIONS
     ======================================================================== */
  // Edit these placeholder profiles with your real team.
  // avatarImage: put a square image in ./assets/img/ (e.g. './assets/img/staff-jehan.jpg')
  // and set it here — otherwise an auto-styled monogram is shown.
  const STAFF_TEAM = [
    {
      name: 'JEHAN',
      username: 'JehanMC',
      role: 'Founder & Owner',
      tag: 'OWNERSHIP',
      icon: 'crown',
      accent: '#f5b942',
      description: 'The architect of Koombiyo City. Jehan sets the vision, keeps the peace between departments and signs off on every major chapter of the city.',
      avatarImage: null
    },
    {
      name: 'KUMARA',
      username: 'KumaraDev',
      role: 'Co-Owner · Development Lead',
      tag: 'OWNERSHIP',
      icon: 'terminal',
      accent: '#2dd4bf',
      description: 'Builds the machines behind the neon. Kumara leads development, plugs the bugs and ships the systems that keep the city running.',
      avatarImage: null
    },
    {
      name: 'NOVA',
      username: 'NovaRP',
      role: 'Community Manager',
      tag: 'MANAGEMENT',
      icon: 'megaphone',
      accent: '#4f8cff',
      description: 'The voice of the community. Nova runs events, announcements and the Discord, making sure every citizen feels at home.',
      avatarImage: null
    },
    {
      name: 'RAVI',
      username: 'RaviAdmin',
      role: 'Head Administrator',
      tag: 'ADMINISTRATION',
      icon: 'shield',
      accent: '#ff8a3d',
      description: 'The calm hand on the wheel. Ravi leads the admin team, handles reports and makes sure the rules apply to everyone equally.',
      avatarImage: null
    },
    {
      name: 'MILA',
      username: 'MilaKPD',
      role: 'Police Commissioner',
      tag: 'KPD COMMAND',
      icon: 'siren',
      accent: '#5b9dff',
      description: 'Commands the thin blue line. Mila trains cadets, shapes KPD policy and keeps the city on the right side of the law.',
      avatarImage: null
    },
    {
      name: 'DEX',
      username: 'DexMedic',
      role: 'EMS Chief',
      tag: 'KEMS COMMAND',
      icon: 'heart-pulse',
      accent: '#ff5a6e',
      description: 'Leads the first responders of Koombiyo. Dex makes sure every paramedic is trained, equipped and ready when seconds count.',
      avatarImage: null
    }
  ];

  // Interactive city map districts — keys match the SVG pin data-location attributes.
  const CITY_LOCATIONS = [
    {
      key: 'pettah',
      name: 'PETTAH MARKET',
      type: 'TRADE & COMMERCE',
      icon: 'store',
      accent: '#f5b942',
      description: "The beating heart of Koombiyo's informal economy. Narrow lanes packed with stalls, wholesalers and grey-market deals — if it exists, someone in Pettah can get it for you.",
      tags: ['WHOLESALE', 'STREET DEALS', 'STASH ROOMS'],
      coords: '06.935° N · 79.848° E'
    },
    {
      key: 'fort',
      name: 'FORT FINANCIAL',
      type: 'BANKING & BUSINESS',
      icon: 'landmark',
      accent: '#4f8cff',
      description: "Glass towers, banks and brokerages — Fort Financial is where the city's biggest deals are signed and its most valuable secrets are kept.",
      tags: ['BANKING', 'CORPORATE TOWERS', 'HIGH FINANCE'],
      coords: '06.936° N · 79.844° E'
    },
    {
      key: 'port',
      name: 'PORT & DOCKS',
      type: 'INDUSTRY & LOGISTICS',
      icon: 'anchor',
      accent: '#ff8a3d',
      description: 'Cranes, containers and midnight shipments. The docks keep Koombiyo supplied — and keep a thousand stories out of sight.',
      tags: ['CARGO', 'SHIPMENTS', 'NIGHT SHIFTS'],
      coords: '06.947° N · 79.850° E'
    },
    {
      key: 'maradana',
      name: 'MARADANA JUNCTION',
      type: 'TRANSIT & GARAGES',
      icon: 'wrench',
      accent: '#2dd4bf',
      description: "The city's transport heart. Garages, workshops and the junction where every road — and every rumour — eventually crosses.",
      tags: ['GARAGES', 'TRANSIT HUB', 'WORKSHOPS'],
      coords: '06.930° N · 79.862° E'
    },
    {
      key: 'kollupitiya',
      name: 'KOLLUPITIYA STRIP',
      type: 'NIGHTLIFE & ENTERTAINMENT',
      icon: 'sparkles',
      accent: '#a78bfa',
      description: 'Neon signs, rooftop bars and music that spills into the street. When the sun goes down, the Strip wakes up.',
      tags: ['NIGHTLIFE', 'ROOFTOP BARS', 'LIVE MUSIC'],
      coords: '06.910° N · 79.850° E'
    },
    {
      key: 'cinnamon',
      name: 'CINNAMON GARDENS',
      type: 'LUXURY & RESIDENCES',
      icon: 'house',
      accent: '#3ddc97',
      description: 'Tree-lined avenues, walled compounds and hillside villas. Old money lives here, and the quiet streets keep its secrets.',
      tags: ['LUXURY HOMES', 'EMBASSIES', 'QUIET WEALTH'],
      coords: '06.906° N · 79.868° E'
    },
    {
      key: 'dehiwala',
      name: 'DEHIWALA BEACH',
      type: 'COASTAL & CIVILIAN',
      icon: 'waves',
      accent: '#38bdf8',
      description: "Sunset promenades, beach cafés and the slow rhythm of the coast — the city's favourite place to breathe.",
      tags: ['BEACHES', 'CAFÉS', 'SUNSET SPOTS'],
      coords: '06.851° N · 79.865° E'
    },
    {
      key: 'airfield',
      name: 'KOOMBAN AIRFIELD',
      type: 'TRANSPORT & ESCAPE',
      icon: 'plane',
      accent: '#ff5a6e',
      description: 'Private hangars and late-night departures. When the heat turns up in Koombiyo, the smart money already has a flight plan.',
      tags: ['PRIVATE FLIGHTS', 'HANGARS', 'ESCAPE ROUTES'],
      coords: '06.950° N · 79.842° E'
    }
  ];

  /* ========================================================================
     04. ICONS — Lucide with graceful glyph fallback
     ======================================================================== */
  const ICON_FALLBACK = {
    'arrow-right': '→', 'arrow-left': '←', 'arrow-up': '↑', 'arrow-up-right': '↗', 'arrow-down': '↓',
    'chevron-left': '‹', 'chevron-right': '›', 'x': '✕', 'plus': '+', 'minus': '−', 'check': '✓',
    'search': '⌕', 'shopping-bag': '▣', 'ticket': '▤', 'info': 'i', 'compass': '✦', 'star': '★',
    'crown': '♛', 'clock': '◷', 'lock': '▣', 'eye': '◉', 'trash-2': '⌫', 'refresh-cw': '↻',
    'copy': '⧉', 'external-link': '↗', 'sparkles': '✦', 'megaphone': '◄', 'shield-check': '✓',
    'shield': '⛨', 'shield-alert': '!', 'message-circle': '✉', 'users': '☰', 'life-buoy': '◎',
    'calendar-days': '▦', 'maximize-2': '⤢', 'rotate-ccw': '↺', 'gamepad-2': '◉', 'banknote': '▭',
    'landmark': '▦', 'qr-code': '▩', 'smartphone': '▯', 'package-check': '▣', 'package': '▣',
    'crosshair': '✛', 'user-plus': '+', 'badge-check': '✓', 'badge-percent': '%', 'badge': '◈',
    'car': '▰', 'map': '▦', 'map-pin': '●', 'coffee': '☕', 'skull': '☠', 'siren': '✹',
    'stethoscope': '✚', 'briefcase': '▤', 'heart-pulse': '♥', 'drama': '◐', 'clapperboard': '▣',
    'terminal': '▸', 'palette': '◑', 'house': '⌂', 'tag': '◇', 'gem': '◆', 'flame': '▲',
    'zap': 'ϟ', 'anchor': '⚓', 'wrench': '⚒', 'waves': '≈', 'plane': '✈', 'radio': '◉',
    'gift': '✦', 'layout-grid': '▦', 'key-round': '⚿', 'link': '⛓', 'store': '⌂',
    'server': '▤', 'monitor': '▭'
  };

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try { window.lucide.createIcons(); } catch (err) { /* fall through to glyph fallback */ }
    }
    // Anything Lucide could not resolve becomes a styled glyph so no icon is ever an empty box.
    $$('i[data-lucide]').forEach((el) => {
      const name = el.getAttribute('data-lucide') || '';
      const span = document.createElement('span');
      span.className = 'ico-fb';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ICON_FALLBACK[name] || '•';
      el.replaceWith(span);
    });
  }

  /* ========================================================================
     04b. OFFICIAL LOGO — show a graceful emblem only if ./logo.png is missing
     ======================================================================== */
  function initLogos() {
    $$('img[data-logo]').forEach((img) => {
      const box = img.closest('.logo-box');
      if (!box) return;
      const markMissing = () => box.classList.add('logo-missing');
      const markOk = () => { if (img.naturalWidth > 0) box.classList.remove('logo-missing'); };
      img.addEventListener('error', markMissing);
      img.addEventListener('load', markOk);
      // The error may have fired before this script ran — inspect the current state too.
      if (img.complete) {
        if (img.naturalWidth === 0) markMissing(); else markOk();
      }
    });
  }

  /* ========================================================================
     05. PRELOADER & SITE START
     ======================================================================== */
  let siteStarted = false;

  function startSite() {
    if (siteStarted) return;
    siteStarted = true;
    initScrollFX();
    if (window.ScrollTrigger) {
      window.addEventListener('load', () => { try { window.ScrollTrigger.refresh(); } catch (err) {} });
      setTimeout(() => { try { window.ScrollTrigger.refresh(); } catch (err) {} }, 1000);
      setTimeout(() => { try { window.ScrollTrigger.refresh(); } catch (err) {} }, 2600);
    }
  }

  function initPreloader() {
    const pre = $('#preloader');
    if (!pre) { startSite(); return; }

    const bar = $('#preloader-bar');
    const percentEl = $('#preloader-percent');
    const statusEl = $('#preloader-status');
    const wrap = $('#preloader-bar-wrap');

    const stages = [
      [0, 'INITIALIZING CITY GRID'],
      [16, 'LOADING CITY ASSETS'],
      [34, 'CALIBRATING NEON LIGHTS'],
      [52, 'SYNCING DISTRICTS'],
      [68, 'WAKING THE UNDERWORLD'],
      [82, 'TUNING ENGINES'],
      [93, 'OPENING THE CITY GATES'],
      [99.5, 'WELCOME TO KOOMBIYO CITY']
    ];

    const MIN_MS = motionOK ? 2600 : 350;
    const MAX_MS = 8000;
    const start = performance.now();
    let assetsReady = document.readyState === 'complete';
    let finished = false;
    let shown = 0;
    let lastLabel = '';

    window.addEventListener('load', () => { assetsReady = true; });

    function setProgress(p) {
      shown = p;
      const val = clamp(p, 0, 100);
      if (bar) bar.style.width = val.toFixed(1) + '%';
      if (percentEl) percentEl.textContent = pad2(Math.round(val));
      if (wrap) wrap.setAttribute('aria-valuenow', String(Math.round(val)));
    }

    function setLabel(p) {
      let label = stages[0][1];
      for (let i = 0; i < stages.length; i++) {
        if (p >= stages[i][0]) label = stages[i][1];
      }
      if (statusEl && label !== lastLabel) {
        lastLabel = label;
        statusEl.textContent = label;
      }
    }

    function finish() {
      if (finished) return;
      finished = true;
      assetsReady = true;
      setProgress(100);
      setLabel(100);
      if (statusEl) statusEl.textContent = 'WELCOME TO KOOMBIYO CITY';
      setTimeout(() => {
        pre.classList.add('is-done');
        pre.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-loading');
        document.body.classList.add('is-ready');
        startSite();
        setTimeout(() => { pre.style.display = 'none'; }, 1250);
      }, 420);
    }

    function loop() {
      if (finished) return;
      const elapsed = performance.now() - start;
      const raw = clamp(elapsed / MIN_MS, 0, 1);
      const eased = 1 - Math.pow(1 - raw, 2.4); // easeOut — fast start, soft landing
      const cap = assetsReady ? 100 : 90;
      const target = Math.min(eased * 100, cap);
      const next = Math.max(shown, target);
      setProgress(next);
      setLabel(next);
      if (assetsReady && raw >= 1) { finish(); return; }
      requestAnimationFrame(loop);
    }

    // Failsafe: never trap the visitor behind the loading screen.
    setTimeout(() => { if (!finished) finish(); }, MAX_MS);

    setProgress(0);
    setLabel(0);
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     06. NAVIGATION, SCROLL UI & SMOOTH SCROLLING
     ======================================================================== */
  let isMenuOpen = false;
  let menuLastFocus = null;

  function initHeaderUI() {
    const header = $('#site-header');
    const bar = $('#scroll-progress-bar');
    const heroBg = $('#hero-bg-img');
    const heroContent = $('.hero-content');
    const navLinks = $$('.nav-link');
    const sections = navLinks
      .map((link) => ({ key: link.dataset.nav, link, el: document.getElementById(link.dataset.nav) }))
      .filter((s) => s.el);

    let lastY = window.pageYOffset || 0;
    let ticking = false;

    function update() {
      ticking = false;
      const y = window.pageYOffset || document.documentElement.scrollTop || 0;
      const vh = window.innerHeight || 800;
      const docH = Math.max(1, document.documentElement.scrollHeight - vh);

      if (header) {
        header.classList.toggle('is-scrolled', y > 30);
        if (!isMenuOpen) {
          if (y > 560 && y > lastY + 6) header.classList.add('is-hidden');
          else if (y < lastY - 6 || y < 220) header.classList.remove('is-hidden');
        }
      }
      lastY = y;

      if (bar) bar.style.transform = 'scaleX(' + clamp(y / docH, 0, 1).toFixed(4) + ')';

      // Hero cinematic parallax + content drift (only while hero is on screen)
      if (y <= vh * 1.3) {
        if (heroBg) heroBg.style.transform = 'translate3d(0, ' + (y * 0.32).toFixed(1) + 'px, 0) scale(1.08)';
        if (heroContent) {
          const p = clamp(y / (vh * 0.85), 0, 1);
          heroContent.style.opacity = (1 - p).toFixed(3);
          heroContent.style.transform = 'translate3d(0, ' + (y * 0.14).toFixed(1) + 'px, 0)';
        }
      }

      if (sections.length) {
        const probe = y + vh * 0.34 + 1;
        let currentKey = sections[0].key;
        let bestTop = -Infinity;
        sections.forEach((s) => {
          const top = s.el.getBoundingClientRect().top + y;
          if (top <= probe && top > bestTop) { bestTop = top; currentKey = s.key; }
        });
        if (y + vh >= document.documentElement.scrollHeight - 3) currentKey = sections[sections.length - 1].key;
        navLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.nav === currentKey));
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function scrollToY(top, smooth) {
    const y = Math.max(0, top);
    try {
      window.scrollTo({ top: y, behavior: smooth !== false && motionOK ? 'smooth' : 'auto' });
    } catch (err) {
      window.scrollTo(0, y);
    }
  }

  function scrollToHash(hash) {
    if (!hash || hash === '#') return false;
    const id = hash.slice(1);
    const target = document.getElementById(id);
    if (!target) return false;
    if (id === 'home') { scrollToY(0); return true; }
    const top = target.getBoundingClientRect().top + window.pageYOffset - (target.classList.contains('store-block') ? 78 : 58);
    scrollToY(top);
    return true;
  }

  function initSmoothScroll() {
    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      if (link.classList.contains('is-placeholder')) return; // handled by placeholder guard
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      if (link.target === '_blank') return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      if (isMenuOpen && window.__closeMenu) window.__closeMenu(false);
      scrollToHash(href);
      if (window.history && window.history.replaceState) {
        try { window.history.replaceState(null, '', href); } catch (err) {}
      }
    });
  }

  function initMobileMenu() {
    const btn = $('#menu-btn');
    const menu = $('#mobile-menu');
    if (!btn || !menu) return;

    btn.addEventListener('click', () => {
      if (isMenuOpen) closeMenu(); else openMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMenuOpen) closeMenu();
    });

    window.addEventListener('resize', () => {
      if (isMenuOpen && window.innerWidth > 1120) closeMenu();
    });

    window.__openMenu = openMenu;
    window.__closeMenu = closeMenu;
    window.__isMenuOpen = () => isMenuOpen;

    function openMenu() {
      if (isMenuOpen) return;
      isMenuOpen = true;
      menuLastFocus = document.activeElement;
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      btn.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('menu-open');
      if (window.__syncScrollLock) window.__syncScrollLock();
      const first = menu.querySelector('.mobile-link');
      if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (err) {} }, 140);
    }

    function closeMenu(restoreFocus) {
      if (!isMenuOpen) return;
      isMenuOpen = false;
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('menu-open');
      if (window.__syncScrollLock) window.__syncScrollLock();
      if (restoreFocus !== false && menuLastFocus && menuLastFocus.focus) {
        try { menuLastFocus.focus({ preventScroll: true }); } catch (err) {}
      }
    }
  }

  /* ========================================================================
     07. HERO — Colombo clock + mouse-follow spotlight
     ======================================================================== */
  function initHeroClock() {
    const el = $('#hero-clock');
    if (!el) return;
    let fmt = null;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
      });
    } catch (err) { fmt = null; }
    const tick = () => {
      try {
        el.textContent = fmt ? fmt.format(new Date()) : new Date().toLocaleTimeString('en-GB', { hour12: false });
      } catch (err) {
        el.textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
      }
    };
    tick();
    setInterval(tick, 1000);
  }

  function initHeroSpotlight() {
    const hero = $('#home');
    const spot = $('#hero-spotlight');
    if (!hero || !spot || !motionOK || !finePointer) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;

    function loop() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      spot.style.transform = 'translate3d(' + cx.toFixed(1) + 'px, ' + cy.toFixed(1) + 'px, 0)';
      if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) raf = requestAnimationFrame(loop);
      else raf = null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }

    hero.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      tx = cx = e.clientX - r.left;
      ty = cy = e.clientY - r.top;
      hero.classList.add('is-pointer');
      spot.style.transform = 'translate3d(' + cx + 'px, ' + cy + 'px, 0)';
    });
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      kick();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { hero.classList.remove('is-pointer'); });
  }

  /* ========================================================================
     08. CITY LIFE — chapter controller
     ======================================================================== */
  function initCityLife() {
    const stage = $('#cl-stage');
    const progress = $('#cl-progress');
    const list = $('.cl-index');
    if (!stage) return;

    const tabs = $$('.cl-index-btn', list || document);
    const panels = $$('.cl-panel', stage);
    const chapters = tabs.map((tab) => ({
      key: tab.dataset.chapter,
      tab,
      accent: tab.style.getPropertyValue('--accent') || '#f5b942'
    })).filter((c) => c.key);

    if (!chapters.length) return;

    let current = chapters.findIndex((c) => c.tab.classList.contains('is-active'));
    if (current < 0) current = 0;

    chapters.forEach((c, i) => {
      c.panel = panels.find((p) => p.dataset.chapter === c.key) || null;
      c.tab.tabIndex = i === current ? 0 : -1;
      c.tab.addEventListener('click', () => setChapter(i));
    });

    // Sync initial panel state with the HTML
    chapters.forEach((c, i) => {
      if (!c.panel) return;
      const on = i === current;
      c.panel.hidden = !on;
      c.panel.classList.toggle('is-active', on);
    });
    updateProgress();

    const prevBtn = $('#cl-prev');
    const nextBtn = $('#cl-next');
    if (prevBtn) prevBtn.addEventListener('click', () => setChapter((current - 1 + chapters.length) % chapters.length));
    if (nextBtn) nextBtn.addEventListener('click', () => setChapter((current + 1) % chapters.length));

    if (list) {
      list.addEventListener('keydown', (e) => {
        const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
        if (keys.indexOf(e.key) === -1) return;
        e.preventDefault();
        let next = current;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (current + 1) % chapters.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (current - 1 + chapters.length) % chapters.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = chapters.length - 1;
        setChapter(next, true);
      });
    }

    function updateProgress() {
      if (progress) progress.textContent = 'CHAPTER ' + pad2(current + 1) + ' / ' + pad2(chapters.length);
    }

    function setChapter(index, focusTab) {
      if (index === current || index < 0 || index >= chapters.length) return;
      const prev = chapters[current];
      const next = chapters[index];
      current = index;

      chapters.forEach((c, i) => {
        const on = i === index;
        c.tab.classList.toggle('is-active', on);
        c.tab.setAttribute('aria-selected', on ? 'true' : 'false');
        c.tab.tabIndex = on ? 0 : -1;
      });

      if (prev.panel) {
        prev.panel.classList.remove('is-active');
        prev.panel.hidden = true;
      }
      if (next.panel) {
        next.panel.hidden = false;
        next.panel.classList.add('is-active');
      }

      stage.style.setProperty('--accent', next.accent);
      updateProgress();

      if (focusTab) {
        try { next.tab.focus({ preventScroll: true }); } catch (err) { next.tab.focus(); }
      }

      // Keep the active tab visible when the index scrolls horizontally (tablet / mobile)
      if (list && list.scrollWidth > list.clientWidth + 4) {
        const left = next.tab.offsetLeft - (list.clientWidth - next.tab.offsetWidth) / 2;
        try { list.scrollTo({ left, behavior: motionOK ? 'smooth' : 'auto' }); } catch (err) { list.scrollLeft = left; }
      }

      if (motionOK && window.gsap && next.panel) {
        const media = next.panel.querySelector('.cl-media-inner');
        const img = next.panel.querySelector('.cl-media img');
        const anims = $$('.cl-anim', next.panel);
        try {
          if (media) {
            gsap.fromTo(media, { clipPath: 'inset(0% 100% 0% 0%)' }, {
              clipPath: 'inset(0% 0% 0% 0%)', duration: 0.85, ease: 'power4.inOut', clearProps: 'clipPath'
            });
          }
          if (img) {
            gsap.fromTo(img, { scale: 1.16 }, { scale: 1.02, duration: 1.2, ease: 'power3.out', clearProps: 'transform' });
          }
          if (anims.length) {
            gsap.fromTo(anims, { y: 22, autoAlpha: 0 }, {
              y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.055, delay: 0.16, ease: 'power3.out', clearProps: 'transform,opacity,visibility'
            });
          }
        } catch (err) { /* animation is decorative — never block the tab switch */ }
      }
    }
  }

  /* ========================================================================
     09. INTERACTIVE CITY MAP
     ======================================================================== */
  function initMap() {
    const info = $('#map-info');
    const legend = $('#map-legend');
    const pins = $$('.map-pin');
    if (!info || !pins.length) return;

    const indexEl = $('#map-info-index');
    const typeEl = $('#map-info-type');
    const nameEl = $('#map-info-name');
    const descEl = $('#map-info-desc');
    const tagsEl = $('#map-info-tags');
    const coordsEl = $('#map-info-coords');

    let activeKey = 'pettah';

    if (legend) {
      legend.innerHTML = CITY_LOCATIONS.map((loc, i) => (
        '<button type="button" class="map-legend-btn" data-location="' + loc.key + '" style="--c:' + loc.accent + '" aria-pressed="false">' +
          '<span class="lg-dot"></span><span>' + esc(loc.name) + '</span><span class="lg-num">' + pad2(i + 1) + '</span>' +
        '</button>'
      )).join('');
      legend.addEventListener('click', (e) => {
        const btn = e.target.closest('.map-legend-btn');
        if (btn && btn.dataset.location) select(btn.dataset.location);
      });
    }

    pins.forEach((pin) => {
      const key = pin.dataset.location;
      pin.addEventListener('click', () => select(key));
      pin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          select(key);
        }
      });
    });

    // Mark the default district without re-rendering text
    markActive(activeKey);

    function markActive(key) {
      pins.forEach((p) => p.classList.toggle('is-active', p.dataset.location === key));
      $$('.map-legend-btn', legend || document).forEach((b) => {
        const on = b.dataset.location === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function select(key) {
      const loc = CITY_LOCATIONS.find((l) => l.key === key);
      if (!loc) return;
      const changed = key !== activeKey;
      activeKey = key;
      markActive(key);

      const idx = CITY_LOCATIONS.indexOf(loc);
      info.style.setProperty('--accent', loc.accent);
      if (indexEl) indexEl.textContent = pad2(idx + 1) + ' / ' + pad2(CITY_LOCATIONS.length);
      if (typeEl) typeEl.textContent = loc.type;
      if (nameEl) nameEl.textContent = loc.name;
      if (descEl) descEl.textContent = loc.description;
      if (tagsEl) tagsEl.innerHTML = loc.tags.map((t) => '<span>' + esc(t) + '</span>').join('');
      if (coordsEl) coordsEl.textContent = loc.coords;

      const typeBox = info.querySelector('.map-info-type');
      if (typeBox) {
        const oldIcon = typeBox.querySelector('i, svg');
        if (oldIcon) oldIcon.outerHTML = '<i data-lucide="' + loc.icon + '"></i>';
      }
      refreshIcons();

      if (changed && motionOK && window.gsap) {
        try {
          gsap.fromTo([nameEl, descEl, tagsEl], { y: 12, autoAlpha: 0 }, {
            y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity,visibility'
          });
        } catch (err) {}
      }
    }
  }

  /* ========================================================================
     10. GALLERY & LIGHTBOX
     ======================================================================== */
  let lightboxOpen = false;
  let lbIndex = 0;
  let lbItems = [];
  let lbLastFocus = null;

  function initGallery() {
    lbItems = $$('[data-gallery-item]');
    const lb = $('#lightbox');
    const lbImg = $('#lb-img');
    const lbTitle = $('#lb-title');
    const lbCount = $('#lb-count');
    const lbClose = $('#lb-close');
    const lbPrev = $('#lb-prev');
    const lbNext = $('#lb-next');
    if (!lb || !lbItems.length || !lbImg) return;

    lbItems.forEach((item, i) => {
      item.addEventListener('click', () => openLightbox(i, item));
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => showLightbox(lbIndex - 1));
    if (lbNext) lbNext.addEventListener('click', () => showLightbox(lbIndex + 1));
    lb.addEventListener('click', (e) => {
      if (e.target === lb) closeLightbox();
    });
    window.__closeLightbox = closeLightbox;
    window.__lbNav = (dir) => showLightbox(lbIndex + dir);
    window.__lbTrap = (e) => trapFocus(e, lb);
    window.__isLightboxOpen = () => lightboxOpen;

    function openLightbox(i, trigger) {
      lbLastFocus = trigger || document.activeElement;
      lbIndex = ((i % lbItems.length) + lbItems.length) % lbItems.length;
      paint();
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      lightboxOpen = true;
      if (window.__syncScrollLock) window.__syncScrollLock();
      if (lbClose) setTimeout(() => { try { lbClose.focus({ preventScroll: true }); } catch (err) {} }, 60);
    }

    function closeLightbox() {
      if (!lightboxOpen) return;
      lightboxOpen = false;
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      if (window.__syncScrollLock) window.__syncScrollLock();
      if (lbLastFocus && lbLastFocus.focus) { try { lbLastFocus.focus({ preventScroll: true }); } catch (err) {} }
    }

    function showLightbox(i) {
      if (!lightboxOpen) return;
      const next = ((i % lbItems.length) + lbItems.length) % lbItems.length;
      if (next === lbIndex) return;
      lbIndex = next;
      paint();
    }

    function paint() {
      const item = lbItems[lbIndex];
      const img = item.querySelector('img');
      if (!img) return;
      const src = img.getAttribute('src');
      lbImg.src = src;
      lbImg.alt = img.getAttribute('alt') || '';
      if (lbTitle) lbTitle.textContent = item.dataset.title || img.getAttribute('alt') || '';
      if (lbCount) lbCount.textContent = pad2(lbIndex + 1) + ' / ' + pad2(lbItems.length);

      if (motionOK && window.gsap) {
        try { gsap.fromTo(lbImg, { opacity: 0.25, scale: 0.985 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }); } catch (err) {}
      }
      // Preload neighbours for instant navigation
      [lbIndex - 1, lbIndex + 1].forEach((n) => {
        const neighbour = lbItems[(n + lbItems.length) % lbItems.length];
        const nImg = neighbour ? neighbour.querySelector('img') : null;
        if (nImg) { const pre = new Image(); pre.src = nImg.getAttribute('src'); }
      });
    }
  }

  /* ========================================================================
     11. STORE — render, filter, search, product modal
     ======================================================================== */
  const storeState = { category: 'all', query: '' };

  function categoryLabel(id) {
    const c = CAT_MAP[id];
    return c ? c.label.replace(/&amp;/g, '&').toUpperCase() : '';
  }

  function productCardHTML(p) {
    const cat = categoryLabel(p.category);
    const perks = (p.perks || []).map((x) => '<li><i data-lucide="check"></i><span>' + esc(x) + '</span></li>').join('');
    return '' +
      '<article class="product-card type-' + p.category + '" data-id="' + p.id + '" data-category="' + p.category + '" data-search="' + esc(p._search) + '">' +
        '<div class="pc-media">' +
          (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' — Koombiyo City Store" loading="lazy" decoding="async">' : '') +
          '<div class="pc-shade"></div>' +
          (p.badge ? '<span class="pc-badge" data-tone="' + (p.badgeTone || 'gold') + '"><i data-lucide="' + (p.badgeIcon || 'sparkles') + '"></i> ' + esc(p.badge) + '</span>' : '') +
          '<span class="pc-avail" data-avail="' + (p.availType || 'ok') + '"><span class="dot"></span>' + esc(p.availability) + '</span>' +
          (p.save ? '<span class="pc-save"><i data-lucide="badge-percent"></i> ' + esc(p.save) + '</span>' : '') +
          '<button type="button" class="pc-quick js-details" data-id="' + p.id + '"><i data-lucide="eye"></i> QUICK VIEW</button>' +
        '</div>' +
        '<div class="pc-body">' +
          '<p class="pc-cat">' + esc(cat) + '</p>' +
          '<h3 class="pc-name">' + esc(p.name) + '</h3>' +
          '<p class="pc-tagline">' + esc(p.tagline) + '</p>' +
          (perks ? '<ul class="pc-perks">' + perks + '</ul>' : '') +
          '<p class="pc-duration"><i data-lucide="' + (p.durationIcon || 'clock') + '"></i> ' + esc(p.duration) + '</p>' +
          '<div class="pc-foot">' +
            '<div class="pc-price"><span class="cur">' + CONFIG.currency + '</span><span class="amt">' + fmtNum(p.price) + '</span></div>' +
            '<div class="pc-actions">' +
              '<button type="button" class="icon-btn js-details" data-id="' + p.id + '" aria-label="View details for ' + esc(p.name) + '"><i data-lucide="eye"></i></button>' +
              '<button type="button" class="btn btn-gold btn-sm js-add" data-id="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart"><i data-lucide="shopping-bag"></i><span>ADD</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function promoCardHTML(p) {
    return '' +
      '<article class="product-card promo-card" data-id="' + p.id + '" data-category="' + p.category + '" data-search="' + esc(p._search) + '">' +
        '<div class="promo-body">' +
          '<div class="promo-badges">' +
            '<span class="pc-badge" data-tone="gold"><i data-lucide="sparkles"></i> ' + esc(p.badge) + '</span>' +
            '<span class="pc-avail" data-avail="limited"><span class="dot"></span> LIMITED — FIRST-TIME BUYERS ONLY</span>' +
          '</div>' +
          '<h3 class="promo-name">' + esc(p.name) + '</h3>' +
          '<p class="promo-tagline">' + esc(p.tagline) + '</p>' +
          '<p class="promo-desc">' + esc(p.description) + '</p>' +
          '<ul class="promo-perks">' + p.perks.map((x) => '<li><i data-lucide="check"></i> ' + esc(x) + '</li>').join('') + '</ul>' +
          '<p class="promo-note"><i data-lucide="lock"></i> Limited to first-time buyers.</p>' +
          '<div class="promo-foot">' +
            '<div class="promo-price"><span class="cur">' + CONFIG.currency + '</span><span class="amt">' + fmtNum(p.price) + '</span><span class="per">ONE-TIME STARTER OFFER</span></div>' +
            '<div class="promo-actions">' +
              '<button type="button" class="btn btn-ghost btn-sm js-details" data-id="' + p.id + '"><i data-lucide="eye"></i> <span>DETAILS</span></button>' +
              '<button type="button" class="btn btn-gold js-add" data-id="' + p.id + '"><i data-lucide="shopping-bag"></i> <span>ADD TO CART</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="promo-media">' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' — first-buy starter pack" loading="lazy" decoding="async">' +
          '<div class="promo-shade"></div>' +
          '<span class="promo-watermark" aria-hidden="true">' + esc(p.watermark || 'FIRST MOVE') + '</span>' +
          '<span class="promo-sticker" aria-hidden="true">LKR ' + fmtNum(p.price) + '</span>' +
        '</div>' +
      '</article>';
  }

  function rankCardHTML(p, index) {
    const perks = p.perks.map((x) => '<li><span class="tick"><i data-lucide="check"></i></span><span>' + esc(x) + '</span></li>').join('');
    return '' +
      '<article class="product-card rank-card" data-id="' + p.id + '" data-category="' + p.category + '" data-tier="' + p.tier + '" data-search="' + esc(p._search) + '">' +
        '<span class="rank-ghost" aria-hidden="true">' + pad2(index + 1) + '</span>' +
        '<div class="rank-top">' +
          '<span class="rank-tier">' + esc(p.tierLabel) + ' · NON-P2W</span>' +
          '<span class="rank-type"><i data-lucide="clock"></i> 30-DAY PASS</span>' +
        '</div>' +
        '<span class="rank-emblem" aria-hidden="true"><i data-lucide="' + p.tierIcon + '"></i></span>' +
        '<h3 class="rank-name">' + esc(p.name) + '</h3>' +
        '<p class="rank-tagline">' + esc(p.tagline) + '</p>' +
        '<div class="rank-price"><span class="cur">' + CONFIG.currency + '</span><span class="amt">' + fmtNum(p.price) + '</span><span class="per">/ 30-day pass</span></div>' +
        '<ul class="rank-perks">' + perks + '</ul>' +
        '<div class="rank-actions">' +
          '<button type="button" class="btn btn-gold js-add" data-id="' + p.id + '"><i data-lucide="shopping-bag"></i> <span>ADD TO CART</span></button>' +
          '<button type="button" class="icon-btn js-details" data-id="' + p.id + '" aria-label="View details for ' + esc(p.name) + '"><i data-lucide="eye"></i></button>' +
        '</div>' +
      '</article>';
  }

  function empireCardHTML(p) {
    const icons = ['house', 'car', 'crosshair', 'megaphone'];
    const perks = p.perks.map((x, i) => '<li><span class="ep-icon"><i data-lucide="' + icons[i % icons.length] + '"></i></span><span>' + esc(x) + '</span></li>').join('');
    return '' +
      '<article class="product-card empire-card" data-id="' + p.id + '" data-category="' + p.category + '" data-search="' + esc(p._search) + '">' +
        '<div class="empire-bg"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' — premium bundle" loading="lazy" decoding="async"></div>' +
        '<div class="empire-overlay"></div>' +
        '<span class="empire-watermark" aria-hidden="true">EMPIRE</span>' +
        '<div class="empire-content">' +
          '<div class="empire-badges">' +
            '<span class="pc-badge" data-tone="gold"><i data-lucide="crown"></i> PREMIUM FEATURED BUNDLE</span>' +
            '<span class="empire-save"><i data-lucide="badge-percent"></i> ' + esc(p.save) + '</span>' +
            '<span class="pc-avail" data-avail="ok"><span class="dot"></span>' + esc(p.availability) + '</span>' +
          '</div>' +
          '<h3 class="empire-name">' + esc(p.name) + '</h3>' +
          '<p class="empire-tagline">' + esc(p.tagline) + '</p>' +
          '<p class="empire-desc">' + esc(p.description) + '</p>' +
          '<ul class="empire-perks">' + perks + '</ul>' +
          '<div class="empire-foot">' +
            '<div class="empire-price"><span class="cur">' + CONFIG.currency + '</span><span class="amt">' + fmtNum(p.price) + '</span><span class="per">ONE-TIME BUNDLE</span></div>' +
            '<div class="empire-actions">' +
              '<button type="button" class="btn btn-ghost btn-sm js-details" data-id="' + p.id + '"><i data-lucide="eye"></i> <span>DETAILS</span></button>' +
              '<button type="button" class="btn btn-gold js-add" data-id="' + p.id + '"><i data-lucide="shopping-bag"></i> <span>ADD TO CART</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function cosmeticCardHTML(p) {
    return '' +
      '<article class="product-card cosmetic-card type-cosmetics" data-id="' + p.id + '" data-category="' + p.category + '" data-search="' + esc(p._search) + '">' +
        '<div class="cosmetic-top">' +
          '<span class="pc-badge" data-tone="' + (p.badgeTone || 'silver') + '"><i data-lucide="' + (p.badgeIcon || 'sparkles') + '"></i> ' + esc(p.badge) + '</span>' +
          '<span class="pc-avail" data-avail="ok"><span class="dot"></span>' + esc(p.availability) + '</span>' +
        '</div>' +
        '<div class="cosmetic-emblem" style="--accent:' + (p.accent || '#f5b942') + '" aria-hidden="true"><i data-lucide="' + (p.icon || 'sparkles') + '"></i></div>' +
        '<h3 class="pc-name">' + esc(p.name) + '</h3>' +
        '<p class="pc-tagline">' + esc(p.tagline) + '</p>' +
        '<p class="cosmetic-desc">' + esc(p.description) + '</p>' +
        '<p class="pc-duration"><i data-lucide="clock"></i> ' + esc(p.duration) + '</p>' +
        '<div class="pc-foot">' +
          '<div class="pc-price"><span class="cur">' + CONFIG.currency + '</span><span class="amt">' + fmtNum(p.price) + '</span></div>' +
          '<div class="pc-actions">' +
            '<button type="button" class="icon-btn js-details" data-id="' + p.id + '" aria-label="View details for ' + esc(p.name) + '"><i data-lucide="eye"></i></button>' +
            '<button type="button" class="btn btn-gold btn-sm js-add" data-id="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart"><i data-lucide="shopping-bag"></i><span>ADD</span></button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function renderShelfBody(catId) {
    const items = PRODUCTS.filter((p) => p.category === catId);
    if (catId === 'first-buy') return items.map(promoCardHTML).join('');
    if (catId === 'ranks') return '<div class="shelf-body grid-3">' + items.map((p, i) => rankCardHTML(p, i)).join('') + '</div>';
    if (catId === 'bundles') {
      const empire = items.find((p) => p.featured);
      const rest = items.filter((p) => !p.featured);
      return '<div class="shelf-body">' +
        (empire ? empireCardHTML(empire) : '') +
        '<div class="bundle-grid">' + rest.map(productCardHTML).join('') + '</div>' +
      '</div>';
    }
    if (catId === 'cosmetics') return '<div class="shelf-body grid-4">' + items.map(cosmeticCardHTML).join('') + '</div>';
    const cols = catId === 'vehicles' ? 'grid-4' : 'grid-3';
    return '<div class="shelf-body ' + cols + '">' + items.map(productCardHTML).join('') + '</div>';
  }

  function initStore() {
    const tabsEl = $('#store-tabs');
    const shelvesEl = $('#store-shelves');
    const searchInput = $('#store-search-input');
    const searchClear = $('#store-search-clear');
    const resultEl = $('#store-result');
    const emptyEl = $('#store-empty');
    const resetBtn = $('#store-reset');
    if (!tabsEl || !shelvesEl) return;

    // Category tabs
    tabsEl.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === 'all' ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === cat.id).length;
      const on = cat.id === 'all';
      return '<button type="button" class="store-tab' + (on ? ' is-active' : '') + '" role="tab" aria-selected="' + on + '" data-cat="' + cat.id + '">' +
        '<i data-lucide="' + cat.icon + '"></i> ' + cat.label + ' <span class="tab-count">' + count + '</span>' +
      '</button>';
    }).join('');

    // Shelves
    shelvesEl.innerHTML = SHELVES.map((s) => (
      '<section class="shelf" data-shelf="' + s.id + '" aria-label="' + s.id + '">' +
        '<header class="shelf-head">' +
          '<div class="shelf-title-wrap"><span class="shelf-index">' + s.index + '</span><h3 class="shelf-title">' + s.title + '</h3></div>' +
          '<p class="shelf-note">' + s.note + '</p>' +
        '</header>' +
        renderShelfBody(s.id) +
      '</section>'
    )).join('');

    tabsEl.addEventListener('click', (e) => {
      const tab = e.target.closest('.store-tab');
      if (!tab) return;
      storeState.category = tab.dataset.cat || 'all';
      applyFilters();
      // If the toolbar has scrolled out of view, bring it back so results are visible
      const toolbar = $('.store-toolbar');
      if (toolbar) {
        const top = toolbar.getBoundingClientRect().top;
        if (top < 70) scrollToY(toolbar.getBoundingClientRect().top + window.pageYOffset - 92);
      }
    });

    if (searchInput) {
      let t = null;
      searchInput.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          storeState.query = searchInput.value.trim().toLowerCase();
          applyFilters();
        }, 120);
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && searchInput.value) {
          e.stopPropagation();
          searchInput.value = '';
          storeState.query = '';
          applyFilters();
        }
      });
    }
    if (searchClear) {
      searchClear.addEventListener('click', () => {
        if (searchInput) { searchInput.value = ''; searchInput.focus({ preventScroll: true }); }
        storeState.query = '';
        applyFilters();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        storeState.category = 'all';
        storeState.query = '';
        if (searchInput) searchInput.value = '';
        applyFilters();
      });
    }

    // Delegated add-to-cart / details on shelves
    shelvesEl.addEventListener('click', (e) => {
      const addBtn = e.target.closest('.js-add');
      if (addBtn) { addToCart(addBtn.dataset.id, 1, addBtn); return; }
      const detBtn = e.target.closest('.js-details');
      if (detBtn) openProductModal(detBtn.dataset.id);
    });

    refreshIcons();
    applyFilters();
    initProductModal();
  }

  function applyFilters() {
    const tabsEl = $('#store-tabs');
    const shelvesEl = $('#store-shelves');
    const resultEl = $('#store-result');
    const emptyEl = $('#store-empty');
    const searchClear = $('#store-search-clear');
    if (!shelvesEl) return;

    const cat = storeState.category;
    const words = storeState.query ? storeState.query.split(/\s+/).filter(Boolean) : [];
    let visible = 0;

    if (tabsEl) {
      $$('.store-tab', tabsEl).forEach((tab) => {
        const on = tab.dataset.cat === cat;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    if (searchClear) searchClear.hidden = !(storeState.query.length > 0);

    $$('.shelf', shelvesEl).forEach((shelf) => {
      const shelfCat = shelf.dataset.shelf;
      if (cat !== 'all' && cat !== shelfCat) {
        shelf.classList.add('is-hidden');
        return;
      }
      let shelfVisible = 0;
      $$('.product-card', shelf).forEach((card) => {
        const text = card.dataset.search || '';
        const match = !words.length || words.every((w) => text.indexOf(w) !== -1);
        card.classList.toggle('is-filtered-out', !match);
        if (match) shelfVisible++;
      });
      shelf.classList.toggle('is-hidden', shelfVisible === 0);
      visible += shelfVisible;
    });

    if (emptyEl) emptyEl.hidden = visible > 0;

    if (resultEl) {
      const suffix = storeState.query ? ' for “' + esc(storeState.query) + '”' : '';
      resultEl.innerHTML = 'Showing <strong>' + visible + '</strong> of ' + PRODUCTS.length + ' items' + suffix;
    }
  }

  /* ---------- Product detail modal ---------- */
  let modalOpen = false;
  let modalProduct = null;
  let modalQty = 1;
  let modalLastFocus = null;

  function initProductModal() {
    const modal = $('#product-modal');
    const content = $('#modal-content');
    if (!modal || !content) return;

    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-close]')) closeModal();
    });

    content.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-pm-qty]');
      if (qtyBtn) {
        modalQty = clamp(modalQty + (parseInt(qtyBtn.dataset.pmQty, 10) || 0), 1, 99);
        updateModalQty();
        return;
      }
      const addBtn = e.target.closest('#pm-add');
      if (addBtn && modalProduct) {
        addToCart(modalProduct.id, modalQty);
        closeModal();
      }
    });

    window.__closeModal = closeModal;
    window.__modalTrap = (e) => { const panel = $('.modal-panel', modal); if (panel) trapFocus(e, panel); };
    window.__isModalOpen = () => modalOpen;
  }

  function updateModalQty() {
    const val = $('#pm-qty-val');
    const addSpan = $('#pm-add span');
    if (val) val.textContent = String(modalQty);
    if (addSpan && modalProduct) addSpan.textContent = 'ADD TO CART — ' + fmtLKR(modalProduct.price * modalQty);
  }

  function openProductModal(id) {
    const modal = $('#product-modal');
    const content = $('#modal-content');
    const p = productById(id);
    if (!modal || !content || !p) return;

    modalProduct = p;
    modalQty = 1;
    modalLastFocus = document.activeElement;

    const cat = categoryLabel(p.category);
    const emblemIcon = p.icon || (p.category === 'ranks' ? (p.tierIcon || 'crown') : '');
    const isEmblem = !!emblemIcon && !p.image;
    const badges = '' +
      (p.badge ? '<span class="pc-badge" data-tone="' + (p.badgeTone || 'gold') + '"><i data-lucide="' + (p.badgeIcon || 'sparkles') + '"></i> ' + esc(p.badge) + '</span>' : '') +
      '<span class="pc-avail" data-avail="' + (p.availType || 'ok') + '"><span class="dot"></span>' + esc(p.availability) + '</span>';
    const media = '' +
      '<div class="pm-media' + (isEmblem ? ' emblem' : '') + '" style="--accent:' + productAccent(p) + '">' +
        (isEmblem
          ? '<span class="pm-emblem-icon" aria-hidden="true"><i data-lucide="' + emblemIcon + '"></i></span>'
          : '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '">') +
        '<div class="pm-media-shade"></div>' +
        '<div class="pm-media-badges">' + badges + '</div>' +
        '<span class="pm-media-watermark" aria-hidden="true">' + esc(p.watermark || (p.category === 'ranks' ? 'PASS' : p.category === 'properties' ? 'LEASE' : p.category === 'vehicles' ? 'GARAGE' : p.category === 'guns' ? 'DROP' : p.category === 'cosmetics' ? 'STYLE' : 'BUNDLE')) + '</span>' +
      '</div>';

    const perksBlock = (p.perks && p.perks.length)
      ? '<div class="pm-block"><h4>WHAT\'S INCLUDED</h4><ul>' + p.perks.map((x) => '<li><i data-lucide="check"></i><span>' + esc(x) + '</span></li>').join('') + '</ul></div>'
      : '';

    const notes = [];
    notes.push('Digital RP goods are non-refundable. Delivery is handled manually through a Discord store ticket — no payment is taken on this website.');
    if (p.save) notes.push(p.save);
    if (p.note) notes.push(p.note);

    content.innerHTML = '' +
      media +
      '<div class="pm-body">' +
        '<p class="pm-cat">' + esc(cat) + (p.tierLabel ? ' · ' + esc(p.tierLabel) : '') + '</p>' +
        '<h2 class="pm-name" id="modal-title">' + esc(p.name) + '</h2>' +
        '<p class="pm-tagline">' + esc(p.tagline) + '</p>' +
        '<p class="pm-desc">' + esc(p.description) + '</p>' +
        perksBlock +
        '<dl class="pm-meta">' +
          '<div><dt>PRICE</dt><dd class="gold">' + fmtLKR(p.price) + '</dd></div>' +
          '<div><dt>DURATION</dt><dd>' + esc(p.duration) + '</dd></div>' +
          '<div><dt>AVAILABILITY</dt><dd>' + esc(p.availability) + '</dd></div>' +
          '<div><dt>DELIVERY</dt><dd>Discord store ticket</dd></div>' +
        '</dl>' +
        '<p class="pm-note"><i data-lucide="info"></i> <span>' + esc(notes.join(' ')) + '</span></p>' +
        '<div class="pm-actions">' +
          '<div class="pm-qty">' +
            '<div class="qty">' +
              '<button type="button" data-pm-qty="-1" aria-label="Decrease quantity"><i data-lucide="minus"></i></button>' +
              '<span id="pm-qty-val">1</span>' +
              '<button type="button" data-pm-qty="1" aria-label="Increase quantity"><i data-lucide="plus"></i></button>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-gold pm-add" id="pm-add"><i data-lucide="shopping-bag"></i> <span>ADD TO CART — ' + fmtLKR(p.price) + '</span></button>' +
        '</div>' +
      '</div>';

    refreshIcons();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modalOpen = true;
    if (window.__syncScrollLock) window.__syncScrollLock();
    const closeBtn = $('.modal-close', modal);
    if (closeBtn) setTimeout(() => { try { closeBtn.focus({ preventScroll: true }); } catch (err) {} }, 80);
  }

  function closeModal() {
    const modal = $('#product-modal');
    if (!modal || !modalOpen) return;
    modalOpen = false;
    modalProduct = null;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (window.__syncScrollLock) window.__syncScrollLock();
    if (modalLastFocus && modalLastFocus.focus) { try { modalLastFocus.focus({ preventScroll: true }); } catch (err) {} }
  }

  /* ========================================================================
     12. CART & CHECKOUT
     ======================================================================== */
  let cart = [];
  let cartOpen = false;
  let cartLastFocus = null;

  function giftIcon(name) {
    return '<i data-lucide="' + name + '"></i>';
  }

  function loadCart() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem(CONFIG.cartKey) : null;
      if (!raw) { cart = []; return; }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) { cart = []; return; }
      cart = parsed
        .map((it) => ({ id: String(it && it.id), qty: clamp(parseInt(it && it.qty, 10) || 0, 0, 99) }))
        .filter((it) => it.qty > 0 && !!productById(it.id));
    } catch (err) {
      cart = [];
    }
  }

  function persistCart() {
    try {
      if (window.localStorage) window.localStorage.setItem(CONFIG.cartKey, JSON.stringify(cart));
    } catch (err) { /* private mode / storage disabled — cart still works for this session */ }
  }

  function cartCount() { return cart.reduce((n, it) => n + it.qty, 0); }
  function cartTotal() {
    return cart.reduce((sum, it) => {
      const p = productById(it.id);
      return sum + (p ? p.price * it.qty : 0);
    }, 0);
  }

  function initCart() {
    const body = $('#cart-body');
    const openBtn = $('#cart-open-btn');
    const closeBtn = $('#cart-close');
    const overlay = $('#cart-overlay');
    const continueBtn = $('#cart-continue');
    const checkoutBtn = $('#cart-checkout');
    const drawer = $('#cart-drawer');
    if (!body || !drawer) return;

    loadCart();

    if (openBtn) openBtn.addEventListener('click', openCart);
    if (closeBtn) closeBtn.addEventListener('click', closeCart);
    if (overlay) overlay.addEventListener('click', closeCart);
    if (continueBtn) continueBtn.addEventListener('click', closeCart);
    if (checkoutBtn) checkoutBtn.addEventListener('click', checkout);

    body.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-cart-inc]');
      if (inc) { changeQty(inc.dataset.id, 1); return; }
      const dec = e.target.closest('[data-cart-dec]');
      if (dec) { changeQty(dec.dataset.id, -1); return; }
      const rem = e.target.closest('[data-cart-remove]');
      if (rem) { removeFromCart(rem.dataset.id); return; }
      const browse = e.target.closest('[data-cart-browse]');
      if (browse) {
        closeCart();
        const store = $('#store');
        if (store) scrollToY(store.getBoundingClientRect().top + window.pageYOffset + 40);
      }
    });

    window.__closeCart = closeCart;
    window.__cartTrap = (e) => trapFocus(e, drawer);
    window.__isCartOpen = () => cartOpen;

    renderCart();
    updateCartBadge();
  }

  function openCart() {
    const drawer = $('#cart-drawer');
    const overlay = $('#cart-overlay');
    if (!drawer || cartOpen) return;
    cartLastFocus = document.activeElement;
    cartOpen = true;
    if (overlay) {
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add('is-open'));
    }
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (window.__syncScrollLock) window.__syncScrollLock();
    const closeBtn = $('#cart-close');
    if (closeBtn) setTimeout(() => { try { closeBtn.focus({ preventScroll: true }); } catch (err) {} }, 120);
  }

  function closeCart() {
    const drawer = $('#cart-drawer');
    const overlay = $('#cart-overlay');
    if (!drawer || !cartOpen) return;
    cartOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (overlay) {
      overlay.classList.remove('is-open');
      setTimeout(() => { if (!cartOpen) overlay.hidden = true; }, 420);
    }
    if (window.__syncScrollLock) window.__syncScrollLock();
    if (cartLastFocus && cartLastFocus.focus) { try { cartLastFocus.focus({ preventScroll: true }); } catch (err) {} }
  }

  function addToCart(id, qty, sourceEl) {
    const p = productById(id);
    if (!p) return;
    const add = clamp(parseInt(qty, 10) || 1, 1, 99);
    const existing = cart.find((it) => it.id === id);
    if (existing) existing.qty = clamp(existing.qty + add, 1, 99);
    else cart.push({ id, qty: add });
    persistCart();
    renderCart();
    updateCartBadge();
    if (sourceEl) flyToCart(sourceEl);
    showToast(add + ' × ' + p.name + ' added to your cart.', 'success', 'shopping-bag');
  }

  function changeQty(id, delta) {
    const item = cart.find((it) => it.id === id);
    const p = productById(id);
    if (!item || !p) return;
    const next = clamp(item.qty + delta, 0, 99);
    if (next <= 0) { removeFromCart(id); return; }
    item.qty = next;
    persistCart();
    renderCart();
    updateCartBadge();
  }

  function removeFromCart(id) {
    const p = productById(id);
    const before = cart.length;
    cart = cart.filter((it) => it.id !== id);
    if (cart.length === before) return;
    persistCart();
    renderCart();
    updateCartBadge();
    if (p) showToast(p.name + ' removed from your cart.', 'info', 'trash-2');
  }

  function renderCart() {
    const body = $('#cart-body');
    const foot = $('#cart-foot');
    if (!body) return;

    if (!cart.length) {
      body.innerHTML = '' +
        '<div class="cart-empty">' +
          '<span class="cart-empty-icon"><i data-lucide="shopping-bag"></i></span>' +
          '<h4>YOUR CART IS EMPTY</h4>' +
          '<p>Browse the marketplace and add something from the city.</p>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-cart-browse><i data-lucide="store"></i> <span>BROWSE THE STORE</span></button>' +
        '</div>';
      if (foot) foot.classList.add('is-empty');
    } else {
      if (foot) foot.classList.remove('is-empty');
      body.innerHTML = cart.map((it) => {
        const p = productById(it.id);
        if (!p) return '';
        const emblemIcon = p.icon || (p.category === 'ranks' ? (p.tierIcon || 'crown') : '');
        const isEmblem = !!emblemIcon && !p.image;
        const thumb = isEmblem
          ? '<span class="cart-thumb" style="color:' + productAccent(p) + '"><i data-lucide="' + emblemIcon + '"></i></span>'
          : '<span class="cart-thumb"><img src="' + esc(p.image) + '" alt=""></span>';
        return '' +
          '<div class="cart-item" data-id="' + p.id + '">' +
            thumb +
            '<div class="cart-item-info">' +
              '<span class="cart-item-cat">' + esc(categoryLabel(p.category)) + '</span>' +
              '<h4 class="cart-item-name">' + esc(p.name) + '</h4>' +
              '<span class="cart-item-price">' + fmtLKR(p.price) + ' each</span>' +
              '<div class="cart-item-bottom">' +
                '<div class="qty">' +
                  '<button type="button" data-cart-dec data-id="' + p.id + '" aria-label="Decrease quantity of ' + esc(p.name) + '"><i data-lucide="minus"></i></button>' +
                  '<span aria-label="Quantity">' + it.qty + '</span>' +
                  '<button type="button" data-cart-inc data-id="' + p.id + '" aria-label="Increase quantity of ' + esc(p.name) + '"><i data-lucide="plus"></i></button>' +
                '</div>' +
                '<span class="cart-item-total">' + fmtLKR(p.price * it.qty) + '</span>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="cart-item-remove" data-cart-remove data-id="' + p.id + '" aria-label="Remove ' + esc(p.name) + ' from cart"><i data-lucide="trash-2"></i></button>' +
          '</div>';
      }).join('');
    }

    const total = cartTotal();
    const subEl = $('#cart-subtotal');
    const totalEl = $('#cart-total');
    const headCount = $('#cart-head-count');
    if (subEl) subEl.textContent = fmtLKR(total);
    if (totalEl) totalEl.textContent = fmtLKR(total);
    if (headCount) headCount.textContent = '(' + cartCount() + ')';
    refreshIcons();
  }

  function updateCartBadge() {
    const badge = $('#cart-count');
    const btn = $('#cart-open-btn');
    const count = cartCount();
    if (badge) {
      const prev = parseInt(badge.textContent, 10) || 0;
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.classList.toggle('has-items', count > 0);
      if (count > prev && count > 0) {
        badge.classList.remove('bump');
        void badge.offsetWidth;
        badge.classList.add('bump');
      }
    }
    if (btn) btn.setAttribute('aria-label', 'Open shopping cart (' + count + ' item' + (count === 1 ? '' : 's') + ')');
  }

  function flyToCart(sourceEl) {
    if (!motionOK) return;
    const cartBtn = $('#cart-open-btn');
    if (!cartBtn || !sourceEl) return;
    const card = sourceEl.closest('.product-card');
    const img = card ? card.querySelector('img') : null;
    const s = sourceEl.getBoundingClientRect();
    const t = cartBtn.getBoundingClientRect();
    if (!s.width || !t.width || !document.body) return;

    const size = 54;
    const dot = document.createElement('div');
    dot.setAttribute('aria-hidden', 'true');
    const sx = s.left + s.width / 2 - size / 2;
    const sy = s.top + s.height / 2 - size / 2;
    dot.style.cssText = 'position:fixed;left:' + sx + 'px;top:' + sy + 'px;width:' + size + 'px;height:' + size + 'px;' +
      'border-radius:14px;z-index:800;pointer-events:none;will-change:transform,opacity;' +
      'border:1px solid rgba(255,212,121,.85);box-shadow:0 12px 34px rgba(245,185,66,.55);' +
      'background:' + (img ? 'url("' + (img.currentSrc || img.src) + '") center/cover' : 'linear-gradient(135deg,#ffd97e,#f5b942)') + ';' +
      'transition:transform .75s cubic-bezier(.22,1,.36,1),opacity .75s ease;';
    document.body.appendChild(dot);

    const dx = (t.left + t.width / 2) - (s.left + s.width / 2);
    const dy = (t.top + t.height / 2) - (s.top + s.height / 2);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        dot.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(.18) rotate(18deg)';
        dot.style.opacity = '0.15';
      });
    });
    setTimeout(() => { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 860);
  }

  function buildOrderSummary() {
    const lines = cart.map((it) => {
      const p = productById(it.id);
      return p ? it.qty + 'x ' + p.name + ' — ' + fmtLKR(p.price * it.qty) : '';
    }).filter(Boolean);
    return [
      'KOOMBIYO CITY STORE — ORDER SUMMARY',
      '--------------------------------------',
      ...lines,
      '--------------------------------------',
      'ITEMS: ' + cartCount(),
      'TOTAL: ' + fmtLKR(cartTotal()),
      '--------------------------------------',
      'Minecraft IGN: ',
      'Payment method: ',
      'Payment proof: (attach in this ticket)',
      '',
      'Note: No payment has been processed on the website. Staff will verify payment and deliver manually.'
    ].join('\n');
  }

  async function checkout() {
    if (!cart.length) {
      showToast('Your cart is empty — add something from the marketplace first.', 'warn', 'info');
      return;
    }
    const summary = buildOrderSummary();
    const copied = await copyText(summary);
    const url = CONFIG.storeTicketUrl;

    if (!isRealUrl(url)) {
      showToast(
        copied
          ? 'Order summary copied. Add your real store ticket URL in script.js → CONFIG.storeTicketUrl to open the ticket.'
          : 'Add your real store ticket URL in script.js → CONFIG.storeTicketUrl to open the ticket.',
        'warn', 'ticket'
      );
      return;
    }

    let opened = null;
    try { opened = window.open(url, '_blank', 'noopener'); } catch (err) { opened = null; }
    showToast(
      copied
        ? 'Order summary copied — paste it into your store ticket. Staff will confirm payment and deliver manually.'
        : 'Opening the store ticket — paste your order details there. Staff will confirm payment and deliver manually.',
      'success', 'ticket'
    );
    if (opened) { try { opened.opener = null; } catch (err) {} }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall through to legacy copy */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (err) {
      return false;
    }
  }

  /* ========================================================================
     13. STAFF RENDER
     ======================================================================== */
  function initStaff() {
    const grid = $('#staff-grid');
    if (!grid) return;
    grid.innerHTML = STAFF_TEAM.map((m) => {
      const initial = (m.name || '?').trim().charAt(0).toUpperCase();
      const avatar = m.avatarImage
        ? '<span class="staff-avatar"><img src="' + esc(m.avatarImage) + '" alt="' + esc(m.name) + '" loading="lazy" decoding="async"><span>' + esc(initial) + '</span></span>'
        : '<span class="staff-avatar"><span>' + esc(initial) + '</span></span>';
      return '' +
        '<article class="staff-card" style="--accent:' + esc(m.accent || '#f5b942') + '">' +
          '<div class="staff-top">' +
            avatar +
            '<div class="staff-id">' +
              '<h3 class="staff-name"><i data-lucide="' + esc(m.icon || 'user') + '"></i> ' + esc(m.name) + '</h3>' +
              '<p class="staff-role">' + esc(m.role) + '</p>' +
              '<span class="staff-tag">' + esc(m.tag || 'STAFF') + '</span>' +
            '</div>' +
          '</div>' +
          '<p class="staff-desc">' + esc(m.description) + '</p>' +
          '<div class="staff-foot">' +
            '<span class="mc"><i data-lucide="gamepad-2"></i> ' + esc(m.username) + '</span>' +
            '<span>MINECRAFT USERNAME</span>' +
          '</div>' +
        '</article>';
    }).join('');
    refreshIcons();
  }

  /* ========================================================================
     14. SERVER STATUS DASHBOARD
     Live numbers are shown ONLY when a real status API responds.
     ======================================================================== */
  let statusBusy = false;

  function initStatus() {
    const card = $('.status-card');
    const refreshBtn = $('#status-refresh');
    if (!card) return;
    if (refreshBtn) refreshBtn.addEventListener('click', () => checkStatus(true));
    // Initial paint: configured IP/version, but never invented player counts.
    renderUnconfigured();
    if (isApiConfigured()) checkStatus(false);
  }

  function setStatusText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderUnconfigured() {
    const card = $('.status-card');
    if (card) card.dataset.state = 'unconfigured';
    const pill = $('#status-pill');
    if (pill) { pill.textContent = 'NOT CONFIGURED'; pill.dataset.state = 'unconfigured'; }
    setStatusText('status-title', 'AWAITING LIVE FEED');
    setStatusText('status-desc', 'No live status API is connected yet. Set CONFIG.serverIp and CONFIG.statusApi in script.js to show real, live numbers here — nothing is simulated.');
    setStatusText('status-players', '— / —');
    setStatusText('status-max', '—');
    setStatusText('status-ip', CONFIG.serverIp || '—');
    setStatusText('status-version', CONFIG.serverVersion || '—');
    setStatusText('status-checked', 'LAST CHECKED —');
  }

  function statusUrl() {
    const base = String(CONFIG.statusApi || '').trim();
    const ip = String(CONFIG.serverIp || '').trim();
    if (!base) return '';
    return base.slice(-1) === '/' ? base + ip : base + '/' + ip;
  }

  function nowLabel() {
    try { return new Date().toLocaleTimeString('en-GB', { hour12: false }); } catch (err) { return new Date().toTimeString().slice(0, 8); }
  }

  async function checkStatus(manual) {
    const card = $('.status-card');
    const refreshBtn = $('#status-refresh');
    const pill = $('#status-pill');

    if (!isApiConfigured()) {
      renderUnconfigured();
      if (manual) showToast('Live status is not configured. Add CONFIG.statusApi in script.js to connect a real status API.', 'warn', 'info');
      return;
    }
    if (statusBusy) return;
    statusBusy = true;
    if (refreshBtn) { refreshBtn.classList.add('is-spinning'); refreshBtn.disabled = true; }
    if (card) card.dataset.state = 'loading';
    if (pill) { pill.textContent = 'CHECKING…'; pill.dataset.state = 'loading'; }
    setStatusText('status-title', 'PINGING THE CITY');
    setStatusText('status-desc', 'Asking the live status API for the current state of ' + CONFIG.serverIp + '…');

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { if (controller) controller.abort(); }, 7000);

    try {
      const res = await fetch(statusUrl(), {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error('Status API responded with HTTP ' + res.status);
      const data = await res.json();
      if (!data || typeof data !== 'object') throw new Error('Unexpected status payload');

      const online = data.online === true;
      if (online) {
        const players = data.players || {};
        const onlineCount = Number(players.online);
        const maxCount = Number(players.max);
        const hasCounts = Number.isFinite(onlineCount) && Number.isFinite(maxCount);

        if (card) card.dataset.state = 'online';
        if (pill) { pill.textContent = 'ONLINE'; pill.dataset.state = 'online'; }
        setStatusText('status-title', 'THE CITY IS LIVE');
        setStatusText('status-desc', 'Live data received from the status API for ' + CONFIG.serverIp + '. Numbers below come straight from the server.');
        setStatusText('status-players', hasCounts ? onlineCount + ' / ' + maxCount : '— / —');
        setStatusText('status-max', hasCounts ? String(maxCount) : '—');
        setStatusText('status-ip', CONFIG.serverIp);
        setStatusText('status-version', (typeof data.version === 'string' && data.version) ? data.version : CONFIG.serverVersion);
        setStatusText('status-checked', 'LAST CHECKED ' + nowLabel());
      } else {
        if (card) card.dataset.state = 'offline';
        if (pill) { pill.textContent = 'OFFLINE'; pill.dataset.state = 'offline'; }
        setStatusText('status-title', 'THE CITY IS QUIET');
        setStatusText('status-desc', 'The status API reports that the server is offline right now. Live player numbers are hidden until it comes back online.');
        setStatusText('status-players', '— / —');
        setStatusText('status-max', '—');
        setStatusText('status-ip', CONFIG.serverIp);
        setStatusText('status-version', CONFIG.serverVersion);
        setStatusText('status-checked', 'LAST CHECKED ' + nowLabel());
      }
      if (manual) showToast('Server status refreshed.', 'info', 'refresh-cw');
    } catch (err) {
      clearTimeout(timer);
      if (card) card.dataset.state = 'error';
      if (pill) { pill.textContent = 'UNAVAILABLE'; pill.dataset.state = 'error'; }
      setStatusText('status-title', 'NO SIGNAL FROM THE CITY');
      setStatusText('status-desc', 'The live status API could not be reached. This is usually temporary — try refreshing in a moment.');
      setStatusText('status-players', '— / —');
      setStatusText('status-max', '—');
      setStatusText('status-ip', CONFIG.serverIp);
      setStatusText('status-version', CONFIG.serverVersion);
      setStatusText('status-checked', 'LAST CHECKED ' + nowLabel());
      if (manual) showToast('Could not reach the status API. Check CONFIG.statusApi and try again.', 'error', 'info');
    } finally {
      statusBusy = false;
      if (refreshBtn) { refreshBtn.classList.remove('is-spinning'); refreshBtn.disabled = false; }
    }
  }

  /* ========================================================================
     15. ACCORDIONS — rules (independent) & FAQ (single open)
     ======================================================================== */
  function initAccordions() {
    $$('[data-accordion]').forEach((item) => {
      const trigger = item.querySelector('.acc-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        const group = item.closest('[data-accordion-group]');
        const wasOpen = item.classList.contains('is-open');

        if (group && !wasOpen) {
          $$('[data-accordion]', group).forEach((other) => {
            if (other !== item && other.classList.contains('is-open')) {
              other.classList.remove('is-open');
              const t = other.querySelector('.acc-trigger');
              if (t) t.setAttribute('aria-expanded', 'false');
            }
          });
        }
        const next = !wasOpen;
        item.classList.toggle('is-open', next);
        trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
      });

      // Sync aria-expanded with the initial markup state
      trigger.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false');
    });
  }

  /* ========================================================================
     16. LINKS, COPY BUTTONS, TOASTS, SCROLL LOCK
     ======================================================================== */
  function initConfigTexts() {
    const ipEl = $('#join-ip');
    const verEl = $('#join-version');
    if (ipEl) ipEl.textContent = CONFIG.serverIp;
    if (verEl) verEl.textContent = CONFIG.serverVersion;

    $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

    $$('[data-link]').forEach((el) => {
      const key = el.dataset.link;
      const url = key === 'store-ticket' ? CONFIG.storeTicketUrl : CONFIG.discordInvite;
      if (isRealUrl(url)) {
        el.setAttribute('href', url);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      } else {
        el.classList.add('is-placeholder');
        el.addEventListener('click', (e) => {
          e.preventDefault();
          showToast(
            key === 'store-ticket'
              ? 'Store ticket link not set yet — add your Discord ticket URL in script.js → CONFIG.storeTicketUrl.'
              : 'Discord link not set yet — add your invite URL in script.js → CONFIG.discordInvite.',
            'warn', 'link'
          );
        });
      }
    });
  }

  function initCopyButtons() {
    $$('.js-copy[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = document.getElementById(btn.dataset.copyTarget);
        if (!target) return;
        const text = (target.textContent || '').trim();
        if (!text) return;
        const ok = await copyText(text);
        if (ok) {
          const original = btn.innerHTML;
          btn.innerHTML = '<i data-lucide="check"></i>';
          refreshIcons();
          showToast('Server IP copied — ' + text, 'success', 'copy');
          setTimeout(() => { btn.innerHTML = original; refreshIcons(); }, 1800);
        } else {
          showToast('Could not copy automatically — select the IP and copy it manually.', 'warn', 'info');
        }
      });
    });
  }

  function showToast(message, type, icon) {
    const stack = $('#toast-stack');
    if (!stack) return;
    while (stack.children.length >= 3) stack.removeChild(stack.firstChild);
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    if (type) toast.dataset.type = type;
    toast.innerHTML = '<i data-lucide="' + (icon || 'info') + '"></i><span>' + esc(message) + '</span>';
    stack.appendChild(toast);
    refreshIcons();
    setTimeout(() => {
      toast.classList.add('is-out');
      setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 380);
    }, 3800);
  }

  const scrollLocks = { menu: false, cart: false, modal: false, lightbox: false };
  function syncScrollLock() {
    scrollLocks.menu = !!isMenuOpen;
    scrollLocks.cart = cartOpen;
    scrollLocks.modal = modalOpen;
    scrollLocks.lightbox = lightboxOpen;
    const locked = scrollLocks.menu || scrollLocks.cart || scrollLocks.modal || scrollLocks.lightbox;
    document.body.classList.toggle('no-scroll', locked);
  }

  function trapFocus(e, container) {
    if (e.key !== 'Tab' || !container) return;
    const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !container.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !container.contains(active)) {
      e.preventDefault(); first.focus();
    }
  }

  function initGlobalKeys() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (window.__isLightboxOpen && window.__isLightboxOpen()) { window.__closeLightbox(); return; }
        if (window.__isModalOpen && window.__isModalOpen()) { window.__closeModal(); return; }
        if (window.__isCartOpen && window.__isCartOpen()) { window.__closeCart(); return; }
        if (window.__isMenuOpen && window.__isMenuOpen()) { window.__closeMenu(); return; }
      }
      if (window.__isLightboxOpen && window.__isLightboxOpen()) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); window.__lbNav(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); window.__lbNav(1); }
        else if (e.key === 'Tab') window.__lbTrap(e);
        return;
      }
      if (window.__isModalOpen && window.__isModalOpen()) {
        if (e.key === 'Tab') window.__modalTrap(e);
        return;
      }
      if (window.__isCartOpen && window.__isCartOpen()) {
        if (e.key === 'Tab') window.__cartTrap(e);
      }
    });
  }

  /* ========================================================================
     17. MOTION FX
     ======================================================================== */
  function initCursor() {
    if (!motionOK || !finePointer) return;
    const dot = $('#cursor-dot');
    const ring = $('#cursor-ring');
    if (!dot || !ring) return;

    const root = document.documentElement;
    root.classList.add('has-cursor');
    const interactiveSel = 'a, button, [role="button"], input, label, .tilt, .g-item, .store-tab, .map-pin, .map-legend-btn, .mobile-link, .qty, .pc-media';

    let mx = -100, my = -100, rx = -100, ry = -100, raf = null;

    function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px, ' + ry.toFixed(1) + 'px, 0)';
      if (Math.abs(mx - rx) > 0.25 || Math.abs(my - ry) > 0.25) raf = requestAnimationFrame(loop);
      else raf = null;
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px, ' + my + 'px, 0)';
      if (!raf) raf = requestAnimationFrame(loop);
      const target = e.target;
      const hit = target && target.closest ? target.closest(interactiveSel) : null;
      ring.classList.toggle('is-hover', !!hit);
    }, { passive: true });

    window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
    window.addEventListener('pointerup', () => ring.classList.remove('is-down'));
    root.addEventListener('mouseleave', () => { dot.style.opacity = '0'; ring.style.opacity = '0'; });
    root.addEventListener('mouseenter', () => { if (root.classList.contains('has-cursor')) { dot.style.opacity = ''; ring.style.opacity = ''; } });
  }

  function initParticles() {
    const canvas = $('#particles');
    if (!canvas || !motionOK) { if (canvas) canvas.style.display = 'none'; return; }
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return;

    let w = 0, h = 0, dpr = 1;
    let parts = [];
    let rafId = null;
    let paused = false;
    let resizeTimer = null;

    function count() {
      return clamp(Math.round(window.innerWidth / 24), 22, 78);
    }

    function makeParticle(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 12,
        r: Math.random() * 1.7 + 0.5,
        vy: -(Math.random() * 0.26 + 0.07),
        vx: (Math.random() - 0.5) * 0.14,
        a: Math.random() * 0.42 + 0.14,
        tw: Math.random() * Math.PI * 2,
        tws: Math.random() * 0.018 + 0.004,
        gold: Math.random() > 0.28
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = [];
      const n = count();
      for (let i = 0; i < n; i++) parts.push(makeParticle(true));
    }

    function tick() {
      rafId = null;
      if (paused) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.tw += p.tws;
        p.x += p.vx + Math.sin(p.tw) * 0.1;
        p.y += p.vy;
        if (p.y < -14 || p.x < -24 || p.x > w + 24) {
          parts[i] = makeParticle(false);
          continue;
        }
        const alpha = p.a * (0.55 + 0.45 * Math.sin(p.tw * 1.7));
        // soft halo
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? 'rgba(245, 185, 66, ' + (alpha * 0.16).toFixed(3) + ')' : 'rgba(130, 195, 255, ' + (alpha * 0.12).toFixed(3) + ')';
        ctx.fill();
        // core
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? 'rgba(255, 213, 128, ' + alpha.toFixed(3) + ')' : 'rgba(160, 214, 255, ' + (alpha * 0.8).toFixed(3) + ')';
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (rafId == null && !paused) rafId = requestAnimationFrame(tick);
    }

    resize();
    start();

    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); }, 180);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      paused = document.hidden;
      if (paused && rafId != null) { cancelAnimationFrame(rafId); rafId = null; }
      if (!paused) start();
    });
  }

  function initTilt() {
    if (!motionOK || !finePointer) return;
    $$('.tilt').forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 6;
      let rect = null;

      function move(e) {
        if (e.pointerType === 'touch') return;
        if (!rect) rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.setProperty('--mx', ((px + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((py + 0.5) * 100).toFixed(1) + '%');
        el.style.transition = 'transform .12s ease-out, border-color .4s ease, box-shadow .45s ease';
        el.style.transform = 'perspective(1000px) rotateX(' + (-py * max).toFixed(2) + 'deg) rotateY(' + (px * max).toFixed(2) + 'deg) translateZ(0)';
      }
      function leave() {
        rect = null;
        el.style.transition = '';
        el.style.transform = '';
      }
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; rect = el.getBoundingClientRect(); move(e); });
      el.addEventListener('pointermove', move, { passive: true });
      el.addEventListener('pointerleave', leave);
      el.addEventListener('pointercancel', leave);
    });
  }

  function initMagnetic() {
    if (!motionOK || !finePointer) return;
    $$('.magnetic').forEach((el) => {
      let rect = null;
      el.addEventListener('pointerenter', () => { rect = el.getBoundingClientRect(); });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        if (!rect) rect = el.getBoundingClientRect();
        const x = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
        const y = (e.clientY - (rect.top + rect.height / 2)) * 0.32;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
      });
      const reset = () => { rect = null; el.style.transform = ''; };
      el.addEventListener('pointerleave', reset);
      el.addEventListener('pointercancel', reset);
      el.addEventListener('blur', reset);
    });
  }

  /* ---------- GSAP scroll reveals, parallax & counters ---------- */
  function initScrollFX() {
    if (!motionOK || !window.gsap || !window.ScrollTrigger) return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    try { gsap.registerPlugin(ScrollTrigger); } catch (err) { return; }

    const REL = 'is-revealing';

    function clearInline(els) {
      els.forEach((el) => {
        el.classList.remove(REL);
        el.style.removeProperty('transform');
        el.style.removeProperty('opacity');
        el.style.removeProperty('visibility');
      });
    }

    // 1. Cinematic line reveals for every section title
    const lines = $$('.section-title .line-inner, .discord-title .line-inner');
    if (lines.length) {
      lines.forEach((el) => el.classList.add(REL));
      gsap.set(lines, { yPercent: 115 });
      lines.forEach((el) => {
        const line = el.closest('.line') || el;
        ScrollTrigger.create({
          trigger: line,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(el, {
              yPercent: 0, duration: 1.05, ease: 'power4.out',
              onComplete: () => clearInline([el])
            });
          }
        });
        // If the element is already above the trigger point (e.g. fast jump), reveal immediately
        const r = line.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.9) {
          gsap.to(el, { yPercent: 0, duration: 1.05, ease: 'power4.out', delay: 0.05, onComplete: () => clearInline([el]) });
        }
      });
    }

    // 2. Single-element reveals
    const reveals = $$('[data-reveal]');
    reveals.forEach((el) => {
      el.classList.add(REL);
      gsap.from(el, {
        y: 36, autoAlpha: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 91%', once: true },
        onComplete: () => clearInline([el])
      });
    });

    // 3. Staggered groups
    $$('[data-reveal-group]').forEach((group) => {
      const kids = Array.from(group.children);
      if (!kids.length) return;
      kids.forEach((k) => k.classList.add(REL));
      gsap.from(kids, {
        y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out',
        scrollTrigger: { trigger: group, start: 'top 89%', once: true },
        onComplete: () => clearInline(kids)
      });
    });

    // 4. Parallax images
    $$('[data-parallax-img]').forEach((img) => {
      const wrap = img.closest('.parallax-media') || img;
      gsap.fromTo(img,
        { yPercent: -5, scale: 1.14 },
        {
          yPercent: 5, scale: 1.14, ease: 'none',
          scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        }
      );
    });

    // 5. Animated counters
    $$('[data-count]').forEach((el) => {
      const target = parseFloat(el.dataset.count) || 0;
      const padded = el.textContent.trim().length >= 2;
      const state = { v: 0 };
      gsap.to(state, {
        v: target, duration: 1.8, ease: 'power2.out',
        scrollTrigger: { trigger: el.closest('.about-stats') || el, start: 'top 86%', once: true },
        onUpdate: () => {
          const n = Math.round(state.v);
          el.textContent = padded ? pad2(n) : String(n);
        },
        onComplete: () => { el.textContent = padded ? pad2(target) : String(target); }
      });
    });
  }

  /* ========================================================================
     18. BOOT
     ======================================================================== */
  function init() {
    initLogos();
    refreshIcons();

    initConfigTexts();
    initHeaderUI();
    initMobileMenu();
    initSmoothScroll();
    initGlobalKeys();

    initHeroClock();
    initHeroSpotlight();
    initCityLife();
    initMap();
    initGallery();
    initStore();
    initStaff();
    initCart();
    initStatus();
    initAccordions();
    initCopyButtons();

    initCursor();
    initParticles();
    initTilt();
    initMagnetic();

    window.__syncScrollLock = syncScrollLock;

    refreshIcons();
    initPreloader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
