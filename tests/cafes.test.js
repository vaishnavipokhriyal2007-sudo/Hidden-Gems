import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { cafePlaces } from '../src/data.js';

test('café collection covers requested areas with sourced details and distinct covers', () => {
  assert.ok(cafePlaces.length >= 25);
  for (const area of ['Hauz Khas','Connaught Place','Saket','South Extension','Majnu Ka Tila','Champa Gali','Shahpur Jat','Vasant Kunj','Noida','Gurugram']) {
    assert.ok(cafePlaces.some(p => p.area === area), area);
  }
  assert.equal(new Set(cafePlaces.map(p => p.id)).size, cafePlaces.length);
  assert.equal(new Set(cafePlaces.map(p => p.image)).size, cafePlaces.length);
  for (const place of cafePlaces) {
    assert.ok(place.address && place.description && place.source.startsWith('https://www.district.in/'));
    assert.equal(place.cost, place.costForTwo / 2);
    assert.ok(statSync('public'+place.image).size > 0);
  }
  assert.ok(cafePlaces.some(p => p.cost < 200));
  assert.ok(cafePlaces.some(p => p.cafeTags.includes('Rooftop Cafes')));
});
