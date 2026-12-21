import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { cafePlaces, samplePlaces, legacyPlaces, categories } from '../src/data.js';

test('all local photo files have valid image signatures', () => {
  const files = new Set([
    ...[...cafePlaces, ...samplePlaces, ...legacyPlaces].map(p => p.image),
    ...categories.map(c => '/images/' + c.image + '.jpg'),
    '/images/delhi.jpg',
  ]);
  for (const file of files) {
    const bytes = readFileSync('public' + file);
    if (file.endsWith('.webp')) {
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', file);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
    } else {
      assert.equal(bytes[0], 0xff, file);
      assert.equal(bytes[1], 0xd8, file);
    }
  }
  assert.ok(readFileSync('public/images/delhi-map.svg', 'utf8').includes('<svg'));
  if (existsSync('dist/index.html')) {
    for (const file of files) assert.deepEqual(readFileSync('dist' + file), readFileSync('public' + file), file);
  }
});

test('Vercel entries and persistent storage handle submissions, images and reviews', async () => {
  for (const entry of ['collection', 'community', 'reviews', 'image']) {
    assert.equal(typeof (await import('../api/' + entry + '.js')).default, 'function');
  }
  const hashes = new Map();
  const redis = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const [command, key, field, value] = JSON.parse(body);
    const hash = hashes.get(key) || new Map();
    hashes.set(key, hash);
    let result;
    if (command === 'HSET') { hash.set(field, value); result = 1; }
    if (command === 'HGET') result = hash.get(field) || null;
    if (command === 'HGETALL') result = [...hash.entries()].flat();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ result }));
  });
  const { api } = await import('../server/api.js');
  const server = createServer((req, res) => api(req, res));
  const previous = { url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN, vercel: process.env.VERCEL };
  await new Promise(resolve => redis.listen(0, '127.0.0.1', resolve));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    process.env.VERCEL = '1';
    process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:' + redis.address().port;
    process.env.UPSTASH_REDIS_REST_TOKEN = 'local-test';
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const response = await post('/api/community', { name: 'Test place', description: 'Test description', area: 'Hauz Khas',
      category: 'Hidden Cafes', cost: 150, image: 'data:image/jpeg;base64,/9j/2Q==', tags: [] });
    assert.equal(response.status, 201);
    const { place } = await response.json();
    assert.ok(place.image.startsWith('/api/image?id='));
    const image = await fetch(base + place.image);
    assert.equal(image.headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), Buffer.from([255,216,255,217]));
    assert.equal((await post('/api/reviews', { id: place.id, rating: 4, comment: 'Test review' })).status, 201);
    const collection = await (await fetch(base + '/api/collection')).json();
    assert.equal(collection.community[0].id, place.id);
    assert.equal(collection.reviews[place.id][0].rating, 4);
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    assert.equal((await fetch(base + '/api/collection')).status, 503);
  } finally {
    for (const [key, value] of Object.entries({ UPSTASH_REDIS_REST_URL: previous.url, UPSTASH_REDIS_REST_TOKEN: previous.token, VERCEL: previous.vercel })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    await Promise.all([new Promise(resolve => server.close(resolve)), new Promise(resolve => redis.close(resolve))]);
  }
});
