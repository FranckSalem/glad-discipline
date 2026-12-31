'use strict';
/* Lecture du règlement complet, mot pour mot. Le texte vient de roi.js, absent du dépôt public. */
const plat = s => [...s].map(c => c.normalize('NFD')[0].toLowerCase());
/** Met en évidence le mot cherché, sans tenir compte des accents ni des majuscules. */
function surligner(t, q) {
  if (!q.length) return esc(t);
  const c = [...t], p = plat(t); let h = '', i = 0;
  while (i < c.length) { if (q.every((x, k) => p[i + k] === x)) { h += '<mark>' + esc(c.slice(i, i + q.length).join('')) + '</mark>'; i += q.length; } else h += esc(c[i++]); }
  return h;
}
function texteRoi() {
  const q = plat((F.q || '').trim()), a = x => !q.length || plat(['Art ' + x.n, ...x.p, ...(x.l || [])].join('\n')).join('').includes(q.join('')); let n = 0;
  const h = ROI.chap.map((c, i) => { const l = c.arts.filter(a); n += l.length; return !l.length ? '' : `<h3 id="chap${i}">${esc(c.t)}</h3>` + l.map(x => `<article id="art${x.n}" class="${F.art === String(x.n) ? 'vise' : ''}"><h4>Art ${x.n}</h4>${x.p.map(p => `<p class="${p.startsWith('-') ? 'tiret' : ''}">${surligner(p, q)}</p>`).join('')}${x.l ? `<ul>${x.l.map(m => `<li>${surligner(m, q)}</li>`).join('')}</ul>` : ''}</article>`).join(''); }).join('');
  return q.length ? `<p class="doux">${n ? pl(n, 'article trouvé', 'articles trouvés') : 'Aucun article ne contient ce mot.'}</p>${h}` : h + `<div class="roi-fin">${ROI.fin.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
}
f.roi = () => tete('Règlement complet') + `<div class="roi-outils"><input data-c="q" id="f-q" value="${esc(F.q)}" placeholder="Chercher un mot" aria-label="Chercher un mot" autocomplete="off"><button class="rond" data-a="roiTaille" data-v="-1" aria-label="Texte plus petit">A−</button><button class="rond" data-a="roiTaille" data-v="1" aria-label="Texte plus grand">A+</button></div>
  <div class="puces" style="margin:10px 0">${ROI.chap.map((c, i) => `<button class="puce" data-a="roiAller" data-v="chap${i}">Chap. ${c.t.match(/CHAP (\w+)/)[1]}</button>`).join('')}</div>
  <div class="papier roi" style="font-size:${cf.taille || 16}px"><h2>${esc(ROI.titre)}</h2><div id="roi">${texteRoi()}</div></div><button class="btn large" data-a="roiPdf">Ouvrir le document original (PDF)</button>`;
const allerRoi = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ block: 'start' }); };
Object.assign(A, {
  roi: v => { feuille('roi', { q: '', art: v || '' }); if (v) allerRoi('art' + v); },
  roiAller: v => { if (F.q) { F.q = ''; refaire(); } allerRoi(v); },
  roiTaille: v => { regler({ taille: Math.max(13, Math.min(24, (cf.taille || 16) + 2 * v)) }); refaire(); },
  roiPdf: () => { if (!Native.document('reglement.pdf', 'Reglement GLAD.pdf')) toast("Le document n'a pas pu être ouvert."); }
});
