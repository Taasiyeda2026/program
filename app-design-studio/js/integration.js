/* integration.js — the (future) bridge between the studio and the learning environment "מרעיון למוצר".
   Transport: window.postMessage between the studio (embedded in an iframe / opened as a window) and its host page.
   Nothing here reads or writes the host's data: the host decides what to send and what to keep. See docs/INTEGRATION.md.
   Status: implemented and tested with mock data only. The existing idea-to-prd.html is NOT modified. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util;
  const PROTOCOL = 'taasiyeda.app-design-studio', VERSION = 1;
  const MAX_PAYLOAD = 12 * 1024 * 1024;

  const I = (ADS.integration = {
    PROTOCOL, VERSION,
    /* origins allowed to talk to the studio in addition to its own origin; extend before go-live */
    allowedOrigins: ['https://taasiyeda.work'],
    host: null, hostOrigin: null, embedded: false,
    ERRORS: {
      'bad-protocol': 'Message is not a taasiyeda.app-design-studio envelope',
      'unsupported-version': 'Protocol version not supported',
      'bad-payload': 'Payload missing or invalid',
      'unknown-type': 'Unknown message type',
      'too-large': 'Payload too large',
      internal: 'Internal error',
    },
  });

  I.isAllowedOrigin = (o) => o === location.origin || I.allowedOrigins.indexOf(o) >= 0 || (o === 'null' && location.protocol === 'file:');

  /* ---------- mapping from the host's "idea" state to a studio project ---------- */
  const PALETTE_ORDER = ['primary', 'secondary', 'text', 'bg', 'button'];
  function normPalette(pal) {
    const out = {};
    if (Array.isArray(pal)) PALETTE_ORDER.forEach((k, i) => { if (U.isHex(pal[i])) out[k] = pal[i]; });
    else if (pal && typeof pal === 'object') PALETTE_ORDER.forEach((k) => { if (U.isHex(pal[k])) out[k] = pal[k]; });
    return out;
  }
  /* product = { name, slogan, audience, goal|purpose, need, actions[], journey[], palette: [5]|{…}, logoSvg?, lang? } */
  I.projectFromProduct = function (product) {
    if (!product || typeof product !== 'object') { const e = new Error('bad-payload'); e.code = 'bad-payload'; throw e; }
    const p = ADS.store.newProject({ lang: product.lang === 'ar' ? 'ar' : ADS.i18n.lang, name: String(product.name || '').slice(0, 80) || undefined });
    const b = p.brand, s = (v, n) => String(v == null ? '' : v).slice(0, n);
    b.name = s(product.name, 80); b.slogan = s(product.slogan, 160); b.audience = s(product.audience, 400); b.purpose = s(product.goal || product.purpose, 600);
    Object.assign(b.palette, normPalette(product.palette));
    if (typeof product.logoSvg === 'string') { const c = U.sanitizeSVG(product.logoSvg); if (c) b.logo = { kind: 'svg', svg: c }; }
    p.meta.product = {
      need: s(product.need, 600), audience: s(product.audience, 400), goal: s(product.goal || product.purpose, 600),
      actions: (Array.isArray(product.actions) ? product.actions : []).slice(0, 12).map((x) => s(x, 160)),
      journey: (Array.isArray(product.journey) ? product.journey : []).slice(0, 12).map((x) => s(x, 160)),
    };
    return p;
  };

  /* ---------- the same hand-over must not create the same project again ----------
     A host that reloads the frame sends `init` / `load-project` again. Each hand-over has a key: payload.externalId when the host gives
     one, otherwise a hash of the content. A stored project with that key is opened instead of creating a duplicate (the student's
     edits stay). payload.mode = 'new' forces a new project. */
  const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  I.sourceKey = function (pl) {
    if (pl && pl.externalId != null && String(pl.externalId).trim()) return 'ext:' + String(pl.externalId).trim().slice(0, 100);
    let src;
    if (pl.project) { src = Object.assign({}, pl.project); delete src.id; delete src.createdAt; delete src.updatedAt; }
    else src = pl.product;
    return (pl.project ? 'prj:' : 'prd:') + fnv(JSON.stringify([src, pl.lang || '', !!pl.starter]));
  };
  /* returns { id, screens } of an existing project for this hand-over (now open), or null */
  async function reuse(pl) {
    if (pl.mode === 'new') return null;
    const key = I.sourceKey(pl);
    await ADS.storage.saveNow();
    const hit = await ADS.storage.findBySource(key);
    if (!hit) return null;
    if (!(ADS.store.project && ADS.store.project.id === hit.id)) await ADS.app.openSaved(hit.id);
    return { id: hit.id, screens: hit.screens };
  }

  /* ---------- outputs sent back to the host ---------- */
  I.collect = async function (include) {
    const st = ADS.store, p = st.project;
    include = include && include.length ? include : ['project', 'brand', 'prototype-map'];
    const out = { protocol: PROTOCOL, version: VERSION, schema: st.SCHEMA, generatedAt: new Date().toISOString() };
    if (include.indexOf('project') >= 0) out.project = JSON.parse(ADS.storage.toJSON(p));
    out.summary = { name: p.name, screens: p.screens.length, elements: p.screens.reduce((n, s) => n + s.elements.length, 0), startScreenId: p.startScreenId };
    if (include.indexOf('brand') >= 0) out.brand = U.clone(p.brand);
    if (include.indexOf('product') >= 0) out.product = U.clone(p.meta.product);
    if (include.indexOf('prototype-map') >= 0) {
      const a = ADS.proto.analyze(p);
      out.prototypeMap = { start: p.startScreenId, screens: p.screens.map((s) => ({ id: s.id, name: s.name })), links: a.links.map((l) => ({ from: l.from, to: l.to, kind: l.kind, element: l.el, broken: l.broken })), broken: a.broken.length, unreachable: a.unreachable };
    }
    if (include.indexOf('prototype-html') >= 0) out.prototypeHtml = ADS.exporter.htmlPrototype(p);
    if (include.indexOf('images') >= 0) {
      const pack = await ADS.exporter.posterPack(p, { scale: 1 });
      out.images = pack;
    }
    return out;
  };

  /* ---------- message handling ---------- */
  function send(type, payload, replyTo) {
    const msg = { protocol: PROTOCOL, version: VERSION, id: U.uid('m_'), type, replyTo: replyTo || null, payload: payload || {} };
    I.lastSent = msg;
    if (I.host && I.hostOrigin) { try { I.host.postMessage(msg, I.hostOrigin); } catch (e) { console.error('[integration] post failed', e); } }
    return msg;
  }
  I.send = send;
  const fail = (code, replyTo, detail) => send('error', { code, message: I.ERRORS[code] || code, detail: detail || null }, replyTo);

  I.handle = async function (msg, source, origin) {
    if (!msg || typeof msg !== 'object' || msg.protocol !== PROTOCOL) return fail('bad-protocol', msg && msg.id);
    if (msg.version !== VERSION) return fail('unsupported-version', msg.id, { supported: [VERSION] });
    const id = msg.id, pl = msg.payload;
    try {
      switch (msg.type) {
        case 'hello': send('ready', I.capabilities(), id); break;
        case 'init': {
          // a host hands over the product + branding: a NEW project is created, the existing ones stay untouched in storage
          if (!pl || (!pl.product && !pl.project)) return fail('bad-payload', id, 'product or project required');
          const again = await reuse(pl);
          if (again) { send('ack', { projectId: again.id, screens: again.screens, reused: true }, id); break; }
          await ADS.storage.saveNow();
          const proj = pl.project ? ADS.store.sanitizeProject(pl.project).project : I.projectFromProduct(pl.product);
          if (pl.project) proj.id = U.uid('prj_');
          proj.meta.sourceKey = I.sourceKey(pl);
          if (pl.lang === 'he' || pl.lang === 'ar') { proj.lang = pl.lang; ADS.app.setLang(pl.lang, true); }
          await ADS.app.openProject(proj, { dirty: true });
          if (pl.starter && ADS.templates && !pl.project) ADS.app.applyStarter();
          send('ack', { projectId: proj.id, screens: proj.screens.length }, id);
          break;
        }
        case 'load-project': {
          if (!pl || !pl.project) return fail('bad-payload', id, 'project required');
          const again = await reuse(pl);
          if (again) { send('ack', { projectId: again.id, reused: true }, id); break; }
          const proj = ADS.store.sanitizeProject(pl.project).project; proj.id = U.uid('prj_'); proj.meta.sourceKey = I.sourceKey(pl);
          await ADS.storage.saveNow();
          await ADS.app.openProject(proj, { dirty: true });
          send('ack', { projectId: proj.id }, id);
          break;
        }
        case 'set-brand': {
          if (!pl || typeof pl !== 'object') return fail('bad-payload', id);
          const tmp = I.projectFromProduct(pl.product || pl);
          ADS.store.change('brand', (p) => {
            const b = tmp.brand;
            ['name', 'slogan', 'audience', 'purpose'].forEach((k) => { if (b[k]) p.brand[k] = b[k]; });
            if (pl.palette || (pl.product && pl.product.palette)) Object.assign(p.brand.palette, normPalette(pl.palette || pl.product.palette));
            if (b.logo) p.brand.logo = b.logo;
          }, { scope: 'brand' });
          send('ack', {}, id);
          break;
        }
        case 'get-outputs': send('result', await I.collect(pl && pl.include), id); break;
        case 'ping': send('ack', { time: Date.now() }, id); break;
        default: fail('unknown-type', id, msg.type);
      }
    } catch (e) {
      console.error('[integration]', e);
      fail(e && e.code && I.ERRORS[e.code] ? e.code : (e && e.message === 'newer' ? 'bad-payload' : 'internal'), id, e && e.message);
    }
  };

  I.capabilities = () => ({
    protocol: PROTOCOL, version: VERSION, schema: ADS.store.SCHEMA, app: 'app-design-studio',
    accepts: ['hello', 'init', 'load-project', 'set-brand', 'get-outputs', 'ping'],
    emits: ['ready', 'ack', 'result', 'error', 'return', 'changed'],
    outputs: ['project', 'brand', 'product', 'prototype-map', 'prototype-html', 'images'],
  });

  /* "return to the learning environment": send the result to the host and let it navigate */
  I.returnToHost = async function () {
    if (!I.host) { ADS.toast(ADS.i18n.t('host.none')); return false; }
    await ADS.storage.saveNow();
    const outputs = await I.collect(['project', 'brand', 'product', 'prototype-map', 'images']);
    send('return', outputs);
    return true;
  };

  I.init = function () {
    const framed = window.parent && window.parent !== window;
    I.embedded = framed || !!window.opener;
    I.host = framed ? window.parent : window.opener || null;
    window.addEventListener('message', (ev) => {
      if (!ev.data || typeof ev.data !== 'object' || ev.data.protocol !== PROTOCOL) return; // not ours: ignore silently
      if (!I.isAllowedOrigin(ev.origin)) { console.warn('[integration] origin rejected', ev.origin); return; }
      if (ev.source !== window.parent && ev.source !== window.opener && !I.testMode) return;
      I.host = ev.source; I.hostOrigin = ev.origin === 'null' ? '*' : ev.origin;
      let size = 0; try { size = JSON.stringify(ev.data).length; } catch (e) { size = Infinity; }
      if (size > MAX_PAYLOAD) { fail('too-large', ev.data.id); return; }
      I.handle(ev.data, ev.source, ev.origin);
    });
    if (I.embedded) {
      // announce ourselves; the host may reply with "init"
      const origin = (document.referrer && /^https?:/.test(document.referrer)) ? new URL(document.referrer).origin : '*';
      if (origin === '*' || I.isAllowedOrigin(origin)) { I.hostOrigin = origin; send('ready', I.capabilities()); }
    }
    ADS.store.on('change', U.debounce(() => { if (I.host && I.hostOrigin && I.hostOrigin !== '*') send('changed', { updatedAt: ADS.store.project.updatedAt, screens: ADS.store.project.screens.length }); }, 1500));
  };
})();
