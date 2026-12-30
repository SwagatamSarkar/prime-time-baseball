import test from 'node:test';
import assert from 'node:assert/strict';
import { PARKS } from '../src/field.js';
import { CITY_GEO, parkScene, parkTags, filterParks, mapVenue } from '../src/menuinfo.js';

test('every park has a place on the map, a picture and a tag', () => {
  for (const p of PARKS) {
    assert.ok(CITY_GEO[p.city], p.city);
    assert.ok(mapVenue(p).geo.every(Number.isFinite));
    const svg = parkScene(p);
    assert.match(svg, /^<svg/); assert.doesNotMatch(svg, /NaN|undefined/);
    assert.ok(parkTags(p).length);
  }
});

test('the picker searches name, city and country and filters by level', () => {
  assert.equal(filterParks(PARKS, { q: 'boston' }).length, 1);
  assert.ok(filterParks(PARKS, { q: 'canada' }).every((p) => p.st === 'ON'));
  assert.equal(filterParks(PARKS, { level: 'major' }).length + filterParks(PARKS, { level: 'minor' }).length, PARKS.length);
  assert.equal(filterParks(PARKS, { q: 'zzz' }).length, 0);
});
