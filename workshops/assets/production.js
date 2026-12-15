(() => {
  'use strict';
  const { el, button, sortRows, AGES } = STEM_UI;
  const { tracks, isExcluded, isPublishedActivity } = SCIENCE_SELECTION;
  const api = STEM_API;
  const site = 'https://taasiyeda.work';
  // Customer links always land on these static entry points. WhatsApp previews
  // come from the Open Graph tags in those HTML files (see workshops/assets/share-meta.mjs).
  const catalogs = {
    science: { title: 'מדע וטכנולוגיה', full: '/stem/', short: '/c/s/' },
    stem: { title: 'סדנאות STEM', full: '/workshops/go/stem/', short: '/c/' },
    space: { title: 'סדנאות SPACE', full: '/space/', short: '/c/space/' }
  };
  const action = (text, run, primary = false) => button(text, run, primary ? 'btn btn-primary' : 'btn');
  function field(label, input) {
    input.setAttribute('aria-label', label);
    return el('label', { class: 'form-label' }, label, input);
  }
  const option = (value, label) => el('option', { value }, label);
  const external = (label, url) => el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, label);

  // Clipboard permission can be blocked or left pending in the cross-origin dashboard.
  // Keep the visible field selectable and never leave the user waiting indefinitely.
  function selectLink(input) {
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, input.value.length);
  }

  async function copyLink(input) {
    const value = input.value;
    if (!value || !input.isConnected) return false;
    selectLink(input);
    try {
      if (document.execCommand('copy')) return true;
    } catch {}
    if (!navigator.clipboard || !window.isSecureContext) return false;
    let timer;
    try {
      return await Promise.race([
        navigator.clipboard.writeText(value).then(() => true, () => false),
        new Promise(resolve => { timer = setTimeout(() => resolve(false), 1200); })
      ]);
    } catch { return false; }
    finally { clearTimeout(timer); }
  }

  async function shareLink(catalog, ids, age, profile) {
    const paths = catalogs[catalog];
    if (!ids && (!profile || ['yael', 'esraa'].includes(profile.route))) {
      return site + paths.full + (profile ? profile.route + '/' : '');
    }
    const code = await api.createShortShare({ catalog, ids, age, marketing: profile?.token });
    if (!/^[a-f0-9]{16}$/.test(code)) throw Error('Invalid share code');
    return site + paths.short + '?s=' + code;
  }

  function workshopRows(data, catalog) {
    return sortRows(data.workshops.filter(w => w.catalogs.includes(catalog) && w.variants.length))
      .map(w => ({ id: w.id, title: w.title, track: 'workshops', ages: w.variants.map(v => v.age_group), workshop: w }));
  }

  function scienceRows(data, workshops) {
    const parents = new Map(data.items.filter(i => i.status === 'published' && !isExcluded(i)).map(i => [i.id, i]));
    const activities = sortRows(data.items.filter(isPublishedActivity)
      .filter(i => i.item_type !== 'peak_day' || parents.get(i.parent_id)?.meta?.peak_group));
    return activities.map(i => ({
      id: i.id, title: i.display_title, track: i.track_id,
      ages: [i.age_label || i.program?.target_grades || parents.get(i.parent_id)?.age_label ||
        i.meta?.audience?.match(/^[^,]+/)?.[0].replace(/^כיתות /, '')].filter(Boolean)
    })).concat(workshops);
  }

  function filterGroup(title, options, values, onChange) {
    return el('fieldset', { class: 'production-filters' }, el('legend', {}, title),
      ...options.map(([value, label]) => {
        const check = el('input', { type: 'checkbox', checked: values.has(value) });
        check.onchange = () => {
          check.checked ? values.add(value) : values.delete(value);
          onChange();
        };
        return el('label', {}, check, label);
      }));
  }

  function mount(panel, { flash, printCatalog }) {
    const catalog = el('select', {}, ...Object.entries(catalogs).map(([id, config]) => option(id, config.title)));
    const mode = el('select', {}, option('full', 'קטלוג מלא'), option('custom', 'תכולה מותאמת'));
    const contact = el('select', {}, option('', 'ללא שיווק'));
    const selection = el('div', { class: 'production-selection' });
    const count = el('p', { class: 'production-count', role: 'status' });
    const result = el('div', { class: 'production-result', 'aria-live': 'polite' });
    const output = el('input', { readOnly: true, dir: 'ltr', 'aria-label': 'קישור ללקוח' });
    const actions = el('div', { class: 'admin-toolbar production-actions' });
    const status = el('p', { class: 'feedback production-status', role: 'status' }, 'טוען נתוני קטלוג…');
    const manage = el('details', { class: 'production-profiles', hidden: true }, el('summary', {}, 'ניהול פרופילי שיווק'));
    const search = el('input', { class: 'admin-search', type: 'search', placeholder: 'חיפוש פעילות', 'aria-label': 'חיפוש פעילות' });
    const filters = el('div', { class: 'production-filter-row' });
    const list = el('div', { class: 'production-list', role: 'group', 'aria-label': 'פעילויות לבחירה' });
    const tracksPicked = new Set();
    const agesPicked = new Set();
    const picked = new Set();
    let workshopData;
    let all = [];
    let profiles = [];
    let revision = 0;
    let dataRevision = 0;
    let loading = true;
    let printing = false;
    let creating = false;

    const create = action('יצירת קישור', createLink, true);
    const print = action('הפקת PDF', producePdf);
    const copyStatus = el('p', { class: 'production-copy-status', role: 'status', 'aria-live': 'polite' });
    const copy = action('העתקת קישור', async () => {
      const current = revision;
      const value = output.value;
      if (!value) return;
      copyStatus.textContent = 'מעתיק קישור…';
      const copied = await copyLink(output);
      if (current !== revision || !output.isConnected || output.value !== value) return;
      if (!copied) selectLink(output);
      copyStatus.textContent = copied ? 'הקישור הועתק' : 'הקישור מסומן להעתקה - לחצו Ctrl+C או העתקה בתפריט.';
      copyStatus.classList.toggle('manual', !copied);
    });

    panel.append(el('h1', {}, 'הפקה ושיווק'),
      el('div', { class: 'production-fields' },
        field('קטלוג', catalog), field('תכולת הקטלוג', mode), field('איש קשר שיווקי', contact)),
      status, selection, count, actions, result, manage);
    selection.append(filters, el('div', { class: 'admin-toolbar' }, search,
      action('בחירת הכל', () => { visible().forEach(item => picked.add(item.id)); refreshSelection(); }),
      action('ניקוי בחירה', () => { picked.clear(); refreshSelection(); })), list);

    function eligible() {
      return all.filter(i => (!tracksPicked.size || tracksPicked.has(i.track)) &&
        (!agesPicked.size || i.ages.some(age => agesPicked.has(age))));
    }

    function chosen() {
      return mode.value === 'full' ? all : eligible().filter(i => picked.has(i.id));
    }

    function profile() {
      return profiles.find(p => p.token === contact.value);
    }

    function selectedAge() {
      if (mode.value === 'full') return '';
      const ages = AGES.filter(a => agesPicked.has(a));
      return ages.length === 1 ? ages[0] : '';
    }

    function updateActions() {
      create.disabled = loading || !chosen().length || creating || printing;
      print.disabled = create.disabled;
      const ready = !!output.value;
      const nodes = [create];
      copy.disabled = !ready;
      const share = ready ? external('שליחה בוואטסאפ', 'https://wa.me/?text=' + encodeURIComponent(output.value)) :
        el('button', { class: 'btn', type: 'button', disabled: true }, 'שליחה בוואטסאפ');
      const preview = ready ? external('תצוגה מקדימה', output.value) :
        el('button', { class: 'btn', type: 'button', disabled: true }, 'תצוגה מקדימה');
      nodes.push(copy, share, preview);
      actions.replaceChildren(...nodes, print);
    }

    function invalidate() {
      revision++;
      creating = false;
      output.value = '';
      copyStatus.textContent = '';
      copyStatus.classList.remove('manual');
      result.replaceChildren();
      flash('');
      updateActions();
    }

    function visible() {
      const query = search.value.trim().toLocaleLowerCase('he');
      return eligible().filter(item => !query || item.title.toLocaleLowerCase('he').includes(query));
    }

    function drawList() {
      const rows = visible();
      list.replaceChildren(...rows.map(item => {
        const check = el('input', { type: 'checkbox', checked: picked.has(item.id) });
        check.onchange = () => {
          check.checked ? picked.add(item.id) : picked.delete(item.id);
          refreshSelection(false);
        };
        return el('label', {}, check, el('span', {}, item.title),
          el('small', {}, item.ages.join(' · ')));
      }));
      if (!rows.length) list.append(el('p', {}, 'אין פעילויות בסינון זה.'));
    }

    function refreshSelection(redraw = true) {
      selection.hidden = loading || mode.value === 'full';
      count.textContent = loading ? '' : 'פעילויות שנבחרו: ' + chosen().length;
      if (redraw) drawList();
      invalidate();
    }

    function updateFilters() {
      const ageOptions = [...new Set(all.flatMap(i => i.ages))].sort((a, b) => a.localeCompare(b, 'he'));
      const filterChanged = () => {
        picked.clear();
        eligible().forEach(item => picked.add(item.id));
        refreshSelection();
      };
      filters.replaceChildren(
        catalog.value === 'science' ? filterGroup('מסלולים', Object.entries(tracks), tracksPicked, filterChanged) : null,
        filterGroup('שכבות גיל', ageOptions.map(a => [a, a]), agesPicked, filterChanged));
    }

    async function loadCatalog() {
      const current = ++dataRevision;
      const type = catalog.value;
      loading = true;
      all = [];
      tracksPicked.clear();
      agesPicked.clear();
      picked.clear();
      search.value = '';
      status.textContent = 'טוען פעילויות מאושרות…';
      refreshSelection();
      try {
        workshopData ||= api.publicData().catch(error => {
          workshopData = null;
          throw error;
        });
        const workshops = await workshopData;
        const rows = workshopRows(workshops, type === 'science' ? 'stem' : type);
        const loaded = type === 'science' ? scienceRows(await api.sciencePublic(), rows) : rows;
        if (current !== dataRevision || !status.isConnected) return;
        all = loaded;
        loading = false;
        status.textContent = all.length ? '' : 'אין פעילויות זמינות לפרסום.';
        updateFilters();
        refreshSelection();
      } catch {
        if (current === dataRevision && status.isConnected) {
          status.replaceChildren('טעינת הקטלוג נכשלה. ', action('טעינה מחדש', loadCatalog));
        }
      }
    }

    function makeSelection() {
      const items = chosen();
      return { items, ids: mode.value === 'full' ? null : items.map(i => i.id).sort(), age: selectedAge(), profile: profile() };
    }

    async function createLink() {
      const current = ++revision;
      const { ids, age, profile: p } = makeSelection();
      output.value = '';
      creating = true;
      updateActions();
      result.textContent = 'מפיק קישור…';
      try {
        const url = await shareLink(catalog.value, ids, age, p);
        if (current !== revision || !result.isConnected) return;
        output.value = url;
        copyStatus.textContent = '';
        copyStatus.classList.remove('manual');
        result.replaceChildren(field('קישור ללקוח', output), copyStatus);
      } catch {
        if (current !== revision || !result.isConnected) return;
        result.textContent = 'לא ניתן להפיק קישור. נסו שוב.';
      } finally {
        if (current === revision && result.isConnected) {
          creating = false;
          updateActions();
        }
      }
    }

    async function producePdf() {
      const current = revision;
      const type = catalog.value;
      const { items, ids, age, profile: p } = makeSelection();
      const isCurrent = () => current === revision && result.isConnected;
      printing = true;
      updateActions();
      let tab;
      try {
        if (type === 'science') {
          tab = window.open('about:blank', '_blank');
          if (!tab) { flash('אפשרו פתיחת חלון להפקת PDF', true); return; }
          const link = new URL(output.value || await shareLink(type, ids, age, p));
          if (!isCurrent()) { tab.close(); return; }
          if(link.origin!==location.origin)throw Error('כתובת הדפסה לא תקינה');
          // Bypass public short-link redirect and stale branded entrypoint assets for internal PDF.
          const direct=new URL('/stem/',location.origin);
          if(link.searchParams.has('s'))direct.searchParams.set('s',link.searchParams.get('s'));
          else if(p?.token)direct.searchParams.set('marketing',p.token);
          link.href=direct.href;
          link.searchParams.delete('print');
          link.searchParams.delete('printScope');
          link.searchParams.set('printEdit','1');
          const nonce=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
          link.searchParams.set('printBridge',nonce);
          const target=tab;
          const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',receive);};
          async function receive(event){
            if(event.origin!==location.origin||event.source!==target||event.data?.type!=='stem:print-session-request'||event.data?.nonce!==nonce)return;
            cleanup();
            let token=null;
            try{token=await api.printAdminToken();}catch{}
            target.postMessage({type:'stem:print-session',nonce,access_token:token},location.origin);
          }
          const timer=setTimeout(cleanup,60000);
          window.addEventListener('message',receive);
          tab.location.replace(link.href);
        } else {
          await printCatalog(items.map(i => i.workshop), age, type, p?.token, isCurrent);
        }
      } catch {
        tab?.close();
        if (isCurrent()) flash('הכנת הקטלוג להדפסה נכשלה', true);
      } finally {
        printing = false;
        if (result.isConnected) updateActions();
      }
    }

    async function reloadProfiles() {
      const previous = contact.value;
      const data = await api.marketingAdmin();
      if (!contact.isConnected) return;
      profiles = data?.profiles || [];
      contact.replaceChildren(option('', 'ללא שיווק'),
        ...profiles.filter(p => p.active !== false).map(p => option(p.token, p.name)));
      if (profiles.some(p => p.token === previous && p.active !== false)) contact.value = previous;
      invalidate();
      manage.hidden = !data?.can_manage;
      if (data?.can_manage) drawProfiles(manage, profiles, reloadProfiles, flash);
    }

    catalog.onchange = loadCatalog;
    mode.onchange = () => refreshSelection();
    contact.onchange = invalidate;
    search.oninput = drawList;
    loadCatalog();
    const profileStatus = el('p', { class: 'feedback production-status', role: 'status' });
    contact.closest('label').append(profileStatus);
    const loadProfiles = () => {
      contact.disabled = true;
      profileStatus.replaceChildren();
      reloadProfiles().catch(() => {
        profileStatus.replaceChildren('טעינת אנשי קשר נכשלה. ', action('ניסיון נוסף', loadProfiles));
      }).finally(() => { contact.disabled = false; });
    };
    loadProfiles();
  }

  function drawProfiles(details, profiles, reload, flash) {
    const summary = details.querySelector('summary');
    details.replaceChildren(summary, action('הוספת איש קשר', () => editProfile(null, reload, flash)));
    const list = el('ul', { class: 'production-profile-list' });
    for (const p of profiles.filter(p => p.id)) {
      const links = el('div', { class: 'admin-toolbar' });
      const manualLink = el('input', { readOnly: true, dir: 'ltr', hidden: true, 'aria-label': 'קישור אישי' });
      if (p.active) for (const [id, config] of Object.entries(catalogs)) {
        const copy = action('העתקת קישור · ' + config.title, async () => {
          copy.disabled = true;
          try {
            const url = await shareLink(id, null, '', p);
            if (!links.isConnected) return;
            manualLink.value = url;
            manualLink.hidden = false;
            const copied = await copyLink(manualLink);
            if (!links.isConnected) return;
            manualLink.hidden = copied;
            if (!copied) selectLink(manualLink);
            flash(copied ? 'הקישור הועתק' : 'הקישור מסומן להעתקה - לחצו Ctrl+C או העתקה בתפריט.');
          } catch { flash('לא ניתן להפיק קישור לאיש הקשר', true); }
          finally { copy.disabled = false; }
        });
        links.append(copy);
      }
      list.append(el('li', {}, el('div', { class: 'production-profile-heading' },
        el('strong', {}, p.name), el('span', {}, p.active ? 'פעיל' : 'מושבת'),
        action('עריכה', () => editProfile(p, reload, flash))), links, manualLink));
    }
    details.append(list);
  }

  function editProfile(profile, reload, flash) {
    const modal = el('dialog', { class: 'dialog admin-editor', 'aria-labelledby': 'marketing-editor-title' });
    const input = (type, value, maxLength) => el('input', { type, value: value || '', maxLength, required: true });
    const name = input('text', profile?.name, 120);
    const phone = input('tel', profile?.phone, 40);
    phone.dir = 'ltr';
    const email = input('email', profile?.email, 254);
    email.dir = 'ltr';
    const active = el('input', { type: 'checkbox', checked: profile?.active ?? true });
    const status = el('p', { class: 'feedback', role: 'status' });
    const save = el('button', { class: 'btn btn-primary', type: 'submit' }, 'שמירה');
    const form = el('form', { class: 'production-profile-form' }, field('שם', name), field('טלפון', phone),
      field('דוא״ל', email), el('label', {}, active, 'פרופיל פעיל'), status,
      el('div', { class: 'admin-toolbar' }, save, action('ביטול', () => modal.close())));
    form.onsubmit = async event => {
      event.preventDefault();
      if (save.disabled) return;
      save.disabled = true;
      let saved = false;
      try {
        await api.saveMarketingProfile({ id: profile?.id, name: name.value, phone: phone.value, email: email.value, active: active.checked });
        saved = true;
        await reload();
        modal.close();
        flash('פרופיל השיווק נשמר');
      } catch {
        status.textContent = saved ? 'הפרופיל נשמר. פתחו את המסך מחדש לרענון הרשימה.' : 'לא ניתן לשמור. בדקו את השם, הטלפון והדוא״ל.';
      } finally {
        save.disabled = saved;
      }
    };
    modal.onclose = () => modal.remove();
    modal.append(el('h2', { id: 'marketing-editor-title' }, profile ? 'עריכת איש קשר' : 'הוספת איש קשר'), form);
    document.body.append(modal);
    modal.showModal();
  }

  window.STEM_PRODUCTION = { mount };
})();
