import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';

test('shared collection stores submissions and reviews', async () => {
  const original = process.cwd();
  const temporary = mkdtempSync(join(tmpdir(), 'hidden-gems-test-'));
  let server;
  try {
    process.chdir(temporary);
    const { api } = await import('../server/api.js');
    server = createServer((req, res) => api(req, res, () => { res.writeHead(404); res.end(); }));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    const post = (path, body) => fetch(base+path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const initial = await (await fetch(base+'/api/collection')).json();
    assert.equal(initial.community.length, 0);
    const response = await post('/api/community', { name: 'Test café', description: 'A quiet corner.', area: 'Hauz Khas',
      category: 'Hidden Cafes', cost: 180, image: 'data:image/jpeg;base64,/9j/2Q==', tags: ['Solo Exploration'] });
    assert.equal(response.status, 201);
    const { place } = await response.json();
    assert.equal(place.area, 'Hauz Khas');
    assert.equal((await post('/api/reviews', { id: place.id, rating: 4, comment: 'Enjoyed the visit.' })).status, 201);
    assert.equal((await post('/api/reviews', { id: place.id, rating: 9, comment: 'Invalid' })).status, 400);
    const saved = await (await fetch(base+'/api/collection')).json();
    assert.equal(saved.community.length, 1);
    assert.equal(saved.reviews[place.id][0].rating, 4);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    process.chdir(original);
    if (dirname(resolve(temporary)) === resolve(tmpdir())) rmSync(temporary, { recursive: true, force: true });
  }
});
