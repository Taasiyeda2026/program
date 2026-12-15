(function () {
  'use strict';

  const API = {};
  let config = { root: null, provider: null, getContext: null };
  let dialog = null;
  let draft = null;
  let buildSequence = 0;
  let activeBuild = null;
  let activePrint = null;
  let lastPrepared = null;
  let scheduledBuild = 0;
  let status = { ready: false, pages: 0, scope: null, error: null };

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function append(parent, ...children) {
    children.flat(Infinity).forEach(child => {
      if (child === null || child === undefined || child === false) return;
      parent.append(child.nodeType ? child : document.createTextNode(String(child)));
    });
    return parent;
  }

  function asRoot(value) {
    if (typeof value === 'string') return document.querySelector(value);
    return value && value.nodeType === 1 ? value : null;
  }

  function safeContext() {
    try {
      const value = typeof config.getContext === 'function' ? config.getContext() : {};
      return value && typeof value === 'object' ? value : {};
    } catch (error) {
      return {};
    }
  }

  function contextKey(context) {
    const value = context || {};
    return JSON.stringify({
      trackId: value.trackId || '',
      itemId: value.itemId || '',
      tracks: Array.isArray(value.tracks) ? value.tracks.map(item => [item.id, item.title]) : [],
      items: Array.isArray(value.items) ? value.items.map(item => [item.id, item.trackId, item.title]) : []
    });
  }

  function defaultScope(context) {
    if (context && context.itemId) {
      return { scope: 'item', trackId: context.trackId || '', itemId: context.itemId };
    }
    if (context && context.trackId) {
      return { scope: 'track', trackId: context.trackId, itemId: '' };
    }
    return { scope: 'full', trackId: '', itemId: '' };
  }

  function normalizeScope(options, context) {
    const source = options && typeof options === 'object' ? options : {};
    const fallback = defaultScope(context);
    const scope = ['full', 'track', 'item', 'multiple'].includes(source.scope) ? source.scope : fallback.scope;
    return {
      scope,
      trackId: scope === 'full' ? '' : String(source.trackId || fallback.trackId || ''),
      itemId: scope === 'item' ? String(source.itemId || fallback.itemId || '') : '',
      ...(scope === 'multiple' ? {itemIds:[...new Set((source.itemIds||[]).map(String))],customSyllabuses:JSON.parse(JSON.stringify(source.customSyllabuses||{}))}:{}),
      ...(scope === 'item' && source.customSyllabus ? {customSyllabus:JSON.parse(JSON.stringify(source.customSyllabus))} : {})
    };
  }

  function scopeKey(scope) {
    return JSON.stringify([scope.scope, scope.trackId || '', scope.itemId || '', scope.customSyllabus || null,scope.itemIds||[],scope.customSyllabuses||{}]);
  }

  function resolveSourceImage(image) {
    if (!image) return '';
    if (typeof image === 'string') return image;
    if (image.nodeType === 1) {
        image.getAttribute('data-src') ||
        image.getAttribute('data-lazy-src') ||
        image.currentSrc ||
        image.getAttribute('src') ||
        '';
    }
    return image.src || image.url || image.path || '';
  }

  function copyImage(source, alt, className) {
    const src = resolveSourceImage(source);
    if (!src) return null;
    const image = make('img', className || '');
    image.setAttribute('src', src);
    image.alt = alt || (source && source.alt) || '';
    image.loading = 'eager';
    image.decoding = 'sync';
    return image;
  }

  function cleanClone(source) {
    if (!source || source.nodeType !== 1) return null;
    const clone = source.cloneNode(true);
    const removeSelector = [
      'script', 'style', 'button', 'input', 'select', 'textarea', 'nav',
      'summary', '.sci-tabs', '.sci-nav-row', '.sci-age-filter',
      '.sci-age-tabs', '.sci-actions', '.sci-workshop-actions',
      '.sci-camp-print-footer'
    ].join(',');
    if (clone.matches(removeSelector)) return null;
    clone.querySelectorAll(removeSelector).forEach(node => node.remove());
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    clone.querySelectorAll('*').forEach(node => {
      [...node.attributes].forEach(attribute => {
        if (/^on/i.test(attribute.name)) node.removeAttribute(attribute.name);
      });
    });
    clone.querySelectorAll('a').forEach(anchor => {
      anchor.removeAttribute('href');
      anchor.removeAttribute('target');
    });
    normalizeImages(clone);
    return clone;
  }

  function normalizeImages(container) {
    if (!container || !container.querySelectorAll) return;
    const images = [];
    if (container.tagName === 'IMG') images.push(container);
    images.push(...container.querySelectorAll('img'));
    images.forEach(image => {
      const src = image.getAttribute('data-src') ||
        image.getAttribute('data-lazy-src') ||
        image.currentSrc ||
        image.getAttribute('src') ||
        '';
      if (src && image.getAttribute('src') !== src) image.setAttribute('src', src);
      image.removeAttribute('srcset');
      image.removeAttribute('sizes');
      image.loading = 'eager';
      image.decoding = 'sync';
    });
  }

  function titleText(node, selector, fallback) {
    const found = node && node.querySelector(selector);
    const text = found ? found.textContent.trim() : '';
    return text || fallback || '';
  }

  function getContextLists(context) {
    return {
      tracks: Array.isArray(context.tracks) ? context.tracks : [],
      items: Array.isArray(context.items) ? context.items : []
    };
  }

  function buildPage(documentNode, model, runningTitle, pageClass, entryId) {
    const page = make('section', 'sp-page' + (pageClass ? ' ' + pageClass : ''));
    page.dir = 'rtl';
    page.lang = 'he';
    if (entryId !== undefined && entryId !== null && String(entryId)) {
      page.dataset.entryId = String(entryId);
    }

    const header = make('header', 'sp-running-header');
    const logo = copyImage(model.logo || '/pictures/logo.png', 'לוגו תעשיידע', 'sp-running-logo');
    if (logo) header.append(logo);
    const label = make('div', 'sp-running-label');
    const brand = make('strong', '', 'תעשיידע');
    append(label, brand, document.createTextNode(' · ' + (runningTitle || model.title || 'קטלוג מדע וטכנולוגיה')));
    if (!page.classList.contains('sp-page--course') && !page.classList.contains('sp-page--course-syllabus')) header.append(label);

    const body = make('div', 'sp-page-body');
    body.dir = 'rtl';

    const footer = make('footer', 'sp-page-footer');
    const footerContact = make('div', 'sp-footer-contact');
    const contact = model.contact && typeof model.contact === 'object' ? model.contact : {};
    if (contact.name) {
      const details = make('div', 'sp-marketing-details');
      details.style.cssText='display:flex;flex-direction:column;align-items:center;gap:1px;font-weight:700';
      details.append(make('strong', '', 'לפרטים נוספים: '+contact.name));
      const links = make('span', '', [contact.phone,contact.email].filter(Boolean).join(' | '));
      links.dir='ltr'; details.append(links); footerContact.append(details);
    }
    const qrValue = ''; // Printed catalogs do not include QR codes.
    const qrSource = resolveSourceImage(qrValue);
    if (qrSource) {
      footerContact.append(copyImage(qrSource, 'קוד QR לקטלוג', 'sp-footer-qr'));
    } else if (qrValue && qrValue.nodeType === 1) {
      const qrNode = cleanClone(qrValue);
      if (qrNode) {
        qrNode.classList.add('sp-footer-qr');
        footerContact.append(qrNode);
      }
    }
    append(footer, footerContact);

    append(page, header, body, footer);
    documentNode.append(page);
    return { page, body };
  }

  function newDocument(model, scope) {
    const wrapper = make('div', 'sp-print-document');
    wrapper.dir = 'rtl';
    wrapper.lang = 'he';
    wrapper.dataset.scope = scope.scope;
    if (scope.trackId) wrapper.dataset.trackId = scope.trackId;
    if (scope.itemId) wrapper.dataset.itemId = scope.itemId;
    return wrapper;
  }

  function emptyBody(body) {
    return !body || body.childElementCount === 0;
  }

  function bodyFits(body) {
    const height = body.clientHeight;
    if (!height) throw new Error('לא ניתן למדוד את שטח עמוד ההדפסה. יש לוודא שגליון ההדפסה נטען.');
    return body.scrollHeight <= height + 1;
  }

  function textTargetPath(root, target) {
    const path = [];
    let current = target;
    while (current && current !== root) {
      const parent = current.parentElement;
      if (!parent) return null;
      path.unshift([...parent.children].indexOf(current));
      current = parent;
    }
    return current === root ? path : null;
  }

  function atPath(root, path) {
    return path.reduce((node, index) => node && node.children[index], root);
  }

  async function splitTextGroup(group, body) {
    const target = group.matches('p,li') ? group : group.querySelector('p,li');
    if (!target) return null;
    const original = target.textContent.trim();
    const words = original.split(/\s+/u).filter(Boolean);
    if (words.length < 2) return null;
    const path = textTargetPath(group, target);
    if (!path) return null;
    const parts = [];
    let currentText = '';

    function groupWithText(text) {
      const clone = group.cloneNode(true);
      const child = atPath(clone, path);
      if (child) child.textContent = text;
      return clone;
    }

    function paragraphContinuation(text) {
      const paragraph = make('p', 'sp-flow-unit sp-flow-continuation', text);
      paragraph.dir = 'rtl';
      if (group.dataset.sectionTitle) paragraph.dataset.sectionTitle = group.dataset.sectionTitle;
      return paragraph;
    }

    for (const word of words) {
      const candidateText = currentText ? currentText + ' ' + word : word;
      const candidate = parts.length === 0
        ? groupWithText(candidateText)
        : paragraphContinuation(candidateText);
      body.append(candidate);
      await waitForImages(candidate);
      const fits = bodyFits(body);
      candidate.remove();
      if (fits) {
        currentText = candidateText;
        continue;
      }
      if (!currentText) return null;
      parts.push(parts.length === 0 ? groupWithText(currentText) : paragraphContinuation(currentText));
      currentText = word;
      const single = parts.length === 0 ? groupWithText(currentText) : paragraphContinuation(currentText);
      body.append(single);
      await waitForImages(single);
      const singleFits = bodyFits(body);
      single.remove();
      if (!singleFits) return null;
    }
    if (currentText) {
      parts.push(parts.length === 0 ? groupWithText(currentText) : paragraphContinuation(currentText));
    }
    return parts.length > 1 ? parts : null;
  }

  function fitCourseTitle(group) {
    const title=group.querySelector('.sp-course-hero .sp-entry-title') || (group.matches('.sp-course-hero') ? group.querySelector('.sp-entry-title') : null);
    if(!title)return;
    title.style.fontSize='';
    title.style.whiteSpace='nowrap';
    const width=title.clientWidth;
    if(!width)return;
    const range=document.createRange();range.selectNodeContents(title);
    const natural=range.getBoundingClientRect().width;
    const size=parseFloat(getComputedStyle(title).fontSize);
    if(natural>width-2)title.style.fontSize=(size*(width-2)/natural*.97)+'px';
    for(let i=0;i<8&&range.getBoundingClientRect().width>title.clientWidth-1;i++)title.style.fontSize=(parseFloat(getComputedStyle(title).fontSize)*.95)+'px';
  }

  function makePaginator(documentNode, model, runningTitle, pageClass, continuationTitle, entryId, previousPage = null, sharedTitle = null) {
    let current = previousPage;

    function createPage() {
      current = buildPage(documentNode, model, runningTitle, pageClass, entryId);
      return current;
    }

    async function appendGroup(group, canSplit) {
      if (!current) createPage();
      current.body.append(group);
      await waitForImages(group);
      fitCourseTitle(group);
      if (bodyFits(current.body)) {
        if (current === previousPage && sharedTitle) {
          const label = current.page.querySelector('.sp-running-label');
          label.lastChild.textContent = ' · ' + sharedTitle;
        }
        return;
      }
      group.remove();

      if (!emptyBody(current.body)) {
        createPage();
        current.body.append(group);
        await waitForImages(group);
        fitCourseTitle(group);
        if (bodyFits(current.body)) {
          const hasHeading = group.matches('.sp-detail-hero,.sp-section-start,.sp-camp-section,.sp-workshop-intro-group') ||
            !!group.querySelector(':scope > h1,:scope > h2,:scope > h3,.sp-camp-section-heading,.sp-workshop-section-title');
          const label = group.dataset.sectionTitle || continuationTitle || runningTitle;
          if (!hasHeading && label) {
            group.remove();
            const continuation = make('p', 'sp-entry-continuation', label + ' · המשך');
            current.body.append(continuation, group);
            if (bodyFits(current.body)) return;
            continuation.remove();
            if (bodyFits(current.body)) return;
          } else {
            return;
          }
        }
        group.remove();
      }

      if (canSplit !== false) {
        const pieces = await splitTextGroup(group, current.body);
        if (pieces && pieces.length > 1) {
          for (const piece of pieces) await appendGroup(piece, false);
          return;
        }
      }

      throw new Error('תוכן ארוך במיוחד אינו נכנס לעמוד A4 בלי חיתוך. לא הושמט תוכן; יש לפצל את היחידה במסמך המקור.');
    }

    return { createPage, appendGroup, get current() { return current; } };
  }

  function flattenTextNodes(container) {
    const output = [];
    function walk(parent) {
      [...parent.childNodes].forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
          if (node.textContent.trim()) {
            const paragraph = make('p', 'sp-flow-unit', node.textContent.trim());
            paragraph.dir = 'rtl';
            output.push(paragraph);
          }
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const element = node;
        if (element.matches('table.sci-syllabus-table')) return;
        if (element.matches('.sci-pdf-stations,.sci-pdf-workshop-grid')) {
          const cards = workshopCardSources(element);
          if (cards.length) {
            const extras = element.cloneNode(true);
            extras.querySelectorAll('.sci-pdf-workshop,.sci-workshop-card,.sci-item-card').forEach(card => card.remove());
            output.push(...flattenTextNodes(extras));
            output.push(...workshopRows(cards, 2, 'sp-peak-stations'));
            return;
          }
        }
        if (element.matches('.sci-skills-grid,.sci-outcomes,.sci-process')) {
          const clone = cleanClone(element);
          if (clone) {
            clone.classList.add('sp-flow-unit');
            output.push(clone);
          }
          return;
        }
        if (element.matches('ul,ol')) {
          [...element.children].filter(child => child.tagName === 'LI').forEach(item => {
            const list = make(element.tagName.toLowerCase(), 'sp-flow-list');
            const clone = cleanClone(item);
            if (clone) {
              clone.classList.add('sp-flow-unit');
              list.append(clone);
              output.push(list);
            }
          });
          return;
        }
        if (element.matches('p,h4,h5,li')) {
          const clone = cleanClone(element);
          if (clone) {
            clone.classList.add('sp-flow-unit');
            output.push(clone);
          }
          return;
        }
        const hasBlockChildren = [...element.children].some(child =>
          /^(P|UL|OL|DIV|SECTION|ARTICLE|H[1-6])$/.test(child.tagName)
        );
        if (hasBlockChildren || element.children.length) {
          walk(element);
          return;
        }
        const clone = cleanClone(element);
        if (clone && clone.textContent.trim()) {
          clone.classList.add('sp-flow-unit');
          output.push(clone);
        }
      });
    }
    walk(container);
    return output;
  }

  function sectionGroups(section) {
    const clone = section.cloneNode(true);
    clone.querySelectorAll('details').forEach(details => {
      if (details.querySelector('table.sci-syllabus-table')) details.remove();
    });
    clone.querySelectorAll('summary').forEach(summary => summary.remove());
    const headingSource = clone.querySelector(':scope > h3') || clone.querySelector('h3');
    const heading = headingSource ? cleanClone(headingSource) : null;
    if (heading) heading.className = 'sp-section-heading';
    const content = make('div', 'sp-detail-flow');
    [...clone.childNodes].forEach(node => {
      if (node === headingSource) return;
      if (node.nodeType === Node.ELEMENT_NODE && node.matches('h3')) return;
      const holder = make('div', '');
      holder.append(node.cloneNode(true));
      flattenTextNodes(holder).forEach(unit => content.append(unit));
    });
    const units = [...content.children];
    if (!units.length) return [];
    const groups = [];
    let index = 0;
    if (heading) {
      const first = make('div', 'sp-section-start');
      first.append(heading, units[0]);
      index = 1;
      if (/^H[45]$/.test(units[0].tagName) && units[1]) {
        first.append(units[1]);
        index = 2;
      }
      groups.push(first);
    }
    for (; index < units.length; index += 1) {
      const wrapper = make('div', 'sp-section-unit');
      if (heading && heading.textContent.trim()) wrapper.dataset.sectionTitle = heading.textContent.trim();
      wrapper.append(units[index]);
      if (/^H[45]$/.test(units[index].tagName) && units[index + 1]) {
        wrapper.append(units[index + 1]);
        index += 1;
      }
      groups.push(wrapper);
    }
    return groups;
  }

  function genericGroups(node, course = false) {
    const output = [];
    const blocks = node && node.querySelector('.sci-blocks');
    if (blocks) {
      const skills = blocks.querySelector('.sci-skills-grid')?.closest('.sci-block');
      const outcomes = blocks.querySelector('.sci-outcomes')?.closest('.sci-block');
      [...blocks.children].forEach(child => {
        if (!course && skills && outcomes && child === skills) {
          const columns = make('div', 'sp-program-columns');
          for (const section of [skills, outcomes]) {
            const column = make('div', 'sp-program-column');
            sectionGroups(section).forEach(group => column.append(group));
            columns.append(column);
          }
          output.push(columns);
          return;
        }
        if (!course && skills && outcomes && child === outcomes) return;
        if (course && child === courseSummary(node)) return;
        if (child.matches('.sci-block')) {
          output.push(...sectionGroups(child));
          return;
        }
        const wrapper = make('div', '');
        wrapper.append(child.cloneNode(true));
        flattenTextNodes(wrapper).forEach(unit => output.push(unit));
      });
      const extras = node.cloneNode(true);
      extras.querySelectorAll('.sci-blocks,.sci-detail-media,.sci-detail-top').forEach(element => element.remove());
      flattenTextNodes(extras).forEach(unit => output.push(unit));
      return output;
    }

    const clone = node.cloneNode(true);
    clone.querySelectorAll('.sci-detail-media,.sci-detail-top').forEach(element => element.remove());
    flattenTextNodes(clone).forEach(unit => output.push(unit));
    return output;
  }

  function courseSummary(node) {
    return [...(node?.querySelectorAll('.sci-blocks > .sci-program-intro') || [])]
      .find(section => section.querySelector('h3')?.textContent.trim() === 'תקציר') || null;
  }

  function buildDetailHero(node, entry) {
    const course = entry.programType === 'course';
    const mediaSource = course && node ? node.querySelector('.sci-detail-media') : null;
    const topSource = node && node.querySelector('.sci-detail-top');
    if (!mediaSource && !topSource) return null;
    const hero = make('div', 'sp-detail-hero' + (course ? ' sp-course-hero' : ''));
    const copy = make('div', 'sp-detail-hero-copy');
    if (topSource) {
      const cleanTop = cleanClone(topSource);
      if (cleanTop) {
        cleanTop.querySelectorAll('h2').forEach(heading => {
          heading.classList.add('sp-entry-title');
        });
        cleanTop.querySelectorAll('[data-fact="hours"]').forEach(fact=>{fact.textContent=fact.textContent.replace(/ שעות$/, ' שעות אקדמאיות');});
        copy.append(cleanTop);
      }
    }
    if (!copy.querySelector('h2,h1')) copy.prepend(make('h2', 'sp-entry-title', entry.title || ''));
    if (entry.subtitle && !copy.querySelector('.lead')) {
      const titleNode = copy.querySelector('h2,h1');
      const subtitle = make('p', 'lead', entry.subtitle);
      if (titleNode) titleNode.after(subtitle);
      else copy.append(subtitle);
    }
    if (entry.age && !copy.textContent.includes(String(entry.age))) {
      const age = make('div', 'sp-detail-facts');
      age.append(make('span', '', entry.age));
      copy.append(age);
    }
    if (course) {
      const summary = courseSummary(node);
      if (summary) sectionGroups(summary).forEach(group => copy.append(group));
    }
    const media = make('div', 'sp-detail-hero-media');
    const cleanMedia = cleanClone(mediaSource);
    if (cleanMedia) media.append(cleanMedia);
    if (!media.querySelector('img')) media.remove();
    hero.append(copy);
    if (media.isConnected || media.children.length) hero.append(media);
    else hero.classList.add('sp-detail-text-only');
    return hero;
  }

  function getSyllabus(node) {
    const table = node && node.querySelector('table.sci-syllabus-table');
    return table ? cleanClone(table) : null;
  }

  function entryPageLabel(entry, trackTitle, model) {
    return [entry && entry.title, trackTitle || (entry && entry.trackTitle)]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(' · ') || model.title;
  }

  async function startEntryFlow(documentNode, model, entry, trackTitle, kindClass, previousPage) {
    const pageLabel = entryPageLabel(entry, trackTitle, model);
    const paginator = makePaginator(
      documentNode,
      model,
      pageLabel,
      'sp-page--' + (kindClass || entry.kind || 'entry') + (entry.programType === 'course' ? ' sp-page--course' : ''),
      entry.title || '',
      entry.id,
      previousPage,
      trackTitle
    );
    const hero = buildDetailHero(entry.node, entry);
    if (hero) await paginator.appendGroup(hero);
    else {
      const title = make('h1', 'sp-workshop-section-title', entry.title || '');
      await paginator.appendGroup(title);
    }
    const groups = genericGroups(entry.node, entry.programType === 'course');
    for (const group of groups) await paginator.appendGroup(group);
    const table = getSyllabus(entry.node);
    if (table && (entry.programType === 'club' || entry.node.dataset.programType === 'club')) {
      const units = [...table.querySelectorAll('tbody > tr.sci-syllabus-unit')];
      const topics = units.length ? units.map(row => row.textContent.trim()) : [...table.querySelectorAll('tbody > tr.sci-syllabus-entry')].map(row => row.children[1]?.textContent.trim());
      const unique = [...new Set(topics.filter(Boolean))];
      for (const [index, topic] of unique.entries()) {
        const group = make('div', 'sp-club-topic-group');
        group.dataset.sectionTitle = 'נושאים מרכזיים';
        if (index === 0) group.append(make('h3', 'sp-section-heading', 'נושאים מרכזיים'));
        group.append(make('p', 'sp-club-topic', topic));
        await paginator.appendGroup(group, false);
      }
      return paginator.current;
    }
    return table ? (addSyllabusPages(documentNode, model, entry, trackTitle, table, entry.programType === 'course' ? null : paginator.current) || paginator.current) : paginator.current;
  }

  function createSyllabusPage(documentNode, model, entry, trackTitle, sourceTable, previousPage) {
    const page = previousPage || buildPage(
      documentNode,
      model,
      trackTitle || entry.trackTitle || model.title,
      'sp-page--syllabus' + (entry.programType === 'course' ? ' sp-page--course-syllabus' : ''),
      entry.id
    );
    const body = page.body;
    const title = make('h2', 'sp-syllabus-heading', 'סילבוס התוכנית');
    const subtitle = make('small', '', [entry.title, entry.age].filter(Boolean).join(' · '));
    title.append(subtitle);
    body.append(title);

    const table = make('table', 'sp-syllabus-table');
    table.dir = 'rtl';
    const colgroup = make('colgroup', '');
    for (let index = 0; index < 3; index += 1) colgroup.append(make('col', ''));
    table.append(colgroup);
    const header = sourceTable.querySelector('thead');
    if (header) {
      const clonedHeader = cleanClone(header);
      if (clonedHeader) table.append(clonedHeader);
    }
    if (!table.querySelector('thead')) {
      const thead = make('thead', '');
      const tr = make('tr', '');
      ['מפגש', 'נושא', 'תוכן הפעילות'].forEach(text => tr.append(make('th', '', text)));
      thead.append(tr);
      table.append(thead);
    }
    const tbody = make('tbody', '');
    table.append(tbody);
    body.append(table);
    return { ...page, title, table, tbody };
  }

  function rowFits(page, row) {
    page.tbody.append(row);
    const fits = bodyFits(page.body);
    row.remove();
    return fits;
  }

  function makeSyllabusContinuation(row, index, value, continued) {
    const clone = cleanClone(row);
    if (!clone) return null;
    const cells = [...clone.children];
    const target = cells[index];
    if (target) target.textContent = value;
    const number = cells[0];
    if (continued && number && number !== target) {
      number.textContent = (number.textContent.trim() || 'מפגש') + ' · המשך';
    }
    return clone;
  }

  function splitSyllabusRow(page, sourceRow) {
    if (sourceRow.classList.contains('sci-syllabus-unit')) return null;
    const cells = [...sourceRow.children];
    let targetIndex = cells.length - 1;
    while (targetIndex > 0 && !cells[targetIndex].textContent.trim()) targetIndex -= 1;
    const content = cells[targetIndex] && cells[targetIndex].textContent.trim();
    if (!content) return null;
    const words = content.split(/\s+/u).filter(Boolean);
    if (words.length < 2) return null;
    const parts = [];
    let currentText = '';
    for (const word of words) {
      const candidateText = currentText ? currentText + ' ' + word : word;
      const candidate = makeSyllabusContinuation(sourceRow, targetIndex, candidateText, parts.length > 0);
      if (!candidate) return null;
      if (rowFits(page, candidate)) {
        currentText = candidateText;
      } else {
        if (!currentText) return null;
        parts.push(currentText);
        currentText = word;
        const single = makeSyllabusContinuation(sourceRow, targetIndex, currentText, true);
        if (!single || !rowFits(page, single)) return null;
      }
    }
    if (currentText) parts.push(currentText);
    if (parts.length < 2) return null;
    return parts.map((text, index) => makeSyllabusContinuation(sourceRow, targetIndex, text, index > 0));
  }

  function addSyllabusPages(documentNode, model, entry, trackTitle, sourceTable, previousPage) {
    const rows = [...sourceTable.querySelectorAll('tbody > tr')];
    if (!rows.length) return;
    let page = createSyllabusPage(documentNode, model, entry, trackTitle, sourceTable, previousPage);
    if (entry.programType === 'course' && !previousPage) {
      // Measure the actual text at its final column widths, then equalize rows.
      // Try the modest 13 mm target first; fall back to the smallest common
      // height that preserves all text if a long syllabus needs more space.
      page.tbody.append(...rows.map(cleanClone).filter(Boolean));
      const meetings = [...page.tbody.querySelectorAll('tr.sci-syllabus-entry')];
      if (meetings.length) {
        const natural = Math.ceil(Math.max(...meetings.map(row => row.getBoundingClientRect().height)) * 10) / 10;
        const target = Math.max(natural, 13 * 96 / 25.4);
        for (const height of [...new Set([target, natural])]) {
          page.table.style.setProperty('--sp-meeting-height', height + 'px');
          if (bodyFits(page.body)) return page;
        }
        page.table.style.removeProperty('--sp-meeting-height');
        // Do not clip text or force oversized rows; retain normal pagination.
        if (bodyFits(page.body)) return page;
      }
      page.tbody.replaceChildren();
    }
    if (previousPage) {
      // Keep the heading and at least two meetings together when starting a table
      // on a page that also contains program text.
      const firstRows = [];
      let meetings = 0;
      for (const row of rows) {
        firstRows.push(cleanClone(row));
        if (!row.classList.contains('sci-syllabus-unit')) meetings++;
        if (meetings === 2) break;
      }
      page.tbody.append(...firstRows);
      const fits = bodyFits(page.body);
      page.tbody.replaceChildren();
      if (!fits) {
        page.title.remove();
        page.table.remove();
        page = createSyllabusPage(documentNode, model, entry, trackTitle, sourceTable);
      }
    }
    for (const sourceRow of rows) {
      const row = cleanClone(sourceRow);
      if (!row) continue;
      page.tbody.append(row);
      if (bodyFits(page.body)) continue;
      row.remove();
      if (page.tbody.children.length) {
        const unit = page.tbody.lastElementChild;
        const carryUnit = unit.classList.contains('sci-syllabus-unit') && page.tbody.children.length > 1;
        page = createSyllabusPage(documentNode, model, entry, trackTitle, sourceTable);
        if (carryUnit) page.tbody.append(unit);
        page.tbody.append(row);
        if (bodyFits(page.body)) continue;
        row.remove();
      }
      const fragments = splitSyllabusRow(page, sourceRow);
      if (!fragments || !fragments.length) {
        throw new Error('שורת סילבוס ארוכה מדי להדפסה ללא חיתוך. לא הושמט תוכן; יש לקצר או לפצל את השורה במקור הנתונים.');
      }
      for (const fragment of fragments) {
        if (page.tbody.children.length) {
          const candidate = fragment.cloneNode(true);
          page.tbody.append(candidate);
          if (bodyFits(page.body)) continue;
          candidate.remove();
          page = createSyllabusPage(documentNode, model, entry, trackTitle, sourceTable);
        }
        page.tbody.append(fragment);
        if (!bodyFits(page.body)) {
          fragment.remove();
          throw new Error('לא ניתן להתאים את שורת הסילבוס ל-A4 ללא אובדן מידע.');
        }
      }
    }
    return page;
  }

  function cloneWorkshopCard(source) {
    const card = cleanClone(source);
    if (!card) return null;
    card.classList.add('sp-workshop-card');
    return card;
  }

  function workshopCardSources(container) {
    const candidates = [...container.querySelectorAll('.sci-pdf-workshop,.sci-workshop-card,.sci-item-card')];
    return candidates.filter(card => !candidates.some(parent => parent !== card && parent.contains(card)));
  }

  function workshopRows(sourceCards, columns, extraClass) {
    const cards = sourceCards.map(cloneWorkshopCard).filter(Boolean);
    const rows = [];
    for (let index = 0; index < cards.length; index += columns) {
      const row = make('div', 'sp-workshop-grid-row' + (extraClass ? ' ' + extraClass : ''));
      cards.slice(index, index + columns).forEach(card => row.append(card));
      rows.push(row);
    }
    return rows;
  }

  async function buildWorkshopEntry(documentNode, model, entry, trackTitle, previousPage, sharedTitle) {
    const node = entry.node;
    const pageLabel = entryPageLabel(entry, trackTitle, model);
    const paginator = makePaginator(
      documentNode,
      model,
      pageLabel,
      'sp-page--workshops',
      entry.title || '',
      entry.id,
      previousPage,
      sharedTitle
    );
    const title = make('h2', 'sp-workshop-section-title', titleText(node, 'h2', entry.title || 'סדנאות מייקרים'));
    const ageSource = node && node.querySelector('.sci-pdf-age');
    const age = make('p', 'sp-workshop-age', (entry.age || (ageSource && ageSource.textContent.trim()) || '').trim());
    const cardsSource = workshopCardSources(node);
    const rows = workshopRows(cardsSource, 3, 'sp-maker-print-row');
    if (!rows.length) {
      throw new Error('לא נמצאו כרטיסי סדנאות להדפסה עבור ' + (entry.title || 'המסלול שנבחר') + '.');
    }
    const first = make('div', 'sp-workshop-intro-group');
    first.append(title);
    if (age.textContent) first.append(age);
    first.append(rows[0]);
    await paginator.appendGroup(first, false);
    const continuationTitle = title.textContent + (age.textContent ? ' · ' + age.textContent : '');
    for (const row of rows.slice(1)) {
      row.dataset.sectionTitle = continuationTitle;
      await paginator.appendGroup(row, false);
    }
    return paginator.current;
  }

  function makeCampSectionHeading(source) {
    const heading = make('div', 'sp-camp-section-heading');
    if (source?.lang) heading.lang = source.lang;
    const eyebrow = source && source.querySelector('.sci-space-eyebrow');
    const title = source && source.querySelector('h2');
    if (eyebrow && eyebrow.textContent.trim()) heading.append(make('span', 'sci-space-eyebrow', eyebrow.textContent.trim()));
    if (title && title.textContent.trim()) heading.append(make('h2', '', title.textContent.trim()));
    return heading;
  }

  function campCard(source) {
    const card = cleanClone(source);
    if (!card) return null;
    card.classList.add('sp-camp-workshop-card');
    card.querySelectorAll('.sci-item-media,.sci-detail-media,img,picture,svg').forEach(node => node.remove());
    return card;
  }

  function campCardRows(sources, columns, compact) {
    const cards = sources.map(campCard).filter(Boolean);
    const rows = [];
    for (let index = 0; index < cards.length; index += columns) {
      const row = make('div', 'sp-camp-station-row' + (compact ? ' compact' : ''));
      cards.slice(index, index + columns).forEach(card => row.append(card));
      rows.push(row);
    }
    return rows;
  }

  function dayRows(sources) {
    const cards = sources.map(source => cleanClone(source)).filter(Boolean);
    cards.forEach(card => {
      card.classList.add('sp-camp-day');
      card.querySelectorAll('img,picture,svg').forEach(node => node.remove());
    });
    const rows = [];
    for (let index = 0; index < cards.length; index += 3) {
      const row = make('div', 'sp-day-row');
      cards.slice(index, index + 3).forEach(card => row.append(card));
      rows.push(row);
    }
    return rows;
  }

  async function buildCampEntry(documentNode, model, entry, trackTitle, previousPage) {
    const source = entry.node;
    const summer = source.classList.contains('sci-techno-detail') ||
      source.querySelector('.sci-techno-stations') !== null ||
      entry.id === 'camp-techno-kef';
    const pageClass = 'sp-page--camp sp-camp-page' + (summer ? ' summer' : ' space');
    const pageLabel = entryPageLabel(entry, trackTitle, model);
    const paginator = makePaginator(
      documentNode,
      model,
      pageLabel,
      pageClass,
      entry.title || '',
      entry.id,
      previousPage,
      trackTitle
    );
    const heroSource = source.querySelector('.sci-space-hero');
    const hero = make('div', 'sp-camp-hero' + (summer ? ' summer' : ''));
    const heroCopySource = heroSource && heroSource.querySelector('.sci-space-hero-copy');
    const heroCopy = cleanClone(heroCopySource);
    if (heroCopy) heroCopy.classList.add('sp-camp-hero-copy');
    if (heroCopy) {
      heroCopy.querySelectorAll('img,picture,svg').forEach(node => node.remove());
      hero.append(heroCopy);
    }
    if (hero.children.length) await paginator.appendGroup(hero);
    else await paginator.appendGroup(make('h1', 'sp-workshop-section-title', entry.title || ''));

    const sections = [...source.querySelectorAll('.sci-space-section')];
    const topicsSection = sections.find(section => section.querySelector('.sci-space-topic-list'));
    if (topicsSection) {
      const group = make('div', 'sp-camp-section');
      group.append(makeCampSectionHeading(topicsSection));
      const list = topicsSection.querySelector('.sci-space-topic-list');
      const topics = make('div', 'sp-camp-topics');
      [...list.children].forEach(topic => {
        const text = topic.textContent.trim();
        if (text) topics.append(make('span', 'sp-camp-topic', text));
      });
      group.append(topics);
      await paginator.appendGroup(group, false);
    }

    const programSection = sections.find(section => section.querySelector('.sci-camp-activity-program'));
    if (programSection) {
      const heading = makeCampSectionHeading(programSection);
      const days = [...programSection.querySelectorAll('.sci-camp-activity-day')];
      const rows = dayRows(days);
      if (rows.length) {
        const sectionLabel = makeCampSectionHeading(programSection).textContent.trim();
        rows.slice(1).forEach(row => { row.dataset.sectionTitle = sectionLabel; });
        const first = make('div', 'sp-camp-section');
        first.append(heading, rows[0]);
        await paginator.appendGroup(first, false);
        for (const row of rows.slice(1)) await paginator.appendGroup(row, false);
      } else {
        const group = make('div', 'sp-camp-section');
        group.append(heading);
        await paginator.appendGroup(group, false);
      }
    }

    const stationSection = sections.find(section => section.querySelector('.sci-space-stations'));
    if (stationSection) {
      const stationGrid = stationSection.querySelector('.sci-space-stations');
      const cards = [...stationGrid.querySelectorAll('.sci-space-teaser')];
      const expectedCards = { 'camp-techno-kef': 13, 'camp-space': 6 }[entry.id];
      if (expectedCards && cards.length !== expectedCards) {
        throw new Error('נתוני הקייטנה כוללים ' + cards.length + ' סדנאות במקום ' + expectedCards + '. לא ניתן להפיק מסמך חלקי.');
      }
      const rows = campCardRows(cards, summer ? 5 : 3, !summer);
      if (rows.length) {
        const first = make('div', 'sp-camp-section');
        first.append(makeCampSectionHeading(stationSection));
        const intro = stationSection.querySelector('.sci-techno-workshop-intro');
        if (intro) {
          const introClone = cleanClone(intro);
          if (introClone) {
            introClone.className = 'sp-camp-note';
            first.append(introClone);
          }
        }
        first.append(rows[0]);
        await paginator.appendGroup(first, false);
        for (const row of rows.slice(1)) {
          row.dataset.sectionTitle = makeCampSectionHeading(stationSection).textContent.trim();
          await paginator.appendGroup(row, false);
        }
      }
    }

    const closingSource = source.querySelector('.sci-space-closing');
    if (closingSource) {
      const closing = cleanClone(closingSource);
      if (closing) {
        closing.className = 'sp-camp-closing';
        await paginator.appendGroup(closing);
      }
    }
    return paginator.current;
  }

  function buildTrackCover(documentNode, model, track) {
    const page = buildPage(documentNode, model, track.title || model.title, 'sp-page--track-cover');
    const body = page.body;
    const intro = make('div', 'sp-track-intro');
    const copy = make('div', '');
    copy.append(make('p', 'sp-cover-kicker', 'מסלול מדע וטכנולוגיה'));
    copy.append(make('h1', '', track.title || ''));
    if (track.subtitle) copy.append(make('p', '', track.subtitle));
    intro.append(copy);

    body.append(intro);
    return page;
  }

  function buildCover(documentNode, model) {
    const page = buildPage(documentNode, model, model.title || 'קטלוג מדע וטכנולוגיה', 'sp-page--cover');
    page.body.classList.add('sp-cover-body');
    page.body.append(make('p', 'sp-cover-kicker', 'תעשיידע · קטלוג תוכניות'));
    page.body.append(make('h1', 'sp-cover-title', model.title || 'קטלוג מדע וטכנולוגיה'));
    const existingIntro = document.querySelector('#sciMainWrap .sci-hero .subtitle');
    const introText = model.intro || model.subtitle || model.openingLine ||
      (existingIntro && existingIntro.textContent.trim()) || '';
    if (introText) page.body.append(make('p', 'sp-cover-intro', introText));
    const tracks = Array.isArray(model.tracks) ? model.tracks : [];
    if (tracks.length) {
      const grid = make('div', 'sp-track-grid');
      tracks.forEach(track => {
        const card = make('article', 'sp-track-card');

        const copy = make('div', 'sp-track-card-copy');
        copy.append(make('h2', '', track.title || ''));
        if (track.subtitle) copy.append(make('p', '', track.subtitle));
        card.append(copy);
        grid.append(card);
      });
      page.body.append(grid);
    }
  }

  function trackFor(entry, tracks) {
    return tracks.find(track => String(track.id) === String(entry.trackId)) || null;
  }

  function itemErrorPage(root, message) {
    const page = make('section', 'sp-print-error-page');
    page.dir = 'rtl';
    page.lang = 'he';
    page.append(make('h1', '', 'לא ניתן להכין את מסמך ההדפסה'));
    page.append(make('p', '', message));
    root.classList.add('sp-print-ready');
    root.replaceChildren(page);
    return page;
  }

  function countPages(documentNode) { return documentNode.querySelectorAll('.sp-page').length; }

  async function waitForImages(container) {
    const images = [];
    if (container && container.tagName === 'IMG') images.push(container);
    images.push(...container.querySelectorAll('img'));
    await Promise.all(images.map(async image => {
      const src = image.getAttribute('data-src') ||
        image.getAttribute('data-lazy-src') ||
        image.currentSrc ||
        image.getAttribute('src') ||
        '';
      if (!src) {
        throw new Error('חסרה כתובת לתמונה ' + (image.alt ? '״' + image.alt + '״' : 'במסמך') + '.');
      }
      image.loading = 'eager';
      if (!image.complete) {
        await new Promise((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            clean();
            reject(new Error('תם הזמן לטעינת התמונה ' + (image.alt ? '״' + image.alt + '״' : 'בקטלוג') + '.'));
          }, 20000);
          const onLoad = () => {
            clean();
            resolve();
          };
          const onError = () => {
            clean();
            reject(new Error('לא ניתן לטעון את התמונה ' + (image.alt ? '״' + image.alt + '״' : 'בקטלוג') + '. בדקו את קובץ המקור ונסו שוב.'));
          };
          function clean() {
            window.clearTimeout(timeout);
            image.removeEventListener('load', onLoad);
            image.removeEventListener('error', onError);
          }
          image.addEventListener('load', onLoad, { once: true });
          image.addEventListener('error', onError, { once: true });
        });
      }
      if (typeof image.decode === 'function') {
        try {
          await image.decode();
        } catch (error) {
          throw new Error('לא ניתן לפענח את התמונה ' + (image.alt ? '״' + image.alt + '״' : 'בקטלוג') + '.');
        }
      }
      if (!image.naturalWidth || !image.naturalHeight) {
        throw new Error('התמונה ' + (image.alt ? '״' + image.alt + '״' : 'בקטלוג') + ' לא נטענה כראוי.');
      }
      // Match the mask to the actual photo rectangle, not object-fit letterboxing.
      const frame=image.closest('.sp-course-hero .sci-detail-media');
      if(frame&&frame.clientWidth&&frame.clientHeight){
        const scale=Math.min(frame.clientWidth/image.naturalWidth,frame.clientHeight/image.naturalHeight);
        image.style.width=(image.naturalWidth*scale)+'px';
        image.style.height=(image.naturalHeight*scale)+'px';
        image.style.flex='none';
      }
    }));
  }

  async function waitForFontsAndLayout() {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  function createAssetPreloader(model, scope, stage) {
    const preloader = make('div', 'sp-image-preload');
    preloader.setAttribute('aria-hidden', 'true');
    const sources = new Set();
    const addSource = value => {
      const src = resolveSourceImage(value);
      if (src) sources.add(src);
    };
    addSource(model.logo || '/pictures/logo.png');

    const entries = model.entries.filter(entry => {
      if (!entry || entry.kind === 'cover') return false;
      if (scope.scope === 'track') return String(entry.trackId) === String(scope.trackId);
      if (scope.scope === 'item') return String(entry.id) === String(scope.itemId);
      return true;
    });

    entries.forEach(entry => {
      if (!entry.node || !entry.node.querySelectorAll) return;
      const images = [];
      if (entry.node.tagName === 'IMG') images.push(entry.node);
      images.push(...entry.node.querySelectorAll('img'));
      images.forEach(addSource);
    });
    const contact = model.contact && typeof model.contact === 'object' ? model.contact : {};
    addSource(contact.qr || contact.qrImage || model.qrImage || '');

    sources.forEach(src => {
      const image = make('img', '');
      image.src = src;
      image.alt = '';
      image.loading = 'eager';
      image.decoding = 'sync';
      preloader.append(image);
    });
    stage.append(preloader);
    return preloader;
  }

  async function buildRenderedDocument(model, scope, stage) {
    if (!model || !Array.isArray(model.tracks) || !Array.isArray(model.entries)) {
      throw new Error('מקור נתוני הקטלוג לא החזיר מסלולים ותוכניות בפורמט הנדרש.');
    }
    const documentNode = newDocument(model, scope);
    stage.append(documentNode);
    const tracks = model.tracks;
    const allEntries = model.entries.filter(entry => entry && entry.kind !== 'cover');
    let entries = allEntries;
    if (scope.scope === 'track') {
      entries = allEntries.filter(entry => String(entry.trackId) === String(scope.trackId));
    } else if (scope.scope === 'item') {
      entries = allEntries.filter(entry => String(entry.id) === String(scope.itemId));
      if (!entries.length) {
        throw new Error('התוכנית שנבחרה אינה זמינה במקור הנתונים להדפסה.');
      }
    }
    const order = new Map(tracks.map((track, index) => [String(track.id), index]));
    if(scope.scope==='multiple') entries=scope.itemIds.map(id=>allEntries.find(e=>String(e.id)===id)).filter(Boolean);
    if(scope.scope!=='multiple') entries = entries.map((entry, index) => ({ entry, index }))
      .sort((a, b) =>
        (order.get(String(a.entry.trackId)) ?? 999) - (order.get(String(b.entry.trackId)) ?? 999) ||
        a.index - b.index
      )
      .map(record => record.entry);

    if (scope.scope === 'full') buildCover(documentNode, model);
    let workshopCover = null;
    if (scope.scope === 'track') {
      const track = tracks.find(item => String(item.id) === String(scope.trackId));
      if (!track) throw new Error('המסלול שנבחר אינו זמין במקור הנתונים להדפסה.');
      // The running header already identifies the track. Avoid an extra cover
      // sheet for programs; the consolidated workshop grid may use its intro.
      if (String(track.id) === 'workshops') workshopCover = buildTrackCover(documentNode, model, track);
    }
    for (const entry of entries) {
      if (!entry.node || entry.node.nodeType !== 1) {
        throw new Error('חסר תוכן מקור לתוכנית ' + (entry.title || entry.id || '') + '.');
      }
      const track = trackFor(entry, tracks);
      const runningTitle = entry.trackTitle || (track && track.title) || model.title;
      const kind = String(entry.kind || '').toLowerCase();
      // Start every program, peak day and camp on a fresh measured A4 page.
      // The paginator may still use any remaining space within that same entry.
      if (kind === 'camp') {
        await buildCampEntry(documentNode, model, entry, runningTitle, null);
      } else if (kind === 'workshops') {
        await buildWorkshopEntry(documentNode, model, entry, runningTitle, workshopCover, runningTitle);
        workshopCover = null;
      } else {
        await startEntryFlow(documentNode, model, entry, runningTitle,
          kind === 'peak' ? 'peak' : 'program', null);
      }
    }
    if (!documentNode.querySelector('.sp-page')) {
      throw new Error('לא נמצאו עמודים להדפסה בהיקף שנבחר.');
    }
    return documentNode;
  }

  function contextIsCurrent(prepared) {
    if (!prepared) return false;
    return contextKey(safeContext()) === prepared.contextKey;
  }

  async function runPreparation(sequence, startContext, scope) {
    let stage = null;
    try {
      if (typeof config.provider !== 'function') {
        throw new Error('מקור נתוני ההדפסה עדיין לא הוגדר.');
      }
      stage = make('div', 'sp-print-stage');
      stage.setAttribute('aria-hidden', 'true');
      document.body.append(stage);
      const model = await config.provider({ ...scope });
      if (sequence !== buildSequence) throw new Error('הכנת המסמך הופסקה בעקבות בקשת הדפסה חדשה.');
      if (!model || !Array.isArray(model.tracks) || !Array.isArray(model.entries)) {
        throw new Error('מקור נתוני הקטלוג לא החזיר מסלולים ותוכניות בפורמט הנדרש.');
      }
      if (scope.scope !== 'full' && contextKey(safeContext()) !== contextKey(startContext)) {
        throw new Error('המסלול השתנה בזמן הכנת ההדפסה. הפעילו שוב את ההדפסה מהמסך הנוכחי.');
      }
      await waitForFontsAndLayout();
      const preloader = createAssetPreloader(model, scope, stage);
      await waitForImages(preloader);
      preloader.remove();
      const documentNode = await buildRenderedDocument(model, scope, stage);
      await waitForFontsAndLayout();
      await waitForImages(documentNode);
      await waitForFontsAndLayout();
      documentNode.querySelectorAll('.sp-course-hero').forEach(fitCourseTitle);

      if (sequence !== buildSequence) throw new Error('הכנת המסמך הופסקה בעקבות בקשת הדפסה חדשה.');
      if (scope.scope !== 'full' && contextKey(safeContext()) !== contextKey(startContext)) {
        throw new Error('המסלול השתנה בזמן הכנת ההדפסה. הפעילו שוב את ההדפסה מהמסך הנוכחי.');
      }
      for (const body of documentNode.querySelectorAll('.sp-page-body')) {
        if (!bodyFits(body)) {
          throw new Error('אחד מעמודי הקטלוג חורג משטח ההדפסה. לא הוסתר תוכן; יש להתאים את החלוקה ולנסות שוב.');
        }
      }
      const total = countPages(documentNode);
      if (!total) throw new Error('מסמך ההדפסה נוצר ללא עמודים.');

      config.root.classList.add('sp-print-ready');
      config.root.classList.remove('sp-print-stage');
      config.root.replaceChildren(documentNode);
      stage.remove();
      stage = null;

      lastPrepared = {
        document: documentNode,
        scope: { ...scope },
        contextKey: contextKey(startContext),
        pages: total
      };
      status = { ready: true, pages: total, scope: scope.scope, error: null };
      return documentNode;
    } catch (error) {
      if (stage) stage.remove();
      if (sequence === buildSequence) {
        const message = error && error.message ? error.message : 'אירעה שגיאה לא צפויה בעת הכנת הקטלוג.';
        status = { ready: false, pages: 0, scope: scope.scope, error: message };
        if (config.root) itemErrorPage(config.root, message);
        throw error instanceof Error ? error : new Error(message);
      }
      throw error;
    }
  }

  function prepare(options) {
    window.clearTimeout(scheduledBuild);
    scheduledBuild = 0;
    if (!config.root || typeof config.provider !== 'function') {
      const error = new Error('מנגנון ההדפסה עדיין לא הוגדר בעמוד.');
      status = { ready: false, pages: 0, scope: null, error: error.message };
      return Promise.reject(error);
    }
    const context = safeContext();
    const scope = normalizeScope(options, context);
    const key = scopeKey(scope) + '|' + contextKey(context);
    if (activeBuild && activeBuild.key === key) return activeBuild.promise;
    const sequence = ++buildSequence;
    lastPrepared = null;
    status = { ready: false, pages: 0, scope: scope.scope, error: null };
    const promise = runPreparation(sequence, context, scope)
      .finally(() => {
        if (activeBuild && activeBuild.sequence === sequence) activeBuild = null;
      });
    activeBuild = { key, sequence, promise };
    return promise;
  }

  function showChoiceError(message) {
    if (!dialog) return;
    const statusNode = dialog.querySelector('.sp-choice-status');
    if (statusNode) {
      statusNode.textContent = message || '';
      statusNode.setAttribute('role', message ? 'alert' : 'status');
      statusNode.setAttribute('aria-live', message ? 'assertive' : 'polite');
    }
  }

  function scopeFromDialog() {
    const selected = dialog.querySelector('input[name="sp-scope"]:checked');
    const scope = selected ? selected.value : 'full';
    const trackId = dialog.querySelector('[name="sp-track"]').value;
    const itemId = dialog.querySelector('[name="sp-item"]').value;
    if(scope==='multiple'){
      const selected=[...dialog.querySelectorAll('.sp-multi-row')].filter(row=>row.querySelector('input').checked);
      return {scope,itemIds:selected.map(row=>row.dataset.id),customSyllabuses:Object.fromEntries(selected.filter(row=>row.customSyllabus).map(row=>[row.dataset.id,row.customSyllabus]))};
    }
    return { scope, trackId: scope === 'track' ? trackId : '', itemId: scope === 'item' ? itemId : '', ...(scope==='item'&&draft?.id===itemId?{customSyllabus:{rows:draft.rows,price:draft.price}}:{}) };
  }

  function updateDialogControls() {
    if (!dialog) return;
    const value = dialog.querySelector('input[name="sp-scope"]:checked')?.value || 'full';
    const track = dialog.querySelector('[name="sp-track"]');
    const item = dialog.querySelector('[name="sp-item"]');
    if (track) track.disabled = value !== 'track';
    if (item) item.disabled = value !== 'item';
    const multi=dialog.querySelector('.sp-multi-courses');
    if(multi)multi.hidden=value!=='multiple';
    const login=dialog.querySelector('.sp-version-login');
    if(login)login.hidden=!['item','multiple'].includes(value)||!!window.SCIENCE_API?.hasAdminSession?.();
    refreshSyllabusEditor();
  }

  function populateMultiple(items){
    const panel=dialog.querySelector('.sp-multi-courses');
    panel.replaceChildren(make('strong','','בחרו קורסים וסדר הדפסה'));
    const list=make('div','sp-multi-list');
    const all=make('button','','בחר הכול');all.type='button';
    all.addEventListener('click',()=>list.querySelectorAll('input').forEach(i=>i.checked=true));
    const clear=make('button','','נקה בחירה');clear.type='button';
    clear.addEventListener('click',()=>list.querySelectorAll('input').forEach(i=>i.checked=false));
    panel.append(all,clear,list);
    items.filter(i=>i.syllabus?.length).forEach(item=>{
      const row=make('div','sp-multi-row');row.dataset.id=item.id;
      const check=make('input','');check.type='checkbox';
      const label=make('label','');label.append(check,document.createTextNode(item.title));
      const up=make('button','','↑');up.type='button';up.setAttribute('aria-label','העלה '+item.title);
      up.addEventListener('click',()=>{if(row.previousElementSibling)list.insertBefore(row,row.previousElementSibling);});
      const down=make('button','','↓');down.type='button';down.setAttribute('aria-label','הורד '+item.title);
      down.addEventListener('click',()=>{if(row.nextElementSibling)list.insertBefore(row.nextElementSibling,row);});
      row.append(label,up,down);
      if(window.SCIENCE_API?.hasAdminSession?.()){
        const select=make('select','');select.setAttribute('aria-label','גרסת סילבוס '+item.title);
        select.append(new Option('סילבוס מקורי',''));select.disabled=true;row.append(select);
        window.SCIENCE_API.syllabusVersions(item.id).then(versions=>{
          if(!row.isConnected)return;
          versions.forEach(v=>select.append(new Option(v.name,v.id)));select.disabled=false;
          select.addEventListener('change',()=>{const v=versions.find(v=>v.id===select.value);row.customSyllabus=v?{rows:v.rows,price:v.price??item.price}:null;});
        }).catch(()=>{if(row.isConnected)row.append(make('small','','טעינת גרסאות נכשלה'));});
      }
      list.append(row);
    });
  }

  function refreshSyllabusEditor() {
    const panel=dialog?.querySelector('.sp-syllabus-editor');
    if(!panel)return;
    const id=dialog.querySelector('[name="sp-item"]').value;
    const item=getContextLists(safeContext()).items.find(i=>i.id===id);
    const eligible=dialog.querySelector('input[name="sp-scope"]:checked')?.value==='item'&&item?.syllabus?.length;
    if(!eligible||draft?.id!==id)draft=null;
    panel.replaceChildren();
    panel.hidden=!eligible;
    if(!eligible)return;
    function btn(label,action,cls='') {
      const b=make('button',cls,label);b.type='button';b.addEventListener('click',action);return b;
    }
    if(window.SCIENCE_API?.hasAdminSession?.()){
      const select=make('select','');select.setAttribute('aria-label','בחירת גרסת סילבוס');
      select.append(new Option('סילבוס מקורי',''));
      const label=make('label','','גרסת סילבוס להדפסה');label.append(select);panel.append(label);
      const notice=make('small','','טוען גרסאות…');panel.append(notice);
      select.disabled=true;
      window.SCIENCE_API.syllabusVersions(id).then(versions=>{
        if(!select.isConnected)return;
        versions.forEach(v=>select.append(new Option(v.name,v.id)));
        select.value=draft?.versionId||'';
        select.disabled=false;
        notice.textContent=versions.length?'הגרסאות נשמרות בנפרד מתוכנית המקור.':'אין גרסאות שמורות לקורס זה.';
        select.addEventListener('change',()=>{
          const v=versions.find(v=>v.id===select.value);
          draft=v?{id,versionId:v.id,rows:v.rows.map(r=>({...r})),price:v.price??item.price}:null;
          refreshSyllabusEditor();
        });
      }).catch(()=>{if(notice.isConnected)notice.textContent='לא ניתן לטעון גרסאות. יש להתחבר כמנהל ולנסות שוב.';});
    }
    if(!draft){
      panel.append(btn('התאמת סילבוס להדפסה',()=>{
        draft={id,rows:item.syllabus.map(r=>({...r})),price:item.price};
        refreshSyllabusEditor();
      },'sp-edit-syllabus'));
      return;
    }
    const count=()=>draft.rows.reduce((n,r)=>n+r.span,0);
    const totals=make('p','sp-edit-totals',count()+' מפגשים · '+Math.round(count()*item.hoursPerMeeting*100)/100+' שעות אקדמאיות');
    panel.append(make('h3','','התאמת סילבוס ל-PDF בלבד'),make('p','','השינויים לא יישמרו בקטלוג המקורי. שורה הכוללת טווח מפגשים תישמר כיחידה אחת.'),totals);
    let number=1;
    const insert=index=>{
      if(count()>=100)return;
      draft.rows.splice(index,0,{title:'',description:'',span:1});
      refreshSyllabusEditor();
      panel.querySelectorAll('.sp-edit-row')[index]?.querySelector('input')?.focus();
    };
    panel.append(btn('+ הוספה בתחילת הסילבוס',()=>insert(0)));
    draft.rows.forEach((row,index)=>{
      const wrap=make('div','sp-edit-row');
      const label=row.span===1?String(number):number+'–'+(number+row.span-1);
      number+=row.span;
      wrap.append(make('strong','','מפגש '+label));
      const title=make('input','');title.value=row.title;title.placeholder='נושא המפגש';title.setAttribute('aria-label','נושא מפגש '+label);
      const desc=make('textarea','');desc.value=row.description;desc.rows=2;desc.placeholder='תוכן הפעילות';desc.setAttribute('aria-label','תוכן מפגש '+label);
      title.addEventListener('input',()=>{row.title=title.value;});
      desc.addEventListener('input',()=>{row.description=desc.value;});
      const actions=make('div','sp-edit-actions');
      actions.append(btn('+ הוספה אחרי',()=>insert(index+1)),btn('הסרה',()=>{
        if(draft.rows.length>1&&window.confirm('להסיר את מפגש '+label+' מה-PDF?')){draft.rows.splice(index,1);refreshSyllabusEditor();}
      }));
      actions.lastElementChild.disabled=draft.rows.length===1;
      wrap.append(title,desc,actions);panel.append(wrap);
    });
    const priceLabel=make('label','','מחיר ל-PDF (₪)');
    const price=make('input','');price.type='number';price.min='0';price.step='.01';price.value=draft.price??'';
    price.addEventListener('input',()=>{draft.price=price.value===''?null:Number(price.value);});
    priceLabel.append(price);
    panel.append(priceLabel,btn('שחזור סילבוס מקורי',()=>{draft=null;refreshSyllabusEditor();}));
  }

  function setBusy(busy) {
    if (!dialog) return;
    dialog.querySelectorAll('button').forEach(button => { button.disabled = busy; });
    dialog.querySelectorAll('.sp-syllabus-editor input,.sp-syllabus-editor textarea').forEach(input=>{input.disabled=busy;});
    if(!busy&&draft)refreshSyllabusEditor();
    const submit = dialog.querySelector('.sp-choice-submit');
    if (submit) submit.textContent = busy ? 'מכינים את הקטלוג…' : 'הדפסה / שמירה כ-PDF';
  }

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = make('dialog', 'sp-choice-dialog');
    dialog.dir = 'rtl';
    dialog.lang = 'he';
    dialog.setAttribute('aria-labelledby', 'sp-choice-heading');
    const form = make('form', 'sp-choice-form');
    form.noValidate = false;
    const head = make('header', 'sp-choice-head');
    const heading = make('h2', '', 'מה להפיק ל-PDF?');
    heading.id = 'sp-choice-heading';
    head.append(heading);
    head.append(make('p', '', 'בחרו את היקף הקטלוג. בחלון ההדפסה של הדפדפן בחרו ביעד ״שמירה כ-PDF״ לקבלת קובץ PDF עם טקסט חי.'));
    form.append(head);

    const options = make('fieldset', 'sp-choice-options');
    const legend = make('legend', '', 'היקף ההדפסה');
    options.append(legend);
    [
      ['full', 'הקטלוג המלא', 'כל המסלולים, התוכניות ושכבות הגיל.'],
      ['track', 'מסלול מסוים', 'כל התוכניות והגילים במסלול שתבחרו.'],
      ['item', 'תוכנית או קייטנה', 'פריט אחד, כולל הסילבוס המלא אם קיים.'],
      ['multiple','בחירת מספר קורסים','הפקת הקורסים שנבחרו בקובץ PDF אחד.']
    ].forEach(([value, title, description], index) => {
      const label = make('label', 'sp-choice-option');
      const radio = make('input', '');
      radio.type = 'radio';
      radio.name = 'sp-scope';
      radio.value = value;
      radio.required = index === 0;
      if (index === 0) radio.checked = true;
      const copy = make('span', '');
      copy.append(make('strong', '', title), make('small', '', description));
      label.append(radio, copy);
      options.append(label);
    });
    form.append(options);

    const trackWrap = make('div', 'sp-choice-select-wrap');
    const trackLabel = make('label', '', 'בחירת מסלול');
    trackLabel.htmlFor = 'sp-choice-track';
    const trackSelect = make('select', '');
    trackSelect.name = 'sp-track';
    trackSelect.id = 'sp-choice-track';
    trackWrap.append(trackLabel, trackSelect);
    form.append(trackWrap);

    const itemWrap = make('div', 'sp-choice-select-wrap');
    const itemLabel = make('label', '', 'בחירת תוכנית');
    itemLabel.htmlFor = 'sp-choice-item';
    const itemSelect = make('select', '');
    itemSelect.name = 'sp-item';
    itemSelect.id = 'sp-choice-item';
    itemWrap.append(itemLabel, itemSelect);
    form.append(itemWrap);
    const login=make('section','sp-version-login');login.hidden=true;
    login.append(make('strong','','גרסאות סילבוס שמורות (למשל 14 מפגשים)'),make('p','','התחברו עם חשבון מנהל הקטלוג כדי לבחור גרסה שמורה.'));
    const email=make('input','');email.type='email';email.placeholder='דוא״ל מנהל';email.setAttribute('aria-label','דוא״ל מנהל');email.autocomplete='username';
    const password=make('input','');password.type='password';password.placeholder='סיסמה';password.setAttribute('aria-label','סיסמת מנהל');password.autocomplete='current-password';
    const signIn=make('button','','התחברות לטעינת גרסאות');signIn.type='button';
    const message=make('small','');message.setAttribute('role','status');
    signIn.addEventListener('click',async()=>{
      if(!email.value||!password.value){message.textContent='יש להזין דוא״ל וסיסמה';return;}
      signIn.disabled=true;message.textContent='מתחברים…';
      try{
        await window.SCIENCE_API.signInForPrint(email.value,password.value);
        password.value='';message.textContent='';
        const rows=[...dialog.querySelectorAll('.sp-multi-row')].map(r=>({id:r.dataset.id,checked:r.querySelector('input').checked}));
        populateMultiple(getContextLists(safeContext()).items);
        const list=dialog.querySelector('.sp-multi-list');
        for(const saved of rows){const row=[...list.children].find(r=>r.dataset.id===saved.id);if(row){list.append(row);row.querySelector('input').checked=saved.checked;}}
        updateDialogControls();
      }catch(e){message.textContent=e.message||'ההתחברות נכשלה';password.value='';}
      finally{signIn.disabled=false;}
    });
    login.append(email,password,signIn,message);form.append(login);
    const multi=make('section','sp-multi-courses');multi.hidden=true;form.append(multi);
    const editor=make('section','sp-syllabus-editor');editor.hidden=true;form.append(editor);

    const statusLine = make('p', 'sp-choice-status');
    statusLine.setAttribute('role', 'status');
    statusLine.setAttribute('aria-live', 'polite');
    form.append(statusLine);
    const actions = make('div', 'sp-choice-actions');
    const cancel = make('button', '', 'ביטול');
    cancel.type = 'button';
    cancel.addEventListener('click', () => closeDialog());
    const submit = make('button', 'sp-choice-submit', 'הדפסה / שמירה כ-PDF');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(actions);
    dialog.append(form);
    document.body.append(dialog);

    dialog.addEventListener('change', event => {
      if (event.target.matches('input[name="sp-scope"],select[name="sp-item"]')) updateDialogControls();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      showChoiceError('');
      const selection = scopeFromDialog();
      if (selection.scope === 'track' && !selection.trackId) {
        showChoiceError('בחרו מסלול לפני ההפקה.');
        trackSelect.focus();
        return;
      }
      if (selection.scope === 'item' && !selection.itemId) {
        showChoiceError('בחרו תוכנית לפני ההפקה.');
        itemSelect.focus();
        return;
      }
      if(selection.scope==='multiple'&&!selection.itemIds.length){showChoiceError('בחרו לפחות קורס אחד.');return;}
      setBusy(true);
      const closeAfterPrepare = () => closeDialog();
      try {
        await print({ ...selection, _closeDialog: closeAfterPrepare });
      } catch (error) {
        showChoiceError(error.message || 'לא ניתן להכין את ה-PDF. נסו שוב.');
      } finally {
        setBusy(false);
      }
    });
    dialog.addEventListener('cancel', () => {
      showChoiceError('');
      setBusy(false);
    });
    return dialog;
  }

  function closeDialog() {
    if (!dialog) return;
    draft=null;
    const password=dialog.querySelector('.sp-version-login input[type=password]');if(password)password.value='';
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    setBusy(false);
  }

  function setDialogOptions(context) {
    const { tracks, items } = getContextLists(context);
    const trackSelect = dialog.querySelector('[name="sp-track"]');
    const itemSelect = dialog.querySelector('[name="sp-item"]');
    trackSelect.replaceChildren();
    itemSelect.replaceChildren();
    tracks.forEach(track => {
      const option = make('option', '', track.title || track.id || '');
      option.value = String(track.id || '');
      trackSelect.append(option);
    });
    items.forEach(item => {
      const option = make('option', '', (item.title || item.id || '') + (item.trackTitle ? ' · ' + item.trackTitle : ''));
      option.value = String(item.id || '');
      option.dataset.trackId = String(item.trackId || '');
      itemSelect.append(option);
    });

    populateMultiple(items);
    const preferred = defaultScope(context);
    let target = dialog.querySelector('input[name="sp-scope"][value="' + preferred.scope + '"]');
    if (!target) target = dialog.querySelector('input[name="sp-scope"][value="full"]');
    target.checked = true;
    if (preferred.trackId && [...trackSelect.options].some(option => option.value === String(preferred.trackId))) {
      trackSelect.value = String(preferred.trackId);
    }
    if (preferred.itemId && [...itemSelect.options].some(option => option.value === String(preferred.itemId))) {
      itemSelect.value = String(preferred.itemId);
    }
    updateDialogControls();
  }

  function choose() {
    if (!config.root || typeof config.provider !== 'function') {
      const error = new Error('מנגנון ההדפסה עדיין לא הוגדר בעמוד.');
      status = { ready: false, pages: 0, scope: null, error: error.message };
      return Promise.reject(error);
    }
    const current = ensureDialog();
    draft=null;
    setDialogOptions(safeContext());
    showChoiceError('');
    setBusy(false);
    if (typeof current.showModal === 'function' && !current.open) {
      current.showModal();
    } else {
      current.setAttribute('open', '');
      current.setAttribute('role', 'dialog');
      current.setAttribute('aria-modal', 'true');
    }
    current.querySelector('input[name="sp-scope"]:checked')?.focus();
    return Promise.resolve(current);
  }

  async function performPrint(options) {
    const settings = options && typeof options === 'object' ? options : {};
    const documentNode = await prepare(settings);
    if (!documentNode || !status.ready) {
      throw new Error(status.error || 'מסמך ההדפסה אינו מוכן.');
    }
    await waitForFontsAndLayout();
    await waitForImages(documentNode);
    restore();
    if (!status.ready) throw new Error(status.error || 'מסמך ההדפסה אינו מוכן.');
    if (typeof settings._closeDialog === 'function') settings._closeDialog();
    if (typeof window.print !== 'function') throw new Error('הדפסת דפדפן אינה זמינה בסביבה זו.');
    window.print();
    return documentNode;
  }

  function print(options) {
    if (activePrint) return activePrint;
    const pending = performPrint(options);
    activePrint = pending.finally(() => { activePrint = null; });
    return activePrint;
  }

  function restore() {
    if (!config.root) return null;
    if (activeBuild) {
      const message = 'המסמך עדיין בהכנה. המתינו לסיום הטעינה ולחצו שוב על הדפסה.';
      itemErrorPage(config.root, message);
      status = { ready: false, pages: 0, scope: status.scope, error: message };
      return config.root;
    }
    if (!lastPrepared) {
      const message = 'עדיין לא הוכן מסמך להדפסה. בחרו היקף והפעילו את ההפקה מחדש.';
      itemErrorPage(config.root, message);
      status = { ready: false, pages: 0, scope: null, error: message };
      return config.root;
    }
    if (!contextIsCurrent(lastPrepared)) {
      const message = 'המסלול השתנה מאז הכנת המסמך. יש להפיק PDF מחדש כדי למנוע הדפסת תוכן לא עדכני.';
      itemErrorPage(config.root, message);
      status = { ready: false, pages: 0, scope: lastPrepared.scope.scope, error: message };
      return config.root;
    }
    config.root.classList.add('sp-print-ready');
    config.root.classList.remove('sp-print-stage');
    if (config.root.firstElementChild !== lastPrepared.document) {
      config.root.replaceChildren(lastPrepared.document);
    }
    status = {
      ready: true,
      pages: lastPrepared.pages,
      scope: lastPrepared.scope.scope,
      error: null
    };
    return config.root;
  }

  function schedule(options) {
    if (!config.root || typeof config.provider !== 'function') return null;
    window.clearTimeout(scheduledBuild);
    if (lastPrepared && !contextIsCurrent(lastPrepared)) {
      lastPrepared = null;
      config.root.replaceChildren();
      config.root.classList.remove('sp-print-ready');
      status = { ready: false, pages: 0, scope: null, error: null };
    }
    // Do not download and paginate the entire catalog merely to show a track/home.
    // Ctrl/Cmd+P prepares on demand; idle preparation is limited to an open item.
    if (activePrint || (!options && !safeContext().itemId)) return null;
    scheduledBuild = window.setTimeout(() => {
      scheduledBuild = 0;
      prepare(options || {}).catch(() => {});
    }, 1000);
    return scheduledBuild;
  }

  function keyDefaultScope() {
    const context = safeContext();
    return defaultScope(context);
  }

  function onPrintShortcut(event) {
    const key = String(event.key || '').toLowerCase();
    if (!(key === 'p' && (event.ctrlKey || event.metaKey))) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (dialog && dialog.open) return;
    if (!config.root || typeof config.provider !== 'function') return;
    event.preventDefault();
    print(keyDefaultScope()).catch(() => {});
  }

  function configure(options) {
    const settings = options || {};
    config = {
      root: asRoot(settings.root) || config.root || document.getElementById('printRoot'),
      provider: typeof settings.provider === 'function' ? settings.provider : config.provider,
      getContext: typeof settings.getContext === 'function' ? settings.getContext : config.getContext
    };
    if (!config.root) throw new Error('לא נמצא רכיב #printRoot להדפסה.');
    config.root.classList.add('sp-print-root');
    if (!window.__sciencePrintListenersInstalled) {
      window.__sciencePrintListenersInstalled = true;
      window.addEventListener('beforeprint', restore);
      window.addEventListener('keydown', onPrintShortcut);
    }
    return API;
  }

  function getStatus() {
    return { ...status };
  }

  Object.assign(API, {
    configure,
    prepare,
    print,
    choose,
    restore,
    schedule,
    getStatus
  });

  window.SCIENCE_PRINT = API;
})();
