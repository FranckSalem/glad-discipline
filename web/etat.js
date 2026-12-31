'use strict';
/* État de compte d'une personne : une seule description, affichée à l'écran comme un papier et écrite en PDF par Etat.java.
   Colonnes : t titre, l largeur, d à droite, g seulement sur le PDF. Cellules : texte, ou {v, c: vert | rouge | ambre | gris}. */
function etatDe(mid) {
  const F2 = n => nb(n).replace(/\u202f/g, '\u00a0'), l = V('s').filter(s => s.mid === mid).map(s => ({ ...s, st: st(s) })).sort((a, b) => a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.c - b.c);
  const som = k => l.reduce((t, s) => t + s.st[k], 0), reste = som('reste'), av = C.avance(R, mid), co = contribDe(mid), dj = s => s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4), dt = t => { const d = new Date(t); return dj(d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())); };
  const coul = { 't-v': 'vert', 't-r': 'rouge', 't-a': 'ambre', '': 'gris' }, tables = [];
  tables.push({ titre: 'Punitions', vide: 'Aucune punition.', cols: [{ t: 'N°', l: 22, g: 1 }, { t: 'Date', l: 48 }, { t: 'Motif', l: 146 }, { t: 'Punition', l: 78, g: 1 }, { t: 'Dû', l: 48, d: 1 }, { t: 'Payé', l: 48, d: 1 }, { t: 'Reste', l: 48, d: 1 }, { t: 'État', l: 54, g: 1 }],
    lignes: l.map((s, i) => { const [c, t] = etiquette(s), r = s.annule || s.type === 'autre'; return [String(i + 1), dj(s.jour), s.motif, punPrix(s).replace(/\u202f/g, '\u00a0'), r ? '-' : F2(s.st.du), r ? '-' : F2(s.st.garde), s.annule ? { v: 'Annulée', c: 'gris' } : s.type === 'autre' ? { v: t, c: coul[c] } : { v: F2(s.st.reste), c: coul[c] }, { v: t, c: coul[c] }]; }),
    total: ['', '', 'Total', '', F2(som('du')), F2(som('garde')), F2(reste), ''] });
  const P = paiementsDe(mid).reverse(), val = g => g.reduce((t, v) => t + C.valeur(v), 0);
  if (P.length) tables.push({ titre: 'Paiements des punitions', cols: [{ t: 'Date', l: 48 }, { t: 'Pour', l: 236 }, { t: 'Reçu par', l: 90, g: 1 }, { t: 'Donné', l: 70, d: 1 }],
    lignes: P.map(g => { const p = g.filter(v => v.type === 'pile').reduce((t, v) => t + v.n, 0); return [dt(g[0].c), g.map(v => R[v.sid].motif).join(', '), g[0].par || '', p ? piles(p) + ' (' + F2(val(g)) + ')' : F2(val(g))]; }), total: ['', 'Total', '', F2(P.reduce((t, g) => t + val(g), 0))] });
  const re = V('e').filter(e => (e.mid || R[e.sid]?.mid) === mid);
  if (re.length) tables.push({ titre: 'Avances rendues', cols: [{ t: 'Date', l: 48 }, { t: 'Rendu par', l: 326 }, { t: 'Montant', l: 70, d: 1 }], lignes: re.map(e => [dt(e.c), e.par || '', F2(e.n)]) });
  if (co && !co.hors && co.mois.length) { const s = k => co.mois.reduce((t, x) => t + x[k], 0);
    tables.push({ titre: LC(), cols: [{ t: 'Mois', l: 200 }, { t: 'Dû', l: 80, d: 1 }, { t: 'Donné', l: 80, d: 1 }, { t: 'Reste', l: 84, d: 1 }], lignes: co.mois.map(k => [maj(moisN(k.ym)), F2(k.du), F2(k.paye), k.ym > moisC() ? { v: 'Avance', c: 'vert' } : { v: F2(k.reste), c: !k.reste ? 'vert' : k.ym < moisC() ? 'rouge' : 'ambre' }]), total: ['Reste jusqu\'à ' + moisN(moisC()), '', F2(co.total), F2(co.reste)] }); }
  const avt = V('a').filter(a => a.mid === mid);
  if (avt.length) tables.push({ titre: 'Avertissements', cols: [{ t: 'Date', l: 48 }, { t: 'Règle', l: 396 }], lignes: avt.map(a => [dt(a.c), R[a.rid]?.titre || 'Règle retirée']) });
  const bl = l.some(s => s.st.retard);
  return { titre: 'ÉTAT DE COMPTE', nom: nom(mid), role: R[mid].role || '', date: 'Situation au ' + dj(auj()).slice(0, 6) + auj().slice(0, 4), par: cf.nom, unite: 'Montants en francs congolais (FC)',
    boites: [['Punitions à payer', F2(reste), reste ? 'rouge' : 'vert'], ...(co && !co.hors ? [[LC().length > 14 ? LC() : LC() + ' à payer', F2(co.reste), co.reste ? 'rouge' : 'vert']] : []), ['Déjà payé en tout', F2(som('garde') + (co && !co.hors ? co.total : 0)), 'vert'], ['TOTAL À PAYER', F2(reste + (co && !co.hors ? co.reste : 0)), reste + (co && !co.hors ? co.reste : 0) ? 'rouge' : 'vert']],
    note: (bl ? 'Ne peut pas prester avant d\'avoir réglé (délai dépassé).' : 'Peut prester.') + (av ? ' Avance de ' + F2(av) + ' FC, à déduire de la prochaine punition.' : ''), tables };
}
function etatHtml(e) {
  const cel = (x, c) => `<td class="${c.d ? 'dr' : ''} ${x && x.c ? 'c-' + x.c : ''}">${esc(x && x.v !== undefined ? x.v : x)}</td>`, vus = t => t.cols.map((c, i) => [c, i]).filter(x => !x[0].g);
  return `<div class="papier"><div class="p-tete"><img src="img/logo.webp" alt="Glad Music"><div><b>${e.titre}</b><span>${esc(e.date)}</span></div></div>
  <h3>${esc(e.nom)}</h3>${e.role ? `<p>${esc(e.role)}</p>` : ''}<div class="p-boites">${e.boites.map(([t, v, c]) => `<div><span>${esc(t)}</span><b class="${c ? 'c-' + c : ''}">${v} FC</b></div>`).join('')}</div><p class="p-note">${esc(e.note)}</p>
  ${e.tables.map(t => `<h4>${esc(t.titre)}</h4>${t.lignes.length ? `<table><tr>${vus(t).map(([c]) => `<th class="${c.d ? 'dr' : ''}">${c.t}</th>`).join('')}</tr>${t.lignes.map(l => `<tr>${vus(t).map(([c, i]) => cel(l[i], c)).join('')}</tr>`).join('')}${t.total ? `<tr class="p-total">${vus(t).map(([c, i]) => cel(t.total[i], c)).join('')}</tr>` : ''}</table>` : `<p>${t.vide}</p>`}`).join('')}
  <p class="p-pied">${e.unite}. Préparé par ${esc(e.par)}.</p></div>`;
}
