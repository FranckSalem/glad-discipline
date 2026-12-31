'use strict';
const $ = s => document.querySelector(s), C = Calcul;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const p2 = n => String(n).padStart(2, '0'), uid = k => k + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const auj = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const jm = s => { const [y, m, d] = s.split('-').map(Number); return (d === 1 ? '1er' : d) + ' ' + MOIS[m - 1] + (y !== new Date().getFullYear() ? ' ' + y : ''); };
const jmT = t => { const d = new Date(t); return jm(d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())) + ', ' + d.getHours() + ' h ' + p2(d.getMinutes()); };
const nb = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f'), fc = n => nb(n) + '\u00a0FC';
const piles = n => n + (n > 1 ? '\u00a0piles' : '\u00a0pile'), pl = (n, a, b) => n + '\u00a0' + (n > 1 ? b || a + 's' : a);
const entier = s => { const n = parseInt(String(s).replace(/\D/g, ''), 10); return n > 0 ? n : 0; };

/* ---------- État ---------- */
let R = {}, cf = {}, page = 'accueil', filtre = 'dues', F = null, etatSync = { t: 0, err: '' }, minuteur = 0, enSync = false;
const lire = () => { R = JSON.parse(Native.fiches()); cf = JSON.parse(Native.config()); };
/** Enregistre des fiches : {id: champs}. Une fiche déjà connue est complétée. */
function poser(o) {
  let u = Math.max(Date.now(), 1 + Object.values(R).reduce((m, f) => Math.max(m, f.u || 0), 0));
  const l = {};
  for (const [id, f] of Object.entries(o)) {
    const a = R[id], m = a && changement(a, f);
    l[id] = { ...(a || { c: u, par: cf.nom }), ...f, ...(m ? { h: [...(a.h || []), { ...m, u }].slice(-8) } : {}), u: u++, t: cf.t };
  }
  if (!Native.ajouter(JSON.stringify(l))) { toast("L'enregistrement a échoué. Vérifiez l'espace libre du téléphone."); return false; }
  Object.assign(R, l); bientot(); return true;
}
const regler = o => { cf = { ...cf, ...o }; return Native.regler(JSON.stringify(cf)); };
const chef = () => cf.role !== 'caisse';
const V = k => C.vivants(R, k);
const membres = () => V('m').sort((a, b) => a.nom.replace(/^\S+\.?\s/, '').localeCompare(b.nom.replace(/^\S+\.?\s/, ''), 'fr'));
const nom = id => R[id] ? R[id].nom : 'Membre inconnu';
const st = s => C.situation(R, s, auj());
const sanction = id => ({ id, ...R[id] });
const dettes = mid => V('s').filter(s => s.mid === mid).map(s => ({ ...s, st: st(s) })).filter(s => s.st.reste > 0).sort((a, b) => a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.c - b.c);

/* ---------- Synchronisation ---------- */
function synchroniser() { if (!cf.jeton || enSync) return; enSync = true; pastille(); Native.synchroniser(); }
function bientot() { clearTimeout(minuteur); minuteur = setTimeout(synchroniser, 2500); }
function texteSync() {
  if (!cf.jeton) return ['', 'Sur ce téléphone seulement'];
  if (enSync) return ['', 'Synchronisation…'];
  if (etatSync.err) return ['ko', etatSync.err.startsWith('Pas de connexion') ? 'Hors ligne' : 'Partage à vérifier'];
  return etatSync.t ? ['ok', 'À jour'] : ['', 'Partagé'];
}
const pastille = () => { const e = $('.sync'); if (e) { const [c, t] = texteSync(); e.innerHTML = `<i class="${c}"></i>${t}`; } };

/* ---------- Dessins ---------- */
const I = {
  accueil: 'M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z', sanctions: 'M9 5h6V3.500H9zM7 5h10a1.500 1.500 0 0 1 1.500 1.500v13A1.500 1.500 0 0 1 17 21H7a1.500 1.500 0 0 1-1.500-1.500v-13A1.500 1.500 0 0 1 7 5zM9 14h6M9 17.500h6',
  caisse: 'M4 8h14.500A1.500 1.500 0 0 1 20 9.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500zM4 8l11-4v4M16 14h.01',
  membres: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.5-3.500 3-5.500 6.500-5.500s6 2 6.500 5.500M16 5a3.300 3.300 0 0 1 0 6.200M18 14.500c2 .7 3.200 2.500 3.500 5', regles: 'M5 4.500h10.500A3.500 3.500 0 0 1 19 8v12H8.500A3.500 3.500 0 0 1 5 16.500zM9 9h6M9 13h6',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', croix: 'M6 6l12 12M18 6 6 18', ok: 'M5 12.500l4.500 4.500L19 7.500', gauche: 'M15 5l-7 7 7 7', droite: 'M9 5l7 7-7 7',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', envoi: 'M4 12 20 4l-5 16-4-6.500zM11 13.500 20 4'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
/** La pile se remplit avec ce qui est payé. */
function pile(part, coul, cls = 'pile') {
  const h = Math.round(28 * Math.max(0, Math.min(1, part)) * 10) / 10;
  return `<svg class="${cls}" viewBox="0 0 22 38" aria-hidden="true"><rect x="7.500" y="0" width="7" height="4" rx="1.500" fill="${coul}"/><rect x="1.250" y="4.250" width="19.500" height="32.500" rx="5" fill="none" stroke="${coul}" stroke-width="2.500"/><rect x="4" y="7" width="14" height="27" rx="2.500" fill="var(--vide)" opacity=".55"/>${h ? `<rect x="4" y="${35 - h}" width="14" height="${Math.max(3, h - 1)}" rx="2.500" fill="${coul}"/>` : ''}</svg>`;
}
const pileS = s => pile(s.st.regle ? 1 : s.st.du ? s.st.garde / s.st.du : 0, s.annule ? 'var(--doux)' : s.st.regle ? 'var(--vert)' : s.st.retard ? 'var(--rouge)' : 'var(--ambre)');
/** « 5 piles à 800 FC » : une punition en piles garde toujours le prix du jour où elle a été donnée. */
const punPrix = s => punition(s) + (s.type === 'pile' && s.prix ? ' à ' + fc(s.prix) : '');
const punition = s => s.type === 'pile' ? piles(s.qte) : s.type === 'fc' ? fc(s.qte) : s.autre;
function etiquette(s) {
  if (s.annule) return ['', 'Annulée'];
  if (s.type === 'autre') return s.st.regle ? ['t-v', 'Faite'] : s.st.retard ? ['t-r', 'En retard'] : ['t-a', 'À faire'];
  return s.st.regle ? ['t-v', 'Payée'] : s.st.retard ? ['t-r', 'En retard'] : s.st.garde ? ['t-a', 'En partie'] : ['t-a', 'À payer'];
}
function ligneS(s, avecNom = true) {
  const [c, t] = etiquette(s);
  return `<button class="ligne" data-a="sanction" data-v="${s.id}">${pileS(s)}<div class="m"><b>${esc(avecNom ? nom(s.mid) : s.motif)}</b><small>${esc(avecNom ? s.motif : punPrix(s) + ' · ' + jm(s.jour))}</small>${!avecNom && s.st.garde && s.st.reste ? `<small class="t-v">${fc(s.st.garde)} payés sur ${fc(s.st.du)}</small>` : ''}${mention(s)}</div>
  <div class="d">${s.st.regle ? esc(s.type === 'autre' ? '' : punition(s)) : s.type === 'autre' ? esc(s.autre) : fc(s.st.reste)}<small class="${c}">${t}</small></div></button>`;
}
const vide = (t, x, b = '') => `<div class="carte vide"><h3>${t}</h3><p class="doux">${x}</p>${b}</div>`;

/* ---------- Pages ---------- */
const P = {};
P.accueil = () => {
  const b = C.bilan(R, auj()), dus = b.S.filter(s => !s.st.regle), [c, t] = texteSync(), n = new Set(dus.map(s => s.mid)).size;
  let h = `<header><div class="top"><h1>Glad Discipline</h1><button class="rond" data-a="reglages" aria-label="Réglages">${ic('reglages')}</button></div>
  <button class="sync" data-a="sync"><i class="${c}"></i>${t}</button>
  <div class="heros">${pile(b.du ? b.garde / b.du : 1, 'var(--vif)', 'grande')}<div><b>${b.reste ? fc(b.reste) : 'Tout est payé'}</b><span>${b.reste ? `restent à payer, par ${pl(new Set(dus.filter(s => s.st.reste).map(s => s.mid)).size, 'personne')}` : b.du ? 'Aucune dette en cours.' : 'Aucune sanction enregistrée.'}</span></div></div>
  <div class="rang">${chef() ? `<button class="btn vif" data-a="nouvelle">Sanctionner</button>` : ''}<button class="btn ${chef() ? 'sc' : 'vif'}" data-a="payer">Encaisser</button></div></header><section>`;
  if (etatSync.err && !etatSync.err.startsWith('Pas de connexion')) h += `<div class="alerte"><b>Le partage est arrêté</b>${esc(etatSync.err)}</div>`;
  if (!C.prix(R)) h += `<div class="alerte"><b>Prix de la pile manquant</b>Il sert à convertir les piles en francs.${chef() ? '<br><button class="btn" data-a="prix">Fixer le prix</button>' : ''}</div>`;
  h += `<h2>Ne peuvent pas prester ${b.bloques.length ? `<button class="lien" data-a="partager" data-v="bloques">${ic('envoi')}Envoyer</button>` : ''}</h2>`;
  h += b.bloques.length ? `<div class="carte">${b.bloques.map(m => { const l = b.S.filter(s => s.mid === m && s.st.retard); const r = l.reduce((x, s) => x + s.st.reste, 0);
    return `<button class="ligne" data-a="membre" data-v="${m}"><div class="m"><b>${esc(nom(m))}</b><small>Délai passé depuis le ${jm(l.map(s => s.st.echeance).sort()[0])}</small></div><div class="d t-r">${r ? fc(r) : 'Punition à faire'}</div></button>`; }).join('')}</div>`
    : `<div class="carte p doux">Personne n'a dépassé son délai de paiement.</div>`;
  h += '</section>';
  h += carteContrib();
  const J = journal().slice(0, 3);
  if (J.length) h += `<section><h2>Dernières nouveautés <button class="lien" data-a="histo" data-v="">Tout voir</button></h2><div class="carte">${J.map(ligneJ).join('')}</div></section>`;
  const av = Object.entries(b.avances);
  if (av.length) h += `<section><h2>Avances sur les punitions</h2><div class="carte">${av.map(([m, n]) => `<button class="ligne" data-a="membre" data-v="${m}"><div class="m"><b>${esc(nom(m))}</b><small>Servira pour sa prochaine punition</small></div><div class="d t-v">${fc(n)}</div></button>`).join('')}</div></section>`;
  h += `<section><h2>Caisse des punitions</h2><div class="deux-n"><div class="carte"><b>${fc(b.caisse)}</b><small class="doux">${b.avance ? 'dont ' + fc(b.avance) + ' d\'avance' : 'gardés en francs'}</small></div><div class="carte"><b>${piles(b.piles)}</b><small class="doux">${b.piles > 1 ? 'reçues' : 'reçue'}</small></div></div><button class="btn large" style="margin-top:10px" data-a="rapport">${ic('regles')}Rapport Excel</button></section>`;
  const proches = parPersonne(dus.filter(s => !s.st.retard)).filter(p => !b.bloques.includes(p.mid)).sort((x, y) => x.ech < y.ech ? -1 : 1).slice(0, 4);
  if (proches.length) h += `<section><h2>Prochaines échéances</h2><div class="carte">${proches.map(p => `<button class="ligne" data-a="membre" data-v="${p.mid}">${pile(p.du ? p.garde / p.du : 0, 'var(--ambre)')}<div class="m"><b>${esc(nom(p.mid))}</b><small>${pl(p.x.length, 'punition')}, avant la fin du ${jm(p.ech)}</small></div><div class="d">${p.reste ? fc(p.reste) : 'À faire'}</div></button>`).join('')}</div></section>`;
  return h;
};
/** Regroupe des sanctions par personne : une personne = une ligne, un dossier. */
function parPersonne(l) {
  const G = {}; l.forEach(s => (G[s.mid] = G[s.mid] || []).push(s));
  return Object.entries(G).map(([mid, x]) => ({ mid, x, reste: x.reduce((t, s) => t + s.st.reste, 0), du: x.reduce((t, s) => t + s.st.du, 0), garde: x.reduce((t, s) => t + s.st.garde, 0), retard: x.some(s => s.st.retard), ech: x.filter(s => !s.st.regle).map(s => s.st.echeance).sort()[0] || '' }));
}
const FILTRES = { dues: ['Pas payées', s => !s.st.regle], retard: ['En retard', s => s.st.retard], payees: ['Payées', s => s.st.regle && !s.annule], annulees: ['Annulées', s => s.annule] };
/** Sur la ligne d'une personne : la dernière modification de ses punitions, pendant 7 jours. */
const mentionP = x => { const s = x.filter(dernier).sort((a, b) => dernier(b).u - dernier(a).u)[0]; return s && Date.now() - dernier(s).u < 7 * 864e5 ? mention(s) : ''; };
function ligneP(p) {
  const n = p.x.length, faire = p.x.filter(s => s.type === 'autre' && !s.st.regle).length, ouvert = filtre === 'dues' || filtre === 'retard';
  return `<button class="ligne" data-a="membre" data-v="${p.mid}">${pile(p.du ? p.garde / p.du : ouvert ? 0 : 1, filtre === 'annulees' ? 'var(--doux)' : !ouvert ? 'var(--vert)' : p.retard ? 'var(--rouge)' : 'var(--ambre)')}<div class="m"><b>${esc(nom(p.mid))}</b><small>${pl(n, 'punition')}${ouvert && p.garde ? ', ' + fc(p.garde) + ' payés' : ''}</small>${mentionP(p.x)}${ouvert ? petitContrib(p.mid) : ''}</div>
  <div class="d">${ouvert ? p.reste ? fc(p.reste) : faire ? 'À faire' : '' : filtre === 'payees' && p.du ? fc(p.du) : ''}<small class="${filtre === 'payees' ? 't-v' : ouvert ? p.retard ? 't-r' : 't-a' : ''}">${filtre === 'payees' ? 'Payées' : filtre === 'annulees' ? 'Annulées' : p.retard ? 'En retard' : 'À régler'}</small></div></button>`;
}
P.sanctions = () => {
  const l = V('s').map(s => ({ ...s, st: st(s) })), G = Object.fromEntries(Object.keys(FILTRES).map(k => [k, parPersonne(l.filter(FILTRES[k][1]))]));
  const v = G[filtre].sort((a, b) => b.retard - a.retard || b.reste - a.reste || nom(a.mid).localeCompare(nom(b.mid), 'fr'));
  return `<header><div class="top"><h1>Sanctions</h1>${chef() ? `<button class="rond" data-a="nouvelle" aria-label="Nouvelle sanction">${ic('plus')}</button>` : ''}</div></header><section>
  <div class="puces filtres">${Object.entries(FILTRES).map(([k, [t]]) => `<button class="puce ${k === filtre ? 'ici' : ''}" data-a="filtre" data-v="${k}">${t} ${G[k].length}</button>`).join('')}</div>
  ${v.length ? `<p class="doux" style="margin:0 4px 10px">Touchez un nom pour ouvrir son dossier.</p><div class="carte">${v.map(ligneP).join('')}</div>` : vide('Rien ici', filtre === 'dues' ? 'Personne ne doit de punition en ce moment.' : 'Personne dans cette liste.')}
  ${G.dues.length || contribs().some(x => x.c.reste) ? `<button class="btn vif large" style="margin-top:6px" data-a="liste">${ic('envoi')}Liste des impayés à envoyer</button>` : ''}${chef() && membres().length ? `<button class="btn large" style="margin-top:10px" data-a="anciennes">${ic('plus')}Anciennes punitions</button>` : ''}${l.length ? `<button class="btn large" style="margin-top:10px" data-a="rapport">${ic('regles')}Rapport Excel</button>` : ''}</section>`;
};
/** « ou 5 piles » : le nombre de piles qui réglerait ces punitions. */
const equiv = l => { const d = l.filter(s => s.st.reste > 0); return d.length && d.every(s => C.valPile(R, s) > 0) ? ' ou ' + piles(C.pilesUtiles(R, d)) : ''; };
/** La contribution d'une personne en une ligne : payée, ce qui manque, ou quand elle commence. */
function etatContrib(mid) {
  const c = contribDe(mid); if (!c || c.hors) return '';
  const ouvert = c.mois.some(k => k.ym <= moisC());
  return `<small>${LCh()} : ${c.reste ? `<span class="${c.retard ? 't-r' : 't-a'}">${fc(c.reste)}</span>` : ouvert ? '<span class="t-v">payée</span>' : 'dès ' + moisN(C.tarifs(R)[0].des)}${c.avance ? `, ${fc(c.avance)} d'avance` : ''}</small>`;
}
function totalMembres(l) {
  const p = l.reduce((t, m) => t + dettes(m.id).reduce((x, s) => x + s.st.reste, 0), 0), k = l.reduce((t, m) => t + resteContrib(m.id), 0);
  return `<div class="res" style="margin:0 0 12px"><b>${fc(p + k)}</b><span class="doux">restent à payer par le groupe${C.tarifs(R).length ? `<br>Punitions ${fc(p)}, ${LCh()} ${fc(k)}` : ''}</span></div>`;
}
/** Le tableau en haut du dossier : punitions, contribution, total. */
function tableau(mid, l, co) {
  const som = k => l.reduce((t, s) => t + s.st[k], 0), avec = co && !co.hors, cd = avec ? co.mois.filter(k => k.ym <= moisC()).reduce((t, k) => t + k.du, 0) : 0, cr = avec ? co.reste : 0, q = C.lots(R, l.filter(s => !s.st.regle)).map((x, i) => `${i ? '' : 'reste '}${piles(x.n)} à ${fc(x.prix)}`).join('<br>');
  const li = (t, d, r, c = '', x = '') => `<tr class="${c}"><td>${t}${x ? `<small>${x}</small>` : ''}</td><td>${nb(d)}</td><td>${nb(d - r)}</td><td class="${r ? 't-r' : 't-v'}">${nb(r)}</td></tr>`;
  const note = !co ? 'Montant pas encore fixé' : co.hors ? 'Ne participe pas' : !cd ? 'Commence en ' + moisN(C.tarifs(R)[0].des) : moisC() > ceMois() ? maj(moisN(moisC())) : co.avance ? fc(co.avance) + ' d\'avance' : '';
  return `<table class="tab parts"><tr><th>En FC</th><th>Dû</th><th>Payé</th><th>Reste</th></tr>${li('Punitions', som('du'), som('reste'), '', q)}${li(LCh(), cd, cr, '', note)}${li('Total', som('du') + cd, som('reste') + cr, 'tot')}</table>`;
}
P.membres = () => {
  const b = C.bilan(R, auj()), l = membres();
  return `<header><div class="top"><h1>Membres</h1>${chef() ? `<button class="rond" data-a="fmembre" aria-label="Ajouter un membre">${ic('plus')}</button>` : ''}</div></header><section>
  ${l.length ? `${totalMembres(l)}<div class="carte">${l.map(m => { const r = b.S.filter(s => s.mid === m.id && !s.st.regle), n = r.reduce((x, s) => x + s.st.reste, 0), bl = b.bloques.includes(m.id), t = n + resteContrib(m.id), faire = r.some(s => s.type === 'autre');
    return `<button class="ligne" data-a="membre" data-v="${m.id}"><div class="m"><b>${esc(m.nom)}</b>${m.role ? `<small>${esc(m.role)}</small>` : ''}<small>Punitions : ${n ? `<span class="t-r">${fc(n)}${equiv(r)}</span>` : faire ? '<span class="t-a">à faire</span>' : 'rien à payer'}</small>${etatContrib(m.id)}${bl ? '<small class="t-r">Ne peut pas prester</small>' : ''}${mention(m)}</div><div class="d">${t ? fc(t) + '<small>Total</small>' : faire ? '' : '<small class="t-v">À jour</small>'}</div></button>`; }).join('')}</div>`
    : vide('Aucun membre', 'Ajoutez les chantres et les musiciens pour commencer.', chef() ? '<button class="btn vif" data-a="fmembre">Ajouter un membre</button>' : '')}</section>`;
};
P.regles = () => {
  const l = V('r').sort((a, b) => a.art - b.art || a.o - b.o), h = C.lesPrix(R), S = V('s').map(s => ({ ...s, st: st(s) })).filter(s => s.type === 'pile' && s.st.reste > 0), lots = C.lots(R, S);
  return `<header><div class="top"><h1>Règlement</h1>${chef() ? `<button class="rond" data-a="fregle" aria-label="Ajouter une règle">${ic('plus')}</button>` : ''}</div></header>
  ${ROI ? `<section><button class="btn vif large" style="margin:0" data-a="roi" data-v="">${ic('regles')}Lire le règlement complet</button></section>` : ''}
  <section><h2>Prix de la pile alcaline ${chef() ? '<button class="lien" data-a="prix">Modifier</button>' : ''}</h2><div class="carte">${h.length ? h.slice(0, 4).map((p, i) => `<div class="ligne"><div class="m"><b>${fc(p.fc)}</b><small>${i ? 'Ancien prix' : 'Prix actuel'}, depuis le ${jm(p.des)}${p.par ? ' par ' + esc(p.par) : ''}</small></div></div>`).join('') : '<p class="ligne doux">Pas encore fixé.</p>'}</div>
  <p class="doux" style="margin:0 4px">Une sanction garde le prix du jour où elle a été donnée. Changer le prix ne modifie rien de ce qui est déjà enregistré.</p></section>
  ${lots.length ? `<section><h2>Piles encore à payer</h2><div class="carte">${lots.map((x, i) => `<div class="ligne"><div class="m"><b>${piles(x.n)} à ${fc(x.prix)}</b><small>${lots.length > 1 ? i ? 'Ensuite' : 'Le plus ancien prix, à payer d\'abord' : 'Punitions en piles non payées'}</small></div><div class="d">${fc(x.fc)}</div></div>`).join('')}</div></section>` : ''}
  <section><h2>Punitions prévues</h2>${chef() ? '<p class="doux" style="margin:-4px 4px 10px">Touchez une règle pour la modifier. Le + en haut en ajoute une. Les sanctions déjà données ne changent pas.</p>' : ''}<div class="carte">${l.map(r => `<button class="ligne" ${chef() ? `data-a="fregle" data-v="${r.id}"` : ''}><div class="m"><b>${esc(r.titre)}</b><small>${r.art ? 'Article ' + esc(r.art) : 'Sans article'}${r.av ? ' · après ' + pl(r.av, 'avertissement') : ''}</small>${mention(r)}</div><div class="d">${r.type === 'libre' ? '<small>À fixer</small>' : esc(punition(r))}</div></button>`).join('')}</div></section>`;
};

/* ---------- Feuilles ---------- */
const tete = t => `<div class="tete"><h2>${t}</h2><button class="rond" data-a="fermer" aria-label="Fermer">${ic('croix')}</button></div>`;
const err = () => F.err ? `<p class="err" role="alert">${esc(F.err)}</p>` : '';
const champ = (k, l, o = '') => `<label for="f-${k}">${l}</label><input id="f-${k}" data-c="${k}" value="${esc(F[k])}" ${o} autocomplete="off">`;
const montant = (k, l) => champ(k, l, 'inputmode="numeric"');
const pas = (k, l, min = 1, max = 99) => `<div><div class="lab">${l}</div><div class="pas"><button data-a="pas" data-k="${k}" data-v="-1" data-min="${min}" data-max="${max}" aria-label="Moins">${ic('moins')}</button><b>${F[k]}</b><button data-a="pas" data-k="${k}" data-v="1" data-min="${min}" data-max="${max}" aria-label="Plus">${ic('plus')}</button></div></div>`;
const puces = (k, o) => `<div class="puces">${o.map(([v, t]) => `<button class="puce ${F[k] === v ? 'ici' : ''}" data-a="choisir" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
const typePun = libre => puces('type', [['pile', 'Piles'], ['fc', 'Francs'], ['autre', 'Autre punition'], ...(libre ? [['libre', 'À fixer']] : [])]);
const quantite = () => F.type === 'pile' ? pas('qte', 'Nombre de piles') : F.type === 'fc' ? '<div>' + montant('mt', 'Montant en francs') + '</div>' : F.type === 'autre' ? '<div>' + champ('autre', 'Punition', 'placeholder="Ex. : ne chante pas dimanche"') + '</div>' : '<div></div>';

const f = {};
/** Prix de la pile pour la punition en cours de saisie : le sien si elle existe déjà, sinon celui du jour de l'annonce. */
const prixPun = () => (F.id && R[F.id].prix) || C.prix(R, F.jour || auj());
const resPrix = () => { const px = prixPun(), act = C.prix(R); return `<b>${px ? fc(F.qte * px) : 'Prix de la pile manquant'}</b><span class="doux">${px ? `par personne, à ${fc(px)} la pile${px !== act ? `. C'est ${F.id ? 'son prix d\'origine' : 'le prix au ' + jm(F.jour)} ; le prix actuel est ${fc(act)}.` : ''}` : 'Fixez-le dans l\'onglet Règlement.'}</span>`; };
f.sanction = () => {
  const l = V('r').sort((a, b) => a.art - b.art || a.o - b.o), r = F.rid && R[F.rid], px = prixPun(), un = F.mids.length === 1, av = r && r.av && un ? C.avertis(R, F.mids[0], F.rid) : 0;
  const dj = F.fixe ? dettes(F.mids[0]) : [];
  let h = tete(F.id ? 'Modifier la sanction' : F.fixe ? 'Nouvelle punition' : 'Nouvelle sanction');
  if (F.fixe) h += `<div class="res" style="margin-top:4px"><b>${esc(nom(F.mids[0]))}</b><span class="doux">${dj.length ? `Doit déjà ${fc(dj.reduce((t, s) => t + s.st.reste, 0))}, pour ${pl(dj.length, 'punition')}. Celle-ci s'ajoute.` : 'Ne doit rien en ce moment.'}</span></div>`;
  if (!F.id) h += `${F.fixe ? '' : `<div class="lab">Qui ? <i>Plusieurs choix possibles</i></div><div class="puces">${membres().map(m => `<button class="puce ${F.mids.includes(m.id) ? 'ici' : ''}" data-a="qui" data-v="${m.id}">${esc(m.nom)}</button>`).join('')}<button class="puce plus" data-a="fmembre">+ Ajouter une personne</button></div>${un && dettes(F.mids[0]).length ? `<p class="doux" style="margin:10px 2px 0">${esc(nom(F.mids[0]))} doit déjà ${fc(dettes(F.mids[0]).reduce((t, s) => t + s.st.reste, 0))}, pour ${pl(dettes(F.mids[0]).length, 'punition')}. La nouvelle s'ajoute à son dossier.</p>` : ''}`}
    <div class="lab">Pourquoi ?</div><div class="puces" style="margin-bottom:10px"><button class="puce ${F.libre ? '' : 'ici'}" data-a="libre" data-v="">Selon le règlement</button><button class="puce ${F.libre ? 'ici' : ''}" data-a="libre" data-v="1">Décision du disciplinaire</button></div>
    ${F.libre ? '' : l.map(x => `<button class="choix ${x.id === F.rid ? 'ici' : ''}" data-a="regle" data-v="${x.id}"><div class="m"><b>${esc(x.titre)}</b><small>${x.art ? 'Article ' + esc(x.art) : ''}</small></div><div class="d">${x.type === 'libre' ? 'À fixer' : esc(punition(x))}</div></button>`).join('')}`;
  if (F.libre || F.id) h += champ('motif', 'Motif', 'placeholder="Ex. : absence sans prévenir"');
  else if (r) h += champ('precis', 'Précision <i>facultatif</i>', 'placeholder="Ex. : répétition de mercredi"');
  if (r && r.av && !F.id) h += `<div class="res a"><b>${un ? pl(av, 'avertissement') + ' sur ' + r.av : pl(r.av, 'avertissement') + ' avant la sanction'}</b><span class="doux">${un ? av >= r.av ? 'Le nombre est atteint : la sanction peut être donnée.' : 'Le règlement prévoit d\'abord un avertissement.' : 'Vérifiez chaque personne.'}</span>
    <button class="btn large" style="margin-top:12px" data-a="avertir">Donner un avertissement</button></div>`;
  if (F.libre || r || F.id) h += `${F.libre || F.id || r.type === 'libre' ? `<div class="lab">Punition</div>${typePun()}` : ''}<div class="deux">${quantite()}${pas('delai', 'Délai en jours', 0, 90)}</div>${champ('jour', 'Annoncée le', `type="date" max="${auj()}"`)}
    ${F.type === 'pile' ? `<div class="res" id="resPrix">${resPrix()}</div>` : ''}`;
  if (!F.id && (F.libre || r) && F.type !== 'autre') { const a = F.mids.map(m => [m, C.avance(R, m)]).filter(x => x[1]); if (a.length) h += `<div class="res v"><b>Avance disponible</b><span class="doux">${a.map(([m, n]) => esc(nom(m)) + ' : ' + fc(n)).join(', ')}. Elle sera déduite toute seule.</span></div>`; }
  return h + err() + `<button class="btn vif large" data-a="okSanction">${F.id ? 'Enregistrer' : F.mids.length > 1 ? 'Sanctionner ' + F.mids.length + ' personnes' : F.fixe ? 'Enregistrer la punition' : 'Sanctionner'}</button>${F.id ? '' : '<button class="btn large" style="margin-top:10px" data-a="okSanction" data-v="encore">Enregistrer et en ajouter une autre</button>'}`;
};
const aPayer = () => { const d = dettes(F.mid); return F.sid === 'tout' ? d : d.filter(s => s.id === F.sid); };
/** Ce que devient chaque dette avec le montant écrit. */
function repartition() {
  const d = aPayer(), n = F.type === 'pile' ? F.n : entier(F.mt), o = d.length && n && (F.type === 'fc' || C.valPile(R, d[0])) ? C.repartir(R, d, F.type, n) : [];
  const recu = id => o.filter(v => v.sid === id).reduce((x, v) => x + C.valeur(v), 0), tot = d.reduce((t, s) => t + s.st.reste, 0), donne = o.reduce((t, v) => t + C.valeur(v), 0);
  const reste = d.reduce((t, s) => t + Math.max(0, s.st.reste - recu(s.id)), 0);
  return { d, recu, tot, donne, reste, trop: Math.max(0, donne - (tot - reste)) };
}
const resultat = () => {
  const { tot, donne, reste, trop } = repartition();
  if (!donne) return '';
  return reste > 0 ? `<div class="res a"><b>Reste ${fc(reste)}</b><span class="doux">${fc(donne)} reçus sur ${fc(tot)}.</span></div>`
    : trop > 0 ? `<div class="res v"><b>${F.remis ? fc(trop) + ' rendus' : fc(trop) + ' d\'avance'}</b><span class="doux">La dette de ${fc(tot)} est soldée. ${F.remis ? 'La monnaie est rendue tout de suite.' : 'Le reste est gardé pour sa prochaine punition.'}</span></div><button class="coche ${F.remis ? 'ici' : ''}" data-a="remis"><i>${ic('ok')}</i>Je lui rends la monnaie</button>`
      : `<div class="res v"><b>Le compte est bon</b><span class="doux">La dette est soldée.</span></div>`;
};
const detailPaye = () => { const q = repartition(), choisi = F.sid !== 'tout'; return dettes(F.mid).map(s => { const x = q.recu(s.id), re = Math.max(0, s.st.reste - x), hors = choisi && s.id !== F.sid;
  return `<button class="ligne ${hors ? 'pale' : ''}" data-a="cible" data-v="${s.id}">${pile((s.st.du - re) / s.st.du, !re ? 'var(--vert)' : s.st.retard ? 'var(--rouge)' : 'var(--ambre)')}<div class="m"><b>${esc(s.motif)}</b><small>${punPrix(s)} · ${jm(s.jour)}</small></div><div class="d">${re ? fc(re) : 'Soldée'}${x ? `<small class="t-v">+ ${fc(Math.min(x, s.st.reste))}</small>` : ''}</div></button>`; }).join(''); };
const ajoutPun = () => chef() ? `<button class="btn large" style="margin-top:10px" data-a="nouvellePour">${ic('plus')}Ajouter une punition</button>` : '';
f.payer = () => {
  if (!F.mid) {
    const avec = membres().map(m => [m, dettes(m.id)]).filter(x => x[1].length);
    return tete('Encaisser un paiement') + (avec.length ? '<div class="lab">Qui paie ?</div>' + avec.map(([m, d]) => `<button class="choix" data-a="payeur" data-v="${m.id}"><div class="m"><b>${esc(m.nom)}</b><small>${pl(d.length, 'punition')}</small></div><div class="d">${fc(d.reduce((t, s) => t + s.st.reste, 0))}</div></button>`).join('') : `<p class="doux">Personne ne doit d'argent ou de pile en ce moment.</p>`);
  }
  if (F.sid !== 'tout' && !dettes(F.mid).some(s => s.id === F.sid)) F.sid = 'tout';
  const d = dettes(F.mid), choix = aPayer(), tot = choix.reduce((t, s) => t + s.st.reste, 0);
  let h = tete(esc(nom(F.mid)));
  if (!d.length) return h + `<p class="doux">Rien à payer en ce moment.</p>${ajoutPun()}`;
  const max = Math.max(1, C.pilesUtiles(R, choix)); if (F.n > max) F.n = max;
  h += `<div class="res" style="margin-top:4px"><b>Doit ${fc(d.reduce((t, s) => t + s.st.reste, 0))}</b><span class="doux">${pl(d.length, 'punition')} à payer</span></div><div class="lab">Il donne</div>${puces('type', [['fc', 'Des francs'], ['pile', 'Des piles']])}`;
  h += F.type === 'fc' ? montant('mt', 'Montant reçu en francs') + `<div class="puces" style="margin-top:10px"><button class="puce" data-a="cmontant" data-v="${tot}">Tout : ${fc(tot)}</button></div>` : C.valPile(R, choix[0]) ? pas('n', 'Nombre de piles', 1, max) : '<p class="err">Fixez d\'abord le prix de la pile.</p>';
  h += `<div id="res">${resultat()}</div>${err()}<button class="btn vif large" data-a="okPayer">Enregistrer le paiement</button>`;
  h += `<div class="lab">Ses punitions</div><p class="doux" style="margin:0 2px 8px">${F.sid === 'tout' ? d.length > 1 ? 'L\'argent paie la plus ancienne d\'abord. Touchez une punition pour payer seulement celle-là.' : '' : 'Paiement pour une seule punition.'}</p>${F.sid !== 'tout' && d.length > 1 ? '<button class="puce" style="margin-bottom:10px" data-a="cible" data-v="tout">Payer toutes ses punitions</button>' : ''}<div class="carte" id="detailPaye">${detailPaye()}</div>`;
  return h + ajoutPun();
};
f.detail = () => {
  const s = { ...sanction(F.id) }; s.st = st(s);
  const [c, t] = etiquette(s), rendus = V('e').filter(e => e.sid === s.id), regle = s.rid && R[s.rid];
  let h = tete(esc(nom(s.mid))) + `<div class="carte p"><div class="ligne" style="padding:0">${pileS(s)}<div class="m"><b>${esc(s.motif)}</b><small>${esc(punition(s))}${s.type === 'pile' ? ' à ' + fc(s.prix) : ''}</small></div><div class="d ${c}">${t}</div></div></div>
  <div class="carte"><div class="ligne"><div class="m">${regle ? regle.art ? 'Article ' + esc(regle.art) + ' du règlement' : 'Règle du groupe' : s.anc ? "Punition d'avant l'application" : 'Décision du disciplinaire, hors règlement'}<small>${s.anc ? 'Notée' : 'Annoncée'} le ${jm(s.jour)}${s.par ? ' par ' + esc(s.par) : ''}</small></div>${ROI && regle && ROI.chap.some(c => c.arts.some(a => String(a.n) === String(regle.art))) ? `<button class="lien" data-a="roi" data-v="${esc(regle.art)}">Lire l'article</button>` : ''}</div>
  ${s.annule ? `<div class="ligne"><div class="m">Annulée<small>${esc(s.annule)}</small></div></div>` : `<div class="ligne"><div class="m">À régler avant la fin du ${jm(s.st.echeance)}${s.st.retard ? '<small class="t-r">Ne peut pas prester avant de régler</small>' : ''}</div></div>`}
  ${s.type !== 'autre' && !s.annule ? `<div class="ligne"><div class="m">Reste à payer<small>${fc(s.st.garde)} gardés sur ${fc(s.st.du)}</small></div><div class="d">${fc(s.st.reste)}</div></div>` : ''}
  ${s.st.avance ? `<div class="ligne"><div class="m">Payé avec son avance</div><div class="d t-v">${fc(s.st.avance)}</div></div>` : ''}${s.st.exces ? `<div class="ligne"><div class="m">Donné en plus<small>Compté dans son avance</small></div><div class="d">${fc(s.st.exces)}</div></div>` : ''}</div>`;
  if (s.h && s.h.length) h += `<div class="lab">Modifications</div><div class="carte">${s.h.slice().reverse().map(m => `<div class="ligne"><div class="m"><b>${VERBE[m.v]} par ${esc(m.p)}</b><small>${jmT(m.u)}</small>${m.q ? `<small>${esc(m.q)}</small>` : ''}</div></div>`).join('')}</div>`;
  if (s.st.vs.length || rendus.length) h += `<div class="lab">Paiements</div><div class="carte">${s.st.vs.map(v => `<div class="ligne"><div class="m"><b>${v.type === 'pile' ? piles(v.n) : fc(v.n)}</b><small>${jmT(v.c)}${v.par ? ' · reçu par ' + esc(v.par) : ''}</small></div><button class="lien" data-a="supprimer" data-v="${v.id}">${F.sur === v.id ? 'Confirmer ?' : 'Retirer'}</button></div>`).join('')}${rendus.map(e => `<div class="ligne"><div class="m"><b>${fc(e.n)} remis</b><small>${jmT(e.c)}${e.par ? ' · par ' + esc(e.par) : ''}</small></div><button class="lien" data-a="supprimer" data-v="${e.id}">${F.sur === e.id ? 'Confirmer ?' : 'Retirer'}</button></div>`).join('')}</div>`;
  if (!s.st.regle) h += (s.type === 'autre' ? chef() ? '<button class="btn vif large" data-a="faite">Punition faite</button>' : '' : '<button class="btn vif large" data-a="payerCelle">Encaisser</button>') + `<button class="btn large" style="margin-top:10px" data-a="partager" data-v="rappel">${ic('envoi')}Envoyer un rappel</button>`;
  if (chef() && !s.annule) h += `<div class="rang"><button class="btn" data-a="modifier">Modifier</button><button class="btn rouge" data-a="annuler">Annuler la sanction</button></div>`;
  return h;
};
f.annuler = () => tete('Annuler la sanction') + `<p>La sanction reste dans l'historique avec votre raison. Si quelque chose a déjà été payé, l'argent devient une avance pour sa prochaine punition. Vous pouvez aussi le lui rendre.</p>${champ('raison', 'Raison', 'placeholder="Ex. : absence justifiée"')}${err()}<button class="btn rouge large" data-a="okAnnuler">Annuler la sanction</button>`;
/** Les paiements d'une personne. Un versement réparti sur plusieurs punitions s'affiche une seule fois. */
function paiementsDe(mid) {
  const G = {}; V('v').filter(v => R[v.sid] && !R[v.sid].x && R[v.sid].mid === mid).forEach(v => (G[v.g || v.id] = G[v.g || v.id] || []).push(v));
  return Object.values(G).sort((a, b) => b[0].c - a[0].c);
}
f.membre = () => {
  const l = V('s').filter(s => s.mid === F.mid).map(s => ({ ...s, st: st(s) })).sort((a, b) => a.jour < b.jour ? 1 : a.jour > b.jour ? -1 : b.c - a.c), som = k => l.reduce((t, s) => t + s.st[k], 0), r = som('reste'), av = V('a').filter(a => a.mid === F.mid).sort((a, b) => b.c - a.c), bl = l.some(s => s.st.retard), avn = C.avance(R, F.mid), rendus = V('e').filter(e => (e.mid || R[e.sid]?.mid) === F.mid), co = contribDe(F.mid);
  const dues = l.filter(s => !s.st.regle), finies = l.filter(s => s.st.regle), P = paiementsDe(F.mid), cr = co ? co.reste : 0, km = co ? co.mois.slice(-12).reverse() : [], retirer = (id, a = 'supprimer') => `<button class="lien" data-a="${a}" data-v="${id}">${F.sur === id ? 'Confirmer ?' : 'Retirer'}</button>`;
  return tete(esc(nom(F.mid))) + `<div class="res ${r || cr || bl ? 'a' : 'v'}" style="margin:0"><b>${r + cr ? 'Doit ' + fc(r + cr) : dues.length ? 'Punition à faire' : 'À jour'}</b>${tableau(F.mid, l, co)}<span class="doux">${bl ? 'Ne peut pas prester avant de régler.' : 'Peut prester.'}</span></div>
  <div class="rang" style="margin-bottom:16px">${chef() ? '<button class="btn vif" data-a="nouvellePour">Ajouter une punition</button>' : ''}${r ? `<button class="btn ${chef() ? '' : 'vif'}" data-a="payerPour">Encaisser${co && !co.hors ? ' une punition' : ''}</button>` : ''}</div>
  ${r || cr || dues.length ? `<button class="btn large" style="margin:-6px 0 10px" data-a="partager" data-v="dossier">${ic('envoi')}Envoyer un rappel</button>` : ''}<button class="btn large" style="margin:${r || cr || dues.length ? 0 : -6}px 0 16px" data-a="etat">${ic('regles')}Voir son état de compte</button>
  ${avn ? `<div class="carte"><div class="ligne"><div class="m"><b>Avance : ${fc(avn)}</b><small>Déduite de sa prochaine punition</small></div><button class="lien" data-a="rendre">${F.sur === 'rendre' ? 'Confirmer ?' : 'Rendre'}</button></div></div>` : ''}
  ${dues.length ? `<div class="lab">Punitions à régler : ${dues.length}</div><div class="carte">${dues.map(s => ligneS(s, false)).join('')}</div>` : l.length ? '' : '<p class="doux">Aucune punition.</p>'}
  ${co && !co.hors ? `<div class="lab">${LCh()}${cr ? ', à compléter : ' + fc(cr) : km.length ? ' : à jour' : ''}</div><div class="carte">${km.map(k => `<button class="ligne" data-a="cmembre" data-v="${F.mid}">${pile(k.paye / k.du, !k.reste ? 'var(--vert)' : k.ym < moisC() ? 'var(--rouge)' : 'var(--ambre)')}<div class="m"><b>${maj(moisN(k.ym))}</b><small>${k.paye ? fc(k.paye) + ' donnés sur ' + fc(k.du) : 'Rien donné'}</small></div><div class="d">${!k.reste ? fc(k.du) + '<small class="t-v">Payé</small>' : k.ym > moisC() ? fc(k.paye) + '<small class="t-v">Avance</small>' : fc(k.reste) + `<small class="${k.ym < moisC() ? 't-r' : 't-a'}">${k.ym < moisC() ? 'En retard' : 'Manque'}</small>`}</div></button>`).join('')}<button class="ligne" data-a="cmembre" data-v="${F.mid}"><div class="m">${km.length ? '' : `<b>Commence en ${moisN(C.tarifs(R)[0].des)}</b>`}<small>${fc(co.total)} donnés en tout${co.avance ? ', dont ' + fc(co.avance) + ' d\'avance' : ''}</small></div>${ic('droite')}</button></div><button class="btn large" style="margin:0 0 6px" data-a="cpayeur" data-v="${F.mid}">${ENC()}</button>` : !co && chef() ? `<div class="lab">${LCh()}</div><div class="carte"><div class="ligne"><div class="m"><b>Montant pas encore fixé</b><small>À fixer une seule fois pour tout le groupe</small></div><button class="lien" data-a="ftarif">Fixer</button></div></div>` : ''}
  ${P.length ? `<div class="lab">Paiements</div><div class="carte">${P.map(g => { const p = g.filter(v => v.type === 'pile').reduce((t, v) => t + v.n, 0), n = g.filter(v => v.type === 'fc').reduce((t, v) => t + v.n, 0);
    return `<div class="ligne"><div class="m"><b>${[p ? piles(p) : '', n ? fc(n) : ''].filter(Boolean).join(' + ')}</b><small>${jmT(g[0].c)}${g[0].par ? ' · reçu par ' + esc(g[0].par) : ''}</small><small>${g.map(v => esc(R[v.sid].motif) + (g.length > 1 ? ' : ' + (v.type === 'pile' ? piles(v.n) : fc(v.n)) : '')).join('<br>')}</small></div>${retirer(g.map(v => v.id).join(','), 'supprimerPlus')}</div>`; }).join('')}</div>` : ''}
  ${finies.length ? `<div class="lab">Punitions réglées ou annulées : ${finies.length}</div><div class="carte">${finies.map(s => ligneS(s, false)).join('')}</div>` : ''}
  ${rendus.length ? `<div class="lab">Avances rendues</div><div class="carte">${rendus.map(e => `<div class="ligne"><div class="m"><b>${fc(e.n)}</b><small>${jmT(e.c)}${e.par ? ' · par ' + esc(e.par) : ''}</small></div>${retirer(e.id)}</div>`).join('')}</div>` : ''}
  ${av.length ? `<div class="lab">Avertissements</div><div class="carte">${av.map(a => `<div class="ligne"><div class="m"><b>${esc(R[a.rid]?.titre || 'Règle retirée')}</b><small>${jmT(a.c)}${a.par ? ' · par ' + esc(a.par) : ''}</small></div>${chef() ? retirer(a.id) : ''}</div>`).join('')}</div>` : ''}
  ${chef() ? `<button class="btn large" data-a="anciennes" data-v="${F.mid}">Ajouter une ancienne punition</button><button class="btn large" style="margin-top:10px" data-a="fmembre" data-v="${F.mid}">Modifier le membre</button>` : ''}<button class="btn large" style="margin-top:10px" data-a="histo" data-v="${F.mid}">Historique de cette personne</button>`;
};
/** Les impayés, en deux parties. retard : seulement les délais dépassés et les mois passés. */
function impayes(retard) {
  const cm = moisC(), G = parPersonne(V('s').map(s => ({ ...s, st: st(s) })).filter(s => !s.st.regle && (!retard || s.st.retard))).sort((a, b) => nom(a.mid).localeCompare(nom(b.mid), 'fr'));
  const K = contribs().map(({ m, c }) => ({ mid: m.id, mois: c.mois.filter(k => k.reste && (retard ? k.ym < cm : k.ym <= cm)) })).filter(x => x.mois.length).map(x => ({ ...x, reste: x.mois.reduce((t, k) => t + k.reste, 0) })).sort((a, b) => nom(a.mid).localeCompare(nom(b.mid), 'fr'));
  const som = l => l.reduce((t, x) => t + x.reste, 0);
  return { G, K, tG: som(G), tK: som(K) };
}
const sousMois = l => l.map(k => `<div class="sous"><div class="m">${maj(moisN(k.ym))}<small class="${k.ym < moisC() ? 't-r' : ''}">${[k.ym < moisC() ? 'en retard' : '', k.paye ? fc(k.paye) + ' déjà donnés' : ''].filter(Boolean).join(', ') || 'rien donné'}</small></div><div class="d">${fc(k.reste)}</div></div>`).join('');
f.liste = () => {
  const { G, K, tG, tK } = impayes(F.ret), pun = F.quoi !== 'con', con = F.quoi !== 'pun', T = C.tarifs(R), n = new Set([...(pun ? G : []), ...(con ? K : [])].map(p => p.mid)).size;
  const partie = (t, l, tot, h, rien) => `<h3 class="partie">${t}<span>${l.length ? fc(tot) : ''}</span></h3>${l.length ? h : `<p class="doux" style="margin:0 2px 12px">${rien}</p>`}`;
  return tete('Liste des impayés') + `<div class="puces" style="margin:6px 0 10px">${[['tout', 'Les deux'], ['pun', 'Punitions'], ['con', LCh()]].map(([k, t]) => `<button class="puce ${F.quoi === k ? 'ici' : ''}" data-a="listeQuoi" data-v="${k}">${t}</button>`).join('')}</div>
  <button class="coche ${F.ret ? 'ici' : ''}" style="margin:0 0 8px" data-a="listeRet" data-v="${F.ret ? '' : 1}"><i>${ic('ok')}</i>En retard seulement</button>
  ${n ? `<div class="res" style="margin:0 0 12px"><b>${fc((pun ? tG : 0) + (con ? tK : 0))}</b><span class="doux">${pl(n, 'personne')}${pun && con ? ` : punitions ${fc(tG)}, ${LCh()} ${fc(tK)}` : ''}</span></div>
  <button class="btn vif large" style="margin:0 0 6px" data-a="partager" data-v="groupe">${ic('envoi')}Envoyer au groupe WhatsApp</button>` : ''}
  ${pun ? partie('Punitions', G, tG, G.map(p => `<div class="carte groupe"><button class="ligne" data-a="membre" data-v="${p.mid}"><div class="m"><b>${esc(nom(p.mid))}</b></div><div class="d">${p.reste ? fc(p.reste) : ''}</div></button>${p.x.sort((a, b) => a.jour < b.jour ? -1 : 1).map(s => `<div class="sous"><div class="m">${esc(s.motif)}<small class="${s.st.retard ? 't-r' : ''}">${jm(s.jour)}${s.st.retard ? ', en retard' : ''}${s.st.garde ? ', ' + fc(s.st.garde) + ' déjà payés' : ''}</small></div><div class="d">${s.type === 'autre' ? esc(s.autre) : fc(s.st.reste)}</div></div>`).join('')}</div>`).join(''), F.ret ? 'Aucune punition en retard.' : 'Aucune punition à régler.') : ''}
  ${con ? partie(LCh(), K, tK, K.map(p => `<div class="carte groupe"><button class="ligne" data-a="membre" data-v="${p.mid}"><div class="m"><b>${esc(nom(p.mid))}</b></div><div class="d">${fc(p.reste)}</div></button>${sousMois(p.mois)}</div>`).join(''), !T.length ? 'Le montant des contributions n\'est pas encore fixé (onglet Caisse).' : T[0].des > moisC() ? 'Les contributions commencent en ' + moisN(T[0].des) + '.' : F.ret ? 'Aucune contribution en retard.' : 'Toutes les contributions sont à jour.') + (chef() ? '<button class="lien" data-a="fnomc">Changer le nom « ' + LCh() + ' »</button>' : '') : ''}`;
};
f.etat = () => tete('État de compte') + etatHtml(etatDe(F.mid)) + `<button class="btn vif large" data-a="okEtat" data-v="envoyer">${ic('envoi')}Envoyer en PDF</button><button class="btn large" style="margin-top:10px" data-a="okEtat" data-v="garder">Enregistrer le PDF</button>`;
f.fmembre = () => tete(F.id ? 'Modifier le membre' : 'Nouveau membre') + champ('nom', 'Nom', 'placeholder="Ex. : Sr Ruth K."') + champ('role', 'Fonction <i>facultatif</i>', 'placeholder="Ex. : dirigeant, habillement"') + `<button class="coche ${F.nc ? '' : 'ici'}" data-a="contribue"><i>${ic('ok')}</i>Participe aux contributions</button>` + (!F.id && !F.nc && C.tarifs(R).length && C.tarifs(R)[0].des < moisC() ? `<div class="lab">Contribue depuis</div>${puces('deb', [['debut', maj(moisN(C.tarifs(R)[0].des))], ['mois', maj(moisN(moisC()))]])}` : '') + err() + '<button class="btn vif large" data-a="okMembre">Enregistrer</button>'
  + (F.id ? `<button class="btn rouge large" style="margin-top:10px" data-a="retirerMembre">${F.sur ? 'Confirmer le retrait' : 'Retirer du groupe'}</button>` : '');
f.fregle = () => tete(F.id ? 'Modifier la règle' : 'Nouvelle règle') + champ('titre', 'Ce qui est puni') + `<div class="deux"><div>${champ('art', 'Article <i>facultatif</i>', 'inputmode="numeric"')}</div>${pas('av', 'Avertissements', 0, 9)}</div><div class="lab">Punition</div>${typePun(true)}<div class="deux">${quantite()}${pas('delai', 'Délai en jours', 0, 90)}</div>${err()}<button class="btn vif large" data-a="okRegle">Enregistrer</button>`
  + (F.id ? `<button class="btn rouge large" style="margin-top:10px" data-a="retirerRegle">${F.sur ? 'Confirmer le retrait' : 'Retirer la règle'}</button>` : '');
f.prix = () => tete('Prix de la pile') + montant('mt', "Nouveau prix d'une pile alcaline, en francs") + champ('jour', 'Valable depuis le', `type="date" max="${auj()}"`) + `<p class="doux" style="margin-top:10px">Les punitions déjà enregistrées gardent leur ancien prix. Le nouveau prix sert pour les punitions annoncées à partir de cette date.</p>${err()}<button class="btn vif large" data-a="okPrix">Enregistrer</button>`;
f.reglages = () => tete('Réglages') + `<div class="carte"><div class="ligne"><div class="m"><b>${esc(cf.nom)}</b><small>${chef() ? 'Responsable' : 'Caisse : encaisse seulement'}</small></div><button class="lien" data-a="fmoi">Changer le nom</button></div>
  <div class="ligne"><div class="m"><b>Partage entre téléphones</b><small>${cf.jeton ? esc(cf.depot) : 'Pas encore activé'}</small>${etatSync.err ? `<small class="t-a">${esc(etatSync.err)}</small>` : etatSync.t ? `<small>À jour le ${jmT(etatSync.t)}</small>` : ''}</div>${cf.jeton ? '<button class="lien" data-a="sync">Actualiser</button>' : ''}</div></div>
  ${chef() ? cf.jeton ? '<button class="btn vif large" style="margin:4px 0 0" data-a="inviter">Inviter un téléphone</button><button class="btn large" style="margin-top:10px" data-a="fpartage">Modifier la clé GitHub</button>' : '<button class="btn vif large" style="margin:4px 0 0" data-a="fpartage">Activer le partage</button>' : ''}
  <div class="lab">Apparence</div>${puces('theme', [['auto', 'Comme le téléphone'], ['jour', 'Claire'], ['nuit', 'Sombre']])}<button class="coche ${cf.intro === false ? '' : 'ici'}" data-a="intro"><i>${ic('ok')}</i>Animation d'ouverture</button>`;
/* Punitions d'avant l'application : on note seulement ce qui reste à payer, en piles, en francs, ou les deux. */
const lireAnc = () => membres().filter(m => !F.seul || m.id === F.seul).map(m => ({ m, p: entier(F['p_' + m.id]), f: entier(F['f_' + m.id]) })).filter(x => x.p || x.f);
const totalAnc = () => {
  const l = lireAnc(), px = entier(F.prix), p = l.reduce((t, x) => t + x.p, 0), n = l.reduce((t, x) => t + x.f, 0);
  if (!l.length) return '<b>0 FC</b><span class="doux">Écrivez un nombre de piles ou un montant.</span>';
  if (p && !px) return `<b>Prix de la pile manquant</b><span class="doux">Il sert à convertir ${piles(p)} en francs.</span>`;
  return `<b>${fc(p * px + n)}</b><span class="doux">${pl(l.length, 'personne')} : ${[p ? `${piles(p)} à ${fc(px)}` : '', n ? `${fc(n)} en francs` : ''].filter(Boolean).join(' + ')}</span>`;
};
f.anciennes = () => {
  const l = membres().filter(m => !F.seul || m.id === F.seul), deja = m => V('s').filter(s => s.anc && s.mid === m.id && !s.annule);
  return tete(F.seul ? 'Ancienne punition' : 'Anciennes punitions') + `<p class="doux">Notez ce qui <b>reste à payer</b> aujourd'hui, en piles, en francs, ou les deux.${F.seul ? '' : ' Laissez vide pour ceux qui ne doivent rien.'}</p>
  <div class="carte" style="margin-top:14px">${l.map(m => { const d = deja(m);
    return `<div class="ligne anc"><div class="m"><b>${esc(m.nom)}</b>${d.length ? `<small class="t-a">Déjà noté : ${d.map(s => esc(punition(s))).join(', ')}</small>` : ''}</div>
    <input class="petit" id="p_${m.id}" data-c="p_${m.id}" value="${esc(F['p_' + m.id])}" inputmode="numeric" maxlength="3" placeholder="piles" aria-label="Piles, ${esc(m.nom)}" autocomplete="off"><input class="moyen" id="f_${m.id}" data-c="f_${m.id}" value="${esc(F['f_' + m.id])}" inputmode="numeric" maxlength="9" placeholder="francs" aria-label="Francs, ${esc(m.nom)}" autocomplete="off"></div>`; }).join('')}</div>
  ${F.seul ? '' : `<button class="btn large" style="margin-top:10px" data-a="fmembre">${ic('plus')}Ajouter une personne</button>`}${champ('motif', 'Motif')}<div class="deux"><div>${montant('prix', 'Prix de la pile, en francs')}</div>${pas('delai', 'Délai en jours', 0, 90)}</div><p class="doux" style="margin-top:8px">Ce prix vaut seulement pour ces anciennes piles. Le délai part d'aujourd'hui et finit le ${jm(C.jourPlus(auj(), F.delai))} inclus. Avant cela, personne n'est bloqué pour ces dettes.</p>
  <div class="res" id="totAnc">${totalAnc()}</div>${err()}<button class="btn vif large" data-a="okAnciennes">Enregistrer</button>`;
};
f.rapport = () => {
  const p = bornes(), ok = p[1] && (!p[0] || p[0] <= p[1]), x = ok ? Rapport.choisir(R, p[0], p[1], auj()) : null;
  return tete('Rapport Excel') + `<div class="lab" style="margin-top:8px">Période</div>${puces('per', [['mois', 'Ce mois'], ['dernier', 'Mois dernier'], ['trois', '3 derniers mois'], ['annee', 'Cette année'], ['tout', 'Tout'], ['dates', 'Choisir les dates']])}
  ${F.per === 'dates' ? `<div class="deux"><div>${champ('du', 'Du', `type="date" max="${auj()}"`)}</div><div>${champ('au', 'Au', `type="date" max="${auj()}"`)}</div></div>` : ''}
  <div class="res" id="apercu">${apercu(x, p)}</div>${err()}<button class="btn vif large" data-a="okRapport" data-v="envoyer">${ic('envoi')}Envoyer le fichier</button><button class="btn large" style="margin-top:10px" data-a="okRapport" data-v="garder">Enregistrer sur le téléphone</button>`;
};
const bornes = () => F.per === 'dates' ? [F.du, F.au] : Rapport.periode(F.per, auj());
const apercu = (x, p) => !x ? '<b>Dates à corriger</b><span class="doux">La date de début doit venir avant la date de fin.</span>' : `<b>${x.S.length ? pl(x.S.length, 'sanction') : 'Aucune sanction'}</b><span class="doux">${p[0] ? 'Du ' + jm(p[0]) + ' au ' + jm(p[1]) : "Depuis le début, jusqu'au " + jm(p[1])} : ${pl(x.P.filter(v => v.k === 'v').length, 'paiement')}, ${pl(x.A.length, 'avertissement')}.</span>`;
f.fmoi = () => tete('Votre nom') + champ('nom', 'Affiché à côté de ce que vous enregistrez') + err() + '<button class="btn vif large" data-a="okMoi">Enregistrer</button>';
f.fpartage = () => tete('Partage par GitHub') + `<ol><li>Sur la page des clés, choisissez « Only select repositories », puis le dépôt ci-dessous.</li><li>Dans les permissions, mettez « Contents » sur « Read and write », puis créez la clé.</li><li>Collez la clé ici.</li></ol><button class="btn large" style="margin-top:8px" data-a="lienCle">Ouvrir la page des clés GitHub</button>`
  + champ('depot', 'Dépôt', 'placeholder="FranckSalem/glad-discipline" autocapitalize="none" spellcheck="false"') + champ('jeton', 'Clé GitHub', `placeholder="${cf.jeton ? 'Laisser vide pour garder la clé actuelle' : 'github_pat_…'}" autocapitalize="none" spellcheck="false"`)
  + `<div class="lab">Mot de passe du groupe</div><div class="code">${esc(F.passe)}</div><p class="doux" style="margin-top:8px">Notez-le : sans lui, personne ne peut lire les données du dépôt, même vous.</p>${cf.jeton ? '' : '<button class="lien" data-a="passeExistant">Ce dépôt a déjà un mot de passe</button>'}${F.ancien ? champ('passe', 'Mot de passe existant', 'autocapitalize="none" spellcheck="false"') : ''}${err()}<button class="btn vif large" data-a="okPartage">Activer</button>`;
f.inviter = () => tete('Inviter un téléphone') + `<div class="lab">Cette personne pourra</div>${puces('role', [['chef', 'Tout gérer'], ['caisse', 'Encaisser seulement']])}
  <ol style="margin-top:14px"><li>Envoyez-lui l'application et ce code.<button class="btn vif large" style="margin:8px 0" data-a="envoyerCode">${ic('envoi')}Envoyer le code</button></li><li>Dites-lui ce mot de passe de vive voix, pas dans le même message.<div class="code" style="margin-top:8px">${esc(cf.passe)}</div></li></ol>`;

/* ---------- Premier démarrage ---------- */
function bonjour() {
  const p = '<img class="embleme" src="img/logo.webp" alt="Glad Music">';
  if (!F) F = { etape: 'debut', nom: '', mt: '', code: '', passe: '' };
  if (F.etape === 'debut') return p + `<h1>La discipline de Glad, suivie et partagée.</h1><p>Sanctions, paiements et contributions, au même endroit pour tous les responsables.</p><button class="btn vif large" style="margin-top:28px" data-a="etape" data-v="creer">Commencer un suivi</button><button class="btn sc large" style="margin-top:10px" data-a="etape" data-v="rejoindre">J'ai reçu une invitation</button>`;
  if (F.etape === 'creer') return p + `<h1>Commencer</h1>${champ('nom', 'Votre nom')}${montant('mt', "Prix actuel d'une pile alcaline, en francs")}${err()}<button class="btn vif large" data-a="okCreer">Ouvrir le suivi</button><button class="lien" style="margin-top:12px" data-a="etape" data-v="debut">Retour</button>`;
  return p + `<h1>Rejoindre le groupe</h1>${champ('nom', 'Votre nom')}<label for="f-code">Code d'invitation</label><textarea id="f-code" data-c="code" autocapitalize="none" spellcheck="false" placeholder="GLADINV1.…">${esc(F.code)}</textarea>${champ('passe', 'Mot de passe du groupe', 'autocapitalize="none" spellcheck="false"')}${err()}<button class="btn vif large" data-a="okRejoindre">Rejoindre</button><button class="lien" style="margin-top:12px" data-a="etape" data-v="debut">Retour</button>`;
}

/* ---------- Affichage ---------- */
const ONGLETS = [['accueil', 'Accueil'], ['sanctions', 'Sanctions'], ['caisse', 'Caisse'], ['membres', 'Membres'], ['regles', 'Règlement']];
function theme() {
  const n = cf.theme === 'nuit' || (cf.theme !== 'jour' && Native.sombre());
  document.documentElement.dataset.t = n ? 'nuit' : 'jour';
  const b = !cf.nom; Native.barres(b ? '#0D0D0D' : n ? '#1B1915' : '#FFFFFF', !b && !n);
}
function dessiner() {
  if (!cf.nom) { $('#page').innerHTML = `<div class="bonjour">${bonjour()}</div>`; $('#nav').innerHTML = ''; $('#page').style.padding = 0; return; }
  $('#page').style.padding = '';
  $('#page').innerHTML = P[page]();
  $('#nav').innerHTML = ONGLETS.map(([k, t]) => `<button data-a="page" data-v="${k}" class="${k === page ? 'ici' : ''}"><span>${ic(k)}</span>${t}</button>`).join('');
}
/* Les feuilles s'empilent : fermer « Encaisser » ou « Ajouter une punition » ramène à la fiche d'où l'on vient. */
let dessous = [];
function feuille(nomF, o) {
  const ouverte = !$('#sheet').hidden && F, deja = ouverte && F.f === nomF && !o, y = deja ? $('.feuille').scrollTop : 0;
  if (o) { if (ouverte && F.f !== nomF) dessous.push({ ...F, y: $('.feuille').scrollTop, err: '', sur: '' }); F = { f: nomF, ...o }; }
  $('#sheet').innerHTML = `<div class="feuille ${deja ? 'fixe' : ''}" role="dialog" aria-modal="true">${f[nomF]()}</div>`; $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden'; if (deja) $('.feuille').scrollTop = y;
}
const refaire = () => cf.nom ? feuille(F.f) : dessiner();
function fermer() {
  const av = dessous.pop();
  if (av) { F = av; dessiner(); $('#sheet').innerHTML = `<div class="feuille fixe" role="dialog" aria-modal="true">${f[F.f]()}</div>`; $('.feuille').scrollTop = F.y || 0; return; }
  $('#sheet').hidden = true; $('#sheet').innerHTML = ''; F = null; document.body.style.overflow = ''; dessiner();
}
const fermerTout = () => { dessous = []; fermer(); };
const faute = m => { F.err = m; refaire(); const e = $('.err[role]'); if (e) e.scrollIntoView({ block: 'center' }); };
let tm; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('vu'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('vu'), 3200); }

/* ---------- Messages ---------- */
const resteTxt = s => s.type === 'autre' ? s.autre : fc(s.st.reste) + (s.st.garde ? ' (reste)' : s.type === 'pile' ? ' ou ' + piles(s.qte) + (s.prix !== C.prix(R) ? ' à ' + fc(s.prix) : '') : '');
function message(t) {
  const b = C.bilan(R, auj());
  if (t === 'rappel') { const s = { ...sanction(F.id) }; s.st = st(s);
    return `Bonjour ${nom(s.mid)},\n\nPetit rappel de la discipline de Glad.\nMotif : ${s.motif}\nPunition : ${resteTxt(s)}\n${s.st.retard ? `Le délai est passé depuis le ${jm(s.st.echeance)}. Le règlement ne permet pas de prester avant d'avoir réglé.` : `À régler au plus tard le ${jm(s.st.echeance)}.`}\n\nMerci.`; }
  if (t === 'groupe') {
    const { G, K, tG, tK } = impayes(F.ret), pun = F.quoi !== 'con' && G.length, con = F.quoi !== 'pun' && K.length, deux = pun && con, cm = moisC();
    const P1 = !pun ? '' : `*${deux ? '1. ' : ''}PUNITIONS ${F.ret ? 'EN RETARD' : 'À RÉGLER'}*\n\n` + G.map(p => `*${nom(p.mid)}*${p.reste ? ' : ' + fc(p.reste) : ''}\n` + p.x.sort((a, b) => a.jour < b.jour ? -1 : 1).map(s => `- ${s.motif} : ${resteTxt(s)}, ${s.st.retard ? 'en retard depuis le' : 'avant la fin du'} ${jm(s.st.echeance)}`).join('\n')).join('\n\n') + `\n\n*Total des punitions : ${fc(tG)}*`;
    const P2 = !con ? '' : `*${deux ? '2. ' : ''}${LC().toUpperCase()} ${F.ret ? 'EN RETARD' : 'À COMPLÉTER'}*\n\n` + K.map(p => `*${nom(p.mid)}* : ${fc(p.reste)}\n` + p.mois.map(k => `- ${maj(moisN(k.ym))} : ${k.paye ? 'il manque ' : ''}${fc(k.reste)}${k.ym < cm ? ', en retard' : ''}`).join('\n')).join('\n\n') + `\n\n*Total ${LC() === 'Contributions' ? 'des contributions' : LC()} : ${fc(tK)}*`;
    return `*GLAD : situation au ${jm(auj())}*\n\n` + [P1, P2].filter(Boolean).join('\n\n━━━━━━━━━━━━━━\n\n') + (pun && F.ret ? '\n\nSelon le règlement, on ne preste pas avant d\'avoir réglé ses punitions.' : '') + '\n\nMerci.';
  }
  if (t === 'dossier') {
    const l = b.S.filter(s => s.mid === F.mid && !s.st.regle).sort((a, b) => a.jour < b.jour ? -1 : 1), c = contribDe(F.mid), k = c ? c.mois.filter(x => x.reste && x.ym <= moisC()) : [], n = l.reduce((t, s) => t + s.st.reste, 0);
    return `Bonjour ${nom(F.mid)},\n\nVoici votre situation dans le groupe Glad au ${jm(auj())}.\n\n` + [l.length ? '*Punitions*\n' + l.map(s => `- ${s.motif} : ${resteTxt(s)}, ${s.st.retard ? 'en retard depuis le' : 'avant la fin du'} ${jm(s.st.echeance)}`).join('\n') + (n ? `\nTotal : ${fc(n)}` : '') : '', k.length ? `*${LC()}*\n` + k.map(x => `- ${maj(moisN(x.ym))} : il manque ${fc(x.reste)}`).join('\n') + `\nTotal : ${fc(c.reste)}` : ''].filter(Boolean).join('\n\n') + (n && k.length ? `\n\n*Total général : ${fc(n + c.reste)}*` : '') + '\n\nMerci.';
  }
  if (t === 'contrib') return `*GLAD : ${LC() === 'Contributions' ? 'contributions' : LC()} à compléter* (${jm(auj())})\n\n` + contribs().filter(x => x.c.reste).map(x => `- ${x.m.nom} : ${fc(x.c.reste)} (${x.c.mois.filter(k => k.ym <= moisC() && k.reste).map(k => moisN(k.ym)).join(', ')})`).join('\n') + '\n\nMerci pour votre soutien à la caisse du groupe.';
  if (t === 'crappel') { const c = contribDe(F.mid); return `Bonjour ${nom(F.mid)},\n\nPetit rappel du groupe Glad.\n*${LC()}*\n${c.mois.filter(k => k.ym <= moisC() && k.reste).map(k => `- ${moisN(k.ym)} : il manque ${fc(k.reste)}`).join('\n')}\nTotal : ${fc(c.reste)}\n\nMerci.`; }
  const l = b.S.filter(s => t === 'bloques' ? s.st.retard : !s.st.regle), par = {};
  l.forEach(s => (par[s.mid] = par[s.mid] || []).push(s));
  const noms = Object.entries(par).sort((a, b) => nom(a[0]).localeCompare(nom(b[0]), 'fr')), tot = x => x.reduce((n, s) => n + s.st.reste, 0);
  return `*GLAD : ${t === 'bloques' ? 'délai de paiement dépassé' : 'punitions à régler'}* (${jm(auj())})\n\n` + noms.map(([m, x]) => `*${nom(m)}*${tot(x) ? ' : ' + fc(tot(x)) : ''}\n` + x.sort((a, b) => a.jour < b.jour ? -1 : 1).map(s => `- ${s.motif} : ${resteTxt(s)}, ${s.st.retard ? 'en retard depuis le' : 'avant la fin du'} ${jm(s.st.echeance)}`).join('\n')).join('\n\n') + `\n\n*Total : ${fc(tot(l))}*` + (t === 'bloques' ? '\nSelon le règlement, on ne preste pas avant d\'avoir réglé.' : '');
}

/* ---------- Contributions ---------- */
const MOISL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const moisN = ym => MOISL[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), ceMois = () => auj().slice(0, 7), maj = s => s[0].toUpperCase() + s.slice(1);
let moisVu = '';
/* Le nom de la contribution, choisi par le groupe et partagé entre les téléphones (fiche « nomc »). LCh : version sûre pour l'affichage. */
const LC = () => (R.nomc && !R.nomc.x && R.nomc.nom) || 'Contributions', LCh = () => esc(LC()), ENC = () => LC() === 'Contributions' ? 'Encaisser une contribution' : 'Encaisser : ' + LCh();
/* Le mois à payer : le mois en cours ou, tant que les contributions n'ont pas commencé, leur premier mois. Le même partout : caisse, fiche, état, messages. */
const moisC = () => { const T = C.tarifs(R), m = ceMois(); return T.length && T[0].des > m ? T[0].des : m; };
const contribDe = mid => C.tarifs(R).length && R[mid] ? C.contribution(R, { id: mid, ...R[mid] }, moisC()) : null;
const resteContrib = mid => { const c = contribDe(mid); return c ? c.reste : 0; }, petitContrib = mid => { const n = resteContrib(mid); return n ? `<small class="t-a">${LCh()} : ${fc(n)}</small>` : ''; };
const contribs = () => C.tarifs(R).length ? membres().filter(m => !m.nc).map(m => ({ m, c: C.contribution(R, m, moisC()) })) : [];
const etatMois = (c, ym) => c.mois.find(k => k.ym === ym) || null;
function carteContrib() {
  const T = C.tarifs(R); if (!T.length) return '';
  const l = contribs(), ret = l.filter(x => x.c.retard), m = moisC(), ouvert = T[0].des <= m, ok = l.filter(x => !x.c.reste).length;
  return `<section><h2>${LCh()}</h2><div class="carte"><button class="ligne" data-a="page" data-v="caisse"><div class="m"><b>${ouvert ? maj(moisN(m)) : 'Début en ' + moisN(T[0].des)}</b><small>${ouvert ? `${ok} sur ${l.length} à jour` : fc(C.tarif(T, T[0].des)) + ' par mois'}</small>${ret.length ? `<small class="t-r">${pl(ret.length, 'personne')} en retard d'un mois ou plus</small>` : ''}</div>${ic('droite')}</button></div></section>`;
}
P.caisse = () => {
  const b = C.bilan(R, auj()), T = C.tarifs(R), k = C.caisseContrib(R), cm = moisC();
  let h = `<header><div class="top"><h1>Caisse</h1>${chef() && T.length ? `<button class="rond" data-a="ftarif" aria-label="Montant des contributions">${ic('reglages')}</button>` : ''}</div>
  <div class="heros"><div><b>${fc(b.caisse + k)}</b><span>${LCh()} ${fc(k)}, punitions ${fc(b.caisse)}${b.piles ? ', et ' + piles(b.piles) : ''}</span></div></div>
  ${T.length ? '<div class="rang"><button class="btn vif" data-a="cpayer">' + ENC() + '</button></div>' : ''}</header><section>`;
  if (!T.length) return h + vide('Contributions du groupe', 'Fixez le montant par répétition. L\'application suit ensuite chaque mois ce que chacun a donné et ce qui manque.', chef() ? '<button class="btn vif" data-a="ftarif">Fixer le montant</button>' : '') + '</section>';
  const v = moisVu || (cm < T[0].des ? T[0].des : cm), l = membres().filter(m => !m.nc).map(m => { const c = C.contribution(R, m, v > cm ? v : cm); return { m, c, e: etatMois(c, v) }; });
  const D = C.tarif(T, v), plein = l.filter(x => x.e && !x.e.reste).length, part = l.filter(x => x.e && x.e.paye && x.e.reste).length, rang = x => !x.e ? 3 : !x.e.paye ? 0 : x.e.reste ? 1 : 2, manque = contribs().some(x => x.c.reste);
  h += `<div class="mois"><button class="rond" data-a="mois" data-v="-1" ${v <= T[0].des ? 'disabled' : ''} aria-label="Mois précédent">${ic('gauche')}</button><div><b>${maj(moisN(v))}</b><small>${fc(D)} par personne</small></div><button class="rond" data-a="mois" data-v="1" aria-label="Mois suivant">${ic('droite')}</button></div>
  <p class="doux compte">${plein} payé${plein > 1 ? 's' : ''} · ${part} en partie · ${l.filter(x => x.e && !x.e.paye).length} rien donné</p>
  <div class="carte">${l.sort((a, b) => rang(a) - rang(b)).map(({ m, e }) => `<button class="ligne" data-a="cmembre" data-v="${m.id}">${pile(e ? e.paye / e.du : 0, !e ? 'var(--doux)' : !e.reste ? 'var(--vert)' : v < cm ? 'var(--rouge)' : 'var(--ambre)')}<div class="m"><b>${esc(m.nom)}</b><small>${!e ? 'Pas encore membre ce mois-ci' : e.reste ? e.paye ? fc(e.paye) + ' donnés' : 'Rien donné' : v > cm ? 'Payé d\'avance' : 'Payé'}</small></div><div class="d">${e && e.reste ? fc(e.reste) + `<small class="${v < cm ? 't-r' : 't-a'}">${v < cm ? 'En retard' : 'Manque'}</small>` : e ? '<small class="t-v">Complet</small>' : ''}</div></button>`).join('')}</div>
  ${chef() ? `<button class="btn large" style="margin-top:6px" data-a="fmembre">${ic('plus')}Ajouter une personne</button>` : ''}${manque ? `<button class="btn large" style="margin-top:10px" data-a="partager" data-v="contrib">${ic('envoi')}Envoyer la liste des restes</button>` : ''}<button class="btn large" style="margin-top:10px" data-a="rapport">${ic('regles')}Rapport Excel</button>`;
  const hors = membres().filter(m => m.nc);
  if (hors.length) h += `<div class="lab">Ne participent pas${chef() ? ' <i>Touchez un nom pour l\'ajouter</i>' : ''}</div><div class="puces">${hors.map(m => `<button class="puce" ${chef() ? `data-a="reprendre" data-v="${m.id}"` : ''}>${esc(m.nom)}</button>`).join('')}</div>`;
  return h + '</section>';
};
f.ftarif = () => { const T = C.tarifs(R); return tete(LCh()) + `<div class="carte" style="margin:6px 0 0"><div class="ligne"><div class="m"><small>Nom affiché partout</small><b>${LCh()}</b>${R.nomc ? mention(R.nomc) : ''}</div><button class="lien" data-a="fnomc">Changer</button></div></div><div class="deux"><div>${montant('fcr', 'Par répétition, en FC')}</div>${pas('nb', 'Répétitions par mois', 1, 31)}</div>
  <div class="lab">${T.length ? 'Valable à partir de' : 'Commencer en'}</div><div class="mois" style="margin:0"><button class="rond" data-a="desMois" data-v="-1" aria-label="Mois précédent">${ic('gauche')}</button><div><b>${maj(moisN(F.des))}</b></div><button class="rond" data-a="desMois" data-v="1" aria-label="Mois suivant">${ic('droite')}</button></div>
  <div class="res" id="totTarif">${totalTarif()}</div>${err()}<button class="btn vif large" data-a="okTarif">Enregistrer</button>
  ${T.length ? `<div class="lab">Montants enregistrés</div><div class="carte">${T.map(t => `<div class="ligne"><div class="m"><b>${fc(t.fc * t.nb)} par mois</b><small>${pl(t.nb, 'répétition')} à ${fc(t.fc)}, dès ${moisN(t.des)}</small>${mention(t)}</div>${T.length > 1 ? `<button class="lien" data-a="supprimer" data-v="${t.id}">${F.sur === t.id ? 'Confirmer ?' : 'Retirer'}</button>` : ''}</div>`).join('')}</div>` : ''}`; };
const totalTarif = () => `<b>${fc(entier(F.fcr) * F.nb)} par mois</b><span class="doux">pour chaque personne</span>`;
/** Montre à l'avance quels mois ce versement remplit. */
function suiteContrib() {
  const n = entier(F.mt); if (!n || !F.mid) return '';
  const av = contribDe(F.mid), ap = C.contribution({ ...R, _: { k: 'cv', mid: F.mid, n, c: Infinity } }, { id: F.mid, ...R[F.mid] }, moisC());
  const l = ap.mois.filter(k => k.paye > (etatMois(av, k.ym) || { paye: 0 }).paye), vus = l.slice(0, 6);
  return `<div class="res ${ap.reste ? 'a' : 'v'}"><b>${ap.reste ? 'Reste ' + fc(ap.reste) : ap.avance ? fc(ap.avance) + ' d\'avance' : 'À jour'}</b><span class="doux">${vus.map(k => `${maj(moisN(k.ym))} : ${k.reste ? fc(k.paye) + ' sur ' + fc(k.du) : 'complet'}`).join('<br>')}${l.length > 6 ? `<br>et ${l.length - 6} autres mois` : ''}</span></div>`;
}
f.fnomc = () => tete('Nom de la contribution') + champ('nom', 'Comment l\'appeler ?', 'maxlength="40" placeholder="Ex. : Contribution mensuelle"') + `<div class="puces" style="margin-top:10px">${['Contribution mensuelle', 'Cotisation mensuelle', 'Contributions'].map(x => `<button class="puce" data-a="prendreNom" data-v="${x}">${x}</button>`).join('')}</div>
  <p class="doux" style="margin-top:12px">Ce nom apparaît dans la liste envoyée au groupe, les dossiers, les rappels et l'état de compte, sur tous les téléphones.</p>${err()}<button class="btn vif large" data-a="okNomc">Enregistrer</button>`;
f.cpayer = () => {
  if (!F.mid) return tete(ENC()) + '<div class="lab">Qui donne ?</div>' + contribs().sort((a, b) => b.c.reste - a.c.reste).map(({ m, c }) => `<button class="choix" data-a="cpayeur" data-v="${m.id}"><div class="m"><b>${esc(m.nom)}</b></div><div class="d">${c.reste ? 'Manque ' + fc(c.reste) : c.avance ? fc(c.avance) + ' d\'avance' : 'À jour'}</div></button>`).join('') + (chef() ? `<button class="btn large" style="margin-top:10px" data-a="fmembre">${ic('plus')}Ajouter une personne</button>` : '');
  const c = contribDe(F.mid), T = C.tarifs(R), u = T[T.length - 1], s = [...new Set([u.fc, c.reste, u.fc * u.nb].filter(Boolean))].sort((a, b) => a - b);
  return tete(esc(nom(F.mid))) + `<p class="doux">${c.reste ? 'Il manque ' + fc(c.reste) + ' jusqu\'à ' + moisN(moisC()) + '.' : 'À jour. Ce versement comptera pour les mois à venir.'}</p>${montant('mt', 'Montant reçu en francs')}
  <div class="puces" style="margin-top:10px">${s.map(x => `<button class="puce" data-a="cmontant" data-v="${x}">${fc(x)}</button>`).join('')}</div><div id="suite">${suiteContrib()}</div>${err()}<button class="btn vif large" data-a="okContrib">Enregistrer</button>`;
};
f.cmembre = () => {
  const c = contribDe(F.mid), cm = moisC();
  return tete(LCh()) + `<div class="res ${c.reste ? 'a' : 'v'}" style="margin:0 0 14px"><b>${esc(nom(F.mid))}</b><span class="doux">${c.reste ? 'Il manque ' + fc(c.reste) + '.' : 'À jour.'}${c.avance ? ' ' + fc(c.avance) + ' d\'avance.' : ''} ${fc(c.total)} donnés en tout.</span></div>
  ${c.mois.length ? `<div class="carte">${c.mois.slice().reverse().map(k => `<div class="ligne">${pile(k.paye / k.du, !k.reste ? 'var(--vert)' : k.ym < cm ? 'var(--rouge)' : 'var(--ambre)')}<div class="m"><b>${maj(moisN(k.ym))}</b><small>${fc(k.paye)} sur ${fc(k.du)}</small></div><div class="d">${k.reste ? k.ym > cm ? '<small class="t-v">Avance</small>' : fc(k.reste) + `<small class="${k.ym < cm ? 't-r' : 't-a'}">${k.ym < cm ? 'En retard' : 'Manque'}</small>` : '<small class="t-v">Complet</small>'}</div></div>`).join('')}</div>` : `<p class="doux">Rien à payer avant ${moisN(C.tarifs(R)[0].des)}.</p>`}
  ${c.v.length ? `<div class="lab">Versements</div><div class="carte">${c.v.slice().reverse().map(v => `<div class="ligne"><div class="m"><b>${fc(v.n)}</b><small>${jmT(v.c)}${v.par ? ' · reçu par ' + esc(v.par) : ''}</small></div><button class="lien" data-a="supprimer" data-v="${v.id}">${F.sur === v.id ? 'Confirmer ?' : 'Retirer'}</button></div>`).join('')}</div>` : ''}
  <button class="btn vif large" data-a="cpayeur" data-v="${F.mid}">Encaisser</button>${c.reste ? `<button class="btn large" style="margin-top:10px" data-a="partager" data-v="crappel">${ic('envoi')}Envoyer un rappel</button>` : ''}${dessous.some(x => x.f === 'membre') ? '' : `<button class="btn large" style="margin-top:10px" data-a="membre" data-v="${F.mid}">Voir toute sa fiche</button>`}`;
};

/* ---------- Actions ---------- */
/** Huit syllabes au hasard : facile à dicter au téléphone, impossible à deviner. */
function motDePasse() {
  const c = 'bdfgklmnprstvz', v = 'aeiou', a = crypto.getRandomValues(new Uint32Array(20)); let s = '';
  for (let i = 0; i < 10; i++) s += (i && i % 2 === 0 ? '-' : '') + c[a[2 * i] % c.length] + v[a[2 * i + 1] % v.length];
  return s;
}
const nouvelle = (mids, fixe) => feuille('sanction', { mids, fixe, precis: '', libre: false, rid: '', type: 'pile', qte: 1, mt: '', autre: '', motif: '', delai: 7, jour: auj() });
const encaisser = (mid, sid) => { feuille('payer', { mid, sid: sid || 'tout', type: 'fc', mt: '', n: 1, remis: false }); };
function punitionOk() {
  if (F.type === 'fc') { F.qte = entier(F.mt); if (!F.qte) return faute('Écrivez le montant en francs.'), false; }
  if (F.type === 'autre' && !F.autre.trim()) return faute('Écrivez la punition à faire.'), false;
  return true;
}
const A = {
  page: v => { page = v; dessiner(); scrollTo(0, 0); }, filtre: v => { filtre = v; dessiner(); }, fermer,
  reglages: () => feuille('reglages', { theme: cf.theme || 'auto' }),
  mois: v => { const T = C.tarifs(R), a = moisVu || (moisC() < T[0].des ? T[0].des : moisC()), n = C.moisPlus(a, +v); if (n >= T[0].des && n <= C.moisPlus(moisC(), 24)) { moisVu = n; dessiner(); } },
  ftarif: () => { const T = C.tarifs(R), u = T[T.length - 1]; feuille('ftarif', { fcr: String(u ? u.fc : 500), nb: u ? u.nb : 4, des: u || +auj().slice(8) > 20 ? C.moisPlus(ceMois(), 1) : ceMois() }); },
  desMois: v => { const n = C.moisPlus(F.des, +v); if (n >= C.moisPlus(ceMois(), -24) && n <= C.moisPlus(ceMois(), 12)) { F.des = n; refaire(); } },
  okTarif: () => { const n = entier(F.fcr), t = fc(n * F.nb) + ' par mois dès ' + moisN(F.des) + '.'; if (!n) return faute('Écrivez le montant par répétition.'); if (poser({ ['ct' + F.des]: { k: 'ct', fc: n, nb: F.nb, des: F.des, x: 0 } })) { moisVu = ''; fermer(); toast(t); } },
  fnomc: () => feuille('fnomc', { nom: LC() }), prendreNom: v => { F.nom = v; F.err = ''; refaire(); },
  okNomc: () => { const n = F.nom.trim().replace(/[*_~]/g, '').replace(/\s+/g, ' '); if (!n) return faute('Écrivez le nom.'); if (poser({ nomc: { k: 'nc', nom: n, x: 0 } })) { fermer(); toast('Nom enregistré : ' + n + '.'); } },
  cpayer: () => feuille('cpayer', { mid: '', mt: '' }), cpayeur: v => feuille('cpayer', { mid: v, mt: '' }), cmontant: v => { F.mt = v; F.err = ''; refaire(); }, cmembre: v => feuille('cmembre', { mid: v }),
  okContrib: () => {
    const n = entier(F.mt), m = F.mid; if (!n) return faute('Écrivez le montant reçu.');
    if (poser({ [uid('cv')]: { k: 'cv', mid: m, n } })) { const c = contribDe(m); fermer(); toast(c.reste ? `Enregistré. Il manque ${fc(c.reste)}.` : c.avance ? `Enregistré. ${fc(c.avance)} d'avance.` : 'Enregistré. Contribution à jour.'); }
  },
  anciennes: v => feuille('anciennes', { seul: v || '', motif: 'Ancienne punition', prix: C.prix(R) ? String(C.prix(R)) : '', delai: 7 }),
  okAnciennes: () => {
    const l = lireAnc(), px = entier(F.prix), motif = F.motif.trim(), o = {};
    if (!l.length) return faute('Écrivez au moins un nombre de piles ou un montant.'); if (!motif) return faute('Écrivez le motif.');
    if (l.some(x => x.p) && !px) return faute('Écrivez le prix de la pile.');
    const s = { k: 's', rid: '', anc: 1, motif, autre: '', prix: px || C.prix(R), delai: F.delai, jour: auj() };
    l.forEach(x => { if (x.p) o[uid('s')] = { ...s, mid: x.m.id, type: 'pile', qte: x.p }; if (x.f) o[uid('s')] = { ...s, mid: x.m.id, type: 'fc', qte: x.f }; });
    if (poser(o)) { fermer(); toast(l.length > 1 ? `Anciennes punitions de ${l.length} personnes enregistrées.` : 'Ancienne punition enregistrée.'); }
  },
  rapport: () => feuille('rapport', { per: 'mois', du: Rapport.periode('mois', auj())[0], au: auj() }),
  okRapport: v => {
    const [du, au] = bornes(); if (!au || (F.per === 'dates' && !du) || du > au) return faute('Corrigez les dates.');
    if (!Native.rapport(JSON.stringify(Rapport.classeur(R, du, au, auj(), cf.nom)), `Rapport discipline Glad ${du ? du + ' au ' : "jusqu'au ".replace("'", ' ')}${au}.xlsx`, v === 'envoyer')) toast("Le rapport n'a pas pu être préparé.");
  },
  intro: () => { regler({ intro: cf.intro === false }); refaire(); },
  sync: () => { if (!cf.jeton) return chef() && A.fpartage(); synchroniser(); toast('Synchronisation…'); },
  choisir: (v, e) => { F[e.dataset.k] = v; F.err = ''; if (F.f === 'reglages') { regler({ theme: v }); theme(); dessiner(); } if (F.type === 'pile' && !F.qte) F.qte = 1; if (F.f === 'fregle' || F.f === 'sanction') { if (F.type === 'pile') F.qte = Math.min(F.qte, 99); } refaire(); },
  pas: (v, e) => { const d = e.dataset; F[d.k] = Math.max(+d.min, Math.min(+d.max, F[d.k] + +v)); refaire(); },
  nouvelle: () => membres().length ? nouvelle([]) : A.fmembre(), nouvellePour: () => nouvelle([F.mid], 1),
  qui: v => { F.mids = F.mids.includes(v) ? F.mids.filter(x => x !== v) : [...F.mids, v]; F.err = ''; refaire(); },
  libre: v => { F.libre = !!v; F.rid = ''; F.type = 'pile'; F.qte = 1; F.delai = 7; F.err = ''; refaire(); },
  regle: v => { const r = R[v]; Object.assign(F, { rid: v, type: r.type === 'libre' ? 'pile' : r.type, qte: r.qte || 1, mt: r.type === 'fc' ? String(r.qte) : '', autre: r.autre || '', delai: r.delai, err: '' }); refaire(); $('.choix.ici').scrollIntoView({ block: 'start' }); },
  avertir: () => {
    if (!F.mids.length) return faute('Choisissez au moins une personne.');
    const o = {}, n = F.mids.length; F.mids.forEach(m => { o[uid('a')] = { k: 'a', mid: m, rid: F.rid }; });
    if (poser(o)) { fermer(); toast(n > 1 ? n + ' avertissements enregistrés.' : 'Avertissement enregistré.'); }
  },
  okSanction: v => {
    if (!F.mids.length) return faute('Choisissez au moins une personne.');
    if (!F.id && !F.libre && !F.rid) return faute('Choisissez la règle, ou « Décision du disciplinaire ».');
    if ((F.libre || F.id) && !F.motif.trim()) return faute('Écrivez le motif.');
    if (!punitionOk()) return;
    const prix = prixPun();
    if (F.type === 'pile' && !prix) return faute("Fixez d'abord le prix de la pile, dans l'onglet Règlement.");
    if (!F.jour || F.jour > auj()) return faute("La date d'annonce n'est pas valable.");
    const s = { type: F.type, qte: F.type === 'autre' ? 0 : F.qte, autre: F.type === 'autre' ? F.autre.trim() : '', prix, delai: F.delai, jour: F.jour, motif: F.libre || F.id ? F.motif.trim() : R[F.rid].titre + (F.precis.trim() ? ' : ' + F.precis.trim() : '') }, o = {};
    if (F.id) o[F.id] = s; else F.mids.forEach(m => { o[uid('s')] = { k: 's', mid: m, rid: F.libre ? '' : F.rid, ...s }; });
    const n = F.mids.length, id = F.id; if (poser(o)) { if (v === 'encore') { Object.assign(F, { rid: '', libre: false, motif: '', precis: '', autre: '', mt: '', type: 'pile', qte: 1, delai: 7, err: '' }); dessiner(); refaire(); $('.feuille').scrollTop = 0; } else fermer(); toast(id ? 'Sanction modifiée.' : n > 1 ? n + ' sanctions enregistrées.' : 'Sanction enregistrée.'); }
  },
  payer: () => encaisser(''), payeur: v => encaisser(v), payerPour: () => encaisser(F.mid), payerCelle: () => encaisser(R[F.id].mid, F.id),
  histo: v => feuille('histo', { mid: v, mods: '' }), histoMods: v => { F.mods = v; F.pages = 1; refaire(); }, histoPlus: () => { F.pages = (F.pages || 1) + 1; refaire(); },
  liste: () => feuille('liste', { ret: '', quoi: 'tout' }), listeQuoi: v => { F.quoi = v; refaire(); }, listeRet: v => { F.ret = v; refaire(); },
  etat: () => feuille('etat', { mid: F.mid }),
  okEtat: v => { const n = nom(F.mid).replace(/[^\p{L}\d ._-]/gu, '').replace(/[. ]+$/, ''); if (!Native.rapport(JSON.stringify(etatDe(F.mid)), `Etat de compte ${n} ${auj()}.pdf`, v === 'envoyer')) toast("Le PDF n'a pas pu être préparé."); },
  cible: v => { F.sid = v; F.err = ''; refaire(); },
  remis: () => { F.remis = !F.remis; refaire(); },
  okPayer: () => {
    const d = aPayer(), n = F.type === 'pile' ? F.n : entier(F.mt);
    if (!d.length) return faute('Choisissez la dette à payer.');
    if (!n || (F.type === 'pile' && !C.valPile(R, d[0]))) return faute(F.type === 'pile' ? "Fixez d'abord le prix de la pile." : 'Écrivez le montant reçu.');
    const o = {}, l = C.repartir(R, d, F.type, n), g = l.length > 1 ? { g: uid('g') } : {}; l.forEach(v => { o[uid('v')] = { k: 'v', ...v, ...g }; });
    const remis = F.remis && F.type === 'fc';
    if (!poser(o)) return;
    const donne = l.reduce((t, v) => t + C.valeur(v), 0), trop = Math.max(0, donne - d.reduce((t, s) => t + s.st.reste, 0)), qui = F.mid;
    if (remis && trop) poser({ [uid('e')]: { k: 'e', mid: qui, n: trop } });
    const r = d.reduce((t, s) => t + st(sanction(s.id)).reste, 0), a = remis ? 0 : trop;
    if (dessous.length) fermer(); else { F = null; $('#sheet').hidden = true; dessiner(); feuille('membre', { mid: qui }); }
    toast(r ? `Enregistré. Il reste ${fc(r)}.` : a ? `Enregistré. ${fc(a)} gardés comme avance.` : 'Enregistré. La dette est soldée.');
  },
  sanction: v => feuille('detail', { id: v }), membre: v => feuille('membre', { mid: v }),
  supprimer: v => { if (F.sur !== v) { F.sur = v; return refaire(); } if (poser({ [v]: { x: 1 } })) { F.sur = ''; refaire(); dessiner(); toast('Retiré.'); } },
  supprimerPlus: v => { if (F.sur !== v) { F.sur = v; return refaire(); } if (poser(Object.fromEntries(v.split(',').map(i => [i, { x: 1 }])))) { F.sur = ''; refaire(); dessiner(); toast('Paiement retiré.'); } },
  rendre: () => { if (F.sur !== 'rendre') { F.sur = 'rendre'; return refaire(); } const n = C.avance(R, F.mid); if (n && poser({ [uid('e')]: { k: 'e', mid: F.mid, n } })) { F.sur = ''; refaire(); dessiner(); toast(fc(n) + ' rendus.'); } },
  faite: () => { if (poser({ [F.id]: { fait: auj() } })) { fermer(); toast('Punition faite.'); } },
  modifier: () => { const s = R[F.id]; feuille('sanction', { id: F.id, mids: [s.mid], libre: !s.rid, rid: s.rid, type: s.type, qte: s.qte || 1, mt: s.type === 'fc' ? String(s.qte) : '', autre: s.autre || '', motif: s.motif, delai: s.delai, jour: s.jour }); },
  annuler: () => feuille('annuler', { id: F.id, raison: '' }),
  okAnnuler: () => { if (!F.raison.trim()) return faute('Écrivez la raison.'); if (poser({ [F.id]: { annule: F.raison.trim() } })) { fermer(); toast('Sanction annulée.'); } },
  fmembre: v => feuille('fmembre', { id: v || '', nom: v ? R[v].nom : '', role: v ? R[v].role || '' : '', nc: v ? !!R[v].nc : false, deb: 'debut' }), contribue: () => { F.nc = !F.nc; refaire(); },
  okMembre: () => {
    const n = F.nom.trim(); if (!n) return faute('Écrivez le nom.');
    if (membres().some(m => m.id !== F.id && m.nom.toLowerCase() === n.toLowerCase())) return faute('Ce nom existe déjà. Ajoutez une initiale pour les distinguer.');
    const id = F.id || uid('m'), neuf = !F.id, T = C.tarifs(R), cd = neuf && T.length ? { cd: F.deb === 'debut' ? T[0].des : ceMois() } : {};
    if (!poser({ [id]: { k: 'm', nom: n, role: F.role.trim(), nc: F.nc ? 1 : 0, ...cd } })) return;
    fermer();
    // La personne ajoutée est choisie tout de suite dans l'écran d'où l'on vient.
    if (neuf && F && F.f === 'sanction' && !F.id) { F.mids = [...F.mids, id]; refaire(); }
    if (neuf && F && F.f === 'cpayer' && !F.mid && !R[id].nc) { F.mid = id; refaire(); }
    toast(neuf ? 'Ajouté à la liste : ' + n + '.' : 'Membre enregistré.');
  },
  reprendre: v => { if (poser({ [v]: { nc: 0 } })) { dessiner(); toast(nom(v) + ' participe aux contributions.'); }
  },
  retirerMembre: () => {
    if (V('s').some(s => s.mid === F.id && !st(s).regle) || C.avance(R, F.id)) return faute("Cette personne a encore une punition ou une avance en attente. Réglez, annulez ou rendez d'abord.");
    if (!F.sur) { F.sur = 1; return refaire(); } if (poser({ [F.id]: { x: 1 } })) { fermerTout(); toast('Membre retiré.'); }
  },
  fregle: v => { const r = v ? R[v] : { titre: '', art: '', type: 'pile', qte: 1, av: 0, delai: 7 }; feuille('fregle', { id: v || '', titre: r.titre, art: r.art, type: r.type, qte: r.qte || 1, mt: r.type === 'fc' ? String(r.qte) : '', autre: r.autre || '', av: r.av, delai: r.delai }); },
  okRegle: () => {
    if (!F.titre.trim()) return faute('Écrivez ce qui est puni.'); if (!punitionOk()) return;
    if (poser({ [F.id || uid('r')]: { k: 'r', titre: F.titre.trim(), art: String(F.art).trim(), type: F.type, qte: F.type === 'autre' ? 0 : F.qte, autre: F.type === 'autre' ? F.autre.trim() : '', av: F.av, delai: F.delai, o: R[F.id]?.o ?? 99 } })) { fermer(); toast('Règle enregistrée.'); }
  },
  retirerRegle: () => { if (!F.sur) { F.sur = 1; return refaire(); } if (poser({ [F.id]: { x: 1 } })) { fermer(); toast('Règle retirée.'); } },
  prix: () => feuille('prix', { mt: C.prix(R) ? String(C.prix(R)) : '', jour: auj() }),
  okPrix: () => { const n = entier(F.mt); if (!n) return faute('Écrivez le prix en francs.'); if (!F.jour || F.jour > auj()) return faute("La date n'est pas valable."); if (n === C.prix(R, F.jour)) return fermer(); if (poser({ [uid('p')]: { k: 'p', fc: n, jour: F.jour } })) { fermer(); toast('Nouveau prix : ' + fc(n) + '.'); } },
  partager: v => Native.partager(message(v), true),
  fmoi: () => feuille('fmoi', { nom: cf.nom }), okMoi: () => { if (!F.nom.trim()) return faute('Écrivez votre nom.'); regler({ nom: F.nom.trim() }); fermer(); },
  fpartage: () => feuille('fpartage', { depot: cf.depot || 'FranckSalem/glad-discipline', jeton: '', passe: cf.passe || motDePasse() }),
  passeExistant: () => { F.ancien = true; F.passe = ''; refaire(); },
  lienCle: () => Native.lien('https://github.com/settings/personal-access-tokens/new?name=Glad%20Discipline&contents=write'),
  okPartage: () => {
    const d = F.depot.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''), j = F.jeton.trim() || cf.jeton || '';
    if (!/^[\w.-]+\/[\w.-]+$/.test(d)) return faute('Écrivez le dépôt sous la forme FranckSalem/glad-discipline.');
    if (!/^(github_pat_|gh[a-z]_)\w+$/.test(j)) return faute('La clé doit commencer par « github_pat_ ».');
    const passe = F.passe.trim().toLowerCase(); if (passe.length < 10) return faute('Le mot de passe du groupe doit avoir au moins 10 caractères.');
    regler({ depot: d, jeton: j, passe }); etatSync = { t: 0, err: '' }; Native.notifs(); synchroniser(); fermer();
  },
  inviter: () => feuille('inviter', { role: 'caisse' }),
  envoyerCode: () => { const c = Native.inviter(F.role); if (!c) return toast("Le code n'a pas pu être préparé."); Native.partager("Invitation Glad Discipline. Dans l'application, touchez « J'ai reçu une invitation » et collez ce code :\n\n" + c, true); },
  etape: v => { F.etape = v; F.err = ''; dessiner(); scrollTo(0, 0); },
  okCreer: () => {
    const n = F.nom.trim(), p = entier(F.mt); if (!n) return faute('Écrivez votre nom.'); if (!p) return faute('Écrivez le prix de la pile.');
    // Les fiches de départ ont u = 1 : toute modification faite ailleurs l'emporte.
    const o = {}; MEMBRES.forEach((m, i) => { o['m0' + i] = { k: 'm', nom: m, role: '', c: 1, u: 1, t: '' }; });
    REGLES.forEach(([art, titre, type, qte, av], i) => { o['r0' + i] = { k: 'r', art, titre, type, qte, av, delai: 7, o: i, c: 1, u: 1, t: '' }; });
    if (!Native.ajouter(JSON.stringify(o))) return faute("L'enregistrement a échoué. Vérifiez l'espace libre du téléphone.");
    Object.assign(R, o); regler({ nom: n, role: 'chef', t: uid('t') }); poser({ [uid('p')]: { k: 'p', fc: p } }); F = null; theme(); dessiner(); scrollTo(0, 0);
  },
  okRejoindre: () => {
    const n = F.nom.trim(); if (!n) return faute('Écrivez votre nom.');
    const code = (F.code.match(/GLADINV1\.[\w-]+\.[\w-]+/) || [''])[0]; if (!code) return faute("Collez le code d'invitation complet. Il commence par GLADINV1.");
    const passe = F.passe.trim().toLowerCase(), r = Native.ouvrirInvitation(code, passe);
    if (r === 'passe') return faute("Le mot de passe n'est pas le bon."); if (r === 'code') return faute("Ce code est incomplet. Copiez de nouveau tout le message.");
    regler({ ...JSON.parse(r), passe, nom: n, t: uid('t') }); F = null; Native.notifs(); theme(); dessiner(); synchroniser(); scrollTo(0, 0);
  }
};
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return F.f !== 'anciennes' && fermer(); // une longue saisie ne se perd pas d'un toucher à côté
  const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('input', e => { const k = e.target.dataset.c; if (!k || !F) return; F[k] = e.target.value; if (F.f === 'payer' && k === 'mt') { $('#res').innerHTML = resultat(); $('#detailPaye').innerHTML = detailPaye(); } if (F.f === 'sanction' && k === 'jour' && $('#resPrix')) $('#resPrix').innerHTML = resPrix(); if (F.f === 'roi') $('#roi').innerHTML = texteRoi(); if (F.f === 'cpayer' && k === 'mt') $('#suite').innerHTML = suiteContrib(); if (F.f === 'ftarif') $('#totTarif').innerHTML = totalTarif(); if (F.f === 'anciennes') $('#totAnc').innerHTML = totalAnc(); if (F.f === 'rapport') { const p = bornes(); $('#apercu').innerHTML = apercu(p[0] && p[1] && p[0] <= p[1] ? Rapport.choisir(R, p[0], p[1], auj()) : null, p); } });
const App = {
  theme, retour: () => { if (Ouverture.passer()) return true; if (!$('#sheet').hidden) { fermer(); return true; } if (!cf.nom && F && F.etape !== 'debut') { A.etape('debut'); return true; } if (cf.nom && page !== 'accueil') { A.page('accueil'); return true; } return false; },
  recharger: () => { lire(); if (cf.nom) dessiner(); }, revenir: () => { App.recharger(); theme(); synchroniser(); },
  synchro: r => { enSync = false; if (r.ok) { etatSync = { t: Date.now(), err: '' }; if (r.neuf) { const av = R; lire(); const x = annonce(av); if (x) toast(x); } } else etatSync.err = r.err; if (cf.nom) dessiner(); if (F && !$('#sheet').hidden && ['reglages', 'membre', 'cmembre', 'detail', 'liste', 'etat', 'histo'].includes(F.f)) refaire(); }
};
/* Lancé par index.html, une fois tous les fichiers chargés. */
function demarrer() {
  lire(); dessiner(); Ouverture.lancer(cf.intro !== false, theme); synchroniser();
  setInterval(() => { if (!document.hidden) synchroniser(); }, 60000);
}
