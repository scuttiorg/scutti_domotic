import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estRejoue, ECART_TOLERE_MS } from './rejeu.js';

const maintenant = Date.parse('2026-12-07T08:18:55Z');

test('un message entendu à l’instant est une mesure', () => {
  assert.equal(estRejoue({ temperature: 9, last_seen: '2026-12-07T09:18:54+01:00' }, maintenant), false);
});

test('La Calade, 07/12 à 8 h 58 : le 14,6 °C de vendredi rejoué au démarrage de Zigbee2MQTT', () => {
  const rejoue = { temperature: 14.6, humidity: 64.8, last_seen: '2026-12-04T19:09:53+01:00' };
  assert.equal(estRejoue(rejoue, Date.parse('2026-12-07T07:58:14Z')), true);
});

test('une date d’entente dans le futur n’est pas une mesure non plus', () => {
  // L'horloge a reculé depuis (Raspberry sans pile, avant la synchronisation) :
  // un message frais porte l'heure du moment, quelle qu'elle soit.
  assert.equal(estRejoue({ last_seen: new Date(maintenant + 3 * 3600_000).toISOString() }, maintenant), true);
});

test('le trajet est toléré, à deux minutes près', () => {
  assert.equal(estRejoue({ last_seen: new Date(maintenant - ECART_TOLERE_MS).toISOString() }, maintenant), false);
  assert.equal(estRejoue({ last_seen: new Date(maintenant - ECART_TOLERE_MS - 1000).toISOString() }, maintenant), true);
});

test('l’époque en millisecondes (last_seen: epoch) est lue aussi', () => {
  assert.equal(estRejoue({ last_seen: maintenant - 10_000 }, maintenant), false);
  assert.equal(estRejoue({ last_seen: maintenant - 3600_000 }, maintenant), true);
});

test('sans last_seen, ou illisible, le message reste cru', () => {
  assert.equal(estRejoue({ temperature: 12 }, maintenant), false);
  assert.equal(estRejoue({ last_seen: 'hier' }, maintenant), false);
  assert.equal(estRejoue(null, maintenant), false);
});
