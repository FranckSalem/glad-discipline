/* Punitions prévues par le règlement du groupe. type : pile, fc, autre (non payable) ou libre (le disciplinaire fixe). av = avertissements avant sanction. */
const REGLES = [
  ['5', "Dépassement de l'heure de fin (dirigeants présents)", 'pile', 1, 0],
  ['9', 'Répertoire non envoyé pendant 4 semaines', 'libre', 1, 0],
  ['10', 'Dérangement léger (parler, téléphone, mâcher…)', 'pile', 1, 2],
  ['10', 'Dérangement grave (désobéissance, mauvais langage…)', 'pile', 1, 0],
  ['12', 'Parler devant pendant la prestation', 'libre', 1, 0],
  ['14', 'Arrivée après la prière matinale', 'pile', 1, 0],
  ['15', "Consigne d'habillement non suivie", 'pile', 2, 0]
];
