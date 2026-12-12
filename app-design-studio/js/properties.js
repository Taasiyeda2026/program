/* properties.js — left panel. Shows only the controls relevant to the selected component type
   (each component definition lists its controls in `ctl`). */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const U = ADS.util, R = ADS.registry, A = ADS.actions;
  const S = () => ADS.store, t = (k, v) => ADS.i18n.t(k, v), esc = U.esc;
  const P = (ADS.props = {});
  let body, busy = false;
  const TOKEN_LABELS = ['primary', 'secondary', 'text', 'bg', 'button'];

  P.init = function (el) {
    body = el;
    const st = S();
    st.on('selection', P.render); st.on('focus', P.render);
    st.on('active', P.render);
    st.on('project', P.render);
    st.on('change', (e) => { if (!busy) P.render(); else P.sync(); });
    st.on('live', P.sync);
  };
  P.focusFirst = function () { const i = body.querySelector('input,textarea,select'); if (i) i.focus(); };

  /* ---- helpers ---- */
  function val(el, def, key) { return el.props[key] !== undefined ? el.props[key] : def.p[key]; }
  function resolveText(v) { return Array.isArray(v) ? ADS.i18n.pick(v) : v; }
  function colorHex(c) {
    if (!c || c === 'transparent') return '#ffffff';
    if (c[0] === '@') { const pal = S().project.brand.palette; const m = { primary: pal.primary, secondary: pal.secondary, text: pal.text, bg: pal.bg, button: pal.button, surface: '#ffffff', tint: U.mix(pal.primary, pal.bg, 0.88), muted: U.mix(pal.text, pal.bg, 0.45), line: U.mix(pal.text, pal.bg, 0.84), accent: U.mix(pal.primary, pal.secondary, 0.5) }; return m[c.slice(1)] || '#888888'; }
    return c;
  }
  const field = (label, inner, cls) => '<div class="ui-field ' + (cls || '') + '"><label class="ui-label">' + label + '</label>' + inner + '</div>';

  /* ---- controls ---- */
  function colorControl(key, label, cur, def, opts) {
    opts = opts || {};
    const pal = S().project.brand.palette;
    let sw = TOKEN_LABELS.map((tk) => '<button type="button" class="ui-sw' + (cur === '@' + tk ? ' on' : '') + '" data-ck="' + key + '" data-cv="@' + tk + '" style="background:' + pal[tk] + '" title="' + esc(t('brand.' + tk)) + '" aria-label="' + esc(label + ': ' + t('brand.' + tk)) + '"></button>').join('');
    const extra = [...new Set([...(S().project.brand.extra || []),'#ffffff','#23243d','#7453b8','#168477','#b45b78','#b66b37','#476b92','#e9d5a5'])].map((c, i) => '<button type="button" class="ui-sw' + (cur === c ? ' on' : '') + '" data-ck="' + key + '" data-cv="' + c + '" style="background:' + c + '" aria-label="' + esc(t('prop.colorNumber', { n: i + 1 })) + '"></button>').join('');
    const auto = opts.auto ? '<button type="button" class="ui-sw auto' + (cur === undefined ? ' on' : '') + '" data-ck="' + key + '" data-cv="" title="' + esc(t('prop.auto')) + '" aria-label="' + esc(label + ': ' + t('prop.auto')) + '">A</button>' : '';
    const none = opts.none ? '<button type="button" class="ui-sw none' + (!cur || cur === 'transparent' ? ' on' : '') + '" data-ck="' + key + '" data-cv="none" title="' + esc(t('prop.none')) + '" aria-label="' + esc(label + ': ' + t('prop.none')) + '"></button>' : '';
    return field(label, '<div class="ui-swatches">' + auto + none + sw + '<label class="ui-sw custom" title="' + esc(t('prop.custom')) + '"><input type="color" data-color="' + key + '" value="' + colorHex(cur || (opts.fallback || '#888888')) + '" aria-label="' + esc(label + ': ' + t('prop.custom')) + '"></label></div><details class="ui-more-colors"><summary>' + esc(t('prop.moreColors')) + '</summary><div class="ui-swatches">' + extra + '</div></details>');
  }
  function sliderControl(key, label, v, min, max, step, unit) {
    return field(label, '<div class="ui-range"><input type="range" data-num="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '" aria-label="' + esc(label) + '"><output>' + (typeof unit === 'function' ? unit(v) : v) + '</output></div>');
  }
  function textField(key, label, v, multi) {
    return field(label, multi ? '<textarea class="ui-input" rows="4" data-text="' + key + '">' + esc(v) + '</textarea>' : '<input class="ui-input" type="text" data-text="' + key + '" value="' + esc(v) + '">');
  }


  function itemEditor(raw) {
    const ar=ADS.i18n.lang==='ar', rows=String(raw||'').split('\n');
    const icons=new Set(ADS.iconNames);
    const label=(i)=>ar?'عنصر '+(i+1):'פריט '+(i+1);
    return '<div class="ui-items-visual" id="visualItems">'+rows.map((row,i)=>{
      const parts=row.split('|');
      return '<div class="ui-item-edit" data-row="'+i+'"><span class="ui-item-index">'+label(i)+'</span><div class="ui-item-fields">'+parts.map((v,j)=>{
        if(icons.has(v)&&parts.length>1)return '<button type="button" class="ui-item-symbol" data-item-icon="'+j+'" data-value="'+esc(v)+'" aria-label="'+esc(t('prop.icon'))+'">'+ADS.icon(v,24)+'</button>';
        if(/^#[0-9a-f]{6}$/i.test(v))return '<input type="color" data-item-part="'+j+'" value="'+esc(v)+'" aria-label="'+esc(t('prop.fill'))+'">';
        return '<input class="ui-input" type="text" data-item-part="'+j+'" value="'+esc(v)+'" aria-label="'+label(i)+' / '+(j+1)+'">';
      }).join('')+'</div><button type="button" class="ui-ib" data-item-delete="'+i+'" aria-label="'+(ar?'حذف':'מחיקה')+'">'+ADS.icon('trash',16)+'</button></div>';
    }).join('')+'<button type="button" class="ui-btn sm" id="itemAdd">'+ADS.icon('plus',16)+(ar?'إضافة عنصر':'הוספת פריט')+'</button></div><details class="ui-items-raw"><summary>'+(ar?'تحرير النص الكامل':'עריכת הטקסט המלא')+'</summary><textarea class="ui-input" rows="4" data-text="items">'+esc(raw||'')+'</textarea></details>';
  }
  const commonIcons = ['home', 'book', 'graduation', 'trophy', 'bar-chart'];
  const visualExample = () => t('prop.sample');
  const sampleButtons = (label, values, current, data, content) =>
    field(label, '<div class="ui-style-cards" role="group" aria-label="' + esc(label) + '">' +
      values.map((value) => '<button type="button" data-' + data + '="' + value + '" aria-pressed="' + (value === current) + '">' + content(value) + '</button>').join('') + '</div>');
  function finishes(current, color, key) {
    return sampleButtons(t('prop.finish'), S().FINISHES, current || 'plain', key, (finish) =>
      '<i class="ui-finish-chip" style="background:' + esc(R.finish(finish, color)) + '"></i><span>' + esc(t('finish.' + finish)) + '</span>');
  }
  function rangeSample(key, label, value, max, step) {
    const style = key === 'radius' ? 'border-radius:' + Math.min(17, value / 2) + 'px' : 'border-width:' + value + 'px';
    return '<div class="ui-range-sample" data-sample="' + key + '">' + sliderControl(key, label, value, 0, max, step, (v) => v + 'px') +
      '<i style="' + style + '" aria-hidden="true"></i></div>';
  }
  /* ---- render ---- */
  P.render = function () {
    if (!body) return;
    const st = S(), els = st.selected(), p = st.project;
    if (!els.length) { renderScreenProps(); return; }
    const single = els.length === 1, first = els[0], def = R.get(first.type);
    const ctlSet = els.map((e) => new Set(R.get(e.type).ctl));
    const has = (c) => ctlSet.every((s) => s.has(c));
    let h = '<div class="ui-sel-head">';
    h += '<span class="ui-sel-ico">' + ADS.icon(single ? (R.cats.find((c) => c.id === def.cat) || {}).icon || 'star' : 'layers', 18) + '</span><div><b>' + esc(single ? ((ADS.graphicLayerName?.(first) || first.name) || def.name[ADS.i18n.lang]) : t('prop.multi', { n: els.length })) + '</b><small>' + (single ? esc(t('cat.' + def.cat)) : '') + '</small></div></div>';
    // quick actions row
    h += '<div class="ui-qa" role="group" aria-label="' + esc(t('prop.actions')) + '">' +
      qa('to-front', 'act.front') + qa('up1', 'act.forward') + qa('down1', 'act.backward') + qa('to-back', 'act.back') + qa(first.locked ? 'lock' : 'unlock', 'act.lock', els.every((e) => e.locked)) + qa(els.every((e) => e.hidden) ? 'eye-off' : 'eye', 'act.hide') + qa('copy', 'tb.duplicate', false, 'duplicate') + qa('trash', 'tb.delete', false, 'delete') + '</div>';
    // content
    let content = '';
    if (single) {
      for (const k of ['text', 'text2', 'text3']) if (has(k) && (first.props[k] !== undefined || def.p[k] !== undefined)) content += textField(k, t('f.' + (def.f[k] || (k === 'text' ? 'text' : k))), resolveText(val(first, def, k)), (String(resolveText(val(first, def, k))).length > 40 || String(resolveText(val(first, def, k))).includes('\n')));
      if (has('items')) content += field(t('f.' + (def.f.items || 'items')), itemEditor(resolveText(val(first, def, 'items'))));
      if (has('value') && def.p.value !== undefined) {
        const percent = def.f.value === 'percent';
        const v = val(first, def, 'value');
        content += field(t('f.' + (def.f.value || 'value')), '<div class="ui-range">' + (percent ? '<input type="range" data-num="value" min="0" max="100" step="1" value="' + v + '" aria-label="' + esc(t('f.value')) + '">' : '') + '<input type="number" class="ui-input num" data-num="value" value="' + v + '" min="-9999" max="9999"><output>' + (percent ? v + '%' : '') + '</output></div>');
      }
      if (has('icon')) content += field(t('prop.icon'), '<button type="button" class="ui-btn icon-pick" id="pickIcon">' + ADS.icon(val(first, def, 'icon') || 'star', 20) + '<span>' + esc(t('prop.icon')) + '</span></button>');
      if (has('image')) content += field(t('prop.image'), '<div class="ui-imgctl"><button type="button" class="ui-btn sm primary" id="pickImage">' + ADS.icon('upload', 16) + t('prop.upload') + '</button>' + (first.props.imageId ? '<button type="button" class="ui-btn sm ghost" id="clearImage">' + t('prop.removeimg') + '</button>' : '') + '</div><small class="ui-note">' + t('prop.imgnote') + '</small>');
    }

    // style
    let style = '';
    const acc = els.every((e) => R.get(e.type).acc);
    if (has('fill')) { const cur = first.props.fill !== undefined ? first.props.fill : def.p.fill; style += colorControl('fill', acc ? t('prop.accent') : t('prop.fill'), cur, def, { fallback: '#ffffff', none: first.type === 'brand-logo' }); }
    if (has('color')) style += colorControl('color', t('prop.textcolor'), first.props.color !== undefined ? first.props.color : def.p.color, def, { auto: true, fallback: '#172b40' });
    if (has('stroke')) {
      const cur = first.props.stroke !== undefined ? first.props.stroke : def.p.stroke;
      style += colorControl('stroke', t('prop.stroke'), cur, def, { none: true, fallback: '#2f5bd6' });
      const sw = first.props.strokeW !== undefined ? first.props.strokeW : (def.p.strokeW !== undefined ? def.p.strokeW : 1);
      style += rangeSample('strokeW', t('prop.strokew'), sw, 24, .5);
    }
    if (has('radius')) { const v = first.props.radius !== undefined ? first.props.radius : (def.p.radius !== undefined ? def.p.radius : 12); style += rangeSample('radius', t('prop.radius'), v, 400, 1); }
    if (has('opacity')) { const v = first.props.opacity !== undefined ? first.props.opacity : (def.p.opacity !== undefined ? def.p.opacity : 1); style += sliderControl('opacity', t('prop.opacity'), Math.round(v * 100), 0, 100, 1, (x) => x + '%'); }
    if (has('shadow')) {
      const v = val(first, def, 'shadow') || 0;
      style += sampleButtons(t('prop.shadow'), [0, 1, 2, 3], v, 'shadow', (level) =>
        '<i class="ui-shadow-chip" style="box-shadow:' + R.shadow(level) + '"></i><span>' + esc(t('shadow.' + level)) + '</span>');
    }
    if (has('font')) {
      const v = val(first, def, 'font') || p.brand.font || 'sans';
      style += sampleButtons(t('prop.font'), S().FONTS, v, 'font', (font) =>
        '<b style="font-family:' + esc(R.FONT_STACKS[font]) + '">' + esc(visualExample()) + '</b><span>' + esc(t('font.' + font)) + '</span>');
    }
    if (has('size')) { const v = first.props.fontSize !== undefined ? first.props.fontSize : (def.p.fontSize || 14); style += field(t('prop.fontsize'), '<div class="ui-range"><input type="range" data-num="fontSize" min="8" max="64" step="1" value="' + v + '" aria-label="' + esc(t('prop.fontsize')) + '"' + (first.props.fit ? ' disabled' : '') + '><output>' + v + '</output></div>');
      style += '<label class="ui-check"><input type="checkbox" data-fit="1"' + (els.every((e) => e.props.fit) ? ' checked' : '') + '> ' + t('prop.fit') + '</label>' + (first.props.fit ? '<small class="ui-note">' + t('prop.fit.note') + '</small>' : ''); }
    if (has('bold') || has('align')) {
      const b = first.props.bold !== undefined ? first.props.bold : !!def.p.bold, al = first.props.align || def.p.align || 'center';
      style += '<div class="ui-field row2">' + (has('bold') ? '<button type="button" class="ui-ib txt' + (b ? ' on' : '') + '" data-bold="1" aria-pressed="' + b + '" aria-label="' + esc(t('prop.bold')) + '"><b>B</b></button>' : '') +
        (has('align') ? '<div class="ui-seg" role="group" aria-label="' + esc(t('prop.align')) + '">' + ['start', 'center', 'end'].map((a) => '<button type="button" class="' + (al === a ? 'on' : '') + '" data-talign="' + a + '" aria-pressed="' + (al === a) + '">' + t('talign.' + a) + '</button>').join('') + '</div>' : '') + '</div>';
    }
    if (has('fill') || has('color')) {
      const tone = els.every((e) => e.props.tone === first.props.tone) ? (first.props.tone || '') : null;
      style += field(t('prop.tone'), '<div class="ui-seg" role="group" aria-label="' + esc(t('prop.tone')) + '">' + [['', 'auto'], ['light', 'light'], ['dark', 'dark']].map((x) => '<button type="button" class="' + (tone === x[0] ? 'on' : '') + '" data-tone="' + x[0] + '" aria-pressed="' + (tone === x[0]) + '">' + t('lib.tone.' + x[1]) + '</button>').join('') + '</div><small class="ui-note">' + t('prop.tone.note') + '</small>');
    }
    if (has('fill') && !acc) style = finishes(first.props.finish, colorHex(val(first, def, 'fill') || '@surface'), 'finish') + style;
    if (single && has('icon')) {
      const current = val(first, def, 'icon');
      style = sampleButtons(t('prop.icon'), commonIcons, current, 'quick-icon', (icon) => ADS.icon(icon, 26) +
        '<span class="sr-only">' + esc(iconName(icon)) + '</span>') + style;
    }
    if (style) h += '<div class="ui-section ui-style-section"><h4>' + t('prop.style') + '</h4>' + style + '</div>';
    if (content) h += '<div class="ui-section"><h4>' + t('prop.content') + '</h4>' + content + '</div>';

    // align
    h += '<div class="ui-section"><h4>' + t('prop.align') + '</h4><div class="ui-qa" role="group">' + ['left', 'center', 'right', 'top', 'middle', 'bottom'].map((m) => '<button type="button" class="ui-ib" data-align="' + m + '" title="' + esc(t('align.' + m)) + '" aria-label="' + esc(t('align.' + m)) + '">' + ADS.icon('align-' + m, 18) + '</button>').join('') + '</div>';
    if (els.length >= 2) h += '<div class="ui-qa" role="group">' + ['h', 'v'].map((a) => '<button type="button" class="ui-ib" data-dist="' + a + '" title="' + esc(t('dist.' + a)) + '" aria-label="' + esc(t('dist.' + a)) + '"' + (els.length < 3 ? ' disabled' : '') + '>' + ADS.icon('dist-' + a, 18) + '</button>').join('') +
      '<label class="ui-gap">' + t('prop.gap') + '<input type="number" id="gapVal" value="12" min="0" max="400"></label><button type="button" class="ui-btn sm" data-gap="h">' + t('dist.h') + '</button><button type="button" class="ui-btn sm" data-gap="v">' + t('dist.v') + '</button></div>';
    const units = st.units(st.screen(), st.sel, st.focus);
    h += '<div class="ui-qa" role="group">' + '<button type="button" class="ui-btn sm" data-group="1"' + (units.length < 2 ? ' disabled' : '') + '>' + ADS.icon('group', 16) + t('act.group') + '</button><button type="button" class="ui-btn sm" data-group="0"' + (units.some((u) => u.group) ? '' : ' disabled') + '>' + ADS.icon('ungroup', 16) + t('act.ungroup') + '</button>' +
      (units.length === 1 && units[0].group ? '<button type="button" class="ui-btn sm" data-enter="1">' + t('act.enter') + '</button>' : '') + (st.focus ? '<button type="button" class="ui-btn sm" data-exit="1">' + t('act.exit') + '</button>' : '') + '</div>' + (st.focus ? '<small class="ui-note">' + t('group.in') + '</small>' : '') + '</div>';

    // rotation (all selections) and moving to another screen
    {
      const rot = single ? Math.round((first.rot || 0) * 10) / 10 : 0;
      h += '<div class="ui-section"><h4>' + t('prop.rotate') + '</h4><div class="ui-qa" role="group" aria-label="' + esc(t('prop.rotate')) + '">' +
        '<button type="button" class="ui-ib" data-rotby="-90" title="' + esc(t('rot.left')) + '" aria-label="' + esc(t('rot.left')) + '">' + ADS.icon('undo', 18) + '</button>' +
        '<button type="button" class="ui-ib" data-rotby="90" title="' + esc(t('rot.right')) + '" aria-label="' + esc(t('rot.right')) + '">' + ADS.icon('redo', 18) + '</button>' +
        '<button type="button" class="ui-btn sm" data-rotreset="1"' + (els.some((e) => e.rot) ? '' : ' disabled') + '>' + t('rot.reset') + '</button>' +
        (single ? '<label class="ui-gap">' + t('prop.rotation') + '<input type="number" class="ui-input" data-rotset="1" value="' + rot + '" min="-180" max="180" step="1" aria-label="' + esc(t('prop.rotation')) + '">°</label>' : '') + '</div></div>';
      if (p.screens.length > 1) h += '<div class="ui-section"><h4>' + t('prop.moveto') + '</h4><select class="ui-input" data-moveto="1" aria-label="' + esc(t('prop.moveto')) + '"><option value="">' + t('prop.moveto.pick') + '</option>' + p.screens.filter((x) => x.id !== st.activeId).map((x) => '<option value="' + x.id + '">' + esc(x.name) + '</option>').join('') + '</select><small class="ui-note">' + t('prop.moveto.hint') + '</small></div>';
    }
    // layout
    if (single) {
      h += '<div class="ui-section"><h4>' + t('prop.layout') + '</h4><div class="ui-geom">' +
        ['x', 'y', 'w', 'h'].map((k) => '<label><span>' + t('geom.' + k) + '</span><input type="number" class="ui-input" data-geom="' + k + '" value="' + Math.round(first[k] * 10) / 10 + '" step="1"></label>').join('') + '</div></div>';
      // navigation
      if (has('link') || has('itemlinks')) h += '<div class="ui-section"><h4>' + t('prop.nav') + '</h4>' + linkControls(first, def, has('link'), has('itemlinks')) + '</div>';
      h += '<div class="ui-section"><h4>' + t('prop.layername') + '</h4><input class="ui-input" data-name="1" value="' + esc(ADS.graphicLayerName?.(first) || first.name) + '" placeholder="' + esc(def.name[ADS.i18n.lang]) + '" aria-label="' + esc(t('prop.layername')) + '"></div>';
    }
    body.innerHTML = h;
    ADS.decorate(body);
    bind(els);
  };

  function qa(icon, key, on, act) {
    return '<button type="button" class="ui-ib' + (on ? ' on' : '') + '" data-qa="' + (act || key) + '" title="' + esc(t(key)) + '" aria-label="' + esc(t(key)) + '">' + ADS.icon(icon, 18) + '</button>';
  }

  function linkControls(el, def, hasLink, hasItems) {
    const p = S().project;
    let h = '';
    const opts = (cur) => '<option value="">—</option>' + p.screens.map((s) => '<option value="' + s.id + '"' + (cur === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
    if (hasLink) {
      const l = el.link || { type: 'none' };
      h += field(t('link.action'), '<select class="ui-input" data-link="type" aria-label="' + esc(t('link.action')) + '">' + ['none', 'screen', 'back', 'next', 'prev', 'start'].map((x) => '<option value="' + x + '"' + (l.type === x ? ' selected' : '') + '>' + t('link.' + x) + '</option>').join('') + '</select>');
      if (l.type === 'screen') h += field(t('link.target'), '<select class="ui-input" data-link="target" aria-label="' + esc(t('link.target')) + '">' + opts(l.target) + '</select>' + (l.target && !p.screens.some((s) => s.id === l.target) ? '<small class="ui-note err">' + t('link.broken') + '</small>' : ''));
    }
    if (hasItems && def.nav) {
      const n = Math.max(H_items(el, def), 1);
      h += '<div class="ui-field"><label class="ui-label">' + t('link.items') + '</label>';
      for (let i = 0; i < n; i++) h += '<div class="ui-itemlink"><span>' + (i + 1) + '</span><select class="ui-input" data-item="' + i + '" aria-label="' + esc(t('link.item', { n: i + 1 })) + '">' + opts((el.itemTargets || [])[i]) + '</select></div>';
      h += '</div>';
    }
    return h;
  }
  function H_items(el, def) {
    if (def.p.items !== undefined || el.props.items !== undefined) return ADS.h.lines(resolveText(val(el, def, 'items'))).length;
    return /^btn-split/.test(def.id) ? 2 : /^nav-topbar/.test(def.id) ? 2 : 1;
  }

  function renderScreenProps() {
    const st = S(), p = st.project, scr = st.screen();
    let h = '<div class="ui-sel-head"><span class="ui-sel-ico">' + ADS.icon('phone2', 18) + '</span><div><b>' + t('prop.screen') + '</b><small>' + esc(scr.name) + '</small></div></div>';
    h += '<div class="ui-section">' + field(t('prop.screenname'), '<input class="ui-input" id="scrName" aria-label="' + esc(t('prop.screenname')) + '" maxlength="80" value="' + esc(scr.name) + '">');
    h += finishes(scr.finish, colorHex(scr.bg), 'screen-finish');
    h += colorControl('screenbg', t('prop.screenbg'), scr.bg, null, { fallback: '#ffffff' });
    h += '<label class="ui-check"><input type="checkbox" id="scrStart"' + (p.startScreenId === scr.id ? ' checked' : '') + '> ' + t('screen.setstart') + '</label>';
    h += '<label class="ui-check"><input type="checkbox" id="scrStatus"' + (p.device.statusBar ? ' checked' : '') + '> ' + t('prop.statusbar') + '</label></div>';
    h += '<div class="ui-section"><h4>' + t('prop.tips') + '</h4><ul class="ui-tips"><li>' + t('tip.1') + '</li><li>' + t('tip.2') + '</li><li>' + t('tip.3') + '</li><li>' + t('tip.4') + '</li></ul></div>';
    body.innerHTML = h;
    ADS.decorate(body);
    const nm = body.querySelector('#scrName');
    nm.addEventListener('input', () => { busy = true; st.change('rename screen', () => { scr.name = nm.value.slice(0, 80); }, { scope: 'screens', key: 'scrname' + scr.id }); busy = false; });
    body.querySelectorAll('[data-screen-finish]').forEach((button) => button.addEventListener('click', () => {
      st.change('screen finish', () => { scr.finish = button.dataset.screenFinish; }, { scope: 'screens' });
    }));
    body.querySelector('#scrStart').addEventListener('change', (e) => { if (e.target.checked) ADS.screens.setStart(scr.id); else e.target.checked = true; });
    body.querySelector('#scrStatus').addEventListener('change', (e) => { st.change('statusbar', () => { p.device.statusBar = e.target.checked; }, { scope: 'meta' }); });
    bindColors((key, v) => { if (key === 'screenbg') { busy = true; st.change('screen bg', () => { scr.bg = v || '@bg'; }, { scope: 'elements', key: 'scrbg' + scr.id }); busy = false; P.render(); } });
  }

  function bindColors(cb) {
    body.querySelectorAll('.ui-sw[data-ck]').forEach((b) => b.addEventListener('click', () => cb(b.dataset.ck, b.dataset.cv)));
    body.querySelectorAll('input[data-color]').forEach((i) => {
      i.addEventListener('input', () => cb(i.dataset.color, i.value, true));
    });
  }

  function bind(els) {
    const st = S(), ids = els.map((e) => e.id), first = els[0], def = R.get(first.type);
    const apply = (fn) => { busy = true; try { fn(); } finally { busy = false; } };
    bindColors((key, v, live) => {
      apply(() => {
        let value = v;
        if (v === '') value = undefined;
        else if (v === 'none') value = key === 'fill' ? 'transparent' : undefined;
        if (key === 'stroke' && v === 'none') { A.setProp(ids, 'stroke', undefined); A.setProp(ids, 'strokeW', 0); }
        else A.setProp(ids, key, value, live ? { key: 'color:' + key + ids.join(',') } : { key: undefined });
        if (key === 'stroke' && v !== 'none' && v !== '' && !(first.props.strokeW > 0) && !(def.p.strokeW > 0)) A.setProp(ids, 'strokeW', 2);
        if (key === 'stroke' && v !== 'none' && first.props.strokeW === 0) A.setProp(ids, 'strokeW', 2);
      });
      if (!live) P.render();
    });
    body.querySelectorAll('[data-text]').forEach((i) => i.addEventListener('input', () => apply(() => A.setProp(ids, i.dataset.text, i.value.slice(0, 4000)))));

    const visual=body.querySelector('#visualItems');
    if(visual){
      const read=()=>Array.from(visual.querySelectorAll('[data-row]')).map(r=>Array.from(r.querySelectorAll('[data-item-part],[data-item-icon]')).map(n=>n.hasAttribute('data-item-icon')?n.dataset.value:n.value).join('|'));
      const save=(rows,refresh)=>{apply(()=>A.setProp(ids,'items',rows.join('\n').slice(0,4000)));const raw=body.querySelector('[data-text="items"]');if(raw)raw.value=rows.join('\n');if(refresh)P.render()};
      visual.addEventListener('input',e=>{if(e.target.matches('[data-item-part]'))save(read(),false)});
      visual.addEventListener('click',e=>{
        const del=e.target.closest('[data-item-delete]'),add=e.target.closest('#itemAdd'),ico=e.target.closest('[data-item-icon]');
        if(del){const r=read();r.splice(Number(del.dataset.itemDelete),1);save(r,true)}
        else if(add){const r=read(), sample=(r.find(x=>x.includes('|'))||'').split('|');r.push(sample.map((x,j)=>ADS.iconNames.includes(x)?x:/^#[0-9a-f]{6}$/i.test(x)?x:'').join('|'));save(r,true)}
        else if(ico){const m=ADS.modal.open({title:t('prop.icon'),size:'md',body:'<div class="ui-icon-grid">'+ADS.iconNames.map(n=>'<button type="button" class="ui-icon-b" data-choice="'+esc(n)+'" aria-label="'+esc(iconName(n))+'">'+ADS.icon(n,28)+'</button>').join('')+'</div>'});m.body.addEventListener('click',ev=>{const choice=ev.target.closest('[data-choice]');if(!choice)return;ico.dataset.value=choice.dataset.choice;save(read(),true);m.close()})}
      });
    }
    body.querySelectorAll('[data-num]').forEach((i) => i.addEventListener('input', () => {
      const k = i.dataset.num; let v = parseFloat(i.value); if (!isFinite(v)) return;
      if (k === 'opacity') v = v / 100;
      apply(() => A.setProp(ids, k, v));
      // keep paired controls in sync
      body.querySelectorAll('[data-num="' + k + '"]').forEach((o) => { if (o !== i) o.value = i.value; });
      const preview = i.closest('.ui-range-sample')?.querySelector('i');
      if (preview) {
        if (k === 'radius') preview.style.borderRadius = Math.min(17, v / 2) + 'px';
        else preview.style.borderWidth = v + 'px';
      }
      const out = i.closest('.ui-range') && i.closest('.ui-range').querySelector('output');
      if (out) out.textContent = k === 'opacity' ? i.value + '%' : k === 'value' ? (def.f.value === 'percent' ? i.value + '%' : '') : k === 'fontSize' ? i.value : i.value + 'px';
    }));
    body.querySelectorAll('[data-shadow]').forEach((b) => b.addEventListener('click', () => { apply(() => A.setProp(ids, 'shadow', Number(b.dataset.shadow), { key: undefined })); P.render(); }));
    for (const [selector, prop, dataset] of [['[data-font]', 'font', 'font'], ['[data-finish]', 'finish', 'finish'], ['[data-quick-icon]', 'icon', 'quickIcon']]) {
      body.querySelectorAll(selector).forEach((button) => button.addEventListener('click', () => {
        apply(() => A.setProp(ids, prop, button.dataset[dataset], { key: undefined }));
        P.render();
        body.querySelector(selector.replace(']', '="' + button.dataset[dataset] + '"]'))?.focus();
      }));
    }
    body.querySelectorAll('[data-tone]').forEach((b) => b.addEventListener('click', () => { apply(() => A.setProp(ids, 'tone', b.dataset.tone || undefined, { key: undefined })); P.render(); }));
    const bold = body.querySelector('[data-bold]');
    if (bold) bold.addEventListener('click', () => { const cur = first.props.bold !== undefined ? first.props.bold : !!def.p.bold; apply(() => A.setProp(ids, 'bold', !cur, { key: undefined })); P.render(); });
    body.querySelectorAll('[data-talign]').forEach((b) => b.addEventListener('click', () => { apply(() => A.setProp(ids, 'align', b.dataset.talign, { key: undefined })); P.render(); }));
    body.querySelectorAll('[data-geom]').forEach((i) => i.addEventListener('input', () => { const v = parseFloat(i.value); if (isFinite(v)) apply(() => A.setGeom(ids, i.dataset.geom, v)); }));
    const nm = body.querySelector('[data-name]');
    if (nm) nm.addEventListener('input', () => apply(() => A.rename(first.id, nm.value)));
    body.querySelectorAll('[data-align]').forEach((b) => b.addEventListener('click', () => A.align(b.dataset.align)));
    body.querySelectorAll('[data-dist]').forEach((b) => b.addEventListener('click', () => A.distribute(b.dataset.dist)));
    body.querySelectorAll('[data-gap]').forEach((b) => b.addEventListener('click', () => A.spacing(b.dataset.gap, parseFloat(body.querySelector('#gapVal').value) || 0)));
    body.querySelectorAll('[data-rotby]').forEach((b) => b.addEventListener('click', () => A.rotateBy(Number(b.dataset.rotby), ids, { key: undefined })));
    const rr = body.querySelector('[data-rotreset]'); if (rr) rr.addEventListener('click', () => A.setRotation(ids, 0));
    const rs = body.querySelector('[data-rotset]'); if (rs) rs.addEventListener('input', () => { const v = parseFloat(rs.value); if (isFinite(v)) apply(() => A.setRotation(ids, v)); });
    const mv = body.querySelector('[data-moveto]');
    if (mv) mv.addEventListener('change', () => { if (!mv.value) return; const res = A.moveToScreen(ids, mv.value); if (res) { st.select([]); ADS.toast(t('toast.movedto', { name: res.screen.name })); } });
    const fitBox = body.querySelector('[data-fit]'); if (fitBox) fitBox.addEventListener('change', () => { apply(() => A.setProp(ids, 'fit', fitBox.checked ? true : undefined, { key: undefined })); P.render(); });
    const en = body.querySelector('[data-enter]'); if (en) en.addEventListener('click', () => A.enterGroup(st.sel[0]));
    const ex = body.querySelector('[data-exit]'); if (ex) ex.addEventListener('click', () => A.exitGroup());
    body.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', () => (b.dataset.group === '1' ? A.group() : A.ungroup())));
    body.querySelectorAll('[data-qa]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.qa;
      if (a === 'act.front') A.order('front'); else if (a === 'act.back') A.order('back'); else if (a === 'act.forward') A.order('forward'); else if (a === 'act.backward') A.order('backward');
      else if (a === 'act.lock') A.toggle('locked'); else if (a === 'act.hide') A.toggle('hidden'); else if (a === 'duplicate') A.duplicate(); else if (a === 'delete') A.remove();
    }));
    // links
    body.querySelectorAll('[data-link]').forEach((i) => i.addEventListener('change', () => {
      apply(() => ADS.proto.setLink(first.id, i.dataset.link, i.value));
      P.render();
    }));
    body.querySelectorAll('[data-item]').forEach((i) => i.addEventListener('change', () => { apply(() => ADS.proto.setItemTarget(first.id, Number(i.dataset.item), i.value)); }));
    const pi = body.querySelector('#pickIcon'); if (pi) pi.addEventListener('click', () => iconPicker(first, def));
    const pim = body.querySelector('#pickImage'); if (pim) pim.addEventListener('click', () => ADS.app.pickImage((file) => A.setImage(first.id, file)));
    const cim = body.querySelector('#clearImage'); if (cim) cim.addEventListener('click', () => { A.clearImage(first.id); P.render(); });
  }

  /* update values that change while dragging (geometry) without rebuilding the panel */
  P.sync = function () {
    if (!body) return;
    const els = S().selected();
    if (els.length !== 1) return;
    const e = els[0];
    body.querySelectorAll('[data-geom]').forEach((i) => { if (document.activeElement !== i) i.value = Math.round(e[i.dataset.geom] * 10) / 10; });
    const rs = body.querySelector('[data-rotset]'); if (rs && document.activeElement !== rs) rs.value = Math.round((e.rot || 0) * 10) / 10;
  };

  const localizedIcons = {
    home: ['בית', 'الرئيسية'], book: ['ספר', 'كتاب'], graduation: ['לימודים', 'دراسة'], trophy: ['גביע', 'كأس'],
    'bar-chart': ['תרשים', 'مخطّط'], bell: ['התראות', 'إشعارات'], user: ['פרופיל', 'ملف شخصي'], users: ['קבוצה', 'مجموعة'],
    heart: ['לב', 'قلب'], star: ['כוכב', 'نجمة'], settings: ['הגדרות', 'إعدادات'], check: ['סימון', 'علامة'],
    image: ['תמונה', 'صورة'], calendar: ['לוח שנה', 'تقويم'], bag: ['תיק', 'حقيبة'], cart: ['עגלה', 'عربة'],
    plus: ['הוספה', 'إضافة'], search: ['חיפוש', 'بحث'], mail: ['דואר', 'بريد'], lock: ['מנעול', 'قفل'],
    shield: ['מגן', 'درع'], paw: ['טביעת כף', 'بصمة مخلب'], leaf: ['עלה', 'ورقة شجر'], play: ['ניגון', 'تشغيل'],
    folder: ['תיקייה', 'مجلّد'], phone2: ['טלפון', 'هاتف'], clock: ['שעון', 'ساعة'], pin: ['מיקום', 'موقع'],
    rocket: ['טיל', 'صاروخ'], clipboard: ['לוח משימות', 'قائمة مهام'], grid: ['רשת', 'شبكة']
  };
  function iconName(icon) {
    return localizedIcons[icon] ? ADS.i18n.pick(localizedIcons[icon]) : t('prop.iconNumber', { n: ADS.iconNames.indexOf(icon) + 1 });
  }

  /* ---- icon picker popover ---- */
  function iconPicker(el, def) {
    const names = ADS.iconNames.filter((n) => !/^(sparkles|smile|award|lightning|cube|check2|reset|home2|warning)$/.test(n));
    const cur = val(el, def, 'icon');
    const m = ADS.modal.open({
      title: t('prop.icon'), size: 'sm',
      body: '<input class="ui-input" id="icoSearch" type="search" placeholder="' + esc(t('lib.search')) + '" aria-label="' + esc(t('lib.search')) + '"><div class="ui-icon-grid" id="icoGrid"></div>',
      onMount(root) {
        const grid = root.querySelector('#icoGrid'), s = root.querySelector('#icoSearch');
        const draw = () => { const q = s.value.trim().toLowerCase(); grid.innerHTML = names.filter((n) => !q || iconName(n).toLowerCase().includes(q) ).map((n) => '<button type="button" class="ui-icon-b' + (n === cur ? ' on' : '') + '" data-n="' + n + '" title="' + esc(iconName(n)) + '" aria-label="' + esc(iconName(n)) + '">' + ADS.icon(n, 22) + '</button>').join(''); };
        draw(); s.addEventListener('input', draw); s.focus();
        grid.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; A.setProp([el.id], 'icon', b.dataset.n, { key: undefined }); m.close(); P.render(); });
      },
    });
  }
})();
