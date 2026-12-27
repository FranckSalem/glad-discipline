'use strict';
/* Tous les calculs d'argent. Aucun affichage ici : tests/calcul.test.js les vérifie.
   Fiches : m membre · r règle · p prix de la pile · s sanction · a avertissement · v versement · e monnaie rendue. */
const Calcul = (() => {
  const vivants = (R, k) => Object.keys(R).filter(i => R[i].k === k && !R[i].x).map(i => ({ id: i, ...R[i] }));
  const jourPlus = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  const prix = R => vivants(R, 'p').sort((a, b) => b.c - a.c)[0]?.fc || 0;
  const du = s => s.annule ? 0 : s.type === 'pile' ? s.qte * s.prix : s.type === 'fc' ? s.qte : 0;
  const valeur = v => v.type === 'pile' ? v.n * v.val : v.n;
  /** Situation d'une sanction : ce qui est dû, reçu, gardé, ce qui reste et ce qu'il faut remettre. */
  function situation(R, s, jour) {
    const vs = vivants(R, 'v').filter(v => v.sid === s.id).sort((a, b) => a.c - b.c), D = du(s);
    const recu = vs.reduce((t, v) => t + valeur(v), 0), rendu = vivants(R, 'e').filter(e => e.sid === s.id).reduce((t, e) => t + e.n, 0);
    const exces = Math.max(0, recu - D), echeance = jourPlus(s.jour, s.delai);
    const regle = s.annule ? true : s.type === 'autre' ? !!s.fait : recu >= D;
    return { du: D, recu, garde: Math.min(recu, D), reste: Math.max(0, D - recu), exces, rendu, aRendre: Math.max(0, exces - rendu), echeance, regle, retard: !regle && jour > echeance, vs };
  }
  /** Une pile donnée vaut le prix fixé le jour de la sanction ; pour une dette en francs, le prix du jour. */
  const valPile = (R, s) => s.type === 'pile' ? s.prix : prix(R);
  const pilesUtiles = (R, dettes) => dettes.reduce((t, d) => t + Math.ceil(d.st.reste / valPile(R, d)), 0);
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
    const S = vivants(R, 's').map(s => ({ ...s, st: situation(R, s, jour) })), parS = Object.fromEntries(S.map(s => [s.id, s]));
    const V = vivants(R, 'v').filter(v => parS[v.sid]), som = (l, f) => l.reduce((t, x) => t + f(x), 0);
    return { S, du: som(S, s => s.st.du), garde: som(S, s => s.st.garde), reste: som(S, s => s.st.reste), aRendre: som(S, s => s.st.aRendre),
      caisse: som(V.filter(v => v.type === 'fc'), v => v.n) - som(S, s => s.st.exces), piles: som(V.filter(v => v.type === 'pile'), v => v.n),
      bloques: [...new Set(S.filter(s => s.st.retard).map(s => s.mid))].filter(m => R[m] && !R[m].x) };
  }
  return { vivants, jourPlus, prix, du, valeur, situation, valPile, pilesUtiles, repartir, avertis, bilan };
})();
if (typeof module !== 'undefined') module.exports = Calcul;
