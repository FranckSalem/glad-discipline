'use strict';
/* Ouverture animée, sur le modèle de StudioPix. Le logo n'apparaît qu'une fois : blanc sur fond noir, il prend ses couleurs
   sur place, dans l'emblème rond. Puis la phrase s'écrit lettre par lettre. Toucher l'écran passe l'animation. */
const Ouverture = (() => {
  const L1 = 'Glad, un groupe qui loue', L2 = 'le Seigneur Jésus-Christ.', HAUT = 'LOUANGE · ADORATION', BAS = 'PAROISSE DITALALA', FIN = 6.6;
  const img = {}, borne = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (t, a, b) => borne((t - a) / (b - a)), out = x => 1 - (1 - x) ** 3;
  const inout = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, rebond = x => 1 + 2.45 * (x - 1) ** 3 + 1.45 * (x - 1) ** 2;
  let g = 7; const R = () => (g = g * 16807 % 2147483647) / 2147483647;
  const points = Array.from({ length: 26 }, (_, i) => ({ x: R(), y: R(), r: 2 + R() * 5, v: .012 + R() * .03, ph: R() * 6.28, a: .16 + R() * .3, note: i % 4 === 0 }));
  let fini = false, raf = 0, el, apres = () => { };

  function arc(c, txt, cx, cy, r, centre, bas, esp) {
    const l = [...txt], w = l.map(x => c.measureText(x).width + esp), tot = w.reduce((a, b) => a + b, 0) - esp, s = bas ? -1 : 1;
    let a = centre - s * tot / 2 / r;
    l.forEach((x, i) => {
      const m = a + s * (w[i] - esp) / 2 / r;
      c.save(); c.translate(cx + Math.cos(m) * r, cy + Math.sin(m) * r); c.rotate(m + s * Math.PI / 2); c.fillText(x, 0, 0); c.restore(); a += s * w[i] / r;
    });
  }
  function image(c, t, W, H) {
    const s = Math.min(W / 412, H / 880), r = 138 * s, cx = W / 2, cy = H / 2 - 48 * s, larg = r * 1.62, haut = larg * 612 / 746;
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const fond = inout(seg(t, 1.1, 2.1));
    if (fond) {
      const d = c.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#17120A'); d.addColorStop(.55, '#1D1504'); d.addColorStop(1, '#050402');
      c.globalAlpha = fond; c.fillStyle = d; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      [['247,185,11', 0, .24], ['255,236,190', 1.9, .12], ['200,110,10', 3.6, .2]].forEach(([k, p, a]) => {
        const x = W * (.5 + .46 * Math.sin(t * .23 + p)), y = H * (.47 + .36 * Math.cos(t * .19 + p * 1.3)), q = Math.max(W, H) * .55, h = c.createRadialGradient(x, y, 0, x, y, q);
        h.addColorStop(0, `rgba(${k},${a})`); h.addColorStop(1, `rgba(${k},0)`); c.fillStyle = h; c.fillRect(0, 0, W, H);
      });
      // Une portée qui ondule derrière l'emblème, et des notes qui montent
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.2 * s;
      for (let i = 0; i < 5; i++) { c.beginPath(); for (let x = 0; x <= W + 8; x += 8) { const y = cy + (i - 2) * 30 * s + Math.sin(x / W * 5 + t * .8) * 34 * s; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      for (const p of points) {
        const y = (((p.y - t * p.v) % 1 + 1) % 1) * H, x = (p.x + Math.sin(t * .6 + p.ph) * .015) * W, q = p.r * s;
        c.globalAlpha = fond * p.a * (.6 + .4 * Math.sin(t * 1.3 + p.ph)); c.fillStyle = c.strokeStyle = '#F7B90B';
        if (p.note) { c.beginPath(); c.ellipse(x, y, 6 * s, 4.4 * s, -.35, 0, 7); c.fill(); c.lineWidth = 1.7 * s; c.beginPath(); c.moveTo(x + 5.2 * s, y - s); c.lineTo(x + 5.2 * s, y - 21 * s); c.quadraticCurveTo(x + 7 * s, y - 14 * s, x + 13 * s, y - 11 * s); c.stroke(); }
        else { const h = c.createRadialGradient(x, y, 0, x, y, q * 2.2); h.addColorStop(0, '#F7B90B'); h.addColorStop(1, 'rgba(247,185,11,0)'); c.fillStyle = h; c.beginPath(); c.arc(x, y, q * 2.2, 0, 7); c.fill(); }
      }
      c.globalAlpha = 1;
    }
    const e = seg(t, 1.8, 2.7);
    if (e) {
      const q = r * rebond(e), al = out(seg(t, 1.8, 2.2)); c.globalAlpha = al;
      let h = c.createRadialGradient(cx, cy, q * .4, cx, cy, q * 2); h.addColorStop(0, 'rgba(247,185,11,.34)'); h.addColorStop(1, 'rgba(247,185,11,0)');
      c.fillStyle = h; c.beginPath(); c.arc(cx, cy, q * 2, 0, 7); c.fill();
      c.fillStyle = 'rgba(8,7,5,.88)'; c.beginPath(); c.arc(cx, cy, q, 0, 7); c.fill();
      c.lineWidth = 1.6 * s; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
      let an = '#F7B90B'; if (c.createConicGradient) { an = c.createConicGradient(t * .7, cx, cy); [['#F7B90B', 0], ['#FFF3CF', .3], ['#B97A00', .6], ['#F7B90B', 1]].forEach(([k, o]) => an.addColorStop(o, k)); }
      c.strokeStyle = an; c.lineWidth = 2.6 * s; c.beginPath(); c.arc(cx, cy, q + 9 * s, 0, 7); c.stroke();
      const ta = out(seg(t, 2.6, 3.2));
      if (ta) {
        c.globalAlpha = ta; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `700 ${14 * s}px Titre`;
        const k = q + 27 * s; arc(c, HAUT, cx, cy, k, -Math.PI / 2, false, 3.4 * s);
        c.fillStyle = 'rgba(255,255,255,.84)'; c.font = `500 ${12.5 * s}px Texte`; arc(c, BAS, cx, cy, k, Math.PI / 2, true, 2.8 * s);
        c.fillStyle = '#F7B90B'; [Math.PI, 0].forEach(a => { c.beginPath(); c.arc(cx + Math.cos(a) * k, cy, 2.3 * s, 0, 7); c.fill(); });
      }
    }
    // Le logo, à une seule place : du blanc à ses couleurs
    const ap = out(seg(t, .25, 1)), co = inout(seg(t, 1.8, 2.6)), z = .9 + .1 * ap;
    [[img.blanc, ap * (1 - co)], [img.logo, ap * co]].forEach(([i, a]) => { if (a > 0 && i.naturalWidth) { c.globalAlpha = a; c.drawImage(i, cx - larg * z / 2, cy - haut * z / 2, larg * z, haut * z); } });
    const fl = t > 2.45 ? Math.max(0, 1 - (t - 2.45) / .5) : 0;
    if (fl) { c.globalAlpha = 1; const h = c.createRadialGradient(cx, cy, 0, cx, cy, H * .7); h.addColorStop(0, `rgba(255,240,200,${.45 * fl * fl})`); h.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = h; c.fillRect(0, 0, W, H); }
    const p = seg(t, 3.1, 5), n = Math.floor(p * (L1.length + L2.length) + 1e-4);
    if (p) {
      c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `600 ${19 * s}px Titre`; let cur;
      [[L1, Math.min(n, L1.length)], [L2, Math.max(0, n - L1.length)]].forEach(([x, k], i) => {
        const x0 = cx - c.measureText(x).width / 2, y = cy + r + 78 * s + i * 28 * s, m = x.slice(0, k); c.fillStyle = i ? '#F7B90B' : '#fff'; c.fillText(m, x0, y);
        if (!i || k) cur = [x0 + c.measureText(m).width + 3 * s, y];
      });
      if (p < 1 || Math.floor(t * 2.4) % 2 === 0) { c.fillStyle = '#F7B90B'; c.fillRect(cur[0], cur[1] - 11 * s, 2.2 * s, 22 * s); }
    }
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `400 ${12 * s}px Texte`;
    c.globalAlpha = seg(t, 2, 2.8) * .62; c.fillText('Conçu par Franck Salem', cx, H - 38 * s);
    c.globalAlpha = seg(t, 1, 1.6) * .6 * (1 - seg(t, 5.6, 6.2)); c.fillText("Touchez l'écran pour passer", cx, H - 62 * s);
  }
  function terminer(vite) {
    if (fini) return false; fini = true; apres();
    el.style.transitionDuration = vite ? '.25s' : '.6s'; el.classList.add('fin'); setTimeout(() => { cancelAnimationFrame(raf); el.remove(); }, vite ? 300 : 650); return true;
  }
  function lancer(oui, suite) {
    el = document.getElementById('ouverture'); apres = suite;
    if (!oui) { fini = true; el.remove(); return suite(); }
    Native.barres('#000000', false); el.addEventListener('click', e => { e.stopPropagation(); terminer(true); });
    const c = el.getContext('2d');
    Promise.race([Promise.all([...['blanc', 'logo'].map(k => { img[k] = new Image(); img[k].src = `img/${k}.webp`; return img[k].decode().catch(() => { }); }), document.fonts.load('700 14px Titre'), document.fonts.load('400 12px Texte')]), new Promise(r => setTimeout(r, 1500))]).then(() => {
      let t0 = 0;
      const pas = now => {
        t0 = t0 || now; const t = (now - t0) / 1000, d = Math.min(3, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
        if (el.width !== Math.round(W * d) || el.height !== Math.round(H * d)) { el.width = Math.round(W * d); el.height = Math.round(H * d); }
        c.setTransform(d, 0, 0, d, 0, 0); image(c, t, W, H);
        if (t >= FIN) terminer(false); if (el.isConnected) raf = requestAnimationFrame(pas);
      };
      if (!fini) raf = requestAnimationFrame(pas);
    });
    setTimeout(() => terminer(true), 12000);
  }
  return { lancer, passer: () => !!el && terminer(true), image, img };
})();
