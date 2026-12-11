/* styles.js — CSS of the visual components. Kept in JS so that the exact same stylesheet can be injected
   into the editor, the live preview, the exported HTML prototype and the PNG exporter (works from file:// too). */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  ADS.elementCSS = `
.ads-screen{position:absolute;left:0;top:0;width:390px;height:844px;overflow:hidden;direction:rtl;font-family:Arial,"Noto Sans Hebrew","Noto Sans Arabic",Tahoma,sans-serif;font-size:14px;line-height:1.35;-webkit-font-smoothing:antialiased}
.ads-screen *{box-sizing:border-box}
.ads-el{position:absolute}
.ads-c{position:absolute;inset:0;color:var(--tc);line-height:1.35}
.ads-c>*{width:100%;height:100%}
.ads-c .ico{flex:none;display:block}
.ads-c b{font-weight:700}
.ads-c s{text-decoration:line-through}
.ads-c input,.ads-c textarea{font:inherit}
.ads-status{position:absolute;top:0;left:0;right:0;height:44px;display:flex;align-items:center;justify-content:space-between;padding:6px 26px 0;font-size:14px;font-weight:700;color:var(--text);z-index:900;pointer-events:none;direction:ltr}
.ads-status-r{display:flex;gap:5px;align-items:center}
.ads-reception{width:15px;height:11px;display:flex;align-items:flex-end;gap:2px;color:inherit}
.ads-reception b{display:block;width:3px;border-radius:1px;background:currentColor}
.ads-reception b:nth-child(1){height:4px}.ads-reception b:nth-child(2){height:6px}.ads-reception b:nth-child(3){height:8px}.ads-reception b:nth-child(4){height:11px}

.ads-homebar{position:absolute;bottom:7px;left:50%;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--text);opacity:.55;z-index:900;pointer-events:none}
.c-err{display:grid;place-items:center;background:#fdecea;color:#b42318;font-weight:700}
.surf{background:var(--finish,var(--bgc,var(--fill)));color:var(--tc);border:var(--sw) solid var(--stroke);border-radius:var(--r);box-shadow:var(--sh)}
.row{display:flex;align-items:center;gap:8px;min-width:0}
.col{display:flex;flex-direction:column;min-width:0}
.cc{display:flex;align-items:center;justify-content:center}
.grow{flex:1;min-width:0}
.ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.clamp2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.clip{overflow:hidden}.rel{position:relative}.abs{position:absolute}.fullc{width:100%;height:100%}
.mut{opacity:.62}.t-sm{font-size:.86em}.t-md{font-size:1.07em}.t-lg{font-size:1.2em;font-weight:700}.t-xl{font-size:1.55em;font-weight:800}
.lh1{line-height:1.2}.lh2{line-height:1.45}
.dashed{border-style:dashed}
.num{font-weight:700;font-variant-numeric:tabular-nums}
.divl{display:block;height:2px;border-radius:2px;background:var(--fill);width:100%;margin:auto 0}
.divl.thick{height:6px;background:var(--text);margin:4px 0;flex:none;opacity:.85}
/* navigation */
.bar{padding:0 10px;gap:8px;align-items:center}
.ib{width:40px;height:40px;display:grid;place-items:center;border-radius:50%;flex:none}
.sbox{height:40px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.22);gap:8px}
.nb{justify-content:space-around;padding:6px 4px 14px;align-items:flex-start;gap:0}
.nbi{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--tc);padding:6px 0;font-size:.95em;min-width:0}
.nbi span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nbi.on{color:var(--primary);font-weight:700}
.nb-fab{align-items:center;padding-bottom:12px}.nb-fab .nbi{align-self:flex-end}
.fabc{align-self:flex-start!important}
.fabdot{width:58px;height:58px;border-radius:50%;background:var(--button);color:var(--on-button);display:grid;place-items:center;margin-top:-26px;box-shadow:0 6px 16px rgba(20,40,70,.3)}
.nb-float{padding:6px;align-items:center}.nb-float .nbi{padding:0}
.nbc{width:46px;height:46px;border-radius:50%;display:grid;place-items:center}
.nb-float .on .nbc{background:var(--primary);color:var(--on-primary)}
.nb-pill{align-items:center;padding-bottom:10px}
.nbp{display:flex;align-items:center;gap:6px;padding:9px 14px;border-radius:22px}
.nb-pill .on .nbp{background:var(--tint);color:var(--primary)}
.nb-pill .nbi:not(.on) .nbp span{display:none}
.side{overflow:hidden;padding:0}
.sidehead{background:var(--primary);color:var(--on-primary);padding:30px 18px 22px;display:flex;gap:12px;align-items:center}
.sidelist{padding:10px;gap:2px;flex:1}
.sidei{padding:12px;border-radius:12px;color:var(--tc);gap:12px}
.sidei.on{background:var(--tint);color:var(--primary);font-weight:700}
.avatar{width:46px;height:46px;border-radius:50%;background:var(--tint);color:var(--primary);display:grid;place-items:center;flex:none;overflow:hidden;font-weight:700}
.avatar.sm{width:34px;height:34px}.avatar.xs{width:26px;height:26px;font-size:.8em}.avatar.big{width:62px;height:62px}
.avatar.ring{border:3px solid var(--surface);box-shadow:0 2px 8px rgba(0,0,0,.18)}
.avatar .pic{width:100%;height:100%}
.tabs{padding:0;gap:0;align-items:stretch}
.tab{flex:1;display:grid;place-items:center;text-align:center;color:var(--tc);border-bottom:3px solid transparent;font-weight:600;min-width:0;padding:0 4px}
.tab.on{color:var(--primary);border-color:var(--primary)}
.seg{padding:4px;gap:0}
.segi{flex:1;text-align:center;padding:9px 6px;border-radius:calc(var(--r) - 4px);font-weight:600;min-width:0}
.segi.on{background:var(--surface);box-shadow:0 1px 4px rgba(0,0,0,.16);color:var(--primary)}
.steps{display:flex;align-items:flex-start;justify-content:space-between;padding-top:4px}
.stp{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;min-width:0}
.stp:not(:last-child)::after{content:"";position:absolute;top:19px;inset-inline-start:50%;width:100%;height:3px;background:var(--line);margin-inline-start:15px}
.stp.done:not(:last-child)::after{background:var(--ac,var(--primary))}
.stpn{width:32px;height:32px;border-radius:50%;background:var(--line);color:var(--text);display:grid;place-items:center;font-weight:700;z-index:1;font-size:.9em;margin-top:3px}
.stp.done .stpn,.stp.cur .stpn{background:var(--ac,var(--primary));color:var(--ft,#fff)}
.stpl{font-size:.92em;max-width:100%;color:var(--tc)}
.dots{display:flex;gap:8px;align-items:center;justify-content:center}
.dots i{width:9px;height:9px;border-radius:50%;background:var(--tc);opacity:.45}
.dots i.on{width:24px;border-radius:6px;background:var(--ac,var(--primary));opacity:1}
.dots.abs{position:absolute;bottom:10px;left:0;right:0;height:auto;width:auto}
.dots.abs i{background:#fff;opacity:.55}.dots.abs i.on{opacity:1}
.cats{gap:10px;padding:8px 12px;align-items:flex-start}
.cat{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;font-size:.9em;color:var(--text);min-width:0}
.catc{width:56px;height:56px;border-radius:var(--r);background:var(--bgc,var(--fill));color:var(--text);display:grid;place-items:center}
.cat.on .catc{background:var(--primary);color:var(--on-primary)}.cat.on{font-weight:700}
.hotspot{width:100%;height:100%}
.hs-edit{background:rgba(47,91,214,.16);border:2px dashed rgba(47,91,214,.85);border-radius:8px;display:grid;place-items:center;font-size:12px;color:#1d3fa3;font-weight:700}
.show-hs .hotspot,.show-hs .has-link>.ads-c{outline:2px dashed rgba(47,91,214,.9);outline-offset:-2px;background:rgba(47,91,214,.12)}
/* buttons */
.btn{display:flex;align-items:center;justify-content:center;gap:8px;padding:0 18px;white-space:nowrap}
.btn.spread{justify-content:space-between}
.arrowc{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.22);display:grid;place-items:center;flex:none}
.btn.grad{background:linear-gradient(135deg,var(--fill),var(--accent))}
.txtlink{color:var(--tc)}
.fav.on svg{fill:currentColor}
.split{gap:10px;align-items:stretch}
.split .btn{border-radius:var(--r)}
.splito{border:2px solid var(--fill);color:var(--fill);border-radius:var(--r);display:flex;align-items:center;justify-content:center;font-weight:700}
.tile-card{gap:4px;padding:5px;text-align:center}
.tile-card .tilei{width:50px;height:50px;background:none;box-shadow:none}
.tile-card .tile-label{width:100%;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-line;line-height:1.12}
.ads-c .tile-card .tilei{background:none}
.nb-fab .nbi.on{background:linear-gradient(145deg,color-mix(in srgb,var(--primary),white 25%),var(--primary));color:var(--on-primary);border-radius:14px}
.nb-fab .fabdot{background:linear-gradient(155deg,#a7ebf3,var(--primary) 69%);box-shadow:inset 0 1px 1px #fff,0 5px 10px #135b7e44}
.tilei{width:44px;height:44px;border-radius:12px;background:var(--tint);color:var(--primary);display:grid;place-items:center;flex:none}
.tilei.big{width:54px;height:54px;border-radius:15px}.tilei.sm{width:32px;height:32px;border-radius:10px}
.btn .tilei.big{background:rgba(255,255,255,.2);color:inherit}
/* text & content */
.tx{display:flex;align-items:center}.tx.top{align-items:flex-start}
.tx>span{flex:1;min-width:0;text-align:var(--al,start)}
.qm{font-size:2.2em;line-height:.6;color:var(--primary);opacity:.5}
.chips{flex-wrap:wrap;gap:8px;align-content:flex-start}
.chipx{padding:5px 12px;border-radius:var(--r);background:var(--bgc,var(--fill));color:var(--tc);font-size:.92em;white-space:nowrap;border:1px solid var(--stroke)}
.chips.sel .opt2{background:var(--surface);border:1.5px solid var(--line);color:var(--text)}
.chips.sel .opt2.on{background:var(--ac,var(--primary));color:var(--ft,#fff);border-color:var(--ac,var(--primary))}
.chipx.ing{display:inline-flex;align-items:center;gap:4px;border:0}.chipx.ing.good{background:#e3f6ea;color:#17653a}.chipx.ing.bad{background:#fde7e4;color:#a02318}
.dot-s{width:9px;height:9px;border-radius:50%;background:#22a45d;flex:none}
.hero{padding:20px 22px;gap:6px;justify-content:center;position:relative;overflow:hidden}
.herob{align-self:flex-start;margin-top:10px;background:var(--surface);color:var(--primary);padding:8px 20px;border-radius:99px;font-weight:700;font-size:.95em;position:relative;z-index:1}
.orb{position:absolute;border-radius:50%;background:rgba(255,255,255,.16)}
.o1{width:150px;height:150px;inset-inline-end:-36px;top:-46px}.o2{width:96px;height:96px;inset-inline-end:70px;bottom:-44px}
.hero>*:not(.orb){position:relative;z-index:1}
.disc{width:78px;height:78px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:1.35em;line-height:1;flex:none}
.disc small{font-size:.5em;font-weight:700;margin-top:2px}
.mi{display:grid;place-items:center}
.warn{border-inline-start:6px solid #f0a000}
.lst{overflow:hidden;padding:0}
.li{display:flex;align-items:center;gap:12px;padding:0 14px;flex:1;border-bottom:1px solid var(--line);min-height:34px}.li:last-child{border-bottom:0}
.lst.nolines{padding:6px 4px}.lst .li .ico{color:var(--primary)}
.lst .li>.ico:last-child{color:var(--muted)}
.cbx{width:22px;height:22px;border-radius:7px;border:2px solid var(--muted);display:grid;place-items:center;color:transparent;flex:none}
.cbx.on{background:var(--ac,var(--primary));border-color:var(--ac,var(--primary));color:var(--ft,var(--on-primary))}
.cbx.big{width:26px;height:26px;border-radius:50%}
.surf:has(.cbx.on) .lbl,.row:has(.cbx.on)>.lbl{text-decoration:line-through;opacity:.55}
.num{background:var(--primary);color:var(--on-primary);width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:.9em;flex:none}
.stepper .num,.mini-step .num,.stepper b.num{background:none;color:inherit;width:auto;height:auto;display:block;border-radius:0}
.divt{gap:12px;color:var(--tc)}.divt i{flex:1;height:1px;background:var(--fill);opacity:.7}.divt span{font-size:.95em}
.fullc svg{display:block}
.logo{overflow:hidden}.logo .pic{width:100%;height:100%}
.logo-ph{width:100%;height:100%;display:grid;place-items:center;background:var(--primary);color:var(--on-primary);border-radius:inherit;font-weight:800;font-size:2.2em}
.lk{width:48px;height:48px;border-radius:12px;overflow:hidden;flex:none;display:block}
.lk .logo-ph{font-size:1.4em;border-radius:12px}
/* inputs */
.fld{padding:0 14px;gap:10px;display:flex;align-items:center}
.inp{flex:1;min-width:0;border:0;background:transparent;outline:0;color:inherit;height:100%;padding:0;width:100%}
.inp::placeholder{color:var(--tc);opacity:.5}
textarea.inp{line-height:1.45;font-family:inherit}
.labeled{gap:6px}.labeled .lbl{font-weight:700}
.pre{font-weight:700;padding-inline-end:10px;border-inline-end:1px solid var(--line)}
.peek{opacity:.6;display:grid}
.ddl{position:relative;cursor:pointer}
.menu{display:none;position:absolute;top:calc(100% + 6px);inset-inline:0;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 26px rgba(0,0,0,.2);z-index:50;overflow:hidden}
.ddl.open .menu{display:block}
.mi2{padding:11px 14px}.mi2:hover{background:var(--tint)}
.grp{gap:10px;justify-content:center}
.opt{display:flex;align-items:center;gap:10px;min-height:28px}
.opt .cbx.on{background:var(--ac,var(--primary))}
.rdo{width:22px;height:22px;border-radius:50%;border:2px solid var(--muted);display:grid;place-items:center;flex:none}
.rdo i{width:10px;height:10px;border-radius:50%;background:transparent}
.opt.radio.on .rdo{border-color:var(--ac,var(--primary))}.opt.radio.on .rdo i{background:var(--ac,var(--primary))}
.swt{display:flex;align-items:center;padding:3px;border-radius:99px;background:#c4cdd6;flex:none;justify-content:flex-start;width:50px;height:30px}
.swt i{height:100%;aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);display:block}
.swt.on{background:var(--ac,var(--primary));justify-content:flex-end}.swt.sm{width:42px;height:24px}
.ads-c>.swt{width:100%;height:100%}
.sl{justify-content:center;gap:6px;touch-action:none;color:var(--tc)}
.slt{position:relative;height:6px;border-radius:99px;background:var(--line);margin-top:8px;flex:none}
.slf{position:absolute;top:0;bottom:0;inset-inline-start:0;width:var(--v);background:var(--ac,var(--primary));border-radius:99px}
.slh{position:absolute;top:50%;inset-inline-start:var(--v);width:24px;height:24px;border-radius:50%;background:var(--surface);border:3px solid var(--ac,var(--primary));transform:translate(50%,-50%);box-shadow:0 1px 4px rgba(0,0,0,.28)}
[dir=ltr] .slh{transform:translate(-50%,-50%)}
.cal{padding:12px 14px;gap:6px}.calh{height:32px}
.calg{display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:1fr;flex:1;align-content:stretch;min-height:0}
.dn{display:grid;place-items:center;font-size:.8em;color:var(--muted)}
.day{display:grid;place-items:center;border-radius:50%;width:min(100%,30px);height:min(100%,30px);justify-self:center;align-self:center;font-size:.92em}
.day.on{background:var(--ac,var(--primary));color:var(--ft,#fff);font-weight:700}
.stars{display:inline-flex;gap:2px}
.stars i{display:inline-block;color:var(--line);font-style:normal;line-height:0}
.stars i.on{color:#f5b50a}.stars i.on svg{fill:currentColor}
.rate .stars i.on{color:var(--ac,#f5b50a)}.rate .stars i svg{width:30px;height:30px}.rate .stars{gap:4px}
.stars.sm i svg{width:14px;height:14px}
.stepper{padding:0 6px;gap:0}
.sb{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--surface);color:var(--text);flex:none}
.mini-step{gap:8px;background:var(--tint);border-radius:99px;padding:4px 9px;color:var(--text)}
.mini-step>span{display:grid;place-items:center}
.otp{gap:10px}.otpb{flex:1;height:100%;font-weight:700}
.applyb{background:var(--primary);color:var(--on-primary);padding:8px 16px;border-radius:9px;font-weight:700;font-size:.92em}
/* media */
.pic{width:100%;height:100%;object-fit:cover;display:block}.pic.contain{object-fit:contain}
.pic-ph svg{width:100%;height:100%;display:block}
.shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.62),rgba(0,0,0,0) 62%)}
.ovl{position:absolute;inset-inline:0;bottom:0;padding:14px 16px;gap:2px}
.ovl2{position:absolute;inset-inline:0;bottom:30px;padding:0 18px;color:#fff;font-size:1.25em;font-weight:700}
.tagc{position:absolute;top:10px;inset-inline-start:10px;background:var(--primary);color:var(--on-primary);padding:3px 11px;border-radius:99px;font-size:.8em;font-weight:700}
.favc{position:absolute;top:8px;inset-inline-end:8px;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.94);color:#d92d20;display:grid;place-items:center}
.presence{position:absolute;bottom:5%;inset-inline-end:5%;width:17%;height:17%;border-radius:50%;background:#22a45d;border:3px solid var(--surface)}
.avs{gap:0}.av{width:44px;height:44px;border-radius:50%;border:3px solid var(--bg);margin-inline-start:-14px;display:grid;place-items:center;background:var(--tint);color:var(--primary);flex:none}
.avs .av:first-child{margin-inline-start:0}.av.a1{background:var(--secondary)}.av.a2{background:var(--accent);color:var(--on-accent)}.av.more{background:var(--bgc,var(--fill));color:var(--tc);font-weight:700;font-size:.85em}
.gal{display:grid;grid-template-columns:1.4fr 1fr;grid-template-rows:1fr 1fr;gap:8px;height:100%}.gal .g0{grid-row:span 2}
.mas{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:repeat(3,1fr);gap:8px;height:100%}
.m0{grid-area:1/1/3/2}.m1{grid-area:1/2/2/3}.m2{grid-area:1/3/4/4}.m3{grid-area:2/2/4/3}.m4{grid-area:3/1/4/2}
.strip{gap:10px;overflow:hidden;padding:0 12px}.st{flex:none;width:100px;height:100%}
.arr{position:absolute;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.88);color:#222;display:grid;place-items:center}
.arr.l{left:10px}.arr.r{right:10px}
.playb{position:absolute;inset:0;margin:auto;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.94);color:var(--primary);display:grid;place-items:center}
.dur{position:absolute;bottom:8px;inset-inline-end:8px;background:rgba(0,0,0,.72);color:#fff;border-radius:6px;padding:1px 8px;font-size:.8em}
.capt{padding:10px 14px;gap:2px}
.cam{background:var(--bgc,var(--fill));overflow:hidden}
.cam i{position:absolute;width:30px;height:30px;border:3px solid rgba(255,255,255,.9)}
.cc1{top:18px;left:18px;border-right:0!important;border-bottom:0!important;border-top-left-radius:9px}
.cc2{top:18px;right:18px;border-left:0!important;border-bottom:0!important;border-top-right-radius:9px}
.cc3{bottom:92px;left:18px;border-right:0!important;border-top:0!important;border-bottom-left-radius:9px}
.cc4{bottom:92px;right:18px;border-left:0!important;border-top:0!important;border-bottom-right-radius:9px}
.camc{position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.25)}
.camb{position:absolute;bottom:18px;inset-inline:0;justify-content:space-around}
.shut{width:64px;height:64px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 5px rgba(255,255,255,.85);display:block}
.cbtn{width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;display:grid;place-items:center}
/* cards & data */
.pbar{height:8px;border-radius:99px;background:var(--line);overflow:hidden;flex:none}
.pbar.big{height:12px}
.pbar i{display:block;height:100%;background:var(--ac,var(--primary));border-radius:99px}
.pgb{justify-content:center;gap:8px}
.addc{width:30px;height:30px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;flex:none}
.prio{background:#fde7e4;color:#a02318;padding:3px 11px;border-radius:99px;font-size:.8em;font-weight:700;white-space:nowrap}
.prio.soft{background:var(--tint);color:var(--primary)}
.followb{padding:7px 16px;border-radius:99px;background:var(--primary);color:var(--on-primary);font-weight:700;font-size:.9em;white-space:nowrap}
.followb.on{background:var(--tint);color:var(--primary)}
.badge-n{min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font-size:.78em;font-weight:700}
.medal{width:62px;height:62px;border-radius:50%;background:var(--surface);color:var(--primary);display:grid;place-items:center;flex:none;box-shadow:0 3px 10px rgba(0,0,0,.14)}
.datebox{width:58px;border-radius:14px;background:var(--primary);color:var(--on-primary);display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none;line-height:1.1}
.datebox b{font-size:1.6em}.datebox span{font-size:.8em;opacity:.9}
.cattag{align-self:flex-start;background:var(--tint);color:var(--primary);padding:2px 10px;border-radius:99px;font-size:.78em;font-weight:700}
.unread{width:10px;height:10px;border-radius:50%;background:var(--primary);display:block}
.coupon{overflow:hidden;position:relative}.perf{width:0;height:76%;border-inline-start:2px dashed rgba(255,255,255,.6);flex:none}
.cpcode{padding:0 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;flex:none;letter-spacing:.05em}
.paycard{padding:18px 20px;position:relative;overflow:hidden;background:linear-gradient(135deg,var(--fill),var(--accent))}
.chipg{width:42px;height:32px;border-radius:7px;background:linear-gradient(135deg,#f6d77a,#c9a03a);display:block}
.cover{background:linear-gradient(120deg,var(--primary),var(--accent))}
.statr{padding:10px 8px;gap:0;align-items:stretch}.statr .sep{border-inline-end:1px solid var(--line)}
.statr b{font-size:1.15em}
.nb0{padding:0 8px}
.ch-t{position:absolute;top:14px;inset-inline-start:16px;inset-inline-end:16px;font-size:1.05em;z-index:1}
.legend{inset-inline-end:14px;top:50%;transform:translateY(-50%);width:44%;gap:8px;display:flex;flex-direction:column}
.legend i{width:11px;height:11px;border-radius:3px;display:block;flex:none}
.legend .row{gap:7px}
.ringt{position:absolute;inset:0;gap:0}
.board{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:10px;height:100%}.bt{padding:6px}
.up{color:#17a05a;font-weight:700}
.lbr{padding:6px 4px;border-radius:12px}.lbr.first{background:var(--tint)}
.rank{width:24px;text-align:center;font-weight:800;color:var(--muted)}.lbr.first .rank{color:var(--primary)}
.tl{gap:0;justify-content:space-between;padding:4px 2px}
.tli{gap:14px;position:relative;flex:1}
.tld{width:14px;display:flex;justify-content:center;align-self:stretch;position:relative;flex:none}
.tld::before{content:"";position:absolute;top:50%;bottom:-50%;width:2px;background:var(--line);left:50%;margin-left:-1px}
.tld.last::before{display:none}
.tld i{width:14px;height:14px;border-radius:50%;background:var(--ac,var(--primary));border:3px solid var(--bg);box-shadow:0 0 0 2px var(--ac,var(--primary));position:relative;z-index:1;align-self:center;display:block;flex:none}
/* domain */
.shades{gap:10px;flex-wrap:wrap}
.shd{width:36px;height:36px;border-radius:50%;background:var(--sc);display:block;border:3px solid var(--surface);box-shadow:0 0 0 1px var(--line);flex:none}
.shd.on{box-shadow:0 0 0 3px var(--primary)}.shd.sm{width:22px;height:22px;border-width:2px}
.lips{gap:12px;align-items:flex-end}.lip{padding:6px 7px 2px;border-radius:12px;display:grid}.lip.on{background:var(--tint);box-shadow:0 0 0 2px var(--primary)}
.skin{gap:10px}.skg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;flex:1}
.skt{gap:6px;background:var(--bgc,var(--fill));border:1.5px solid transparent;border-radius:var(--r);color:var(--tc);font-size:.92em}
.skt.on,.pt.on{border-color:var(--stroke);background:var(--bg);box-shadow:0 0 0 2px var(--stroke)}
.pal{padding:14px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;align-content:center}
.pan{aspect-ratio:1;border-radius:50%;display:block;border:2px solid rgba(255,255,255,.15);width:100%;max-height:50px;justify-self:center}
.pan.on{box-shadow:0 0 0 3px #fff}
.stepr{gap:10px;min-height:34px}
.size{min-width:44px;height:42px;padding:0 8px;border:1.5px solid var(--stroke);border-radius:var(--r);display:grid;place-items:center;font-weight:700;color:var(--tc)}
.size.on{background:var(--ac,var(--primary));border-color:var(--ac,var(--primary));color:var(--ft,#fff)}
.ost{gap:2px;align-items:center}.ostep{flex:1;gap:6px;color:var(--muted);position:relative;min-width:0}
.ostep:not(:last-child)::after{content:"";position:absolute;top:19px;inset-inline-start:50%;width:100%;height:3px;background:var(--line);margin-inline-start:20px}
.ostep.done:not(:last-child)::after{background:var(--ac,var(--primary))}
.osc{width:38px;height:38px;border-radius:50%;background:var(--line);display:grid;place-items:center;z-index:1;font-weight:700;color:var(--text)}
.ostep.done{color:var(--text)}.ostep.done .osc{background:var(--ac,var(--primary));color:var(--ft,#fff)}
.timer{gap:8px;justify-content:center}.tbox{flex:1;padding:8px 4px;background:var(--ac,var(--primary));color:var(--ft,#fff);border:0;border-radius:var(--r)}
.tt{padding:8px;gap:5px;overflow:hidden}.ttr{gap:5px;flex:1;align-items:stretch}.ttr.th{flex:.55}
.ttn{width:20px;display:grid;place-items:center;font-size:.8em;color:var(--muted);flex:none}
.ttc{flex:1;display:grid;place-items:center;border-radius:8px;font-size:.78em;text-align:center;min-width:0;overflow:hidden;padding:2px;line-height:1.1}
.th .ttc{font-weight:800;color:var(--primary);font-size:.95em}
.hw{gap:10px;min-height:30px}
.grade{width:54px;height:54px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;font-size:1.3em;font-weight:800;flex:none}
.subg{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:10px;height:100%}.subg .surf{padding:6px}
.qopt{gap:12px;padding:11px 12px;border:1.5px solid var(--line);border-radius:12px;display:flex;align-items:center;flex:1;max-height:48px}
.qopt.on{border-color:var(--primary);background:var(--tint)}.qopt.on .rdo{border-color:var(--primary)}.qopt.on .rdo i{background:var(--primary)}
.flash{padding:16px;gap:10px;text-align:center;position:relative}
.flash .back{display:none}.flash.on .front{display:none}.flash.on .back{display:block}.flash .hint{position:absolute;bottom:10px;inset-inline-end:12px;opacity:.7}
.sdot{width:30px;height:30px;border-radius:50%;background:var(--line);display:grid;place-items:center;color:var(--ft,#fff)}.sdot.on{background:var(--ac,var(--primary))}
.ptype{gap:10px}.pt{flex:1;gap:6px;background:var(--bgc,var(--fill));border:1.5px solid transparent;border-radius:var(--r);color:var(--tc);font-size:.95em}
.ftime{width:52px;color:var(--primary)}.feed{gap:10px;min-height:32px}
.healthb{padding:8px 4px;border-radius:12px;background:var(--tint);text-align:center;gap:2px}
.adoptb{padding:7px 16px;border-radius:99px;font-weight:700;align-self:flex-start;gap:6px;font-size:.9em}
.alertb{align-self:flex-start;margin-top:4px;background:rgba(255,255,255,.22);padding:7px 20px;border-radius:99px;font-weight:700}
.sos{width:68%;height:68%;border-radius:50%;font-weight:800;position:relative;z-index:2;letter-spacing:.04em}
.ring{position:absolute;border-radius:50%;border:3px solid #d92d20;opacity:.35}.r1{width:84%;height:84%}.r2{width:100%;height:100%;opacity:.18}
.callb{width:44px;height:44px;border-radius:50%;background:#22a45d;color:#fff;display:grid;place-items:center;flex:none}
.riskbar{height:12px;border-radius:99px;background:linear-gradient(to left,#d92d20,#f0a000,#22a45d);position:relative;flex:none}
.riskbar .mark,.co2 i{position:absolute;top:50%;width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid var(--text);transform:translate(50%,-50%);display:block}
[dir=ltr] .riskbar .mark,[dir=ltr] .co2 i{transform:translate(-50%,-50%)}
.co2{height:12px;border-radius:99px;background:linear-gradient(to left,#d92d20,#f0a000,#22a45d);position:relative;flex:none}
.co2 i{inset-inline-start:0}
.mappin{position:absolute;background:var(--stroke);color:#fff;padding:3px 11px;border-radius:99px;font-size:.85em}
.you{position:absolute;top:44%;inset-inline-start:34%;color:#d92d20}
.rte{align-items:center;padding:2px 0;gap:0;align-self:stretch;justify-content:center}.rte i{width:12px;height:12px;border-radius:50%;border:3px solid var(--primary);display:block}.rte i.end{background:var(--primary)}
.rte .vl{width:2px;flex:1;background:var(--line);display:block;min-height:20px}
.arr{}.lnum{background:var(--primary);color:var(--on-primary);min-width:38px;text-align:center;padding:3px 8px;border-radius:8px;font-weight:700}
.ticket{overflow:hidden}.perf2{height:80%;border-inline-start:2px dashed var(--line);flex:none}.qr{display:grid;place-items:center;padding:0 16px}
.plan{gap:10px;align-items:stretch}.pdot{width:12px;height:12px;border-radius:50%;border:3px solid var(--primary);display:block}.pdot.sq{border-radius:3px;background:var(--primary)}.pline{width:2px;flex:1;background:var(--line);display:block}
.lchip{display:flex;align-items:center;gap:6px;padding:9px 16px;border-radius:var(--r);border:1.5px solid var(--stroke);color:var(--tc)}.lchip.on{background:var(--ac,var(--primary));color:var(--ft,#fff);border-color:var(--ac,var(--primary))}
.startb{width:44px;height:44px;border-radius:50%;background:var(--surface);color:var(--primary);display:grid;place-items:center;flex:none}
.ib2{width:46px;height:46px;border-radius:50%;background:var(--tint);color:var(--primary);display:grid;place-items:center}.ib2.big{width:62px;height:62px;background:var(--primary);color:var(--on-primary)}
.crest{width:42px;height:42px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;flex:none}.crest.alt{background:var(--accent);color:var(--on-accent)}.crest.big{width:52px;height:52px}
.exr{gap:10px;min-height:30px}
.cups{gap:8px}.cup{width:34px;height:42px;border-radius:9px 9px 12px 12px;border:2px solid var(--line);display:grid;place-items:center;color:var(--line)}.cup.on{background:var(--ac,var(--primary));border-color:var(--ac,var(--primary));color:var(--ft,#fff)}
.mood{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:var(--muted);border:2px solid transparent}.mood.on{background:var(--tint);color:var(--primary);border-color:var(--primary)}
.takeb{padding:8px 14px;border-radius:99px;background:var(--tint);color:var(--primary);font-weight:700;font-size:.9em;display:flex;align-items:center;gap:4px;white-space:nowrap}.takeb.on{background:var(--primary);color:var(--on-primary)}
.sbars{flex:1;gap:8px;align-items:stretch;margin-top:8px;min-height:0}.sbars i{display:block;width:100%;border-radius:8px 8px 4px 4px;background:var(--ac,var(--primary));min-height:6px}
.bins{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:12px;height:100%}
.bin{gap:8px;background:color-mix(in srgb,var(--bc) 14%,var(--surface));color:var(--text);border-radius:var(--r)}.binb{width:52px;height:52px;border-radius:50%;background:var(--bc);color:#fff;display:grid;place-items:center}
.sugg{padding:9px 14px;border-radius:12px;background:var(--tint);color:var(--text);gap:8px}.sugg .ico{color:var(--primary)}
.sendb{width:38px;height:38px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;flex:none}
.chat{gap:10px;justify-content:flex-end;padding:4px}
.bub{max-width:78%;padding:10px 14px;border-radius:18px;line-height:1.4}
.bub.bot{background:var(--surface);border:1px solid var(--line);color:var(--text);border-end-start-radius:6px;align-self:flex-start}
.bub.me{background:var(--ac,var(--primary));color:var(--ft,var(--on-primary));border-end-end-radius:6px;align-self:flex-end}
.miniB{padding:6px 12px;border-radius:99px;background:var(--tint);color:var(--primary);display:flex;align-items:center;gap:5px;font-size:.88em;font-weight:700}
.nut{overflow:hidden}.daych{background:var(--tint);color:var(--primary);min-width:46px;text-align:center;border-radius:8px;padding:3px 6px;font-weight:700;font-size:.85em}.plr{gap:10px;padding:5px 0;border-bottom:1px solid var(--line);flex:1}
.pic-ph{background:var(--tint)}
[data-i]{cursor:pointer}
.mode-edit .ads-el{cursor:move}
.mode-edit .ads-c,.mode-edit .ads-c *{pointer-events:none!important}
.mode-edit .ads-el[data-hidden]{opacity:.28!important}
.has-link{cursor:pointer}
.phimg{width:100%;height:100%;display:block}
.quote{border-inline-start:4px solid var(--primary)}
.promo{overflow:hidden;position:relative}.promo .disc{flex:none;transform:rotate(-8deg);background:var(--primary)}
.btnx{display:flex;align-items:center;justify-content:center;cursor:pointer}

/* ---- stage B: menus, extra buttons / cards / forms ---- */
.xm{padding:6px;gap:2px}
.xmi{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;color:var(--tc);min-width:0}
.xmi.bad{color:#d92d20}.xmi.on{background:var(--tint);color:var(--primary);font-weight:700}
.xmsep{height:1px;background:var(--line);margin:4px 6px;flex:none}
.xtick{display:inline-grid;place-items:center;opacity:0;color:var(--primary)}.xmi.on .xtick,.xchoice.on .xtick{opacity:1}
.xsheet{padding:8px 14px 16px;gap:6px}
.xgrab{display:block;width:44px;height:5px;border-radius:3px;background:var(--line);margin:4px auto 6px;flex:none}
.xsh-t{padding:4px 10px;font-size:1.05em}
.xbtn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:12px;background:var(--primary);color:var(--on-primary);font-weight:700;flex:none}
.xbtn.xcancel{background:var(--tint);color:var(--primary)}
.xacc{border-radius:10px;padding:2px 4px}.xacc-h{display:flex;align-items:center;gap:8px;padding:10px 8px;font-weight:600}
.xacc.on{background:var(--tint)}.xacc.on .xacc-h{color:var(--primary)}
.xacc-b{padding:0 8px 12px;color:var(--tc);opacity:.8;font-size:.92em;line-height:1.5}
.xset .xmi{padding:13px 12px}
.xprof{padding:10px 10px 6px}
.xqa{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px;align-content:center}
.xqi{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.9em;min-width:0;color:var(--tc)}
.xqc{width:48px;height:48px;border-radius:14px;background:var(--tint);color:var(--primary);display:grid;place-items:center}
.surf.xneo{box-shadow:0 5px 0 rgba(0,0,0,.28);transform:translateY(-2px)}
.xring{flex:none}
.xbadge{min-width:26px;height:26px;border-radius:13px;padding:0 8px;background:var(--on-button,#fff);color:var(--button);display:grid;place-items:center;font-weight:800;font-size:.9em}
.xlink{justify-content:flex-start;padding:0}
.xslide{padding:4px;gap:0;overflow:hidden}
.xknob{width:50px;height:50px;border-radius:50%;background:var(--on-button,#fff);color:var(--button);display:grid;place-items:center;flex:none;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.xslide-t{text-align:center;padding-inline-end:50px}
.surf.xsq{letter-spacing:.04em}
.xstat{padding:14px;gap:4px;justify-content:space-between}
.xic{width:34px;height:34px;border-radius:10px;background:var(--tint);color:var(--primary);display:inline-grid;place-items:center;flex:none}
.xup{margin-inline-start:auto;color:#12a150;font-weight:800;font-size:.9em}
.xbig{font-size:1.9em;line-height:1.1;font-weight:800}
.xprice{padding:18px;gap:10px}.xpr{align-items:baseline;gap:4px}
.xmini{padding:10px 14px;gap:12px}
.xchk{padding:14px 16px;gap:10px}
.xfaq{padding:14px 16px;gap:8px}
.xmedia{padding:10px;gap:12px}
.xmthumb{position:relative;width:92px;height:100%;border-radius:12px;overflow:hidden;flex:none;background:var(--tint)}
.xplay{position:absolute;inset:0;display:grid;place-items:center;color:#fff;background:rgba(0,0,0,.28)}
.xdur{font-size:.85em;padding:3px 9px;border-radius:99px;background:var(--tint);color:var(--primary);font-weight:700;flex:none}
.xoffer{position:relative;overflow:hidden;display:flex;align-items:flex-end;gap:12px;padding:18px;background:linear-gradient(135deg,var(--fill),var(--accent));color:var(--on-primary)}
.xblob{position:absolute;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.14);inset-inline-end:-30px;top:-40px;pointer-events:none}
.xchip{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:99px;background:rgba(255,255,255,.95);color:var(--primary);font-weight:800;font-size:.92em;flex:none}
.xrev{padding:14px 16px;gap:8px}
.xstep{padding:16px;gap:8px;align-items:flex-start}
.xloc{padding:14px;gap:12px}
.xlic{width:48px;height:48px;border-radius:14px;background:var(--tint);color:var(--primary);display:grid;place-items:center;flex:none}.xlic.big{width:76px;height:76px;border-radius:50%}
.xchip2{align-self:flex-start;font-size:.8em;font-weight:700;padding:2px 10px;border-radius:99px;background:var(--tint);color:var(--primary);margin-top:2px}
.xbal{padding:18px 20px;gap:6px;justify-content:space-between;color:var(--on-primary)}
.xbal .xchip{background:rgba(255,255,255,.2);color:inherit}
.xempty{padding:18px;gap:8px;text-align:center}
.xfloat{padding:8px 14px 6px;gap:0;justify-content:center}.xfl{color:var(--primary);font-weight:700;font-size:.78em}.xfloat .inp{height:auto;font-weight:600}
.xpw{gap:8px}.xpw .pbar{margin-top:2px}
.xchoices{gap:10px;align-items:stretch}
.xchoice{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:2px solid var(--stroke,var(--line));border-radius:var(--r);background:var(--surface);color:var(--text);padding:8px;min-width:0}
.xchoice.on{border-color:var(--ac,var(--primary));background:var(--tint)}
.xta{padding:10px 14px;position:relative}.xta .inp{resize:none;height:100%;font:inherit;line-height:1.45}.xcount{position:absolute;inset-inline-end:12px;bottom:8px}
.xfile{padding:12px 14px;gap:12px}.xfile .pbar{height:6px}
.xsf{gap:10px}
.xfb{width:50px;height:50px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;flex:none}
.xtl{padding:16px;gap:4px}.xtlr{padding:10px 0;border-top:1px solid var(--line)}.xtlr:first-of-type{border-top:0}
.xform{padding:20px;gap:12px}.xform .fld{flex:none;height:48px}.xform .xbtn{margin-top:4px}.xsf .fld{align-self:stretch}.xlnk{color:var(--primary);font-weight:700;text-align:center;font-size:.92em}.xcenter{text-align:center}

/* Material treatment shared by canvas, preview and all exports. */
.ads-c .surf{background-image:var(--finish,linear-gradient(155deg,rgba(255,255,255,.15),transparent 56%,rgba(31,27,59,.045)));}
.ads-c[class*="c-btn-"] .surf:not(.dashed){background-image:var(--finish,linear-gradient(155deg,rgba(255,255,255,.25),transparent 46%,rgba(29,20,55,.12)));}
.ads-c.c-btn-gradient .btn.grad{background-image:linear-gradient(155deg,rgba(255,255,255,.22),transparent 55%),linear-gradient(135deg,var(--fill),var(--accent))}
.ads-c[class*="c-card-"] .surf,.ads-c[class*="c-data-"] .surf{background-image:var(--finish,linear-gradient(145deg,rgba(255,255,255,.24),transparent 68%,rgba(28,28,65,.045)))}
.ads-c .tilei,.ads-c .catc,.ads-c .nbc{background-image:linear-gradient(155deg,rgba(255,255,255,.35),transparent 54%,rgba(29,20,55,.10))}
.ads-c .nb-fab .fabdot{background-color:var(--primary);background-image:linear-gradient(155deg,#a7ebf3,var(--primary) 68%,#174961)}
.ads-c .fld{background-image:linear-gradient(180deg,rgba(31,36,66,.035),transparent 65%)}
.ads-c .ico{filter:drop-shadow(0 .7px .65px rgba(30,24,57,.17))}
`;
  if (typeof document !== 'undefined') {
    const st = document.createElement('style');
    st.id = 'ads-element-css';
    st.textContent = ADS.elementCSS;
    document.head.appendChild(st);
  }
})();
