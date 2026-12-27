const C = require('../web/calcul.js'), a = require('assert');
const R = { p1: { k: 'p', fc: 1000, c: 1 }, m1: { k: 'm', nom: 'A' }, s1: { k: 's', mid: 'm1', rid: 'r1', type: 'pile', qte: 1, prix: 1000, jour: '2026-12-01', delai: 7, c: 10 } };
const st = (j = '2026-12-05', id = 's1') => C.situation(R, { id, ...R[id] }, j);
a.equal(st().reste, 1000); a.equal(st('2026-12-08').retard, false); a.equal(st('2026-12-09').retard, true);
R.v1 = { k: 'v', sid: 's1', type: 'fc', n: 600, c: 11 }; a.equal(st().reste, 400); a.equal(st().regle, false);
R.v2 = { k: 'v', sid: 's1', type: 'fc', n: 900, c: 12 };
a.deepEqual([st().reste, st().garde, st().exces, st().aRendre, st().regle], [0, 1000, 500, 500, true]);
let b = C.bilan(R, '2026-12-05'); a.deepEqual([b.caisse, b.aRendre, b.garde], [1000, 500, 1000]);
R.e1 = { k: 'e', sid: 's1', n: 500, c: 13 }; a.equal(st().aRendre, 0); a.equal(C.bilan(R, '2026-12-05').caisse, 1000);
// Le prix monte : l'ancienne dette ne bouge pas, une pile la règle toujours
R.p2 = { k: 'p', fc: 1500, c: 20 }; a.equal(C.prix(R), 1500);
R.s2 = { k: 's', mid: 'm1', rid: 'r1', type: 'pile', qte: 2, prix: 1000, jour: '2026-12-02', delai: 7, c: 21 };
R.s3 = { k: 's', mid: 'm1', type: 'fc', qte: 2000, jour: '2026-12-03', delai: 7, c: 22 };
const d = ['s2', 's3'].map(id => ({ id, ...R[id], st: st('2026-12-05', id) }));
a.deepEqual(C.repartir(R, d, 'fc', 2500).map(v => [v.sid, v.n]), [['s2', 2000], ['s3', 500]]);
a.deepEqual(C.repartir(R, d, 'fc', 5000).map(v => [v.sid, v.n]), [['s2', 2000], ['s3', 3000]]);
a.deepEqual(C.repartir(R, d, 'pile', 3).map(v => [v.sid, v.n, v.val]), [['s2', 2, 1000], ['s3', 1, 1500]]);
a.equal(C.pilesUtiles(R, d), 4);
// Sanction annulée après paiement : tout est à remettre
R.v3 = { k: 'v', sid: 's3', type: 'fc', n: 700, c: 23 }; R.s3.annule = 'erreur';
a.equal(st('2027-01-01', 's3').aRendre, 700); a.equal(st('2027-01-01', 's3').retard, false);
R.v3.x = 1; a.equal(st('2027-01-01', 's3').aRendre, 0);
R.s4 = { k: 's', mid: 'm1', type: 'autre', qte: 0, jour: '2026-12-01', delai: 7, c: 24 }; a.equal(st('2026-12-10', 's4').retard, true);
R.s4.fait = '2026-12-10'; a.equal(st('2026-12-10', 's4').retard, false);
// Avertissements remis à zéro par une sanction
R.a1 = { k: 'a', mid: 'm1', rid: 'r1', c: 5 }; R.a2 = { k: 'a', mid: 'm1', rid: 'r1', c: 30 }; a.equal(C.avertis(R, 'm1', 'r1'), 1);
a.equal(C.jourPlus('2026-12-28', 7), '2027-01-04');
console.log('calculs : tout est bon');
