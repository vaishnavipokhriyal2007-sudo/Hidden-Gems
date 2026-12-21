import cafeRecords from './cafe-records.json' with { type: 'json' };
import cafePhotoFiles from './cafe-photo-files.json' with { type: 'json' };

export const categories = [
  { name: 'Hidden Cafes', image: 'warmcafe', icon: 'coffee' },
  { name: 'Photography Spots', image: 'delhi', icon: 'camera' },
  { name: 'Nature Escapes', image: 'green', icon: 'trees' },
  { name: 'Budget Hangouts', image: 'coffee', icon: 'wallet' },
  { name: 'Peaceful Places', image: 'garden', icon: 'sun' },
];

export const filters = [
  { name: 'Under ₹200', icon: 'wallet' },
  { name: 'Under ₹500', icon: 'coins' },
  { name: 'Best for Friends', icon: 'users' },
  { name: 'Solo Exploration', icon: 'compass' },
  { name: 'Aesthetic Places', icon: 'sparkles' },
  { name: 'Weekend Plans', icon: 'calendar' },
];

export const vibes = [
  { name: 'Cozy', icon: 'coffee', description: 'Coffee, corners and slow afternoons', color: 'peach' },
  { name: 'Creative', icon: 'camera', description: 'Color, character and photo walks', color: 'lavender' },
  { name: 'Outdoorsy', icon: 'trees', description: 'Fresh air and leafy trails', color: 'mint' },
  { name: 'Social', icon: 'users', description: 'Easy plans with your people', color: 'pink' },
  { name: 'Quiet', icon: 'sun', description: 'A little space to unwind', color: 'sand' },
];

const rows = [
  ['The Courtyard Brew', 'Hidden Cafes', 'Hauz Khas', 280, 4.8, 124, 'warmcafe', 28.549, 77.200, ['Cozy','Social'], ['Best for Friends','Aesthetic Places','Weekend Plans'], 'A sunlit café with leafy corners, pour-over coffee and a little courtyard to linger in.'],
  ['Rosewood Heritage Walk', 'Photography Spots', 'Mehrauli', 150, 4.7, 89, 'building', 28.524, 77.185, ['Creative','Quiet'], ['Solo Exploration','Aesthetic Places','Weekend Plans'], 'Warm stone arches and textured lanes make a lovely backdrop for an early morning photo walk.'],
  ['Neem Trail Retreat', 'Nature Escapes', 'Sanjay Van', 100, 4.9, 76, 'green', 28.533, 77.180, ['Outdoorsy','Quiet'], ['Solo Exploration','Weekend Plans'], 'A leafy trail-inspired escape with shaded paths and plenty of room for a slow stroll.'],
  ['The Little Chai Room', 'Budget Hangouts', 'Lodhi Colony', 160, 4.6, 112, 'cafe', 28.588, 77.225, ['Cozy','Social'], ['Best for Friends','Aesthetic Places'], 'A compact, relaxed hangout imagined around comforting chai, toasted snacks and friendly conversation.'],
  ['Lotus Pond Corner', 'Peaceful Places', 'Lodhi Garden', 80, 4.8, 95, 'lake', 28.593, 77.219, ['Quiet','Outdoorsy'], ['Solo Exploration','Weekend Plans'], 'A calm garden-side spot for reading, watching the water and taking a breather.'],
  ['Peach Lane Studio Café', 'Hidden Cafes', 'Shahpur Jat', 420, 4.7, 63, 'terrace', 28.550, 77.218, ['Cozy','Creative'], ['Aesthetic Places','Best for Friends'], 'An airy studio café concept with pastel walls, handmade ceramics and seasonal bites.'],
  ['Archway Frames', 'Photography Spots', 'Nizamuddin', 180, 4.6, 58, 'delhi', 28.591, 77.244, ['Creative'], ['Solo Exploration','Aesthetic Places'], 'A heritage-inspired photo route with layered arches and beautiful late-afternoon light.'],
  ['Mango Grove Walk', 'Nature Escapes', 'Delhi Ridge', 120, 4.7, 44, 'plants', 28.623, 77.185, ['Outdoorsy'], ['Solo Exploration','Weekend Plans'], 'A peaceful green walking route with textured foliage and a pleasantly shaded trail.'],
  ['Market Table', 'Budget Hangouts', 'Majnu Ka Tila', 190, 4.5, 72, 'courtyard', 28.701, 77.227, ['Social','Cozy'], ['Best for Friends','Weekend Plans'], 'A casual shared-table spot for affordable bites and catching up with friends.'],
  ['Quiet Chapter Nook', 'Peaceful Places', 'Khan Market', 350, 4.8, 37, 'coffee', 28.600, 77.229, ['Quiet','Cozy'], ['Solo Exploration','Aesthetic Places'], 'A bookish corner with gentle lighting and a relaxed atmosphere for an unhurried afternoon.'],
];

const originalSamples = rows.map(([name, category, area, cost, rating, count, image, lat, lng, moods, tags, description], index) => ({
  id: 'sample-' + index, name, category, area, city: 'Delhi', cost, rating, count,
  image: '/images/' + image + '.jpg', lat, lng, moods, tags, description, sample: true,
}));
export const samplePlaces = originalSamples.filter(place => place.category !== 'Hidden Cafes');
export const legacyPlaces = originalSamples.filter(place => place.category === 'Hidden Cafes');

export const cafePlaces = cafeRecords.map(([name, area, address, costForTwo, rating, hours, cafeTags, slug, description, lat, lng], index) => ({
  id: 'cafe-' + slug, name, area, address, city: area === 'Noida' ? 'Noida' : area === 'Gurugram' ? 'Gurugram' : 'Delhi',
  category: 'Hidden Cafes', cost: costForTwo / 2, costForTwo, rating: rating || 0, count: 0, hours,
  cafeTags: [...new Set([...cafeTags, ...(costForTwo / 2 < 500 ? ['Budget Cafes'] : [])])],
  source: 'https://www.district.in/dining/ncr/' + slug, sourceName: 'District',
  image: '/cafe-photos/' + cafePhotoFiles[index], lat, lng, description,
  moods: ['Cozy', ...(cafeTags.includes('Aesthetic Cafes') ? ['Creative'] : []), ...(cafeTags.includes('Best for Friends') ? ['Social'] : [])],
  tags: ['Weekend Plans', ...(costForTwo / 2 < 200 ? ['Under ₹200'] : []), ...(costForTwo / 2 < 500 ? ['Under ₹500'] : []),
    ...(cafeTags.includes('Best for Friends') ? ['Best for Friends'] : []), ...(cafeTags.includes('Aesthetic Cafes') ? ['Aesthetic Places'] : [])],
  sourced: true,
}));

