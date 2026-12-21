import { randomUUID } from 'node:crypto';
import { samplePlaces, legacyPlaces, cafePlaces, categories, filters } from '../src/data.js';
import { loadCollection, savePlace, saveReview, loadPlace } from './store.js';

const validAreas = {
  'Hauz Khas': [28.549,77.200], 'Mehrauli': [28.524,77.185], 'Sanjay Van': [28.533,77.180],
  'Lodhi Colony': [28.588,77.225], 'Lodhi Garden': [28.593,77.219], 'Shahpur Jat': [28.550,77.218],
  'Nizamuddin': [28.591,77.244], 'Delhi Ridge': [28.623,77.185], 'Majnu Ka Tila': [28.701,77.227],
  'Khan Market': [28.600,77.229], 'Connaught Place': [28.631,77.216], 'Old Delhi': [28.656,77.230],
  'Greater Kailash': [28.550,77.240], 'Green Park': [28.558,77.200],
};
function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function publicPlace(place) {
  return place.image?.startsWith('data:image/jpeg;base64,')
    ? { ...place, image: '/api/image?id=' + encodeURIComponent(place.id) } : place;
}
async function readBody(req) {
  // Vercel supplies a parsed body. The local server receives a stream.
  if (req.body !== undefined) {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(body) > 3 * 1024 * 1024) throw new Error('Submission is too large.');
    return JSON.parse(body);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 3 * 1024 * 1024) throw new Error('Submission is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function api(req, res, next = () => reply(res, 404, { error: 'Not found.' })) {
  const url = new URL(req.url || '/', 'http://localhost');
  const path = url.pathname;
  if (!path.startsWith('/api/')) return next();
  try {
    if (path === '/api/collection' && req.method === 'GET') {
      const data = await loadCollection();
      return reply(res, 200, { ...data, community: data.community.map(publicPlace) });
    }
    if (path === '/api/image' && req.method === 'GET') {
      const id = url.searchParams.get('id');
      const place = id?.startsWith('community-') ? await loadPlace(id) : null;
      if (!place?.image?.startsWith('data:image/jpeg;base64,')) return reply(res, 404, { error: 'Image not found.' });
      const image = Buffer.from(place.image.slice('data:image/jpeg;base64,'.length), 'base64');
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' });
      return res.end(image);
    }
    if (req.method !== 'POST' || !['/api/community', '/api/reviews'].includes(path)) return reply(res, 404, { error: 'Not found.' });
    let body;
    try { body = await readBody(req); }
    catch (error) { return reply(res, 400, { error: error.message === 'Submission is too large.' ? error.message : 'Invalid request.' }); }
    if (!body || typeof body !== 'object') return reply(res, 400, { error: 'Invalid request.' });
    if (path === '/api/community') {
      const { name, description, area, category, cost, image, tags } = body;
      if (typeof name !== 'string' || !name.trim() || name.length > 60 ||
          typeof description !== 'string' || !description.trim() || description.length > 600 ||
          !Object.hasOwn(validAreas, area) || !categories.some(c => c.name === category) ||
          !Number.isFinite(cost) || cost < 0 || cost > 100000 ||
          typeof image !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image)) {
        return reply(res, 400, { error: 'Please check the place details and photo.' });
      }
      const [lat, lng] = validAreas[area];
      const mood = { 'Hidden Cafes':'Cozy', 'Photography Spots':'Creative', 'Nature Escapes':'Outdoorsy', 'Budget Hangouts':'Social', 'Peaceful Places':'Quiet' }[category];
      const place = { id: 'community-'+randomUUID(), name: name.trim(), description: description.trim(), area, city: 'Delhi', category,
        cost, image, lat, lng, moods: [mood], tags: Array.isArray(tags) ? tags.filter(t => filters.slice(2).some(f => f.name === t)) : [],
        rating: 0, count: 0, sample: false };
      await savePlace(place);
      return reply(res, 201, { place: publicPlace(place) });
    }
    const { id, rating, comment } = body;
    const known = [...samplePlaces, ...legacyPlaces, ...cafePlaces].some(p => p.id === id);
    const communityPlace = typeof id === 'string' && id.startsWith('community-') ? await loadPlace(id) : null;
    if ((!known && !communityPlace) || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof comment !== 'string' || !comment.trim() || comment.length > 500) {
      return reply(res, 400, { error: 'Please check the review.' });
    }
    const review = { rating, comment: comment.trim() };
    await saveReview(id, review);
    return reply(res, 201, { review });
  } catch {
    return reply(res, 503, { error: 'Community storage is unavailable. Please try again later.' });
  }
}
