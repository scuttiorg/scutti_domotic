// rejeu.js
//
// UN MESSAGE REJOUÉ N'EST PAS UNE MESURE.
//
// À chaque démarrage, Zigbee2MQTT republie l'état qu'il garde en mémoire
// pour chaque appareil (`cache_state_send_on_startup`, actif par défaut),
// SANS que l'appareil ait rien dit. Du 04/12 à 19 h au 07/12 à 9 h, à La
// Calade, la prise qui relaie le thermomètre avait décroché du réseau : le
// thermomètre ne parlait plus. Mais à chaque relance de Zigbee2MQTT (toutes
// les heures, capteursMuets.js), sa dernière valeur, 14,6 °C, revenait
// comme une mesure fraîche. Le boîtier le croyait vivant vingt minutes, ne
// chauffait pas puisqu'il faisait « 14,6 °C », et l'atelier est descendu à
// 9 °C sans qu'aucune alerte ne dise que la température n'était plus
// mesurée.
//
// Zigbee2MQTT date chaque message de l'instant où il a VRAIMENT entendu
// l'appareil (`last_seen`, configuration.yaml : `advanced.last_seen`). Un
// message frais porte l'heure du moment ; un message rejoué porte celle
// d'avant. Zigbee2MQTT et la passerelle lisent la même horloge (le même
// Raspberry) : un saut d'horloge les décale ensemble, et l'écart reste
// celui du trajet. On compare donc dans les deux sens, à deux minutes près.
//
// Un message sans `last_seen` (configuration d'avant, appareil qui ne le
// porte pas) reste cru : on ne perd rien de ce qu'on savait faire.

/** L'écart toléré entre l'instant entendu et l'instant reçu. */
export const ECART_TOLERE_MS = 2 * 60_000;

/**
 * Le message a-t-il été rejoué par Zigbee2MQTT plutôt qu'envoyé par
 * l'appareil ? `maintenant` : Date.now(), en ms.
 */
export function estRejoue(payload, maintenant = Date.now()) {
  const brut = payload?.last_seen;
  if (typeof brut !== 'string' && typeof brut !== 'number') return false;
  const entendu = typeof brut === 'number' ? brut : Date.parse(brut);
  if (!Number.isFinite(entendu)) return false;
  return Math.abs(maintenant - entendu) > ECART_TOLERE_MS;
}
