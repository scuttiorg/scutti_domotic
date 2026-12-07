// secours.js
//
// SANS MESURE, LE HORS GEL.
//
// Le 30/11, le choix était de ne pas chauffer sans mesurer : un boîtier
// aveugle ne sait pas s'il surchauffe. Du 04/12 au 07/12, à La Calade, le
// thermomètre a perdu sa route (la prise qui le relaie avait décroché du
// réseau) et l'atelier est descendu à 9 °C. Choix de Paul du 07/12 : sans
// mesure, le boîtier chauffe juste assez pour que la pièce ne descende pas
// trop, à un petit rythme fixe.
//
// Le rythme : les dix premières minutes de chaque heure, radiateurs allumés.
// Pour l'atelier (2 radiateurs, 3 kW), c'est 500 W en moyenne, de l'ordre de
// ce qu'il consomme pour tenir 12 °C l'hiver (~385 kWh pour un mois à 15,5 °C
// le jour et 12 °C la nuit) : assez pour ne pas geler, trop peu pour
// surchauffer, même par temps doux.
//
// Une pièce à l'arrêt (mode « off ») ne chauffe jamais. La chauffe forcée,
// elle, reste suspendue sans mesure (forcage.js) : elle n'a pas de plafond
// sans thermomètre.

/** Les minutes de chauffe au début de chaque heure, sans mesure. */
export const MINUTES_PAR_HEURE = 10;

/** Faut-il chauffer, sans mesure, à cet instant ? */
export function chauffeDeSecours(piece, date = new Date()) {
  if (!piece || piece.mode === 'off' || piece.actif === false) return false;
  return date.getMinutes() < MINUTES_PAR_HEURE;
}
