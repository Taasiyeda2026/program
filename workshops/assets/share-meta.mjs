/**
 * Canonical WhatsApp / Open Graph share metadata for Taasiyeda public catalogs.
 * Entry HTML pages must embed these tags in the initial server HTML (no JS).
 * New marketing links from production.js inherit previews via these entry points.
 */
export const SITE = 'https://taasiyeda.work';

export const REQUIRED_TAGS = [
  'og:type',
  'og:site_name',
  'og:locale',
  'og:title',
  'og:description',
  'og:url',
  'og:image',
  'og:image:secure_url',
  'og:image:type',
  'og:image:width',
  'og:image:height',
  'og:image:alt',
  'twitter:card',
  'twitter:title',
  'twitter:description',
  'twitter:image'
];

/** Catalog-level share profiles (image paths are root-absolute, query-free). */
export const PROFILES = {
  stem: {
    title: 'קטלוג סדנאות STEM',
    description: 'סדנאות STEM חווייתיות המשלבות מדע, טכנולוגיה, יצירה ותוצרים אישיים.',
    pageDescription: 'לומדים, חוקרים ויוצרים – סדנאות מייקרים חווייתיות המשלבות התנסות מעשית בעולמות ה-STEM, גילוי עקרונות מדעיים וטכנולוגיים, רכישת כלים ופיתוח מיומנויות, תוך בניית תוצרים אישיים. כיתות א-ו.',
    // Dedicated stable filename (same pattern that fixed /stem/ WhatsApp previews).
    image: '/workshops/assets/catalog-stem-share-preview.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'קטלוג סדנאות STEM'
  },
  space: {
    title: 'סדנאות מייקרים בהשראת עולם החלל',
    description: 'סדנאות חלל חווייתיות לכיתות א-ו, המשלבות למידה מעשית ובניית תוצרים אישיים.',
    pageDescription: 'חוקרים, מגלים ויוצרים – התנסות מעשית בעולמות המדע והטכנולוגיה, תוך פיתוח מיומנויות, טיפוח הסקרנות והחשיבה היצירתית ובניית תוצרים אישיים בהשראת עולם החלל. כיתות א-ו.',
    image: '/workshops/assets/catalog-space-share-preview.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'סדנאות מייקרים בהשראת עולם החלל'
  },
  science: {
    title: 'קטלוג מדע וטכנולוגיה',
    description: 'חדשנות, חקר והתנסות בעולמות המדע והטכנולוגיה.',
    pageDescription: 'עולמות של למידה, חקר, יצירה וחדשנות – קטלוג מדע וטכנולוגיה לבתי ספר ורשויות מקומיות.',
    image: '/stem/assets/images/science-share-preview.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'קטלוג מדע וטכנולוגיה'
  },
  hub: {
    title: 'פעילויות תעשיידע',
    description: 'מרחב הפעילויות של תעשיידע. בחרו את הקורס שלכם והיכנסו לאתר הקורס, לאתגרים ולפוסטר החקר.',
    pageDescription: 'מרחב הפעילויות של תעשיידע. בחרו את הקורס שלכם והיכנסו לאתר הקורס, לאתגרים ולפוסטר החקר.',
    image: '/workshops/assets/og.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'פעילויות תעשיידע'
  },
  spaceWorkshopsLegacy: {
    title: 'סדנאות חלל | תעשיידע',
    description: 'סדנאות STEM חווייתיות לכיתות א-ו: מדע, חקר והתנסות עם תוצר אישי לכל תלמיד.',
    pageDescription: 'סדנאות STEM בהשראת עולם החלל לתלמידי כיתות א-ו, 45 דקות לסדנה.',
    image: '/workshops/assets/catalog-space-share-preview.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'סדנאות חלל | תעשיידע'
  },
  biomimicry: {
    title: 'ביומימיקרי · תעשיידע',
    description: 'מסע חקר בעקבות פתרונות מהטבע – ביומימיקרי של תעשיידע.',
    pageDescription: 'מסע חקר בעקבות פתרונות מהטבע – ביומימיקרי של תעשיידע.',
    image: '/Biomimicry/assets/images/biomimicry-share-preview.jpg',
    imageType: 'image/jpeg',
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'ביומימיקרי · תעשיידע'
  }
};

/**
 * Every public / marketing HTML entry point that WhatsApp (or similar) may scrape.
 * Paths are repo-relative. urlPath is the public path (with trailing slash when used as a directory).
 */
export const ENTRY_POINTS = [
  { file: 'workshops/index.html', profile: 'stem', urlPath: '/workshops/' },
  { file: 'workshops/share/index.html', profile: 'stem', urlPath: '/workshops/share/' },
  { file: 'workshops/go/stem/index.html', profile: 'stem', urlPath: '/workshops/go/stem/' },
  { file: 'workshops/go/stem/yael/index.html', profile: 'stem', urlPath: '/workshops/go/stem/yael/' },
  { file: 'workshops/go/stem/esraa/index.html', profile: 'stem', urlPath: '/workshops/go/stem/esraa/' },
  { file: 'c/index.html', profile: 'stem', urlPath: '/c/' },

  { file: 'workshops/space/index.html', profile: 'space', urlPath: '/workshops/space/' },
  { file: 'workshops/share/space/index.html', profile: 'space', urlPath: '/workshops/share/space/' },
  { file: 'space/index.html', profile: 'space', urlPath: '/space/' },
  { file: 'space/yael/index.html', profile: 'space', urlPath: '/space/yael/' },
  { file: 'space/esraa/index.html', profile: 'space', urlPath: '/space/esraa/' },
  { file: 'c/space/index.html', profile: 'space', urlPath: '/c/space/' },

  { file: 'stem/index.html', profile: 'science', urlPath: '/stem/' },
  { file: 'stem/yael/index.html', profile: 'science', urlPath: '/stem/yael/' },
  { file: 'stem/esraa/index.html', profile: 'science', urlPath: '/stem/esraa/' },
  { file: 'c/s/index.html', profile: 'science', urlPath: '/c/s/' },

  { file: 'index.html', profile: 'hub', urlPath: '/' },
  { file: 'space-workshops/index.html', profile: 'spaceWorkshopsLegacy', urlPath: '/space-workshops/' },
  { file: 'Biomimicry/index.html', profile: 'biomimicry', urlPath: '/Biomimicry/' },
  { file: 'Biomimicry/habitat.html', profile: 'biomimicry', urlPath: '/Biomimicry/habitat.html' },
  { file: 'Biomimicry/organism.html', profile: 'biomimicry', urlPath: '/Biomimicry/organism.html' }
];

/** Paths production.js uses when minting customer links – must stay in ENTRY_POINTS. */
export const PRODUCTION_LINK_ROOTS = {
  science: { full: '/stem/', short: '/c/s/' },
  stem: { full: '/workshops/go/stem/', short: '/c/' },
  space: { full: '/space/', short: '/c/space/' }
};

export function absoluteImage(profile) {
  const image = typeof profile === 'string' ? PROFILES[profile].image : profile.image;
  return SITE + image;
}

export function buildShareTags({ profile: profileId, urlPath }) {
  const profile = PROFILES[profileId];
  if (!profile) throw new Error('Unknown share profile: ' + profileId);
  const url = SITE + urlPath;
  const image = absoluteImage(profile);
  // One tag per line: WhatsApp scrapers have failed on single-line minified heads
  // (~2KB+) while the multi-line /stem/ pages with the same tag set work.
  const tags = [
    ['name', 'description', profile.pageDescription],
    ['property', 'og:type', 'website'],
    ['property', 'og:locale', 'he_IL'],
    ['property', 'og:site_name', 'תעשיידע'],
    ['property', 'og:title', profile.title],
    ['property', 'og:description', profile.description],
    ['property', 'og:url', url],
    ['property', 'og:image', image],
    ['property', 'og:image:secure_url', image],
    ['property', 'og:image:type', profile.imageType],
    ['property', 'og:image:width', String(profile.imageWidth)],
    ['property', 'og:image:height', String(profile.imageHeight)],
    ['property', 'og:image:alt', profile.imageAlt],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', profile.title],
    ['name', 'twitter:description', profile.description],
    ['name', 'twitter:image', image]
  ];
  const meta = tags.map(([attr, key, value]) =>
    `<meta ${attr}="${key}" content="${escapeAttr(value)}">`).join('\n');
  const canonical = `<link rel="canonical" href="${escapeAttr(url)}">`;
  return { meta, canonical, profile, url, image };
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}
