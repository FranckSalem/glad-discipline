const C = require('../web/calcul.js'), a = require('assert');
const R = { p1: { k: 'p', fc: 1000, c: 1 }, m1: { k: 'm', nom: 'A' }, s1: { k: 's', mid: 'm1', rid: 'r1', type: 'pile', qte: 1, prix: 1000, jour: '2026-12-01', delai: 7, c: 10 } };
const st = (j = '2026-12-05', id = 's1') => C.situation(R, { id, ...R[id] }, j);
a.equal(st().reste, 1000); a.equal(st('2026-12-08').retard, false); a.equal(st('2026-12-09').retard, true);
R.v1 = { k: 'v', sid: 's1', type: 'fc', n: 600, c: 11 }; a.equal(st().reste, 400); a.equal(st().regle, false);
R.v2 = { k: 'v', sid: 's1', type: 'fc', n: 900, c: 12 };
a.deepEqual([st().reste, st().garde, st().exces, C.avance(R, 'm1'), st().regle], [0, 1000, 500, 500, true]);
let b = C.bilan(R, '2026-12-05'); a.deepEqual([b.caisse, b.avance, b.garde], [1500, 500, 1000]);
R.e1 = { k: 'e', sid: 's1', n: 500, c: 13 }; a.equal(C.avance(R, 'm1'), 0); a.equal(C.bilan(R, '2026-12-05').caisse, 1000);
// Le prix monte : l'ancienne dette ne bouge pas, une pile la règle toujours
R.p2 = { k: 'p', fc: 1500, c: 20 }; a.equal(C.prix(R), 1500);
R.s2 = { k: 's', mid: 'm1', rid: 'r1', type: 'pile', qte: 2, prix: 1000, jour: '2026-12-02', delai: 7, c: 21 };
R.s3 = { k: 's', mid: 'm1', type: 'fc', qte: 2000, jour: '2026-12-03', delai: 7, c: 22 };
const d = ['s2', 's3'].map(id => ({ id, ...R[id], st: st('2026-12-05', id) }));
a.deepEqual(C.repartir(R, d, 'fc', 2500).map(v => [v.sid, v.n]), [['s2', 2000], ['s3', 500]]);
a.deepEqual(C.repartir(R, d, 'fc', 5000).map(v => [v.sid, v.n]), [['s2', 2000], ['s3', 3000]]);
a.deepEqual(C.repartir(R, d, 'pile', 3).map(v => [v.sid, v.n, v.val]), [['s2', 2, 1000], ['s3', 1, 1500]]);
a.equal(C.pilesUtiles(R, d), 4);
// Sanction annulée après paiement : tout devient une avance, qui paie la dette restante
R.v3 = { k: 'v', sid: 's3', type: 'fc', n: 700, c: 23 }; R.s3.annule = 'erreur';
a.equal(st('2027-01-01', 's2').avance, 700); a.equal(st('2027-01-01', 's2').reste, 1300); a.equal(C.avance(R, 'm1'), 0); a.equal(st('2027-01-01', 's3').retard, false);
R.v3.x = 1; a.equal(st('2027-01-01', 's2').reste, 2000);
R.s4 = { k: 's', mid: 'm1', type: 'autre', qte: 0, jour: '2026-12-01', delai: 7, c: 24 }; a.equal(st('2026-12-10', 's4').retard, true);
R.s4.fait = '2026-12-10'; a.equal(st('2026-12-10', 's4').retard, false);
// Avertissements remis à zéro par une sanction
R.a1 = { k: 'a', mid: 'm1', rid: 'r1', c: 5 }; R.a2 = { k: 'a', mid: 'm1', rid: 'r1', c: 30 }; a.equal(C.avertis(R, 'm1', 'r1'), 1);
a.equal(C.jourPlus('2026-12-28', 7), '2027-01-04');
// L'exemple de Salem : 5 piles à 600 FC = 3 000 FC
{ const Q = { m: { k: 'm', nom: 'A', c: 1 }, p: { k: 'p', fc: 600, c: 1 }, s1: { k: 's', mid: 'm', type: 'pile', qte: 5, prix: 600, jour: '2027-01-01', delai: 7, c: 2 } }, q = id => C.situation(Q, { id, ...Q[id] }, '2027-01-02');
  Q.v1 = { k: 'v', sid: 's1', type: 'fc', n: 2400, c: 3 }; a.equal(q('s1').reste, 600);
  Q.v1.n = 3500; a.equal(q('s1').regle, true); a.equal(C.avance(Q, 'm'), 500);
  Q.s2 = { k: 's', mid: 'm', type: 'pile', qte: 1, prix: 600, jour: '2027-01-08', delai: 7, c: 4 }; a.deepEqual([q('s2').avance, q('s2').reste, C.avance(Q, 'm')], [500, 100, 0]);
  Q.v2 = { k: 'v', sid: 's2', type: 'fc', n: 100, c: 5 }; a.equal(q('s2').regle, true); a.equal(C.bilan(Q, '2027-01-09').caisse, 3600);
  Q.m2 = { k: 'm', nom: 'B', c: 1 }; Q.s3 = { ...Q.s2, mid: 'm2' }; a.equal(q('s3').reste, 600); } // l'avance de l'un ne paie pas l'autre
// Contributions : 500 FC × 4 = 2 000 FC par mois
{ const Q = { m: { k: 'm', nom: 'A', c: 1 }, ct1: { k: 'ct', fc: 500, nb: 4, des: '2027-01', c: 2 } }, q = ym => C.contribution(Q, { id: 'm', ...Q.m }, ym), v = c => c.mois.map(x => [x.ym, x.paye]);
  a.equal(q('2026-12').reste, 0); a.equal(q('2027-01').reste, 2000); a.equal(q('2027-01').retard, 0); a.equal(q('2027-02').retard, 2000);
  Q.v = { k: 'cv', mid: 'm', n: 1200, c: 3 }; a.equal(q('2027-01').reste, 800); a.equal(q('2027-02').reste, 2800);
  Q.v.n = 5000; a.deepEqual(v(q('2027-01')), [['2027-01', 2000], ['2027-02', 2000], ['2027-03', 1000]]); a.equal(q('2027-01').avance, 3000); a.equal(q('2027-03').reste, 1000); a.equal(q('2027-03').avance, 0);
  Q.ct2 = { k: 'ct', fc: 1000, nb: 4, des: '2027-02', c: 4 }; a.deepEqual(v(q('2027-01')), [['2027-01', 2000], ['2027-02', 3000]]);
  Q.m.c = new Date(2027, 1, 10).getTime(); a.deepEqual(v(q('2027-03')), [['2027-02', 4000], ['2027-03', 1000]]); Q.m.cd = '2027-01'; a.equal(C.contribution(Q, { id: 'm', ...Q.m }, '2027-01').mois[0].ym, '2027-01'); Q.m.nc = 1; a.equal(q('2027-05').reste, 0); a.equal(C.caisseContrib(Q), 5000);
  a.equal(C.moisPlus('2026-12', 1), '2027-01'); a.equal(C.moisPlus('2027-01', -1), '2026-12'); }
// Prix géré comme un stock : 800 puis 1 000
{ const Q = { m: { k: 'm', nom: 'A', c: 1 }, p1: { k: 'p', fc: 800, jour: '2027-01-01', c: 1 }, p2: { k: 'p', fc: 1000, jour: '2027-01-10', c: 2 } }, d = () => ['s1', 's2'].map(id => ({ id, ...Q[id], st: C.situation(Q, { id, ...Q[id] }, '2027-01-12') }));
  a.deepEqual(['2026-12-01', '2027-01-01', '2027-01-09', '2027-01-10', undefined].map(j => C.prix(Q, j)), [800, 800, 800, 1000, 1000]);
  Q.s1 = { k: 's', mid: 'm', type: 'pile', qte: 3, prix: C.prix(Q, '2027-01-05'), jour: '2027-01-05', delai: 7, c: 3 }; Q.s2 = { k: 's', mid: 'm', type: 'pile', qte: 2, prix: C.prix(Q, '2027-01-11'), jour: '2027-01-11', delai: 7, c: 4 };
  a.deepEqual(C.lots(Q, d()), [{ prix: 800, n: 3, fc: 2400 }, { prix: 1000, n: 2, fc: 2000 }]);
  C.repartir(Q, d(), 'fc', 2900).forEach((v, i) => { Q['v' + i] = { k: 'v', c: 5 + i, ...v }; }); a.deepEqual(d().map(x => x.st.reste), [0, 1500]); a.deepEqual(C.lots(Q, d()), [{ prix: 1000, n: 2, fc: 1500 }]);
  Q.p3 = { k: 'p', fc: 5000, jour: '2027-01-12', c: 9 }; a.deepEqual(d().map(x => x.st.du), [2400, 2000]); }
console.log('calculs : tout est bon');
