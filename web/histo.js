'use strict';
/* Qui a changé quoi. Chaque fiche garde ses 8 derniers changements dans « h » : {p: personne, u: moment, v: genre, q: détail}.
   Genres : mod modifié · ann annulé · ret retiré · fait punition faite. */
const VERBE = { mod: 'Modifié', ann: 'Annulé', ret: 'Retiré', fait: 'Punition faite, notée' };
const CHAMPS = [['nom', 'nom', x => '« ' + x + ' »'], ['role', 'fonction', x => x || 'aucune'], ['titre', 'règle', x => '« ' + x + ' »'], ['motif', 'motif', x => '« ' + x + ' »'], ['jour', 'date', x => jm(x)], ['delai', 'délai', x => pl(x, 'jour')],
  ['art', 'article', x => x || 'aucun'], ['av', 'avertissements', x => String(x)], ['nc', 'contributions', x => x ? 'ne participe pas' : 'participe'], ['fc', 'montant', x => fc(x)], ['nb', 'répétitions par mois', x => String(x)]];
/** Compare une fiche avant et après. Rend le changement à noter, ou null si rien n'a changé. */
function changement(a, b) {
  const g = (v, q) => ({ p: cf.nom, v, q });
  if (b.x && !a.x) return g('ret', '');
  if (b.annule && !a.annule) return g('ann', b.annule);
  if (b.fait && !a.fait) return g('fait', '');
  const l = CHAMPS.filter(([k]) => k in b && String(a[k] || '') !== String(b[k] || '')).map(([k, t, f]) => `${t} : ${k in a ? f(a[k]) : 'aucun'} → ${f(b[k])}`);
  if (['s', 'r'].includes(a.k)) { const p = x => x.type === 'libre' ? 'à fixer' : punition(x); if (p(a) !== p({ ...a, ...b })) l.push(`punition : ${p(a)} → ${p({ ...a, ...b })}`); }
  return l.length ? g('mod', l.join(' ; ')) : null;
}
const dernier = f => f.h && f.h.length ? f.h[f.h.length - 1] : null;
/** La petite mention sous un élément modifié. */
const mention = (f, long) => { const m = dernier(f); return m ? `<small class="mod">${VERBE[m.v]} par ${esc(m.p)}${long ? ', ' + jmT(m.u) : ', ' + jmT(m.u).split(',')[0]}</small>` : ''; };
/** Tout ce qui s'est passé, du plus récent au plus ancien. mid : seulement cette personne. */
function journal(mid) {
  const E = [], qui = f => f.mid || (f.sid && R[f.sid] ? R[f.sid].mid : '');
  const DIT = {
    m: f => [f.nom, 'Personne ajoutée'], s: f => [nom(f.mid) + ' : ' + f.motif, (f.anc ? 'Ancienne punition ajoutée : ' : 'Punition ajoutée : ') + punition(f)], a: f => [nom(f.mid), 'Avertissement : ' + (R[f.rid]?.titre || 'règle retirée')],
    v: f => [nom(qui(f)) + ' : ' + (R[f.sid]?.motif || 'punition'), 'Paiement reçu : ' + (f.type === 'pile' ? piles(f.n) : fc(f.n))], e: f => [nom(qui(f)), 'Avance rendue : ' + fc(f.n)], cv: f => [nom(f.mid), LC() + ' : ' + fc(f.n) + ' reçus'],
    r: f => [f.titre, 'Règle ajoutée'], p: f => ['Prix de la pile', fc(f.fc)], ct: f => [LC(), fc(f.fc * f.nb) + ' par mois, dès ' + moisN(f.des)], nc: f => ['Nom de la contribution', '« ' + f.nom + ' »']
  };
  for (const [id, f] of Object.entries(R)) {
    if (!DIT[f.k] || (mid && qui(f) !== mid && id !== mid)) continue;
    const [t, x] = DIT[f.k](f);
    if (f.c > 1) E.push({ u: f.c, p: f.par || '', t, x, id, mid: qui(f) || (f.k === 'm' ? id : ''), v: 'cree', d: f.t });
    for (const h of f.h || []) E.push({ u: h.u, p: h.p, t, x: h.v === 'ret' ? x : h.q, id, mid: qui(f) || (f.k === 'm' ? id : ''), v: h.v, d: f.t });
  }
  return E.sort((a, b) => b.u - a.u);
}
const ligneJ = e => `<div class="ligne"><div class="m"><b>${esc(e.t)}</b>${e.x ? `<small>${esc(e.x)}</small>` : ''}<small class="mod">${e.v === 'cree' ? 'Par' : VERBE[e.v] + ' par'} ${esc(e.p || 'inconnu')}, ${jmT(e.u)}</small></div></div>`;
f.histo = () => {
  const l = journal(F.mid).filter(e => !F.mods || e.v !== 'cree'), n = 60 * (F.pages || 1);
  return tete(F.mid ? 'Historique : ' + esc(nom(F.mid)) : 'Historique') + `<div class="puces" style="margin:6px 0 12px"><button class="puce ${F.mods ? '' : 'ici'}" data-a="histoMods" data-v="">Tout</button><button class="puce ${F.mods ? 'ici' : ''}" data-a="histoMods" data-v="1">Modifications</button></div>
  ${l.length ? `<div class="carte">${l.slice(0, n).map(ligneJ).join('')}</div>${l.length > n ? '<button class="btn large" data-a="histoPlus">Voir plus</button>' : ''}` : '<p class="doux">Rien à afficher.</p>'}`;
};
/** Ce que les autres téléphones viennent d'apporter, en une phrase. */
function annonce(avant) {
  const Q = {}; let n = 0;
  for (const [id, x] of Object.entries(R)) if (x.t && x.t !== cf.t && (!avant[id] || avant[id].u !== x.u)) { const m = dernier(x); Q[(m && m.u === x.u ? m.p : x.par) || 'Un autre téléphone'] = 1; n++; }
  return n && n < 200 ? Object.keys(Q).join(', ') + ' : ' + pl(n, 'nouveauté') + '.' : '';
}
