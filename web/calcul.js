'use strict';
/* Tous les calculs d'argent. Aucun affichage ici : tests/calcul.test.js les vérifie.
   Fiches : m membre · r règle · p prix de la pile · s sanction · a avertissement · v versement · e avance rendue · ct tarif des contributions · cv contribution versée. */
const Calcul = (() => {
  const vivants = (R, k) => Object.keys(R).filter(i => R[i].k === k && !R[i].x).map(i => ({ id: i, ...R[i] }));
  const jourPlus = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const jourLocal = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  /** Les prix de la pile, du plus récent au plus ancien ; « des » : le jour où chacun commence. */
  const lesPrix = R => vivants(R, 'p').map(p => ({ ...p, des: p.jour || jourLocal(p.c) })).sort((a, b) => a.des < b.des ? 1 : a.des > b.des ? -1 : b.c - a.c);
  /** Prix de la pile ce jour-là, ou prix actuel sans jour. Avant le premier prix connu, c'est ce premier prix. */
  const prix = (R, jour) => { const l = lesPrix(R); return ((jour ? l.find(p => p.des <= jour) : l[0]) || l[l.length - 1] || { fc: 0 }).fc; };
  const du = s => s.annule ? 0 : s.type === 'pile' ? s.qte * s.prix : s.type === 'fc' ? s.qte : 0;
  const valeur = v => v.type === 'pile' ? v.n * v.val : v.n;
  /** Comptes des punitions par membre. Ce qu'un membre donne en trop devient son avance : elle paie ses dettes restantes et
      ses prochaines punitions, dans l'ordre des dates. Tout se déduit des fiches : deux téléphones trouvent le même résultat. */
  function comptes(R, seul) {
    const M = {}, S = {}, de = m => M[m] = M[m] || { l: [], rendu: 0, avance: 0 };
    for (const id of Object.keys(R)) { const s = R[id]; if (s.k === 's' && !s.x && (!seul || s.mid === seul)) { S[id] = { id, s, D: du(s), recu: 0, vs: [], avance: 0 }; de(s.mid).l.push(S[id]); } }
    for (const id of Object.keys(R)) {
      const v = R[id]; if (v.x) continue;
      if (v.k === 'v' && S[v.sid]) { S[v.sid].recu += valeur(v); S[v.sid].vs.push({ id, ...v }); }
      if (v.k === 'e') { const m = v.mid || (R[v.sid] && R[v.sid].mid); if (M[m]) M[m].rendu += v.n; }
    }
    for (const c of Object.values(M)) {
      c.l.sort((a, b) => a.s.jour < b.s.jour ? -1 : a.s.jour > b.s.jour ? 1 : a.s.c - b.s.c || (a.id < b.id ? -1 : 1));
      let reste = Math.max(0, c.l.reduce((t, x) => t + Math.max(0, x.recu - x.D), 0) - c.rendu);
      for (const x of c.l) { x.avance = Math.min(reste, Math.max(0, x.D - x.recu)); reste -= x.avance; }
      c.avance = reste;
    }
    return { M, S };
  }
  const avance = (R, mid) => (comptes(R, mid).M[mid] || { avance: 0 }).avance;
  function etat(x, jour) {
    const s = x.s, garde = Math.min(x.recu, x.D) + x.avance, echeance = jourPlus(s.jour, s.delai), regle = s.annule ? true : s.type === 'autre' ? !!s.fait : garde >= x.D;
    return { du: x.D, recu: x.recu, garde, avance: x.avance, reste: x.D - garde, exces: Math.max(0, x.recu - x.D), echeance, regle, retard: !regle && jour > echeance, vs: x.vs.sort((a, b) => a.c - b.c) };
  }
  /** Situation d'une sanction : ce qui est dû, payé (avance comprise) et ce qui reste. */
  const situation = (R, s, jour) => etat(comptes(R, s.mid).S[s.id], jour);
  /** Une pile donnée vaut le prix fixé le jour de la sanction ; pour une dette en francs, le prix du jour. */
  const valPile = (R, s) => s.type === 'pile' ? s.prix : prix(R);
  const pilesUtiles = (R, dettes) => dettes.reduce((t, d) => t + Math.ceil(d.st.reste / valPile(R, d)), 0);
  /** Les piles encore à donner, comme un stock : un lot par prix, le plus ancien d'abord. */
  function lots(R, dettes) {
    const L = [];
    dettes.filter(d => d.st.reste > 0 && valPile(R, d) > 0).sort((a, b) => a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.c - b.c).forEach(d => { const p = valPile(R, d); let l = L.find(x => x.prix === p); if (!l) L.push(l = { prix: p, n: 0, fc: 0 }); l.n += Math.ceil(d.st.reste / p); l.fc += d.st.reste; });
    return L;
  }
  /** Répartit un versement sur les dettes, dans l'ordre reçu. En francs, l'excédent reste noté sur la dernière. */
  function repartir(R, dettes, type, n) {
    const out = [];
    dettes.forEach((d, i) => {
      if (n <= 0) return;
      const val = valPile(R, d), besoin = type === 'pile' ? Math.ceil(d.st.reste / val) : d.st.reste;
      const pris = type === 'fc' && i === dettes.length - 1 ? n : Math.min(n, besoin);
      if (pris > 0) out.push(type === 'pile' ? { sid: d.id, type, n: pris, val } : { sid: d.id, type, n: pris });
      n -= pris;
    });
    return out;
  }
  /** Avertissements encore valables pour une règle : ceux donnés depuis la dernière sanction pour la même règle. */
  function avertis(R, mid, rid) {
    const der = Math.max(0, ...vivants(R, 's').filter(s => s.mid === mid && s.rid === rid && !s.annule).map(s => s.c));
    return vivants(R, 'a').filter(a => a.mid === mid && a.rid === rid && a.c > der).length;
  }
  function bilan(R, jour) {
    const T = comptes(R), S = Object.values(T.S).map(x => ({ id: x.id, ...x.s, st: etat(x, jour) })), V = vivants(R, 'v').filter(v => T.S[v.sid]), som = (l, f) => l.reduce((t, x) => t + f(x), 0);
    const avances = Object.fromEntries(Object.entries(T.M).filter(([m, c]) => c.avance > 0).map(([m, c]) => [m, c.avance]));
    return { S, du: som(S, s => s.st.du), garde: som(S, s => s.st.garde), reste: som(S, s => s.st.reste), avances, avance: som(Object.values(avances), x => x),
      caisse: som(V.filter(v => v.type === 'fc'), v => v.n) - som(Object.values(T.M), c => c.rendu), piles: som(V.filter(v => v.type === 'pile'), v => v.n),
      bloques: [...new Set(S.filter(s => s.st.retard).map(s => s.mid))].filter(m => R[m] && !R[m].x) };
  }

  /* Contributions : un montant par mois (tant par répétition × nombre de répétitions). Les mois s'écrivent « 2027-01 ». */
  const moisPlus = (ym, n) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
  const tarifs = R => vivants(R, 'ct').sort((a, b) => a.des < b.des ? -1 : 1);
  const tarif = (l, ym) => { let t = 0; for (const x of l) if (x.des <= ym) t = x.fc * x.nb; return t; };
  /** Ce qu'un membre verse remplit les mois dans l'ordre : le mois le plus ancien d'abord, puis les mois à venir. */
  function contribution(R, m, ym) {
    const l = tarifs(R), v = vivants(R, 'cv').filter(x => x.mid === m.id).sort((a, b) => a.c - b.c), total = v.reduce((t, x) => t + x.n, 0), mois = [];
    let reste = total, k = l.length ? l[0].des : '';
    // Un membre ajouté plus tard contribue à partir du mois de son arrivée.
    if (k && m.cd) { if (m.cd > k) k = m.cd; } else if (k && m.c > 1) { const d = new Date(m.c), a = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); if (a > k) k = a; }
    if (k && !m.nc) for (let i = 0; i < 600 && (k <= ym || reste > 0); i++, k = moisPlus(k, 1)) { const D = tarif(l, k); if (!D) break; const p = Math.min(reste, D); reste -= p; mois.push({ ym: k, du: D, paye: p, reste: D - p }); }
    const som = (f, g) => mois.filter(f).reduce((t, x) => t + g(x), 0);
    return { mois, v, total, hors: !!m.nc, reste: som(x => x.ym <= ym, x => x.reste), retard: som(x => x.ym < ym, x => x.reste), avance: som(x => x.ym > ym, x => x.paye) + reste };
  }
  const caisseContrib = R => vivants(R, 'cv').reduce((t, x) => t + x.n, 0);
  return { vivants, jourPlus, prix, lesPrix, du, valeur, situation, avance, valPile, pilesUtiles, lots, repartir, avertis, bilan, moisPlus, tarifs, tarif, contribution, caisseContrib };
})();
if (typeof module !== 'undefined') module.exports = Calcul;
