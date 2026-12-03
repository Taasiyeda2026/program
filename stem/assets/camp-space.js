(function () {
  'use strict';

  const NOTE = 'תוכנית הפעילות ניתנת להתאמה לקהל היעד, למספר ימי הפעילות ולצורכי הגוף המזמין.';
  const CLOSING = 'חוקרים את החלל, בונים במו ידינו ולוקחים הביתה את חוויית הגילוי!';
  const ICON_PATHS = {
    grade: '<path d="M3 5.5 12 2l9 3.5-9 3.6-9-3.6Z"/><path d="M6 7.2v5.1c3.8 2.8 8.2 2.8 12 0V7.2M21 6v7"/>',
    days: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2M8 2v3m8-3v3"/>',
    hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l-3 2"/>',
    solar: '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-28 12 12)"/><circle cx="18.7" cy="7.2" r="1"/>',
    stars: '<path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15ZM5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16Z"/>',
    tech: '<path d="m3 7 4-4 4 4-4 4-4-4Zm10 10 4-4 4 4-4 4-4-4ZM8 12l4-4 4 4-4 4-4-4ZM16 3a5 5 0 0 1 5 5M16 6a2 2 0 0 1 2 2M3 21l5-5"/>',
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

  function keepAgeOnly(card) {
    card.classList.add('sci-space-teaser');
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

  function makeTopics(el, topics) {
    const topicIcons = ['solar', 'stars', 'tech', 'astronaut', 'moon', 'launch'];
    return el('div', { class: 'sci-camp-topics sci-space-topic-list' },
      ...topics.map((topic, index) =>
        el('span', { class: 'sci-chip sci-space-topic' },
          icon(topicIcons[index % topicIcons.length], 'sci-space-topic-icon'),
          el('span', {}, topic)
        )
      )
    );
  }

  function makeProgram(el, program) {
    const cards = el('div', { class: 'sci-item-grid sci-day-grid sci-space-mission' },
      ...program.map((day, index) =>
        el('article', { class: 'sci-day-card sci-space-day' },
          el('span', { class: 'sci-day-num' }, 'יום ' + (day.day || index + 1)),
          el('h4', {}, day.title || ''),
          el('p', {}, day.text || '')
        )
      )
    );
    return el('div', { class: 'sci-space-program-body' }, cards, el('p', { class: 'sci-camp-note sci-space-note' }, NOTE));
  }

  function makeStations(el, ctx, stations, view) {
    const grid = el('div', { class: 'sci-item-grid sci-grid-compact sci-space-stations' });
    stations.forEach(station => {
      const card = ctx.stationCard(station, view, { camp: true });
      keepAgeOnly(card);
      grid.append(card);
    });
    return grid;
  }

  function render(ctx) {
    const { camp, stations = [], view, el } = ctx;
    const meta = camp.meta || {};
    const program = Array.isArray(meta.program) ? meta.program : [];
    const topics = Array.isArray(meta.topics) ? meta.topics : [];
    const media = el('div', { class: 'sci-detail-media sci-detail-media-contain sci-camp-media sci-space-hero-art' });
    ctx.setImg(media, ctx.campImage(camp), camp.display_title || 'על חלל');
    const hero = el('header', { class: 'sci-space-hero' },
      el('div', { class: 'sci-space-hero-copy' },
        el('span', { class: 'sci-space-kicker' }, 'תוכנית מדע וטכנולוגיה · מסע של גילוי'),
        el('h1', {}, 'על חלל'),
        camp.display_subtitle ? el('p', { class: 'lead' }, camp.display_subtitle) : null,
        el('h2', { class: 'sci-space-hero-prompt' }, 'מוכנים להמריא?'),
        paragraphs(el, camp.description),
        makeFacts(el, camp)
      ),
      media
    );
    const topicsBlock = section(el, 'space-topics', 'מפת המסע', 'עולמות שלמים לחקור', makeTopics(el, topics));
    const programBlock = section(el, 'space-mission', 'תוכנית לדוגמה', 'חמישה ימים של מסע בחלל', makeProgram(el, program));
    const stationsBlock = section(el, 'space-workshops', 'בונים, בודקים, מגלים', 'טעימה מסדנאות המייקרים', makeStations(el, ctx, stations, view));
    return el('article', { class: 'sci-detail sci-camp-detail sci-space-detail', dir: 'rtl' },
      hero,
      el('div', { class: 'sci-space-rule', 'aria-hidden': 'true' }),
      topicsBlock,
      el('div', { class: 'sci-space-rule sci-space-rule-short', 'aria-hidden': 'true' }),
      programBlock,
      el('div', { class: 'sci-space-rule sci-space-rule-short', 'aria-hidden': 'true' }),
      stationsBlock,
      el('footer', { class: 'sci-space-closing' },
        icon('launch', 'sci-space-closing-icon'),
        el('p', {}, CLOSING)
      )
    );
  }

  function addPrintFooter(info) {
    if (!info || (!info.qr && !info.footerName && !info.contact)) return null;
    const contact = info.contact || {};
    const footer = document.createElement('footer');
    footer.className = 'sci-space-print-footer';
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
    const details = [contact.name, contact.phone, contact.email].filter(Boolean);
    if (details.length) {
      const line = document.createElement('span');
      line.textContent = details.join(' · ');
      footer.append(line);
    }
    return footer;
  }

  function preparePrint(source, printRoot, info) {
    if (!source || !printRoot) return null;
    const article = source.cloneNode(true);
    article.classList.add('sci-space-print');
    article.setAttribute('dir', 'rtl');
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
    if (source.querySelectorAll('img').length >= expected) return;
    // The existing station renderer resolves image URLs asynchronously. The
    // ?print=1 entry point can arrive before those image nodes are appended.
    await new Promise((resolve, reject) => {
      const observer = new MutationObserver(check);
      const timeout = setTimeout(() => {
        observer.disconnect();
        reject(new Error('לא ניתן להכין את תמונות הקייטנה להדפסה. נסו שוב לאחר טעינת העמוד.'));
      }, 15000);
      function check() {
        if (source.querySelectorAll('img').length < expected) return;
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

  window.SCIENCE_SPACE_CAMP = { render, preparePrint, print };
})();
