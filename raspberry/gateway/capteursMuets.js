// capteursMuets.js
//
// UN THERMOMÈTRE QUI SE TAIT, RATTRAPÉ SANS PERSONNE.
//
// Sans relevé d'aucun capteur, le boîtier coupe les radiateurs (index.js,
// `capteurVivant`) : chauffer à l'aveugle serait pire. Mais il attendait
// ensuite, sans rien tenter. Le 28/11 à 16 h 31, à La Calade, une coupure de
// courant de 19 secondes a relancé le boîtier ; le thermomètre n'a plus rien
// dit pendant 42 heures, et l'atelier est descendu à 9,8 °C au lieu de tenir
// ses 12 °C, alors que le boîtier, lui, répondait à Scutti chaque minute.
//
// Ce module décide quoi tenter, de plus en plus rarement, tant qu'un capteur
// qui compte reste muet alors que Zigbee, lui, répond :
//
//   - L'INTERROGER, à chaque essai : un capteur sur pile dort, mais celui qui
//     interroge son parent trouve la demande en attente et répond.
//   - OUVRIR LE RÉSEAU quatre minutes : un capteur qui a perdu le réseau
//     après le redémarrage du coordinateur peut y revenir. D'abord après
//     vingt minutes de silence, puis l'attente double, jusqu'à quatre heures.
//     Jamais pendant un appairage demandé depuis Scutti.
//   - RELANCER ZIGBEE2MQTT après une heure de silence, puis l'attente double,
//     jusqu'à six heures : c'est ce que ferait quelqu'un sur place.
//
// Les radiateurs restent coupés pendant ce temps (choix de Paul, 30/11) : on
// ne chauffe pas sans mesurer.
//
// Tout est pur : les instants viennent du chronomètre (horloge.js), en ms.

/** Le silence après lequel un capteur est muet : celui de la coupure de sécurité. */
export const MUET_APRES_MS = 20 * 60_000;
/** La durée de chaque ouverture du réseau, en secondes (celle de Scutti). */
export const OUVERTURE_S = 240;
export const ENTRE_DEUX_OUVERTURES_MS = 30 * 60_000;
export const ENTRE_DEUX_OUVERTURES_MAX_MS = 4 * 3600_000;
export const RELANCE_APRES_MS = 60 * 60_000;
export const ENTRE_DEUX_RELANCES_MS = 60 * 60_000;
export const ENTRE_DEUX_RELANCES_MAX_MS = 6 * 3600_000;

/** Les essais faits depuis que tous les capteurs répondaient. */
export const ESSAIS_VIDES = Object.freeze({ ouverture: null, ouvertures: 0, relance: null, relances: 0 });

/**
 * Les capteurs muets parmi ceux qui comptent : `vus` donne, par nom,
 * l'instant du dernier relevé ; un capteur jamais entendu depuis le
 * démarrage de la passerelle se tait depuis ce démarrage.
 *
 * @returns {{ nom: string, depuis: number }[]}
 */
export function capteursMuets(noms, vus, demarre, maintenant, delai = MUET_APRES_MS) {
  return [...new Set(noms)]
    .map((nom) => ({ nom, depuis: vus.get(nom) ?? demarre }))
    .filter((c) => maintenant - c.depuis >= delai);
}

const attente = (base, max, deja) => Math.min(max, base * 2 ** Math.max(0, deja - 1));

/**
 * Ce qu'il faut tenter maintenant.
 *
 * - `muetDepuis` : le plus ancien silence parmi les capteurs muets, ou null ;
 * - `zigbee` : Zigbee2MQTT répond (true) ; sinon, c'est la relance de
 *   sante.js qui s'en charge, pas celle-ci ;
 * - `appairage` : un appairage demandé depuis Scutti est en cours ;
 * - `essais` : ESSAIS_VIDES, ou ce que la décision précédente a rendu.
 *
 * @returns {{ ouvrir: boolean, relancer: boolean, essais: typeof ESSAIS_VIDES }}
 */
export function recuperation({ muetDepuis, zigbee, appairage = false, essais = ESSAIS_VIDES, maintenant }) {
  if (muetDepuis === null || muetDepuis === undefined) return { ouvrir: false, relancer: false, essais: ESSAIS_VIDES };
  if (zigbee !== true) return { ouvrir: false, relancer: false, essais };
  const silence = maintenant - muetDepuis;

  const relancer = silence >= RELANCE_APRES_MS && (essais.relance === null
    || maintenant - essais.relance >= attente(ENTRE_DEUX_RELANCES_MS, ENTRE_DEUX_RELANCES_MAX_MS, essais.relances));
  // Une relance fait tomber Zigbee quelques secondes : on n'ouvre pas en même temps.
  const ouvrir = !relancer && !appairage && silence >= MUET_APRES_MS && (essais.ouverture === null
    || maintenant - essais.ouverture >= attente(ENTRE_DEUX_OUVERTURES_MS, ENTRE_DEUX_OUVERTURES_MAX_MS, essais.ouvertures));

  return {
    ouvrir,
    relancer,
    essais: {
      ouverture: ouvrir ? maintenant : essais.ouverture,
      ouvertures: essais.ouvertures + (ouvrir ? 1 : 0),
      relance: relancer ? maintenant : essais.relance,
      relances: essais.relances + (relancer ? 1 : 0),
    },
  };
}
