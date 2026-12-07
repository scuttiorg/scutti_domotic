import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  capteursMuets, recuperation, ESSAIS_VIDES,
  MUET_APRES_MS, ENTRE_DEUX_OUVERTURES_MS, ENTRE_DEUX_OUVERTURES_MAX_MS,
} from './capteursMuets.js';

const MIN = 60_000;
const H = 60 * MIN;

test('un capteur jamais entendu depuis le démarrage se tait depuis le démarrage', () => {
  const vus = new Map([['scutti/autre', 50 * MIN]]);
  assert.deepEqual(capteursMuets(['scutti/thermometrepich'], vus, 0, 25 * MIN), [{ nom: 'scutti/thermometrepich', depuis: 0 }]);
  assert.deepEqual(capteursMuets(['scutti/thermometrepich'], vus, 0, 19 * MIN), []);
});

test('un capteur entendu récemment n’est pas muet ; un nom servi par deux pièces compte une fois', () => {
  const vus = new Map([['t', 100 * MIN]]);
  assert.deepEqual(capteursMuets(['t', 't'], vus, 0, 110 * MIN), []);
  assert.deepEqual(capteursMuets(['t', 't'], vus, 0, 130 * MIN), [{ nom: 't', depuis: 100 * MIN }]);
});

test('tous les capteurs répondent : rien à tenter, les essais repartent de zéro', () => {
  const r = recuperation({ muetDepuis: null, zigbee: true, essais: { ouverture: 1, ouvertures: 3 }, maintenant: 5 * H });
  assert.deepEqual(r, { ouvrir: false, essais: ESSAIS_VIDES });
});

test('Zigbee lui-même ne répond pas : ce n’est pas à ce module d’agir', () => {
  const r = recuperation({ muetDepuis: 0, zigbee: false, maintenant: 2 * H });
  assert.equal(r.ouvrir, false);
});

test('La Calade, 28/11 : vingt minutes de silence, le réseau s’ouvre ; pas deux fois de suite', () => {
  let essais = ESSAIS_VIDES;
  let r = recuperation({ muetDepuis: 0, zigbee: true, essais, maintenant: MUET_APRES_MS - 1 });
  assert.equal(r.ouvrir, false);
  r = recuperation({ muetDepuis: 0, zigbee: true, essais, maintenant: MUET_APRES_MS });
  assert.equal(r.ouvrir, true);
  essais = r.essais;
  // Dix minutes plus tard : on n'ouvre pas encore une fois.
  r = recuperation({ muetDepuis: 0, zigbee: true, essais, maintenant: MUET_APRES_MS + 10 * MIN });
  assert.equal(r.ouvrir, false);
});

test('La Calade, 04-07/12 : un capteur muet trois jours ne relance jamais Zigbee2MQTT', () => {
  // Chaque relance redémarrait le coordinateur et republiait 14,6 °C comme
  // une mesure ; aucune n'a ramené le thermomètre.
  let essais = ESSAIS_VIDES;
  for (let t = 0; t <= 72 * H; t += 5 * MIN) {
    const r = recuperation({ muetDepuis: 0, zigbee: true, essais, maintenant: t });
    assert.equal('relancer' in r, false);
    essais = r.essais;
  }
});

test('les ouvertures s’espacent, jusqu’à quatre heures', () => {
  let essais = { ouverture: 0, ouvertures: 1 };
  let r = recuperation({ muetDepuis: -H, zigbee: true, essais, maintenant: ENTRE_DEUX_OUVERTURES_MS });
  assert.equal(r.ouvrir, true);
  essais = r.essais; // 2 ouvertures : la suivante attend une heure
  r = recuperation({ muetDepuis: -H, zigbee: true, essais, maintenant: ENTRE_DEUX_OUVERTURES_MS + 59 * MIN });
  assert.equal(r.ouvrir, false);
  r = recuperation({ muetDepuis: -H, zigbee: true, essais, maintenant: ENTRE_DEUX_OUVERTURES_MS + H });
  assert.equal(r.ouvrir, true);
  essais = { ...r.essais, ouvertures: 20 };
  const t = essais.ouverture;
  r = recuperation({ muetDepuis: -H, zigbee: true, essais, maintenant: t + ENTRE_DEUX_OUVERTURES_MAX_MS - 1 });
  assert.equal(r.ouvrir, false);
});

test('jamais d’ouverture automatique pendant un appairage demandé depuis Scutti', () => {
  const r = recuperation({ muetDepuis: 0, zigbee: true, appairage: true, maintenant: 30 * MIN });
  assert.equal(r.ouvrir, false);
  assert.deepEqual(r.essais, ESSAIS_VIDES);
});
