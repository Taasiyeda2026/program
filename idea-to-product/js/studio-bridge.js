/* studio-bridge.js — connects step 4 to the stand-alone app design studio (app-design-studio/) through the studio's own
   integration contract (window.postMessage, protocol "taasiyeda.app-design-studio" v1; see app-design-studio/docs/INTEGRATION.md).
   The studio's files are never changed. This file only:
     • checks at run time whether the studio is reachable (no broken link: otherwise the button stays disabled and explains why);
     • opens it in a dialog (iframe, same origin), hands over the product the learners already defined (init, idempotent per externalId);
     • when the learner returns, asks for the outputs and stores a compact copy under a NEW key (state.learn.studio):
       name, counts, screen names, link check and the overview image. Existing fields are never replaced.
   The studio keeps the full project in its own storage; opening it again with the same externalId reopens that project. */
(function () {
  'use strict';
  const L = window.L2P, S = L.s;
  const PROTO = 'taasiyeda.app-design-studio', URL_STUDIO = 'app-design-studio/index.html';
  const isImg = (v) => typeof v === 'string' && /^data:image\/(png|jpe?g|webp);base64,/.test(v) && v.length < 900000;

  L.register('studio', {
    blank: () => ({ eid: '', pid: '', at: 0, name: '', screens: 0, elements: 0, broken: 0, list: [], overview: '', onPoster: true }),
    clean: (r) => {
      r = r && typeof r === 'object' ? r : {};
      return {
        eid: /^[A-Za-z0-9_-]{1,60}$/.test(r.eid || '') ? r.eid : '', pid: L.str(r.pid, 80), at: L.int(r.at, 0, 4e12, 0), name: L.str(r.name, 80),
        screens: L.int(r.screens, 0, 99, 0), elements: L.int(r.elements, 0, 9999, 0), broken: L.int(r.broken, 0, 999, 0),
        list: L.list(r.list, 12, (x) => (x && typeof x === 'object' ? { id: L.str(x.id, 60), name: L.str(x.name, 60) } : null)),
        overview: isImg(r.overview) ? r.overview : '', onPoster: r.onPoster !== false,
      };
    },
  });
  const ST = () => L.learn().studio;

  /* ---------- is the studio there? ---------- */
  const B = (L.studio = { avail: null, frame: null, dlg: null, pending: {}, n: 0, acked: false, sentInit: false });
  B.check = () => {
    if (B.avail !== null || B.checking) return;
    B.checking = true;
    const done = (v) => { B.avail = v; B.checking = false; L.refresh('jr-studio', 'jr-composer'); };
    if (location.protocol === 'file:' || typeof fetch !== 'function') return done(false);
    fetch(URL_STUDIO, { cache: 'no-store' }).then((r) => { const good = r.ok && /html/.test(r.headers.get('content-type') || 'html'); r.text().then(() => done(good), () => done(good)); }).catch(() => done(false));
  };

  /* ---------- what is handed over ---------- */
  const product = () => {
    const st = ST(); if (!st.eid) { st.eid = 'itp-' + L.uid(); save(); }
    let logo = ''; try { if (state.logo && state.logo.enabled) logo = logoSVG(); } catch (e) { logo = ''; }
    const out = {
      externalId: st.eid, starter: true, lang: L.lang,
      product: {
        name: val('name'), slogan: val('slogan'), audience: val('audience'), goal: val('goal'), need: val('r_problem'),
        actions: (L.learn().spec.actions || []).map((a) => a.text).slice(0, 12), journey: state.journey.map((j) => j.title).filter(Boolean).slice(0, 20),
        palette: state.palette.slice(0, 5), lang: L.lang,
      },
    };
    if (logo) out.product.logoSvg = logo;   // an empty value would make the studio parse an empty SVG
    return out;
  };
  const handed = () => {
    const p = product().product;
    return [[S('שם המוצר', 'اسم المنتج'), !!p.name], [S('סלוגן', 'الشعار اللفظي'), !!p.slogan], [S('קהל היעד', 'الجمهور المستهدف'), !!p.audience], [S('מטרה', 'الهدف'), !!p.goal],
      [S('פעולות מרכזיות', 'الإجراءات الرئيسية'), p.actions.length > 0], [S('מסע המשתמש', 'رحلة المستخدم'), p.journey.length > 0], [S('צבעים', 'الألوان'), true], [S('לוגו', 'الشعار'), !!p.logoSvg]];
  };

  /* ---------- messages ---------- */
  const post = (type, payload) => new Promise((resolve, reject) => {
    if (!B.frame || !B.frame.contentWindow) return reject(new Error('closed'));
    const id = 'h' + (++B.n), t = setTimeout(() => { delete B.pending[id]; reject(new Error('timeout')); }, 9000);
    B.pending[id] = (m) => { clearTimeout(t); resolve(m); };
    B.frame.contentWindow.postMessage({ protocol: PROTO, version: 1, id, type, replyTo: null, payload }, location.origin);
  });
  const sendInit = () => {
    if (B.sentInit) return; B.sentInit = true;
    post('init', product()).then((m) => {
      if (m.type === 'ack') { B.acked = true; const st = ST(); if (m.payload && m.payload.projectId) { st.pid = L.str(m.payload.projectId, 80); save(); } }
      else { B.sentInit = false; L.say(S('הסטודיו לא קיבל את הנתונים. נסו לפתוח אותו שוב.', 'لم يستلم الاستوديو البيانات. جرّبوا فتحه مرة أخرى.')); }
    }).catch(() => { B.sentInit = false; });
  };
  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!m || m.protocol !== PROTO || !B.frame || e.source !== B.frame.contentWindow || e.origin !== location.origin) return;
    if (m.replyTo && B.pending[m.replyTo]) { const f = B.pending[m.replyTo]; delete B.pending[m.replyTo]; f(m); return; }
    if (m.type === 'ready') sendInit();
    else if (m.type === 'return') { absorb(m.payload).then(() => B.close(true)); }
  });

  /* keep a compact copy of what came back (the studio keeps the full project itself) */
  const shrink = (data) => new Promise((resolve) => {
    if (!isImg(data) && !(typeof data === 'string' && data.indexOf('data:image/') === 0)) return resolve('');
    const img = new Image();
    img.onload = () => {
      try {
        const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        let out = c.toDataURL('image/jpeg', 0.82); if (out.length > 800000) out = c.toDataURL('image/jpeg', 0.6); resolve(isImg(out) ? out : '');
      } catch (e) { resolve(''); }
    };
    img.onerror = () => resolve(''); img.src = data;
  });
  async function absorb(p) {
    if (!p || typeof p !== 'object') return;
    const st = ST(), sum = p.summary || {}, map = p.prototypeMap || {}, im = p.images || {};
    st.name = L.str(sum.name, 80); st.screens = L.int(sum.screens, 0, 99, st.screens); st.elements = L.int(sum.elements, 0, 9999, st.elements);
    st.broken = L.int(map.broken, 0, 999, 0);
    const names = (im.screens && im.screens.length ? im.screens : map.screens) || [];
    st.list = L.list(names, 12, (x) => (x && typeof x === 'object' ? { id: L.str(x.id, 60), name: L.str(x.name, 60) } : null));
    const ov = await shrink(im.overview); if (ov) st.overview = ov;
    st.at = Date.now(); save(); L.refresh('jr-studio', 'jr-tasks'); updateProgress();
    L.say(S('העיצוב מהסטודיו נשמר בעבודה שלכן.', 'تم حفظ التصميم من الاستوديو في عملكم.'));
  }

  /* ---------- the dialog ---------- */
  B.open = () => {
    if (!B.avail) return;
    B.close(false, true);
    const d = (B.dlg = document.createElement('dialog')); d.className = 'l-studio-dlg'; d.setAttribute('aria-label', S('סטודיו לעיצוב אפליקציה', 'استوديو تصميم التطبيق'));
    d.innerHTML = `<div class="l-sd-bar"><b>${ic('design')} ${S('סטודיו לעיצוב אפליקציה', 'استوديو تصميم التطبيق')}</b><span class="l-sd-msg" id="lSdMsg" role="status"></span>
      <button type="button" class="btn small primary" data-l="stu:back">${ic('arrow')} ${S('שמירה וחזרה לסביבת הלמידה', 'حفظ والعودة إلى بيئة التعلّم')}</button></div>
      <iframe class="l-sd-frame" title="${S('סטודיו לעיצוב אפליקציה', 'استوديو تصميم التطبيق')}" ></iframe>`;
    document.body.appendChild(d); B.frame = d.querySelector('iframe'); B.acked = false; B.sentInit = false;
    d.addEventListener('cancel', (e) => { e.preventDefault(); B.back(); });
    B.frame.addEventListener('load', () => { post('hello', {}).then((m) => { if (m.type === 'ready') sendInit(); }).catch(() => {}); });
    d.showModal();
    B.frame.src = URL_STUDIO;
  };
  B.back = async () => {
    const msg = document.getElementById('lSdMsg'); if (msg) msg.textContent = S('שומרות את העיצוב…', 'جارٍ حفظ التصميم…');
    if (B.acked) {
      try { const r = await post('get-outputs', { include: ['prototype-map', 'images'] }); if (r.type === 'result') await absorb(r.payload); }
      catch (e) { L.say(S('לא הצלחנו לשמור את העיצוב מהסטודיו. אפשר לפתוח אותו שוב ולנסות שוב.', 'تعذّر حفظ التصميم من الاستوديو. يمكنكم فتحه من جديد والمحاولة مرة أخرى.')); }
    }
    B.close(true);
  };
  B.close = (noSave, quiet) => {
    if (B.dlg) { try { B.dlg.close(); } catch (e) { /* already closed */ } B.dlg.remove(); }
    B.dlg = null; B.frame = null; B.pending = {}; B.acked = false; B.sentInit = false;
    if (!quiet) { L.refresh('jr-studio', 'jr-tasks'); }
  };

  /* ---------- the panel on step 4 ---------- */
  function panel() {
    B.check(); const st = ST(), has = st.at > 0;
    const list = handed().map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ic(ok ? 'check' : 'pencil')}<span>${l}</span></li>`).join('');
    let action;
    if (B.avail === null) action = `<button type="button" class="btn" disabled>${S('בודקות אם הסטודיו זמין…', 'جارٍ التحقق من توفّر الاستوديو…')}</button>`;
    else if (!B.avail) action = `<button type="button" class="btn" disabled>${ic('design')} ${S('פתיחת הסטודיו', 'فتح الاستوديو')}</button><p class="muted smalltext">${S('הסטודיו עדיין לא זמין בגרסה הזו. אפשר להמשיך להרכיב מסכים בכלי שמתחת.', 'الاستوديو غير متاح بعد في هذه النسخة. يمكنكم متابعة تركيب الشاشات بالأداة أدناه.')}</p>`;
    else action = `<button type="button" class="btn primary" data-l="stu:open">${ic('design')} ${has ? S('המשך עיצוב בסטודיו', 'متابعة التصميم في الاستوديو') : S('פתיחת הסטודיו', 'فتح الاستوديو')}</button>`;
    const result = has ? `<div class="l-stu-res"><h3 class="l-h3">${S('העיצוב שנשמר מהסטודיו', 'التصميم المحفوظ من الاستوديو')}${st.name ? ' · ' + esc(st.name) : ''}</h3>
      ${st.overview ? `<img class="l-stu-img" src="${st.overview}" alt="${S('סקירת המסכים שעיצבתן', 'نظرة عامة على الشاشات التي صمّمتموها')}">` : ''}
      <p>${S(`${st.screens} מסכים · ${st.elements} רכיבים`, `${st.screens} شاشات · ${st.elements} عناصر`)}</p>
      ${st.list.length ? `<div class="l-chips">${st.list.map((x) => `<span class="l-tag">${esc(x.name)}</span>`).join('')}</div>` : ''}
      ${st.broken ? `<p class="l-stu-warn">${ic('bell')} ${S(`יש ${st.broken} כפתורים שמובילים למסך שלא קיים. חזרו לסטודיו ותקנו.`, `هناك ${st.broken} أزرار تؤدي إلى شاشة غير موجودة. عودوا إلى الاستوديو وصحّحوا.`)}</p>` : ''}
      <label class="l-mchk"><input type="checkbox" data-lc="stu:poster" ${st.onPoster ? 'checked' : ''}> ${S('להציג את עיצוב המסכים בפוסטר', 'عرض تصميم الشاشات في الملصق')}</label>
      <button type="button" class="btn small ghost" data-l="stu:clear">${ic('x')} ${S('הסרת העיצוב מהעבודה', 'إزالة التصميم من العمل')}</button></div>` : '';
    return `<div class="l-future l-stu"><div class="l-future-ic">${ic('design')}</div><div><b>${S('סטודיו לעיצוב אפליקציה', 'استوديو تصميم التطبيق')}</b>
      <p>${S('המשיכו מכאן לסטודיו מלא לעיצוב מסכים. כל מה שהגדרתן עד עכשיו עובר איתכן, ואפשר לחזור בכל רגע.', 'تابعوا من هنا إلى استوديو كامل لتصميم الشاشات. كل ما حدّدتموه حتى الآن ينتقل معكم، ويمكنكم العودة في أي لحظة.')}</p>
      <p class="hint">${S('מה יועבר לסטודיו', 'ما الذي سيُنقل إلى الاستوديو')}:</p><ul class="l-stu-list">${list}</ul>${action}${result}</div></div>`;
  }
  L.zones['jr-studio'] = panel;
  L.studioPanel = () => L.zone('jr-studio', panel);

  L.on('stu:open', () => B.open());
  L.on('stu:back', () => B.back());
  L.on('stu:clear', () => { const st = ST(), keep = st.eid; Object.assign(st, L.mods.studio.blank(), { eid: keep }); save(); L.refresh('jr-studio', 'jr-tasks'); updateProgress(); });
  L.onChange('stu:poster', (b) => { ST().onPoster = !!b.checked; save(); });

  /* poster: the overview of the designed screens, as an extra block (never replaces the learners' own image) */
  L.studioStrip = () => { const st = L.learn().studio; return st && st.overview && st.onPoster ? `<div class="lp-strip lp-screens"><h4>${S('עיצוב המסכים', 'تصميم الشاشات')}</h4><img src="${st.overview}" alt="${S('סקירת מסכי האפליקציה', 'نظرة عامة على شاشات التطبيق')}"></div>` : ''; };
})();
