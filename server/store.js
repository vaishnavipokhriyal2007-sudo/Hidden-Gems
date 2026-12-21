import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

function localLoad() {
  const file = join(process.cwd(), 'data', 'community.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { community: [], reviews: {} };
}
function localSave(data) {
  const folder = join(process.cwd(), 'data');
  const file = join(folder, 'community.json');
  mkdirSync(folder, { recursive: true });
  writeFileSync(file + '.tmp', JSON.stringify(data));
  renameSync(file + '.tmp', file);
}
function useRedis() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.VERCEL);
}
async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Community storage is not configured.');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error('Community storage is unavailable.');
  return result.result;
}
function hashValues(result) {
  if (!result) return [];
  return Array.isArray(result) ? result.filter((_, i) => i % 2 === 1) : Object.values(result);
}
export async function loadCollection() {
  if (!useRedis()) return localLoad();
  const [places, reviews] = await Promise.all([
    redis(['HGETALL', 'hidden-gems:places']),
    redis(['HGETALL', 'hidden-gems:reviews']),
  ]);
  const grouped = {};
  for (const value of hashValues(reviews)) {
    const { id, review } = JSON.parse(value);
    (grouped[id] ||= []).push(review);
  }
  return { community: hashValues(places).map(value => JSON.parse(value)), reviews: grouped };
}
export async function savePlace(place) {
  if (useRedis()) return redis(['HSET', 'hidden-gems:places', place.id, JSON.stringify(place)]);
  const data = localLoad();
  data.community.push(place);
  localSave(data);
}
export async function saveReview(id, review) {
  if (useRedis()) return redis(['HSET', 'hidden-gems:reviews', randomUUID(), JSON.stringify({ id, review })]);
  const data = localLoad();
  (data.reviews[id] ||= []).push(review);
  localSave(data);
}
export async function loadPlace(id) {
  if (useRedis()) {
    const value = await redis(['HGET', 'hidden-gems:places', id]);
    return value ? JSON.parse(value) : null;
  }
  return localLoad().community.find(place => place.id === id) || null;
}
