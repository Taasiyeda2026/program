(function () {
  'use strict';

  const CLOSING = 'חוקרים את החלל, בונים במו ידינו ולוקחים הביתה את חוויית הגילוי!';
  const ICON_PATHS = {
    grade: '<path d="M3 5.5 12 2l9 3.5-9 3.6-9-3.6Z"/><path d="M6 7.2v5.1c3.8 2.8 8.2 2.8 12 0V7.2M21 6v7"/>',
    days: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2M8 2v3m8-3v3"/>',
    hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3 2"/>',
    solar: '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-28 12 12)"/><circle cx="18.7" cy="7.2" r="1"/>',
    stars: '<path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15ZM5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16Z"/>',
    tech: '<path d="m3 7 4-4 4 4-4 4-4-4Zm10 10 4-4 4 4-4 4-4-4ZM8 12l4-4 4 4-4 4-4-4ZM16 3a5 5 0 0 1 5 5M16 6a2 2 0 0 1 2 2M3 21l5-5"/>',
    optics: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    atom: '<circle cx="12" cy="12" r="1.4"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(35 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-35 12 12)"/>',
    flask: '<path d="M9 3h6m-5 0v6l-5.5 9.1A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.9L14 9V3"/><path d="M8 15h8"/>',
    cell: '<circle cx="12" cy="12" r="9"/><circle cx="10" cy="11" r="2.2"/><path d="M14 8.5c1.6 1 2.1 2.5 1.4 4m-6 4c1.8.8 3.4.5 4.4-.9"/>',
    flight: '<path d="m3 13 8-2 3-7 2-1 1 1-2 7 6 3v2l-7-1-3 5-2 1v-6l-6 1Z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.3 1-1.5 2.6-1.6-.6a8 8 0 0 1-1.7 1l-.3 1.7h-3l-.3-1.7a8 8 0 0 1-1.7-1l-1.6.6-1.5-2.6 1.3-1a7 7 0 0 1 0-2l-1.3-1 1.5-2.6 1.6.6a8 8 0 0 1 1.7-1l.3-1.7h3l.3 1.7a8 8 0 0 1 1.7 1l1.6-.6 1.5 2.6-1.3 1a7 7 0 0 1 0 2Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    astronaut: '<circle cx="12" cy="12" r="9"/><path d="M8 12a4 4 0 0 1 8 0v2H8v-2Zm2-5.5h4M10 17h4"/>',
    moon: '<path d="M19.5 15.7A8.7 8.7 0 0 1 8.3 4.5 9 9 0 1 0 19.5 15.7Z"/><path d="m17 4 .6 1.4L19 6l-1.4.6L17 8l-.6-1.4L15 6l1.4-.6L17 4Z"/>',
    launch: '<path d="M12 20c3-2.3 5.7-6.7 5.7-11.2V4l-5.7-2-5.7 2v4.8C6.3 13.3 9 17.7 12 20Z"/><path d="M9.2 10.5h5.6M12 7.7v5.6M9 19l-2 3m8-3 2 3"/>'
  };

  function icon(name, className) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', className || '');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.55');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.innerHTML = ICON_PATHS[name] || ICON_PATHS.stars;
    return svg;
  }

  function paragraphs(el, content) {
    return el('div', { class: 'sci-prose sci-space-description' },
      ...String(content || '').split(/\n\s*\n/).map(text => text.trim()).filter(Boolean)
        .map(text => el('p', {}, text))
    );
  }

  function section(el, id, eyebrow, title, content) {
    return el('section', { class: 'sci-block sci-space-section', id },
      el('div', { class: 'sci-space-section-head' },
        el('span', { class: 'sci-space-eyebrow' }, eyebrow),
        el('h2', {}, title)
      ),
      content
    );
  }

  function keepAgeOnly(card, techno) {
    card.classList.add('sci-space-teaser');
    if (techno) card.classList.add('sci-techno-teaser');
    card.querySelector('.sci-course-sub')?.remove();
    const facts = card.querySelector('.sci-course-facts');
    if (facts) {
      const age = [...facts.querySelectorAll('span')].find(node => /כיתות/.test(node.textContent || ''));
      facts.replaceChildren();
      if (age) facts.append(age);
      else facts.remove();
    }
  }

  function makeFacts(el, camp) {
    const meta = camp.meta || {};
    const audience = String(meta.audience || '');
    const range = audience.match(/כיתות\s*[^,]+/u)?.[0] || audience || 'כיתות א׳–ו׳';
    const format = String(meta.format || '');
    const dayMatch = format.match(/(\d+)\s*ימי?\s*פעילות/u);
    const hourMatch = format.match(/(\d+)\s*שעות?\s*ביום/u);
    const entries = [
      ['grade', 'שכבות גיל', range],
      ['days', 'ימי פעילות', dayMatch ? dayMatch[1] : '5'],
      ['hours', 'שעות ביום', hourMatch ? hourMatch[1] : '5']
    ];
    return el('div', { class: 'sci-space-facts', 'aria-label': 'נתוני הפעילות' },
      ...entries.map(([symbol, label, value]) =>
        el('div', { class: 'sci-space-fact' },
          icon(symbol, 'sci-space-fact-icon'),
          el('span', { class: 'sci-space-fact-label' }, label),
          el('strong', {}, value)
        )
      ),
      el('p', { class: 'sci-space-caveat' },
        (audience || 'הפעילות מותאמת לשכבות הגיל') + ' · מתכונת מוצעת: ' + (format || '5 ימי פעילות · 5 שעות ביום')
      )
    );
  }

  function makeTopics(el, topics, techno) {
    const topicIcons = techno
      ? ['optics', 'atom', 'flask', 'cell', 'stars', 'flight', 'gear']
      : ['solar', 'stars', 'tech', 'astronaut', 'moon', 'launch'];
    return el('div', { class: 'sci-camp-topics sci-space-topic-list' },
      ...topics.map((topic, index) =>
        el('span', { class: 'sci-chip sci-space-topic' + (techno ? ' sci-techno-topic' : '') },
          icon(topicIcons[index % topicIcons.length], 'sci-space-topic-icon' + (techno ? ' sci-techno-topic-icon' : '')),
          el('span', {}, topic)
        )
      )
    );
  }

  const PROGRAM_IMAGES = {
    'camp-techno-kef': [
      'day-01-light-and-color', 'day-02-motion-and-inspiration', 'day-03-human-body-and-chemistry',
      'day-04-magnets-and-directions', 'day-05-look-to-the-future'
    ],
    'camp-space': [
      'day-01-solar-system', 'day-02-space-conditions', 'day-03-spaceil-beresheet',
      'day-04-astronauts-in-space', 'day-05-return-to-earth'
    ]
  };

  // Hebrew titles and workshop names come from camp.meta.program.
  const PROGRAM_AR = new Map([
    ['אור וצבע', ['الضوء واللون', 'أساور الشمس، المشكال، البصريات والخدع البصرية']],
    ['תנועה והשראה', ['الحركة والإلهام', 'المنجنيق، سيارة الدفع، كرات برنولي']],
    ['גוף האדם וכימיה', ['جسم الإنسان والكيمياء', 'ملقط المفاصل، جوني الهيكل العظمي، كرة الجزيء، استكشاف بصمات الأصابع']],
    ['מגנטים וכיוונים', ['المغناطيس والاتجاهات', 'الضفدعة فروغي القافزة، الدوّارة، البوصلة، السيارة المغناطيسية']],
    ['מבט לעתיד', ['نظرة إلى المستقبل', 'المنظار، التلسكوب، اختراعات إسرائيلية ولعبة ختامية']],
    ['יוצאים למסע במערכת השמש', ['رحلة في المجموعة الشمسية', 'التعرّف إلى الكواكب، بناء نموذج للمجموعة الشمسية وبينغو الفضاء']],
    ['התנאים בחלל', ['الظروف في الفضاء', 'الفضاء في إسرائيل، بدلة رائد الفضاء، مسابقة معلومات ومهمة جماعية']],
    ['SpaceIL וחללית בראשית', ['سبيس آي إل ومركبة بريشيت', 'رحلة إلى القمر، بناء مركبة بريشيت وإطلاق الصواريخ']],
    ['אסטרונאוטים בחלל', ['روّاد الفضاء', 'رائد فضاء يحلّق، الحياة في المحطّة الفضائية وأطوار القمر']],
    ['סיום המסע ונחיתה בכדור הארץ', ['نهاية الرحلة والهبوط على الأرض', 'مكّوك فضائي، نشاط عن تطبيقات تقنيات الفضاء، صاروخ بالون جماعي وختام الرحلة']]
  ]);

  function isArabic() {
    const lang = new URLSearchParams(location.search).get('lang') || document.documentElement.lang;
    return /^ar(?:-|$)/i.test(lang);
  }

  function makeProgram(el, camp) {
    const program = camp.meta?.program;
    if (!Array.isArray(program) || !program.length) return null;
    const arabic = isArabic();
    const entries = program.map((day, index) => {
      const [title, text] = (arabic && PROGRAM_AR.get(day.title)) || [day.title || '', day.text || ''];
      const file = PROGRAM_IMAGES[camp.id]?.[(day.day || index + 1) - 1];
      const image = day.image_path || day.image || (file && '/stem/assets/images/' + camp.id + '/' + file + '.webp');
      const workshops = text.split(/[,،]/u).map(name => name.trim()).filter(Boolean);
      const lang = /\p{Script=Arabic}/u.test(title) ? 'ar' : 'he';
      return { title, workshops, image, lang };
    });
    const id = camp.id + '-activity-drawer';
    const workshopList = workshops => el('ul', { class: 'sci-camp-activity-labels' },
      workshops.map(name => el('li', {}, name))
    );
    const content = el('div', { class: 'sci-camp-activity-content' });
    const drawer = el('div', { id, class: 'sci-camp-activity-drawer', role: 'region', inert: true }, content);
    let selected = null;

    function toggle(button, entry) {
      selected?.setAttribute('aria-expanded', 'false');
      selected = selected === button ? null : button;
      if (selected) {
        content.lang = entry.lang;
        content.replaceChildren(workshopList(entry.workshops));
        drawer.setAttribute('aria-labelledby', selected.id);
        selected.setAttribute('aria-expanded', 'true');
      }
      drawer.inert = !selected;
      drawer.classList.toggle('is-open', Boolean(selected));
    }

    const buttons = entries.map((entry, index) => {
      const button = el('button', {
        type: 'button', id: id + '-' + index, class: 'sci-camp-activity-topic',
        lang: entry.lang, 'aria-expanded': 'false', 'aria-controls': id,
        onclick: () => toggle(button, entry)
      },
        entry.image ? el('img', { src: entry.image, alt: '', width: 90, height: 90 }) : null,
        el('span', {}, entry.title)
      );
      return button;
    });
    const topics = el('div', { class: 'sci-camp-activity-topics' }, buttons);
    topics.style.setProperty('--camp-topic-columns', Math.min(entries.length, 5));
    const printDays = el('div', { class: 'sci-camp-activity-print' },
      entries.map(({ title, workshops, lang }) =>
        el('article', { class: 'sci-camp-activity-day', lang, dir: 'rtl' },
          el('h4', {}, title), workshopList(workshops))
      )
    );
    return el('div', { class: 'sci-camp-activity-program', dir: 'rtl', lang: arabic ? 'ar' : 'he' },
      el('div', { class: 'sci-camp-activity-screen' }, topics, drawer),
      printDays
    );
  }

  function programSection(el, camp, id, eyebrow, title, arabicEyebrow, arabicTitle) {
    const arabic = isArabic();
    const content = makeProgram(el, camp);
    if (!content) return null;
    const block = section(el, id, arabic ? arabicEyebrow : eyebrow, arabic ? arabicTitle : title, content);
    block.lang = arabic ? 'ar' : 'he';
    return block;
  }

  function makeStations(el, ctx, stations, view, techno) {
    const grid = el('div', { class: 'sci-item-grid sci-grid-compact sci-space-stations' + (techno ? ' sci-techno-stations' : '') });
    stations.forEach(station => {
      const card = ctx.stationCard(station, view, { camp: true });
      keepAgeOnly(card, techno);
      grid.append(card);
    });
    return grid;
  }

  function render(ctx) {
    const { camp, stations = [], view, el } = ctx;
    const techno = camp.id === 'camp-techno-kef';
    const theme = techno ? 'techno' : 'space';
    const copy = techno ? {
      kicker: 'קיץ של סקרנות, יצירה ומדע בידיים',
      prompt: 'קיץ של מדע, יצירה והנאה!',
      topics: 'עולמות של מדע וגילוי',
      closing: 'בכל יום מגלים עולם חדש, בונים במו ידינו ולוקחים הביתה את הכיף שבמדע!'
    } : {
      kicker: 'תוכנית מדע וטכנולוגיה · מסע של גילוי',
      prompt: 'מוכנים להמריא?',
      topics: 'עולמות שלמים לחקור',
      closing: CLOSING
    };
    const { topics } = camp.meta || {};
    const programBlock = techno
      ? programSection(el, camp, 'techno-mission', 'חוקרים דרך עשייה', 'חמישה ימים של חוויות וגילויים',
          'نستكشف بالتجربة', 'خمسة أيام من التجارب والاكتشافات')
      : camp.id === 'camp-space'
        ? programSection(el, camp, 'space-mission', 'תוכנית לדוגמה', 'חמישה ימים של מסע בחלל',
            'برنامج نموذجي', 'خمسة أيام من الرحلات الفضائية')
        : programSection(el, camp, 'camp-mission', 'תוכנית לדוגמה', 'תוכנית הפעילות',
            'برنامج نموذجي', 'برنامج الأنشطة');
    const artClass = 'sci-detail-media sci-detail-media-contain sci-camp-media sci-space-hero-art';
    const media = el('div', { class: artClass + (techno ? ' sci-techno-hero-art' : '') });
    ctx.setImg(media, ctx.campImage(camp), camp.display_title);
    const hero = el('header', { class: 'sci-space-hero' },
      el('div', { class: 'sci-space-hero-copy' },
        el('span', { class: 'sci-space-kicker' + (techno ? ' sci-techno-kicker' : '') }, copy.kicker),
        el('h1', {}, camp.display_title),
        camp.display_subtitle ? el('p', { class: 'lead' }, camp.display_subtitle) : null,
        el('h2', { class: 'sci-space-hero-prompt' }, copy.prompt),
        makeFacts(el, camp),
        paragraphs(el, camp.description)
      ),
      media
    );
    const gallery = makeStations(el, ctx, stations, view, techno);
    const products = techno ? el('div', { class: 'sci-techno-workshop-content' },
      el('p', { class: 'sci-techno-workshop-intro' }, 'בונים, יוצרים, מגלים ולוקחים הביתה תוצרים אישיים!'),
      gallery
    ) : gallery;
    return el('article', {
      class: 'sci-detail sci-camp-detail sci-camp-newsletter sci-' + theme + '-detail',
      'data-camp-id': camp.id, dir: 'rtl'
    },
      hero,
      section(el, theme + '-topics', techno ? 'עולמות של גילוי' : 'מפת המסע', copy.topics,
        makeTopics(el, Array.isArray(topics) ? topics : [], techno)),
      programBlock,
      section(el, theme + '-workshops', techno ? 'תוצרים שבונים בעצמנו' : 'בונים, בודקים, מגלים',
        'טעימה מסדנאות המייקרים', products),
      el('footer', { class: 'sci-space-closing' + (techno ? ' sci-techno-closing' : '') },
        icon(techno ? 'sun' : 'launch', 'sci-space-closing-icon' + (techno ? ' sci-techno-closing-icon' : '')),
        el('p', {}, copy.closing)
      )
    );
  }

  function addPrintFooter(info) {
    if (!info || (!info.qr && !info.footerName && !info.contact)) return null;
    const contact = info.contact || {};
    const footer = document.createElement('footer');
    footer.className = 'sci-camp-print-footer';
    if (info.qr) {
      if (typeof info.qr === 'string') {
        const image = document.createElement('img');
        image.src = info.qr;
        image.alt = 'קוד QR';
        footer.append(image);
      } else if (info.qr.nodeType) {
        footer.append(info.qr.cloneNode(true));
      }
    }
    if (info.footerName) {
      const name = document.createElement('strong');
      name.textContent = info.footerName;
      footer.append(name);
    }
    if (contact.name) {
      const details = document.createElement('div');
      details.style.cssText='display:flex;flex-direction:column;align-items:center;gap:1px;font-weight:700';
      const name = document.createElement('strong');
      name.textContent = 'לפרטים נוספים: '+contact.name;
      const links = document.createElement('span');
      links.dir='ltr';
      links.textContent = [contact.phone,contact.email].filter(Boolean).join(' | ');
      details.append(name,links); footer.append(details);
    }
    return footer;
  }

  function preparePrint(source, printRoot, info) {
    if (!source || !printRoot) return null;
    const article = source.cloneNode(true);
    article.classList.add('sci-camp-print');
    const isTechno = article.classList.contains('sci-techno-detail');
    article.classList.add(isTechno ? 'sci-techno-print' : 'sci-space-print');
    article.setAttribute('dir', 'rtl');
    article.querySelector('.sci-camp-activity-screen')?.remove();
    article.querySelector('.sci-space-closing')?.classList.add('sci-space-print-closing');
    const footer = addPrintFooter(info);
    if (footer) article.append(footer);
    // Print output is hidden on screen; lazy images there would never load
    // before print() finishes waiting for them.
    article.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
    printRoot.replaceChildren(article);
    return article;
  }

  async function sourceImagesReady(source) {
    const expected = source.querySelectorAll('.sci-space-teaser').length + 1;
    const images = '.sci-space-hero-art img, .sci-space-teaser img';
    if (source.querySelectorAll(images).length >= expected) return;
    // The existing station renderer resolves image URLs asynchronously. The
    // ?print=1 entry point can arrive before those image nodes are appended.
    await new Promise((resolve, reject) => {
      const observer = new MutationObserver(check);
      const timeout = setTimeout(() => {
        observer.disconnect();
        reject(new Error('לא ניתן להכין את תמונות הקייטנה להדפסה. נסו שוב לאחר טעינת העמוד.'));
      }, 15000);
      function check() {
        if (source.querySelectorAll(images).length < expected) return;
        clearTimeout(timeout);
        observer.disconnect();
        resolve();
      }
      observer.observe(source, { childList: true, subtree: true });
      check();
    });
  }

  async function print(source, printRoot, info) {
    await sourceImagesReady(source);
    const article = preparePrint(source, printRoot, info);
    if (!article) return;
    const images = [...article.querySelectorAll('img')];
    await Promise.all(images.map(image => {
      if (image.complete) return Promise.resolve();
      return new Promise(resolve => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
      });
    }));
    window.print();
  }

  const api = { render, makeProgram, preparePrint, print };
  window.SCIENCE_CAMP_NEWSLETTER = api;
  window.SCIENCE_SPACE_CAMP = api;
})();
