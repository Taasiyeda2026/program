/* e2e-examples.js — stage B-3: the five example projects have their own identity (logo, palette, illustrations),
   are built only from library components and survive sanitising, export and the studio UI. Loaded by e2e.js. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot } = T;
  return async function run() {
    await test('B8 examples: unique logo + palette per product, own illustrations, library components only, safe SVG, export keeps the art', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const r = await p.evaluate(() => {
        const R = ADS.registry, out = [];
        for (const lang of ['he', 'ar']) for (const e of ADS.examples.list) {
          const x = ADS.examples.build(e.id, lang);
          const clean = ADS.store.sanitizeProject(JSON.parse(JSON.stringify(x)));
          const c = clean.project;
          const els = c.screens.flatMap((s) => s.elements);
          const imgs = els.filter((el) => el.props.imageId);
          const html = c.screens.map((s) => R.screenHTML(s, c, { mode: 'static', lang })).join('');
          out.push({
            lang, id: e.id, warnings: clean.warnings.length,
            logo: c.brand.logo && c.brand.logo.kind, logoSvg: c.brand.logo && c.brand.logo.svg,
            primary: c.brand.palette.primary, secondary: c.brand.palette.secondary,
            unknown: els.filter((el) => !R.get(el.type)).map((el) => el.type),
            images: imgs.length, imagesResolved: imgs.filter((el) => c.assets[el.props.imageId]).length,
            assets: Object.keys(c.assets).length, assetMimes: [...new Set(Object.values(c.assets).map((a) => a.mime))],
            dataImgInHtml: (html.match(/<img[^>]+src="data:image\/svg\+xml/g) || []).length,
            placeholdersLeft: (html.match(/pic-ph/g) || []).length,
            evil: /<script|onload=|foreignObject|javascript:|https?:\/\//i.test((Object.values(c.assets).map((a) => atob(a.data.split(',')[1])).join('') + (c.brand.logo ? c.brand.logo.svg : '')).replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')),
            lockup: els.some((el) => el.type === 'brand-lockup') || els.some((el) => el.type === 'brand-logo'),
          });
        }
        return out;
      });
      eq(r.length, 10);
      const he = r.filter((x) => x.lang === 'he');
      eq(new Set(he.map((x) => x.logoSvg)).size, 5, 'every product has its own logo');
      eq(new Set(he.map((x) => x.primary)).size, 5, 'distinct primary colours');
      eq(new Set(he.map((x) => x.secondary)).size, 5, 'distinct secondary colours');
      r.forEach((x) => {
        eq(x.logo, 'svg', x.id + ' logo'); eq(x.warnings, 0, x.id + ' sanitiser warnings'); eq(x.unknown, [], x.id + ' uses components that are not in the library');
        ok(x.images >= 3, x.id + ' needs product illustrations, has ' + x.images); eq(x.imagesResolved, x.images, x.id + ' dangling image refs');
        ok(x.assets >= 2 && x.assets <= x.images, x.id + ' assets deduplicated: ' + x.assets); eq(x.assetMimes, ['image/svg+xml']);
        eq(x.dataImgInHtml >= x.images, true, x.id + ' illustrations rendered as <img>'); eq(x.evil, false, x.id + ' art contains script / external refs'); ok(x.lockup, x.id + ' shows its logo');
      });
      // the first screen of each example shows the logo (lockup or brand-logo) and the right assets reach the exported prototype
      const exp = await p.evaluate(async () => {
        const out = [];
        for (const e of ADS.examples.list) {
          const x = ADS.examples.build(e.id, 'he');
          const html = await ADS.exporter.htmlPrototype(x);
          out.push({ id: e.id, size: html.length, svgImgs: (html.match(/data:image\/svg\+xml;base64/g) || []).length, scripts: (html.match(/<script/g) || []).length, ext: /(src|href)=["']https?:/i.test(html) });
        }
        return out;
      });
      exp.forEach((x) => { ok(x.svgImgs >= 3, x.id + ' export lost the artwork (' + x.svgImgs + ')'); eq(x.ext, false, x.id + ' export references the network'); ok(x.size < 900000, x.id + ' export size ' + x.size); });
      // open each example through the UI and screenshot its first screen
      for (const id of ['beautyme', 'studyflow', 'smartshop', 'safeway', 'petcare']) {
        await p.locator('#libPanel .ptab[data-tab="examples"]').click(); if(await p.locator('.gallery-back').count()) await p.locator('.gallery-back').click(); await p.locator('[data-example-group="' + id + '"]').click(); await p.locator('[data-ex="' + id + '"]').click(); await p.waitForTimeout(400);
        const l = await p.locator('.frame.active .ads-el').count(); ok(l >= 5, id + ' elements on canvas');
        const broken = await p.locator('.frame.active img').evaluateAll((a) => a.filter((i) => !i.complete || i.naturalWidth === 0).length); eq(broken, 0, id + ' broken images on canvas');
        if (id === 'petcare') await shot(p, '17-example-petcare');
      }
      await p.context().close();
    });
  };
};
