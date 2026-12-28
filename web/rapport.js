'use strict';
/* Contenu du rapport Excel. Aucun affichage ici : tests/rapport.test.js le vérifie. Classeur.java en fait un fichier .xlsx.
   Cellules : texte, nombre, {d:'2026-12-01'} date, {f:'formule', v:valeur}, {s:'style', v:…}. */
const Rapport = (() => {
  const C = typeof Calcul !== 'undefined' ? Calcul : require('./calcul.js');
  const p2 = n => String(n).padStart(2, '0');
  const jourDe = t => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const heureDe = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  /** Périodes toutes faites, bornes comprises. */
  function periode(cle, auj) {
    const [y, m] = auj.split('-').map(Number), mois = (a, b) => { const d = new Date(Date.UTC(a, b, 1)); return d.toISOString().slice(0, 10); };
    if (cle === 'mois') return [mois(y, m - 1), auj];
    if (cle === 'dernier') return [mois(y, m - 2), C.jourPlus(mois(y, m - 1), -1)];
    if (cle === 'trois') return [mois(y, m - 3), auj];
    if (cle === 'annee') return [y + '-01-01', auj];
    return ['', auj];
  }
  function choisir(R, du, au, auj) {
    const dans = j => (!du || j >= du) && j <= au;
    const S = C.vivants(R, 's').filter(s => dans(s.jour)).map(s => ({ ...s, st: C.situation(R, s, auj) })).sort((a, b) => a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.c - b.c);
    const P = [...C.vivants(R, 'v'), ...C.vivants(R, 'e')].filter(v => R[v.sid] && dans(jourDe(v.c))).sort((a, b) => a.c - b.c);
    const A = C.vivants(R, 'a').filter(a => dans(jourDe(a.c))).sort((a, b) => a.c - b.c);
    return { S, P, A };
  }
  function classeur(R, du, au, auj, auteur) {
    const { S, P, A } = choisir(R, du, au, auj), nom = id => R[id] ? R[id].nom : 'Membre inconnu', som = (l, f) => l.reduce((t, x) => t + f(x), 0);
    const etat = s => s.annule ? { s: 'gris', v: 'Annulée' } : s.st.regle ? { s: 'vert', v: s.type === 'autre' ? 'Faite' : 'Payée' } : s.st.retard ? { s: 'rouge', v: 'En retard' } : { s: 'ambre', v: s.type === 'autre' ? 'À faire' : s.st.garde ? 'En partie' : 'À payer' };
    const nS = Math.max(2, S.length + 1), nP = Math.max(2, P.length + 1), nA = Math.max(2, A.length + 1);
    const sanctions = S.map((s, i) => { const r = s.rid && R[s.rid], l = i + 2;
      return [{ d: s.jour }, nom(s.mid), s.motif, s.rid ? r && r.art ? 'Article ' + r.art : 'Règlement'  : s.anc ? "Avant l'application" : 'Décision du disciplinaire', s.type === 'pile' ? s.qte + (s.qte > 1 ? ' piles' : ' pile') : s.type === 'fc' ? 'Francs' : s.autre,
        s.st.du, s.st.garde, { f: `MAX(0,F${l}-G${l})`, v: s.st.reste }, s.st.aRendre, { d: s.st.echeance }, etat(s), s.annule || '', s.par || '']; });
    const paiements = P.map(v => { const s = R[v.sid], e = v.k === 'e';
      return [{ d: jourDe(v.c) }, heureDe(v.c), nom(s.mid), s.motif, e ? 'Monnaie remise' : v.type === 'pile' ? 'Piles' : 'Francs', !e && v.type === 'pile' ? v.n : 0, e ? -v.n : v.type === 'fc' ? v.n : 0, v.par || '']; });
    const parNom = {}, voir = (id, f) => { const n = nom(id); f(parNom[n] = parNom[n] || { n: 0, du: 0, garde: 0, reste: 0, rendre: 0, av: 0 }); };
    C.vivants(R, 'm').forEach(m => voir(m.id, () => { }));
    S.forEach(s => voir(s.mid, x => { x.n++; x.du += s.st.du; x.garde += s.st.garde; x.reste += s.st.reste; x.rendre += s.st.aRendre; })); A.forEach(a => voir(a.mid, x => x.av++));
    const bloq = new Set(C.bilan(R, auj).bloques.map(nom)), noms = Object.keys(parNom).sort((a, b) => parNom[b].reste - parNom[a].reste || a.localeCompare(b, 'fr'));
    const plage = c => `Sanctions!$${c}$2:$${c}$${nS}`;
    const membres = noms.map((n, i) => { const x = parNom[n], l = i + 2, si = (c, v) => ({ f: `SUMIF(${plage('B')},A${l},${plage(c)})`, v });
      return [n, { f: `COUNTIF(${plage('B')},A${l})`, v: x.n }, si('F', x.du), si('G', x.garde), si('H', x.reste), si('I', x.rendre), { f: `COUNTIF(Avertissements!$C$2:$C$${nA},A${l})`, v: x.av }, bloq.has(n) ? { s: 'rouge', v: 'Non' } : 'Oui']; });
    const avert = A.map(a => [{ d: jourDe(a.c) }, heureDe(a.c), nom(a.mid), R[a.rid] ? R[a.rid].titre : 'Règle retirée', a.par || '']);
    const compte = t => ({ f: `COUNTIF(${plage('K')},"${t}")`, v: S.filter(s => etat(s).v === t).length }), total = (c, k) => ({ f: `SUM(${plage(c)})`, v: som(S, s => s.st[k]) });
    const resume = [[{ s: 'titre', v: 'Groupe Glad : rapport de discipline' }], [],
      ['Période, du', du ? { d: du } : 'Début du suivi'], ['au', { d: au }], ['Situation au', { d: auj }], ['Préparé par', auteur], [],
      [{ s: 'gras', v: 'Sanctions données' }, { f: `COUNTA(${plage('B')})`, v: S.length }], ...['Payée', 'Faite', 'En partie', 'À payer', 'À faire', 'En retard', 'Annulée'].map(t => [t, compte(t)]), ['Avertissements', { f: `COUNTA(Avertissements!$C$2:$C$${nA})`, v: A.length }], [],
      [{ s: 'gras', v: 'Montants de ces sanctions, en FC' }], ['Dû', total('F', 'du')], ['Payé', total('G', 'garde')], ['Reste à payer', total('H', 'reste')], ['Monnaie à remettre', total('I', 'aRendre')], [],
      [{ s: 'gras', v: 'Reçu pendant la période' }], ['Francs, monnaie remise déduite', { f: `SUM(Paiements!$G$2:$G$${nP})`, v: som(paiements, x => x[6]) }], ['Piles', { f: `SUM(Paiements!$F$2:$F$${nP})`, v: som(paiements, x => x[5]) }]];
    return { feuilles: [
      { nom: 'Résumé', larg: [34, 20], libre: 1, lignes: resume },
      { nom: 'Sanctions', larg: [12, 24, 42, 25, 20, 12, 12, 12, 13, 13, 12, 26, 18], tete: ['Annoncée le', 'Membre', 'Motif', 'Origine', 'Punition', 'Dû (FC)', 'Payé (FC)', 'Reste (FC)', 'À remettre (FC)', 'Échéance', 'État', "Raison d'annulation", 'Enregistrée par'], lignes: sanctions },
      { nom: 'Par membre', larg: [24, 11, 13, 13, 13, 15, 16, 14], tete: ['Membre', 'Sanctions', 'Dû (FC)', 'Payé (FC)', 'Reste (FC)', 'À remettre (FC)', 'Avertissements', 'Peut prester'], lignes: membres },
      { nom: 'Paiements', larg: [12, 9, 24, 42, 17, 9, 14, 18], tete: ['Date', 'Heure', 'Membre', 'Motif', 'Type', 'Piles', 'Francs (FC)', 'Reçu par'], lignes: paiements },
      { nom: 'Avertissements', larg: [12, 9, 24, 46, 18], tete: ['Date', 'Heure', 'Membre', 'Règle', 'Donné par'], lignes: avert }] };
  }
  return { periode, choisir, classeur };
})();
if (typeof module !== 'undefined') module.exports = Rapport;
