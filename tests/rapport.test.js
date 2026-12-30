const P = require('../web/rapport.js'), a = require('assert');
a.deepEqual(P.periode('mois', '2026-12-27'), ['2026-12-01', '2026-12-27']); a.deepEqual(P.periode('dernier', '2027-01-15'), ['2026-12-01', '2026-12-31']);
a.deepEqual(P.periode('dernier', '2028-03-31'), ['2028-02-01', '2028-02-29']); a.deepEqual(P.periode('trois', '2027-01-15'), ['2026-11-01', '2027-01-15']); a.equal(P.periode('tout', '2027-01-15')[0], '');
const t = Date.parse('2026-12-10T12:00:00'), R = { m1: { k: 'm', nom: 'A & <B>' }, r1: { k: 'r', titre: 'X', art: '10' }, p1: { k: 'p', fc: 1000, c: 1 },
  s1: { k: 's', mid: 'm1', rid: 'r1', motif: 'X', type: 'pile', qte: 2, prix: 1000, jour: '2026-12-01', delai: 7, c: t }, s2: { k: 's', mid: 'm1', rid: '', motif: 'Y', type: 'fc', qte: 500, jour: '2026-11-30', delai: 7, c: t },
  v1: { k: 'v', sid: 's1', type: 'fc', n: 2500, c: t }, e1: { k: 'e', sid: 's1', n: 500, c: t + 1 } };
R.s3 = { k: "s", mid: "m1", rid: "", anc: 1, motif: "Z", type: "fc", qte: 1, jour: "2025-01-01", delai: 7, c: 1 };
const w = P.classeur(R, '2026-12-01', '2026-12-31', '2026-12-31', 'Moi'), f = n => w.feuilles.find(x => x.nom === n).lignes;
a.equal(f('Sanctions').length, 1); a.equal(f('Sanctions')[0][7].v, 0); a.equal(f('Sanctions')[0][10].v, 'Payée');
a.deepEqual(f('Paiements').map(x => x[6]), [2500, -500]); a.equal(f('Par membre')[0][7].v, 'Non'); // dette de novembre toujours en retard
a.equal(P.classeur(R, '', '2026-12-31', '2026-12-31', '').feuilles[1].lignes.length, 3);
{ const Q = { m1: { k: 'm', nom: 'A', c: 1 }, ct: { k: 'ct', fc: 500, nb: 4, des: '2026-11', c: 1 }, v: { k: 'cv', mid: 'm1', n: 5000, c: t } }, g = P.classeur(Q, '2026-12-01', '2026-12-31', '2026-12-31', '').feuilles.find(x => x.nom === 'Contributions');
  a.deepEqual(g.tete, ['Membre', 'Déc. 2026', 'Dû (FC)', 'Donné (FC)', 'Reste (FC)', 'Avance (FC)']); a.deepEqual(g.lignes[0].map(x => x.v ?? x), ['A', 2000, 2000, 2000, 0, 1000]); }
console.log('rapport : tout est bon');
a.equal(P.classeur(R, "", "2026-12-31", "2026-12-31", "").feuilles[1].lignes[0][3], "Avant l'application");
