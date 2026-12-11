/* e2e-devices.js — stage B-6: touch (drag, resize, rotate, pinch, library drag), phone/tablet layouts, PNG export on every engine
   (Safari-style failures degrade to an SVG download). Runs on Chromium, Firefox and WebKit: BROWSER=firefox node tests/e2e.js. Loaded by e2e.js. */
'use strict';
module.exports = function (T) {
  const { test, newPage, open, eq, ok, shot } = T;
  const proj = (p) => p.evaluate(() => JSON.parse(JSON.stringify(ADS.store.project)));
  /* a finger as a PointerEvent sequence (pointerType "touch"); all events go to the element the finger started on, like pointer capture does */
  const finger = (p, sel, from, to, opt) => p.evaluate(([sel, from, to, opt]) => {
    opt = opt || {};
    const target = typeof sel === 'string' ? document.querySelector(sel) : document.elementFromPoint(from[0], from[1]);
    const fire = (type, x, y, id, where) => (where || target).dispatchEvent(new PointerEvent(type, { pointerId: id || 1, pointerType: 'touch', isPrimary: !id || id === 1, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
    fire('pointerdown', from[0], from[1]);
    const n = opt.steps || 8;
    for (let i = 1; i <= n; i++) fire('pointermove', from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n, 1, opt.moveOn === 'document' ? document : target);
    fire('pointerup', to[0], to[1], 1, opt.moveOn === 'document' ? document : target);
  }, [sel, from, to, opt]);
  const centreOf = (p, sel) => p.locator(sel).first().evaluate((n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });

  return async function run() {
    await test('B14 touch: finger drag moves, handles resize and rotate, two fingers zoom, library drag by finger, tap selects (all engines)', async (errs) => {
      const p = await newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true }, errs); await open(p);
      await p.evaluate(() => ADS.actions.add('btn-filled', { x: 95, y: 200 }));
      const sel = '#canvasArea .ads-el[data-t="btn-filled"]';
      // tap selects (real touchscreen tap)
      await p.evaluate(() => ADS.store.select([])); const c0 = await centreOf(p, sel);
      await p.touchscreen.tap(c0[0], c0[1]); await p.waitForTimeout(150); ok((await p.evaluate(() => ADS.store.sel.length)) === 1, 'tap did not select');
      // drag
      const x0 = (await proj(p)).screens[0].elements[0].x; const c1 = await centreOf(p, sel);
      await finger(p, null, c1, [c1[0] + 60, c1[1] + 30]); ok((await proj(p)).screens[0].elements[0].x > x0 + 20, 'finger drag did not move');
      // resize with the SE handle
      const w0 = (await proj(p)).screens[0].elements[0].w; const h = await centreOf(p, '.frame.active .hdl-se');
      await finger(p, null, h, [h[0] + 50, h[1] + 20]); ok((await proj(p)).screens[0].elements[0].w > w0 + 20, 'finger resize did not grow the element');
      // rotate with the handle
      await p.waitForTimeout(250);
      const rh = await centreOf(p, '.frame.active .rot-h'); const el = await centreOf(p, sel);
      await finger(p, null, rh, [el[0] + 140, el[1]]); ok(Math.abs((await proj(p)).screens[0].elements[0].rot) > 20, 'finger rotate did not turn it');
      // two fingers: pinch out zooms in
      const z0 = await p.evaluate(() => ADS.ui.zoom);
      await p.evaluate(() => {
        const a = document.getElementById('canvasArea'), r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + 60;
        const fire = (t, id, x) => a.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, bubbles: true, clientX: x, clientY: cy, button: 0, buttons: t === 'pointerup' ? 0 : 1 }));
        fire('pointerdown', 1, cx - 40); fire('pointerdown', 2, cx + 40);
        for (let i = 1; i <= 6; i++) { fire('pointermove', 1, cx - 40 - i * 12); fire('pointermove', 2, cx + 40 + i * 12); }
        fire('pointerup', 1, cx - 112); fire('pointerup', 2, cx + 112);
      });
      ok((await p.evaluate(() => ADS.ui.zoom)) > z0 * 1.2, 'pinch did not zoom in');
      // library: a held finger drags a component onto the screen
      await p.locator('#libPanel .ptab[data-tab="components"]').click().catch(() => {});
      const n0 = (await proj(p)).screens[0].elements.length;
      await p.locator('.ui-item[data-type="btn-outline"]').scrollIntoViewIfNeeded(); const it = await centreOf(p, '.ui-item[data-type="btn-outline"]'); const fr = await centreOf(p, '#canvasArea');
      await p.evaluate(([it, to]) => {
        const b = document.querySelector('.ui-item[data-type="btn-outline"]');
        const ev = (t, x, y, tg) => (tg || b).dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1 }));
        ev('pointerdown', it[0], it[1]);
        return new Promise((res) => setTimeout(() => { for (let i = 1; i <= 10; i++) ev('pointermove', it[0] + (to[0] - it[0]) * i / 10, it[1] + (to[1] - it[1]) * i / 10, document); ev('pointerup', to[0], to[1], document); res(); }, 600));
      }, [it, fr]);
      await p.waitForFunction((n) => ADS.store.project.screens[0].elements.length === n + 1, n0, { timeout: 4000 });
      await p.context().close();
    });

    await test('B15 phone + tablet layouts: no sideways scroll, panels become drawers up to 900px, rotating re-fits, entry screen fits', async (errs) => {
      for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['tablet-portrait', { width: 820, height: 1180 }], ['tablet-landscape', { width: 1180, height: 820 }]]) {
        const p = await newPage({ viewport: vp, hasTouch: true }, errs); await open(p);
        await p.evaluate(() => ADS.app.openExample('petcare')); await p.waitForTimeout(300);
        const m = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, libX: document.querySelector('#libPanel').getBoundingClientRect().left, libW: document.querySelector('#libPanel').getBoundingClientRect().width, vw: innerWidth, canvasW: document.getElementById('canvasArea').getBoundingClientRect().width }));
        ok(m.over <= 0, name + ' scrolls sideways by ' + m.over);
        if (vp.width <= 900) {
          ok(m.libX >= m.vw - 2 || m.libX + m.libW <= 2, name + ': library should be an off-screen drawer'); ok(m.canvasW >= vp.width - 4, name + ' canvas should use the full width: ' + m.canvasW);
          await p.locator('#btnLibToggle').click();
          await p.waitForFunction(() => {
            const drawer = document.querySelector('#libPanel');
            const r = drawer.getBoundingClientRect();
            return !drawer.inert && r.left >= 0 && r.right <= innerWidth + 1;
          }, null, { timeout: 3000 });
          await p.locator('#scrim').click({ position: { x: 5, y: 300 } }).catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(300);
          ok(!(await p.evaluate(() => document.body.classList.contains('lib-open'))), name + ': drawer closes');
        } else ok(m.canvasW < vp.width - 300, name + ': panels stay docked on wide screens');
        // toolbar fully inside the viewport
        ok(await p.evaluate(() => [...document.querySelectorAll('.topbar button')].filter((b) => b.offsetParent).every((b) => { const r = b.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; })), name + ': toolbar button outside the viewport');
        if (name === 'tablet-portrait') {
          // rotate the tablet: the canvas is fitted again
          const z = await p.evaluate(() => ADS.ui.zoom); await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(500);
          const z2 = await p.evaluate(() => ADS.ui.zoom); ok(Math.abs(z2 - z) > 0.01, 'zoom was not re-fitted after rotating (' + z + ' → ' + z2 + ')');
        }
        await shot(p, '20-' + name);
        await p.context().close();
      }
      // entry screen on a phone
      const q = await newPage({ viewport: { width: 390, height: 700 }, hasTouch: true, welcome: true }, errs); await open(q); await q.waitForSelector('.ui-welcome');
      ok(await q.evaluate(() => { const b = document.querySelector('.wl-box').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), 'entry screen overflows on a phone');
      ok(await q.locator('[data-act="enter"]').isVisible(), 'enter button visible without scrolling');
      await q.context().close();
    });

    await test('B16 PNG export on this engine: every example screen renders (not blank), overview + ZIP work, a refused canvas falls back to SVG', async (errs) => {
      const p = await newPage({}, errs); await open(p);
      const r = await p.evaluate(async () => {
        const out = [];
        for (const e of ADS.examples.list) {
          const pr = ADS.examples.build(e.id, 'he');
          for (const s of pr.screens.slice(0, 2)) {
            const blob = await ADS.exporter.screenPNG(pr, s, 1);
            const bmp = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
            const d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) ink++;
            out.push({ id: e.id, w: bmp.width, h: bmp.height, ink: Math.round(ink / (d.length / 16) * 100) });
          }
        }
        const pr = ADS.examples.build('petcare', 'he'); const ov = await ADS.exporter.overviewPNG(pr, 1.5); const zip = await ADS.exporter.allPNGZip(pr, 1);
        const head = new Uint8Array(await zip.arrayBuffer()).slice(0, 4);
        return { out, ov: ov.size, zipOk: head[0] === 0x50 && head[1] === 0x4b, zip: zip.size };
      });
      r.out.forEach((x) => { eq([x.w, x.h], [390, 844], x.id + ' size'); ok(x.ink > 8, x.id + ' PNG looks blank (' + x.ink + '% ink)'); });
      ok(r.ov > 20000 && r.zipOk && r.zip > 50000, 'overview / zip: ' + JSON.stringify([r.ov, r.zip]));
      // UI path: a download with the .png name (an ASCII project name: headless browsers report non-ASCII download names as just "download")
      await p.evaluate(() => ADS.app.openExample('petcare'));
      const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('png'))]);
      ok(/\.png$|^download$/.test(dl.suggestedFilename()), dl.suggestedFilename());   // headless Chromium reports non-ASCII names as "download"
      // a browser that refuses to read the canvas back (tainted) → SVG download + explanation, no crash
      await p.evaluate(() => { ADS.exporter.screenPNG = async () => { const e = new Error('tainted'); e.code = 'tainted'; throw e; }; });
      const [dl2] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => ADS.exporter.run('png'))]);
      ok(/\.svg$|^download$/.test(dl2.suggestedFilename()), 'fallback file ' + dl2.suggestedFilename());
      await p.waitForSelector('.ui-toast');
      await p.context().close();
    });

    await test('B17 canvas fit stays stable across examples, screen strip toggles and viewport changes', async (errs) => {
      const p = await newPage({ viewport: { width: 1440, height: 900 } }, errs); await open(p);
      const sample = () => p.evaluate(async () => {
        const stage = document.getElementById('stage'), area = document.getElementById('canvasArea');
        const state = () => {
          const phone = area.querySelector('.frame.active .device').getBoundingClientRect();
          const width = stage.clientWidth, height = stage.clientHeight;
          return {
            id: ADS.store.activeId, zoom: ADS.ui.zoom, width, height,
            phone: [phone.x, phone.y, phone.width, phone.height],
            panels: ['libPanel', 'propPanel'].map(id => {
              const panel = document.getElementById(id);
              return [panel.offsetWidth, panel.offsetHeight];
            })
          };
        };
        const samples = [];
        for (let i = 0; i < 8; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          samples.push(state());
        }
        return samples;
      });
      const stableFit = async (id) => {
        const snapshots = await sample(), last = snapshots.at(-1);
        snapshots.slice(-5).forEach(snapshot => eq(snapshot, last, 'layout kept changing after it should have settled'));
        eq(last.id, id, 'active screen changed during fit');
        const expected = Math.min(last.width / 442, last.height / 896);
        eq(last.zoom, expected, 'fit uses the stage dimensions');
        ok(last.zoom > .5, 'the phone opened at overview size');
        ok(Math.abs(last.phone[3] - 872 * expected) < 1, 'phone height does not match fitted zoom');
        return last;
      };

      for (const [lang, example] of [['he', 'studyflow'], ['ar', 'safeway'], ['ar', 'petcare']]) {
        await p.evaluate(lang => ADS.app.switchUiLang(lang), lang);
        // Opening a new example from the overview used to carry over the tiny all-screens zoom.
        await p.locator('#scrAll').click();
        await p.evaluate(id => ADS.app.openExample(id), example);
        eq(await p.locator('#scrAll').getAttribute('aria-pressed'), 'false');
        eq(await p.locator('#canvasArea .frame').count(), 1);
        const thumbnail = p.locator('.ui-scr-thumb').nth(2);
        const selected = await thumbnail.getAttribute('data-open');
        await thumbnail.click();
        const toggle = p.locator('#scrCompact');
        const toggleNode = await toggle.elementHandle();
        const thumbnailNode = await p.locator('.ui-scr-box > .ads-screen').first().elementHandle();
        for (let i = 0; i < 4; i++) {
          await toggle.click();
          await stableFit(selected);
          ok(await toggleNode.evaluate(el => el.isConnected), 'the strip toggle was replaced during collapse');
          ok(await thumbnailNode.evaluate(el => el.isConnected), 'the thumbnail was rebuilt during collapse');
        }
        for (const width of [1101, 1100, 820, 390, 1440]) {
          await p.setViewportSize({ width, height: 900 });
          await stableFit(selected);
        }
        const before = await stableFit(selected);
        await p.setViewportSize({ width: 1440, height: 901 });
        const after = await stableFit(selected);
        ok(after.phone[3] - before.phone[3] > .5 && after.phone[3] - before.phone[3] < 1.5, 'fit should follow a one-pixel window resize');
        await p.setViewportSize({ width: 1440, height: 900 });
      }

      // Keep the point under the center of the viewport when changing the strip at manual zoom.
      await p.evaluate(() => {
        ADS.canvas.setZoom(1.5);
        document.getElementById('canvasArea').scrollTop = 220;
      });
      await p.locator('#scrCompact').click();
      await sample();
      eq(await p.evaluate(() => ADS.ui.zoom), 1.5);
      eq(await p.locator('#canvasArea').evaluate(el => el.scrollTop), 216);
      await p.context().close();
    });
  };
};
