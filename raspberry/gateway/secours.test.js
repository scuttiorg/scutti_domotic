import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chauffeDeSecours, MINUTES_PAR_HEURE } from './secours.js';

const a = (h, m) => new Date(2026, 11, 7, h, m);
const atelier = { nom: 'Atelier Pich et Audrey', mode: 'auto', actif: true };

test('sans mesure, les dix premières minutes de chaque heure chauffent', () => {
  assert.equal(chauffeDeSecours(atelier, a(9, 0)), true);
  assert.equal(chauffeDeSecours(atelier, a(9, MINUTES_PAR_HEURE - 1)), true);
  assert.equal(chauffeDeSecours(atelier, a(9, MINUTES_PAR_HEURE)), false);
  assert.equal(chauffeDeSecours(atelier, a(3, 59)), false);
});

test('un sixième du temps : environ 500 W en moyenne pour 3 kW de radiateurs', () => {
  let minutes = 0;
  for (let m = 0; m < 24 * 60; m += 1) if (chauffeDeSecours(atelier, a(Math.floor(m / 60), m % 60))) minutes += 1;
  assert.equal(minutes, 24 * MINUTES_PAR_HEURE);
});

test('une pièce à l’arrêt ou retirée ne chauffe jamais, même en secours', () => {
  assert.equal(chauffeDeSecours({ ...atelier, mode: 'off' }, a(9, 0)), false);
  assert.equal(chauffeDeSecours({ ...atelier, actif: false }, a(9, 0)), false);
  assert.equal(chauffeDeSecours(null, a(9, 0)), false);
});

test('le mode manuel chauffe aussi en secours : sa consigne ne se lit pas sans mesure', () => {
  assert.equal(chauffeDeSecours({ ...atelier, mode: 'manuel' }, a(14, 5)), true);
});
