/* art.js — original vector artwork for the five example projects: a few
   product illustrations per product (the logos are built with the studio's own logo editor, see examples.js). Everything is plain, hand-written SVG using only the elements the studio's own
   sanitiser allows (no scripts, no external references, no embedded bitmaps), so it can be inspected,
   edited and exported like any uploaded asset. Colours are fixed per product and match its palette. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});

  const svg = (vb, body, par) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"' + (par ? ' preserveAspectRatio="' + par + '"' : '') + '>' + body + '</svg>';
  const SLICE = 'xMidYMid slice';

  /* ---------------------------------------------------------------- illustrations */
  const art = {
    /* ===== BeautyMe ===== */
    'beauty-jar': svg('0 0 200 280',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3c7da"/></linearGradient></defs>' +
      '<rect width="200" height="280" fill="#fde4ef"/><circle cx="160" cy="50" r="70" fill="#f8bbd6" fill-opacity="0.6"/><circle cx="30" cy="250" r="55" fill="#fff" fill-opacity="0.6"/>' +
      '<ellipse cx="100" cy="246" rx="62" ry="8" fill="#a0124d" fill-opacity="0.15"/>' +
      '<rect x="46" y="112" width="108" height="124" rx="22" fill="url(#g)"/>' +
      '<rect x="40" y="82" width="120" height="40" rx="12" fill="#c2185b"/><rect x="40" y="82" width="120" height="10" rx="5" fill="#e91e7a"/>' +
      '<rect x="64" y="150" width="72" height="50" rx="8" fill="#fff"/>' +
      '<path d="M78 168h44M78 180h30" stroke="#c2185b" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M156 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff"/>'),
    'beauty-serum': svg('0 0 200 280',
      '<rect width="200" height="280" fill="#fff3e0"/><circle cx="40" cy="60" r="60" fill="#ffe0b2"/><circle cx="170" cy="230" r="70" fill="#ffd180" fill-opacity="0.5"/>' +
      '<ellipse cx="100" cy="248" rx="50" ry="7" fill="#a0124d" fill-opacity="0.15"/>' +
      '<rect x="62" y="100" width="76" height="144" rx="18" fill="#ffb74d"/><rect x="62" y="100" width="22" height="144" rx="11" fill="#fff" fill-opacity="0.35"/>' +
      '<rect x="88" y="62" width="24" height="42" rx="4" fill="#3a1b2b"/><path d="M92 62c0-18 16-18 16 0z" fill="#c2185b"/><rect x="86" y="96" width="28" height="10" rx="3" fill="#c2185b"/>' +
      '<rect x="76" y="146" width="48" height="56" rx="8" fill="#fff"/><path d="M84 164h32M84 176h22" stroke="#c2185b" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M100 32c-6 10-9 15-9 20a9 9 0 0 0 18 0c0-5-3-10-9-20z" fill="#e91e7a"/>'),
    'beauty-hero': svg('0 0 390 340',
      '<rect width="390" height="340" fill="#fde4ef"/><circle cx="320" cy="60" r="120" fill="#f8bbd6" fill-opacity="0.7"/><circle cx="40" cy="310" r="110" fill="#fff" fill-opacity="0.7"/>' +
      '<rect x="120" y="150" width="80" height="120" rx="18" fill="#fff"/><rect x="114" y="124" width="92" height="34" rx="10" fill="#c2185b"/>' +
      '<rect x="220" y="110" width="56" height="160" rx="14" fill="#ffb74d"/><rect x="236" y="78" width="24" height="38" rx="4" fill="#3a1b2b"/>' +
      '<rect x="288" y="170" width="36" height="100" rx="8" fill="#e91e7a"/><rect x="288" y="146" width="36" height="28" rx="6" fill="#fff"/>' +
      '<path d="M68 70l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#c2185b"/><path d="M330 220l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff"/>', SLICE),

    /* ===== StudyFlow ===== */
    'study-hero': svg('0 0 390 285',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b9d6ee"/><stop offset=".58" stop-color="#f2f9ff"/><stop offset="1" stop-color="#cceff6"/></linearGradient>' +
      '<linearGradient id="wave" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#39b9cb"/><stop offset=".48" stop-color="#b5f0fa"/><stop offset="1" stop-color="#50b4d8"/></linearGradient>' +
      '<linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#c1a988"/></linearGradient></defs>' +
      '<rect width="390" height="285" fill="url(#g)"/><ellipse cx="197" cy="144" rx="159" ry="99" fill="#ffffff" fill-opacity=".31"/>' +
      '<path d="M0 140c46-25 87 26 114 52s83 36 128 19c49-19 97-61 148-43v117H0Z" fill="url(#wave)"/>' +
      '<path d="M0 218c64 12 83-13 137-8 31 3 48 23 86 23 73 0 83-55 167-55v107H0Z" fill="#80d2ea" fill-opacity=".76"/>' +
      '<path d="M0 244c64-32 85-13 129-6s88 22 133 5 78-41 128-31v73H0Z" fill="#d6f7ff" fill-opacity=".76"/>' +
      '<path d="M381 190c-10-41-41-65-68-69 10 36 40 58 68 69Zm5-27c-2-35-21-58-50-67 1 32 23 54 50 67Z" fill="#52a160" fill-opacity=".73"/>' +
      '<path d="M383 194c-13-36-25-53-55-65m58 40c-8-26-17-45-38-59" fill="none" stroke="#387a4a" stroke-width="2"/>' +
      '<g transform="translate(-8 202) rotate(9)"><rect x="0" y="5" width="73" height="20" rx="4" fill="#244d83"/><path d="M8 9h64v11H8q-6-5 0-11Z" fill="url(#paper)"/>' +
      '<rect x="0" y="-18" width="71" height="22" rx="4" fill="#5da1c7"/><path d="M6-14h64v13H6q-6-5 0-13Z" fill="url(#paper)"/>' +
      '<rect x="1" y="-42" width="65" height="21" rx="4" fill="#b58255"/><path d="M9-38h57v12H9q-6-5 0-12Z" fill="url(#paper)"/></g>', SLICE),
    'study-notebook': svg('0 0 340 120',
      '<rect width="340" height="120" fill="#e3e7ff"/><circle cx="300" cy="20" r="60" fill="#c5cae9"/><circle cx="20" cy="120" r="50" fill="#fff" fill-opacity="0.6"/>' +
      '<rect x="40" y="22" width="110" height="82" rx="10" fill="#3f51b5"/><rect x="48" y="22" width="102" height="82" rx="9" fill="#5c6bc0"/>' +
      '<rect x="64" y="38" width="70" height="26" rx="5" fill="#fff"/><path d="M72 48h54M72 56h32" stroke="#3f51b5" stroke-width="4" stroke-linecap="round"/>' +
      '<g fill="#fff"><circle cx="44" cy="38" r="3.5"/><circle cx="44" cy="58" r="3.5"/><circle cx="44" cy="78" r="3.5"/><circle cx="44" cy="96" r="3.5"/></g>' +
      '<rect x="172" y="40" width="118" height="52" rx="10" fill="#fff"/><path d="M186 56h60M186 70h42" stroke="#9fa8da" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="268" cy="66" r="14" fill="#43a047"/><path d="M261 66l5 5 9-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M146 98l36-34 8 8-36 34z" fill="#ffca28"/><path d="M146 98l-6 14 14-6z" fill="#3a3a5a"/>', SLICE),

    /* ===== SmartShop ===== */
    'shop-headphones': svg('0 0 200 200',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9f3ef"/><stop offset="1" stop-color="#80cbc4"/></linearGradient></defs>' +
      '<rect width="200" height="200" fill="url(#g)"/><circle cx="100" cy="190" r="70" fill="#fff" fill-opacity="0.45"/>' +
      '<path d="M44 118V98a56 56 0 0 1 112 0v20" fill="none" stroke="#12332f" stroke-width="12" stroke-linecap="round"/>' +
      '<rect x="30" y="106" width="34" height="62" rx="16" fill="#00897b"/><rect x="136" y="106" width="34" height="62" rx="16" fill="#00897b"/>' +
      '<rect x="36" y="118" width="12" height="38" rx="6" fill="#fff" fill-opacity="0.45"/><rect x="142" y="118" width="12" height="38" rx="6" fill="#fff" fill-opacity="0.45"/>' +
      '<circle cx="164" cy="40" r="14" fill="#ef6c00"/><path d="M158 40l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>', SLICE),
    'shop-charger': svg('0 0 200 200',
      '<rect width="200" height="200" fill="#fff3e0"/><circle cx="40" cy="40" r="64" fill="#ffe0b2"/>' +
      '<rect x="62" y="40" width="76" height="86" rx="16" fill="#12332f"/><rect x="76" y="22" width="12" height="24" rx="3" fill="#b0bec5"/><rect x="112" y="22" width="12" height="24" rx="3" fill="#b0bec5"/>' +
      '<path d="M104 58l-16 26h14l-6 26 22-32h-14z" fill="#ffca28"/>' +
      '<path d="M100 126v22c0 18 24 12 24 30" fill="none" stroke="#12332f" stroke-width="7" stroke-linecap="round"/>', SLICE),
    'shop-banner': svg('0 0 390 300',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b2dfdb"/><stop offset="1" stop-color="#00897b"/></linearGradient></defs>' +
      '<rect width="390" height="300" fill="url(#g)"/><circle cx="310" cy="70" r="110" fill="#fff" fill-opacity="0.25"/><circle cx="40" cy="280" r="100" fill="#fff" fill-opacity="0.2"/>' +
      '<path d="M130 190v-38a70 70 0 0 1 140 0v38" fill="none" stroke="#12332f" stroke-width="16" stroke-linecap="round"/>' +
      '<rect x="108" y="170" width="44" height="82" rx="20" fill="#12332f"/><rect x="248" y="170" width="44" height="82" rx="20" fill="#12332f"/>' +
      '<rect x="118" y="186" width="16" height="48" rx="8" fill="#ef6c00"/><rect x="258" y="186" width="16" height="48" rx="8" fill="#ef6c00"/>' +
      '<path d="M340 40l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff"/>', SLICE),

    /* ===== SafeWay ===== */
    'safe-hero': svg('0 0 390 240',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f0ff"/><stop offset="1" stop-color="#90caf9"/></linearGradient></defs>' +
      '<rect width="390" height="240" fill="url(#g)"/><circle cx="320" cy="56" r="30" fill="#fff" fill-opacity="0.85"/>' +
      '<path d="M0 170l40-42 36 30 52-60 48 54 44-34 60 56 40-26 70 52v40H0z" fill="#1565c0" fill-opacity="0.35"/>' +
      '<path d="M-10 214c60-30 120-20 170-6s110 14 240-26" fill="none" stroke="#fff" stroke-width="14"/>' +
      '<path d="M-10 214c60-30 120-20 170-6s110 14 240-26" fill="none" stroke="#1565c0" stroke-width="3" stroke-dasharray="10 12"/>' +
      '<path d="M200 40a22 22 0 0 1 22 22c0 18-22 44-22 44s-22-26-22-44a22 22 0 0 1 22-22z" fill="#d32f2f"/><circle cx="200" cy="62" r="8" fill="#fff"/>', SLICE),
    'safe-badge': svg('0 0 200 200',
      '<rect width="200" height="200" fill="#e3f0ff"/><circle cx="100" cy="100" r="86" fill="#fff" fill-opacity="0.7"/>' +
      '<path d="M100 30l56 20v44c0 36-24 62-56 76-32-14-56-40-56-76V50z" fill="#1565c0"/>' +
      '<path d="M100 30l56 20v44c0 36-24 62-56 76z" fill="#0d47a1" fill-opacity="0.55"/>' +
      '<path d="M72 100l20 20 38-42" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>', SLICE),

    /* ===== PetCare ===== */
    'pet-dog': svg('0 0 200 260',
      '<rect width="200" height="260" fill="#e6f4d7"/><circle cx="160" cy="50" r="60" fill="#c5e1a5"/><circle cx="30" cy="240" r="70" fill="#fff" fill-opacity="0.6"/>' +
      '<ellipse cx="100" cy="236" rx="60" ry="8" fill="#1f3320" fill-opacity="0.12"/>' +
      '<path d="M52 92c-18-4-30 14-26 40 3 18 14 22 26 14z" fill="#8d6e63"/><path d="M148 92c18-4 30 14 26 40-3 18-14 22-26 14z" fill="#8d6e63"/>' +
      '<ellipse cx="100" cy="134" rx="56" ry="60" fill="#d7a86e"/>' +
      '<ellipse cx="100" cy="158" rx="30" ry="24" fill="#fff3e0"/>' +
      '<circle cx="78" cy="118" r="7" fill="#1f3320"/><circle cx="122" cy="118" r="7" fill="#1f3320"/><circle cx="80" cy="116" r="2.2" fill="#fff"/><circle cx="124" cy="116" r="2.2" fill="#fff"/>' +
      '<ellipse cx="100" cy="146" rx="11" ry="8" fill="#1f3320"/><path d="M100 154v10M88 166c6 6 18 6 24 0" fill="none" stroke="#1f3320" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M96 170c0 14 8 14 8 0z" fill="#ef9a9a"/>', SLICE),
    'pet-cat': svg('0 0 200 260',
      '<rect width="200" height="260" fill="#fff3e0"/><circle cx="40" cy="60" r="62" fill="#ffe0b2"/><circle cx="170" cy="230" r="60" fill="#c5e1a5" fill-opacity="0.6"/>' +
      '<ellipse cx="100" cy="236" rx="60" ry="8" fill="#1f3320" fill-opacity="0.12"/>' +
      '<path d="M46 100l4-52 40 28zM154 100l-4-52-40 28z" fill="#9e9e9e"/><path d="M56 88l2-26 20 14zM144 88l-2-26-20 14z" fill="#f8bbd0"/>' +
      '<ellipse cx="100" cy="138" rx="58" ry="54" fill="#bdbdbd"/>' +
      '<path d="M100 88v18M84 92l4 14M116 92l-4 14" stroke="#757575" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="78" cy="128" rx="8" ry="10" fill="#2e7d32"/><ellipse cx="122" cy="128" rx="8" ry="10" fill="#2e7d32"/><ellipse cx="78" cy="128" rx="3" ry="8" fill="#1f3320"/><ellipse cx="122" cy="128" rx="3" ry="8" fill="#1f3320"/>' +
      '<path d="M94 148h12l-6 7z" fill="#f48fb1"/><path d="M100 155v8M90 166c5 5 15 5 20 0" fill="none" stroke="#616161" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M40 146l30 6M40 158l30-2M160 146l-30 6M160 158l-30-2" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>', SLICE),
    'pet-hero': svg('0 0 390 240',
      '<rect width="390" height="240" fill="#e6f4d7"/><circle cx="330" cy="40" r="90" fill="#c5e1a5"/><circle cx="30" cy="230" r="90" fill="#fff" fill-opacity="0.6"/>' +
      '<g fill="#2e7d32" fill-opacity="0.18"><ellipse cx="90" cy="70" rx="14" ry="11"/><circle cx="70" cy="50" r="6"/><circle cx="86" cy="42" r="6"/><circle cx="102" cy="46" r="6"/><circle cx="114" cy="58" r="5"/></g>' +
      '<ellipse cx="200" cy="200" rx="90" ry="10" fill="#1f3320" fill-opacity="0.12"/>' +
      '<ellipse cx="170" cy="130" rx="44" ry="48" fill="#d7a86e"/><path d="M134 100c-16-6-24 12-18 30 3 10 10 12 18 8zM206 100c16-6 24 12 18 30-3 10-10 12-18 8z" fill="#8d6e63"/>' +
      '<ellipse cx="170" cy="148" rx="22" ry="17" fill="#fff3e0"/><circle cx="156" cy="122" r="5" fill="#1f3320"/><circle cx="184" cy="122" r="5" fill="#1f3320"/><ellipse cx="170" cy="138" rx="8" ry="6" fill="#1f3320"/>' +
      '<ellipse cx="262" cy="156" rx="40" ry="38" fill="#bdbdbd"/><path d="M232 130l2-38 26 20zM292 130l-2-38-26 20z" fill="#9e9e9e"/>' +
      '<ellipse cx="248" cy="152" rx="6" ry="8" fill="#2e7d32"/><ellipse cx="276" cy="152" rx="6" ry="8" fill="#2e7d32"/><path d="M257 166h10l-5 6z" fill="#f48fb1"/>', SLICE),
  };

  ADS.exampleArt = {
    /* clean SVG text for an example's illustration (sanitised again by the studio on load) */
    image: (key) => art[key] || null,
    imageKeys: () => Object.keys(art),
  };
})();
