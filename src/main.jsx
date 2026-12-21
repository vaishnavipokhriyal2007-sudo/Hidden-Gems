import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown, ArrowLeft, ArrowRight, Bookmark, CalendarDays, Camera, Check, ChevronRight,
  Coffee, Compass, Coins, Heart, Map as MapIcon, MapPin, Menu, Search, SlidersHorizontal,
  Sparkles, Star, Sun, Trees, Users, Wallet, X, Plus, ImagePlus, MessageCircle, Gem,
} from 'lucide-react';
import { categories, filters, vibes, samplePlaces, legacyPlaces, cafePlaces } from './data';
import './styles.css';

const MapView = React.lazy(() => import('./MapView'));
const icons = { coffee: Coffee, camera: Camera, trees: Trees, wallet: Wallet, sun: Sun,
  coins: Coins, users: Users, compass: Compass, sparkles: Sparkles, calendar: CalendarDays };
function Icon({ name, size = 18, ...props }) {
  const Component = icons[name] || Sparkles;
  return <Component size={size} strokeWidth={1.8} {...props} />;
}
function Flower({ size = 38 }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <g fill="#a47bd2" stroke="#7953a6" strokeWidth="1.2">
      {[0,60,120,180,240,300].map(angle => <ellipse key={angle} cx="24" cy="12" rx="6.5" ry="10" transform={`rotate(${angle} 24 24)`} />)}
    </g>
    <circle cx="24" cy="24" r="6" fill="#ffe2b7" stroke="#7953a6" strokeWidth="1.2"/>
  </svg>;
}
function readStore(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
async function postData(path, body) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not save. Please try again.');
  return result;
}
function routeInfo() {
  const [page = 'home', query = ''] = location.hash.slice(1).split('?');
  return { page: page || 'home', params: new URLSearchParams(query) };
}
function go(page, values = {}) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach(v => params.append(key, v));
    else if (value) params.set(key, value);
  });
  const hash = '#' + page + (params.size ? '?' + params.toString() : '');
  if (location.hash === hash) window.scrollTo({ top: 0, behavior: 'smooth' });
  else location.hash = hash;
}
const areas = {
  'Hauz Khas': [28.549,77.200], 'Mehrauli': [28.524,77.185], 'Sanjay Van': [28.533,77.180],
  'Lodhi Colony': [28.588,77.225], 'Lodhi Garden': [28.593,77.219], 'Shahpur Jat': [28.550,77.218],
  'Nizamuddin': [28.591,77.244], 'Delhi Ridge': [28.623,77.185], 'Majnu Ka Tila': [28.701,77.227],
  'Khan Market': [28.600,77.229], 'Connaught Place': [28.631,77.216], 'Old Delhi': [28.656,77.230],
  'Greater Kailash': [28.550,77.240], 'Green Park': [28.558,77.200],
};
function matches(place, filter) {
  if (filter === 'Under ₹200') return place.cost < 200;
  if (filter === 'Under ₹500') return place.cost < 500;
  return place.tags.includes(filter);
}
function SearchBox({ initial = '', onSearch, large = false }) {
  const [text, setText] = useState(initial);
  useEffect(() => setText(initial), [initial]);
  return <form className={'search-box ' + (large ? 'search-large' : '')} onSubmit={e => { e.preventDefault(); onSearch(text.trim()); }}>
    <Search size={21} aria-hidden="true" />
    <input aria-label="Search places, cities or categories" placeholder="Search places or cities" value={text} onChange={e => setText(e.target.value)} />
    <button type="submit" aria-label="Search"><ArrowRight size={19}/></button>
  </form>;
}
function Header({ page, favorites }) {
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [page]);
  const nav = [['Explore','home'],['Vibe Finder','vibes'],['Map','map'],['Community','community']];
  const active = page === 'explore' ? 'home' : page;
  return <header className="site-header">
    <div className="header-inner">
      <a className="brand" href="#home" aria-label="Hidden Gems home"><Flower/><span>Hidden Gems</span></a>
      <nav className={'main-nav ' + (menu ? 'open' : '')} aria-label="Main navigation">
        {nav.map(([label, target]) => <a key={target} href={'#'+target} className={active === target ? 'active' : ''} onClick={() => setMenu(false)}>{label}</a>)}
        <a className="mobile-wishlist" href="#wishlist" onClick={() => setMenu(false)}>Wishlist ({favorites.length})</a>
      </nav>
      <div className="header-actions">
        <a href="#wishlist" aria-label={'Wishlist' + (favorites.length ? ', '+favorites.length+' saved' : '')} className={'wishlist-link ' + (page === 'wishlist' ? 'current' : '')}><Heart size={19}/><span>Wishlist</span>{favorites.length > 0 && <b>{favorites.length}</b>}</a>
        <button className="menu-button" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>;
}
function Hero() {
  return <section className="hero">
    <div className="hero-copy">
      <div className="eyebrow"><Sparkles size={15}/> THE DELHI EDIT</div>
      <h1>Your city has secrets.<br/><em>Let’s find them.</em></h1>
      <p>Discover tucked-away cafés, quiet corners and photo-worthy spots across Delhi.</p>
      <SearchBox large onSearch={q => go('explore', { q })}/>
    </div>
    <div className="hero-photo" role="img" aria-label="India Gate at sunset in Delhi">
      <div className="photo-label"><span className="label-pin"><MapPin size={19}/></span><span><small>CITY SPOTLIGHT</small><strong>Delhi, India</strong></span></div>
    </div>
    <div className="hero-sparkle" aria-hidden="true">✦</div>
  </section>;
}
function QuickFilters({ selected = [], onChange }) {
  return <div className="quick-filters">
    <div className="filter-label"><SlidersHorizontal size={18}/> <span>Quick filters</span></div>
    <div className="filter-chips">{filters.map(f => <button key={f.name} className={'chip ' + (selected.includes(f.name) ? 'selected' : '')} aria-pressed={selected.includes(f.name)} onClick={() => onChange(f.name)}>
      <Icon name={f.icon} size={16}/>{f.name}
    </button>)}</div>
  </div>;
}
function CategoryGrid() {
  return <section className="category-section">
    <div className="section-heading">
      <div><div className="section-kicker">CURATED COLLECTIONS</div><h2>Explore by category</h2></div>
      <a className="text-link" href="#explore">View all places <ArrowRight size={17}/></a>
    </div>
    <div className="category-grid">{categories.map(c => <button className="category-card" key={c.name} onClick={() => c.name === 'Hidden Cafes' ? go('cafes') : go('explore', { category: c.name })}>
      <img src={'/images/'+c.image+'.jpg'} alt="" loading="lazy" />
      <span className="category-icon"><Icon name={c.icon} size={20}/></span>
      <span className="category-bottom"><strong>{c.name}</strong><span className="category-arrow"><ArrowRight size={17}/></span></span>
    </button>)}</div>
  </section>;
}
function PlaceCard({ place, saved, onSave, onOpen }) {
  return <article className="place-card">
    <div className="place-image">
      <button className="image-open" onClick={() => onOpen(place)} aria-label={'View '+place.name}><img src={place.image} alt="" loading="lazy" /></button>
      <span className="place-badge">{place.sourced ? 'Source-listed' : place.sample ? 'Sample place' : 'Community · unverified'}</span>
      <button className={'save-button ' + (saved ? 'saved' : '')} onClick={() => onSave(place.id)} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={saved}><Heart size={19} fill={saved ? 'currentColor' : 'none'}/></button>
    </div>
    <div className="place-body">
      <div className="place-category">{place.category}</div>
      <button className="place-name" onClick={() => onOpen(place)}>{place.name}</button>
      {place.sourced && <><div className="cafe-tags">{place.cafeTags.slice(0,3).map(tag => <span key={tag}>{tag}</span>)}</div><p className="cafe-description">{place.description}</p></>}
      <div className="place-meta"><span><MapPin size={15}/>{place.area === place.city ? place.city : place.area + ', ' + place.city}</span><span className="rating"><Star size={15} fill="currentColor"/>{place.rating ? place.rating.toFixed(1) : 'Unrated'}</span></div>
      {place.sourced && <div className="rating-source">{place.rating ? 'District rating snapshot' : 'No source rating available'}</div>}
      <div className="place-cost">Approx. ₹{place.cost} <span> / person</span></div>
    </div>
  </article>;
}
function PlaceGrid({ places, favorites, onSave, onOpen }) {
  return places.length ? <div className="place-grid">{places.map(p => <PlaceCard key={p.id} place={p} saved={favorites.includes(p.id)} onSave={onSave} onOpen={onOpen}/>)}</div>
    : <div className="empty-state"><Compass size={32}/><h3>No places found</h3><p>Try a different search or clear your filters.</p><button className="primary-button" onClick={() => go('explore')}>Explore all places</button></div>;
}
function Home({ cardProps, places }) {
  return <main className="page-shell">
    <Hero/>
    <QuickFilters onChange={filter => go('explore', { filter: [filter] })}/>
    <CategoryGrid/>
    <section className="featured-section">
      <div className="section-heading"><div><div className="section-kicker">LOCAL PICKS</div><h2>Café picks in Delhi NCR</h2></div><a className="text-link" href="#cafes">Explore cafes <ArrowRight size={17}/></a></div>
      <PlaceGrid places={places.slice(0,4)} {...cardProps}/>
    </section>
    <p className="sample-note">Cafés are source-listed with approximate prices and locations. Other curated places are fictional samples. Community entries are unverified.</p>
  </main>;
}
function Explore({ params, places, cardProps }) {
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const selected = params.getAll('filter');
  const result = places.filter(p => (!category || p.category === category) && selected.every(f => matches(p,f)) &&
    [p.name,p.city,p.area,p.address || '',p.category,...p.moods].join(' ').toLowerCase().includes(q.toLowerCase()));
  const update = (changes) => go('explore', { q, category, filter: selected, ...changes });
  return <main className="page-shell inner-page">
    <div className="page-intro"><div className="section-kicker">DELHI COLLECTION</div><h1>Explore the gems</h1><p>Find a new favorite, one corner of Delhi at a time.</p></div>
    <SearchBox initial={q} onSearch={value => update({ q: value })}/>
    <div className="category-tabs"><button className={!category ? 'selected' : ''} onClick={() => update({ category: '' })}>All categories</button>
      {categories.map(c => <button key={c.name} className={category === c.name ? 'selected' : ''} onClick={() => c.name === 'Hidden Cafes' ? go('cafes') : update({ category: c.name })}><Icon name={c.icon} size={16}/>{c.name}</button>)}
    </div>
    <QuickFilters selected={selected} onChange={f => update({ filter: selected.includes(f) ? selected.filter(x => x !== f) : [...selected,f] })}/>
    <div className="results-heading"><h2>{q ? 'Search results' : category || 'All gems'}</h2><span>{result.length} {result.length === 1 ? 'place' : 'places'}</span></div>
    <PlaceGrid places={result} {...cardProps}/>
  </main>;
}
const cafeFilters = ['Under ₹200', 'Under ₹500', 'Rooftop Cafes', 'Aesthetic Cafes', 'Budget Cafes', 'Best for Friends', 'Study Cafes'];
const cafeAreas = ['Hauz Khas', 'Connaught Place', 'Saket', 'South Extension', 'Majnu Ka Tila', 'Champa Gali', 'Shahpur Jat', 'Vasant Kunj', 'Noida', 'Gurugram'];
function ExploreCafes({ places, cardProps }) {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [selected, setSelected] = useState([]);
  const results = places.filter(p => {
    const text = [p.name,p.area,p.city,p.address || '',...p.cafeTags].join(' ').toLowerCase();
    return (!area || p.area === area) && text.includes(query.trim().toLowerCase()) && selected.every(f =>
      f === 'Under ₹200' ? p.cost < 200 : f === 'Under ₹500' ? p.cost < 500 : p.cafeTags.includes(f));
  });
  const toggle = f => setSelected(old => old.includes(f) ? old.filter(x => x !== f) : [...old, f]);
  return <main className="page-shell inner-page">
    <div className="page-intro"><div className="section-kicker">DELHI NCR COLLECTION</div><h1>Explore Cafes</h1>
      <p>Discover coffee spots across Delhi, Noida and Gurugram.</p></div>
    <div className="cafe-search-row">
      <div className="search-box"><Search size={21}/><input aria-label="Search cafés" placeholder="Search cafés or neighbourhoods" value={query} onChange={e => setQuery(e.target.value)}/>
        {query && <button className="clear-search" aria-label="Clear search" onClick={() => setQuery('')}><X size={17}/></button>}</div>
      <label className="map-filter">Area <select value={area} onChange={e => setArea(e.target.value)}><option value="">All areas</option>{cafeAreas.map(a => <option key={a}>{a}</option>)}</select></label>
    </div>
    <div className="quick-filters"><div className="filter-label"><SlidersHorizontal size={18}/> Filters</div>
      <div className="filter-chips">{cafeFilters.map(f => <button key={f} className={'chip '+(selected.includes(f) ? 'selected' : '')} aria-pressed={selected.includes(f)} onClick={() => toggle(f)}>{f}</button>)}
      {selected.length > 0 && <button className="chip" onClick={() => setSelected([])}>Clear filters <X size={14}/></button>}</div>
    </div>
    <p className="sample-note">Listings and photos are sourced from District. Prices are estimates per person, calculated from its cost for two. Ratings are third-party snapshots, not verified reviews. Vibe filters are editorial suggestions. Budget Cafes means under ₹500 per person. Check the source before visiting.</p>
    <div className="results-heading"><h2>Café listings</h2><span>{results.length} {results.length === 1 ? 'café' : 'cafés'}</span></div>
    {results.length ? <PlaceGrid places={results} {...cardProps}/> : <div className="empty-state"><Compass size={32}/><h3>No cafés found</h3><p>Try another area or clear your filters.</p><button className="primary-button" onClick={() => { setQuery(''); setArea(''); setSelected([]); }}>Reset search</button></div>}
  </main>;
}
function Vibes({ places, cardProps }) {
  const [vibe, setVibe] = useState('Cozy');
  return <main className="page-shell inner-page">
    <div className="page-intro"><div className="section-kicker">VIBE FINDER</div><h1>What’s your mood?</h1><p>Pick a vibe and discover places that match it.</p></div>
    <div className="vibe-grid">{vibes.map(v => <button key={v.name} className={'vibe-card '+v.color+(vibe === v.name ? ' chosen' : '')} onClick={() => setVibe(v.name)} aria-pressed={vibe === v.name}>
      <span className="vibe-icon"><Icon name={v.icon} size={26}/></span><strong>{v.name}</strong><small>{v.description}</small>
    </button>)}</div>
    <div className="results-heading"><h2>{vibe} picks</h2></div>
    <PlaceGrid places={places.filter(p => p.moods.includes(vibe))} {...cardProps}/>
  </main>;
}
function MapPage({ places, onOpen, initialId }) {
  const [selected, setSelected] = useState(places.find(p => p.id === initialId)?.id || null);
  const [category, setCategory] = useState('');
  const visible = useMemo(() => places.filter(p => !category || p.category === category), [places,category]);
  return <main className="page-shell inner-page">
    <div className="page-intro"><div className="section-kicker">CITY MAP</div><h1>Delhi, mapped</h1><p>Explore the approximate locations of places in the collection.</p></div>
    <label className="map-filter">Category <select value={category} onChange={e => { setCategory(e.target.value); setSelected(null); }}><option value="">All categories</option>{categories.map(c => <option key={c.name}>{c.name}</option>)}</select></label>
    <div className="map-layout"><React.Suspense fallback={<div className="map-canvas" role="status">Loading map…</div>}><MapView places={visible} selected={selected} onSelect={setSelected}/></React.Suspense>
      <div className="map-list">{visible.map(p => <div key={p.id} className={'map-item '+(selected === p.id ? 'selected' : '')}>
        <button className="map-select" onClick={() => setSelected(p.id)}><strong>{p.name}</strong><span><MapPin size={14}/>{p.area}</span></button>
        {selected === p.id && <button className="map-detail" onClick={() => onOpen(p)}>View details <ArrowRight size={14}/></button>}
      </div>)}</div>
    </div><p className="sample-note">Pins show approximate neighbourhood locations. Select a place in the list to inspect it. When map tiles are unavailable, an illustrative city map is shown.</p>
  </main>;
}
function Modal({ children, onClose, title }) {
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const old = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = old; };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <button className="modal-close" onClick={onClose} aria-label="Close dialog" autoFocus><X size={20}/></button>{children}
    </section>
  </div>;
}
function Details({ place, saved, onSave, onClose, reviews, onReview, onMap }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);
  const [posting, setPosting] = useState(false);
  return <Modal onClose={onClose} title={place.name}>
    <img className="detail-image" src={place.image} alt={(place.sourced ? 'Listing photo for ' : 'Photo for ')+place.name}/>
    <div className="detail-content"><div className="section-kicker">{place.sourced ? 'SOURCE-LISTED · DELHI NCR' : place.sample ? 'FICTIONAL SAMPLE PLACE' : 'COMMUNITY · UNVERIFIED'}</div>
      <h2>{place.name}</h2><div className="detail-meta"><span><MapPin size={16}/>{place.area === place.city ? place.city : place.area + ', ' + place.city}</span><span><Star size={16} fill="currentColor"/>{place.rating ? place.rating.toFixed(1) : 'Unrated'}{place.sourced && place.rating ? ' · District' : ''}</span><span>₹{place.cost} / person</span></div>
      <p>{place.description}</p><div className="detail-actions"><button className="primary-button" onClick={() => onSave(place.id)}><Heart size={17} fill={saved ? 'currentColor' : 'none'}/>{saved ? 'Saved' : 'Save to wishlist'}</button>
      <button className="secondary-button" onClick={onMap}><MapIcon size={17}/> View map</button></div>
      {place.sourced && <div className="source-details">
        <div className="cafe-tags">{place.cafeTags.map(tag => <span key={tag}>{tag}</span>)}</div>
        <p><strong>Address</strong> {place.address}</p>
        <p><strong>Opening hours</strong> {place.hours ? place.hours + ' · check the day before visiting' : 'Not confirmed'}</p>
        <p><strong>Budget</strong> Approx. ₹{place.cost} per person, based on ₹{place.costForTwo} for two.</p>
        <p>Photo and listing from <a href={place.source} target="_blank" rel="noreferrer">District ↗</a>. Chain photos may show another branch. Details and ratings are snapshots checked 20 Dec 2026.</p>
      </div>}
      <div className="reviews"><h3><MessageCircle size={19}/> Ratings & reviews</h3>
        {place.sample && <div className="review"><strong>Sample review <span>★ 5</span></strong><p>Lovely atmosphere and a great spot for a relaxed visit.</p></div>}
        {reviews.map((r,i) => <div className="review" key={i}><strong>Community review <span>★ {r.rating}</span></strong><p>{r.comment}</p></div>)}
        <form onSubmit={async e => { e.preventDefault(); if (!comment.trim()) return; setPosting(true); const ok = await onReview(place.id, { rating, comment: comment.trim() }); setPosting(false); if (ok) { setComment(''); setSent(true); } }}>
          <label>Your rating <select value={rating} onChange={e => setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} stars</option>)}</select></label>
          <label>Your review <textarea required maxLength={500} value={comment} onChange={e => { setComment(e.target.value); setSent(false); }} placeholder="Share your experience"/></label>
          <button className="secondary-button" type="submit" disabled={posting}>{posting ? 'Posting…' : 'Post review'}</button>{sent && <span className="success"><Check size={15}/> Review posted</span>}
        </form>
      </div>
    </div>
  </Modal>;
}
async function photoData(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.76);
}
function Community({ places, cardProps, onSubmit }) {
  const [form, setForm] = useState(false);
  return <main className="page-shell inner-page">
    <div className="community-banner"><div><div className="section-kicker">COMMUNITY</div><h1>Share a hidden gem</h1><p>Know a spot worth discovering? Share it with the community.</p></div>
      <button className="primary-button" onClick={() => setForm(true)}><Plus size={18}/> Submit a gem</button></div>
    <p className="sample-note">Submissions and photos are shared with visitors to this site. Community entries are unverified.</p>
    <div className="results-heading"><h2>Community submissions</h2><span>{places.length} places</span></div>
    {places.length ? <PlaceGrid places={places} {...cardProps}/> : <div className="empty-state"><ImagePlus size={32}/><h3>Be the first to share</h3><p>Add a place, a photo and a little about its location.</p><button className="secondary-button" onClick={() => setForm(true)}>Submit a gem</button></div>}
    {form && <Submission onClose={() => setForm(false)} onSubmit={async p => { const ok = await onSubmit(p); if (ok) setForm(false); return ok; }}/>}
  </main>;
}
function Submission({ onClose, onSubmit }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); const data = new FormData(e.currentTarget); const file = data.get('photo');
    if (!file?.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { setError('Choose an image smaller than 8 MB.'); return; }
    setBusy(true); setError('');
    try {
      const area = data.get('area'); const category = data.get('category');
      const image = await photoData(file);
      await onSubmit({ name: data.get('name').trim(), description: data.get('description').trim(), area, category, cost: Number(data.get('cost')), image, tags: data.getAll('tags') });
    } catch (error) { setError(error.message || 'Could not save the submission.'); } finally { setBusy(false); }
  }
  return <Modal title="Submit a gem" onClose={onClose}><div className="detail-content submission"><div className="section-kicker">COMMUNITY</div><h2>Submit a gem</h2>
    <form onSubmit={submit}>
      <label>Place name <input name="name" required maxLength={60} pattern=".*\S.*"/></label>
      <label>Category <select name="category">{categories.map(c => <option key={c.name}>{c.name}</option>)}</select></label>
      <label>Delhi area <select name="area">{Object.keys(areas).map(a => <option key={a}>{a}</option>)}</select></label>
      <label>Approximate cost per person (₹) <input type="number" name="cost" min="0" max="100000" required/></label>
      <label>Description <textarea name="description" required maxLength={600}/></label>
      <fieldset className="tag-options"><legend>Good for</legend>{filters.slice(2).map(f => <label key={f.name}><input type="checkbox" name="tags" value={f.name}/>{f.name}</label>)}</fieldset>
      <label>Photo (up to 8 MB) <input name="photo" type="file" accept="image/*" required/></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save submission'}</button>
    </form>
  </div></Modal>;
}
function App() {
  const [route, setRoute] = useState(routeInfo);
  const [favorites, setFavorites] = useState(() => readStore('hg-favorites', []));
  const [community, setCommunity] = useState([]);
  const [reviews, setReviews] = useState({});
  const [connectionError, setConnectionError] = useState(false);
  const [opened, setOpened] = useState(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let live = true;
    async function refresh() {
      try {
        const response = await fetch('/api/collection');
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (live) { setCommunity(data.community); setReviews(data.reviews); setConnectionError(false); }
      } catch { if (live) setConnectionError(true); }
    }
    refresh(); window.addEventListener('focus', refresh);
    return () => { live = false; window.removeEventListener('focus', refresh); };
  }, []);
  useEffect(() => {
    const handler = () => { setRoute(routeInfo()); setOpened(null); window.scrollTo(0,0); };
    window.addEventListener('hashchange', handler); return () => window.removeEventListener('hashchange',handler);
  }, []);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer); }, [notice]);
  const places = useMemo(() => [...cafePlaces,...samplePlaces,...community].map(p => {
    const added = reviews[p.id] || [];
    if (!added.length) return p;
    if (p.sourced) return p;
    return { ...p, rating: (p.rating*p.count + added.reduce((sum,r) => sum+r.rating,0))/(p.count+added.length), count: p.count+added.length };
  }), [community,reviews]);
  function save(id) {
    const next = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites,id];
    if (writeStore('hg-favorites',next)) { setFavorites(next); setNotice(next.includes(id) ? 'Saved to your wishlist' : 'Removed from wishlist'); }
    else setNotice('Could not save on this device');
  }
  async function addReview(id, review) {
    try {
      const result = await postData('/api/reviews', { id, ...review });
      setReviews(old => ({ ...old, [id]: [...(old[id] || []),result.review] })); return true;
    } catch (error) { setNotice(error.message || 'Could not save review'); return false; }
  }
  async function addCommunity(p) {
    const result = await postData('/api/community', p);
    setCommunity(old => [...old,result.place]); setNotice('Community gem shared'); return true;
  }
  const cardProps = { favorites, onSave: save, onOpen: p => setOpened(p.id) };
  const current = places.find(p => p.id === opened) || legacyPlaces.find(p => p.id === opened);
  let content;
  switch (route.page) {
    case 'explore': content = <Explore params={route.params} places={places} cardProps={cardProps}/>; break;
    case 'cafes': content = <ExploreCafes places={places.filter(p => p.sourced)} cardProps={cardProps}/>; break;
    case 'vibes': content = <Vibes places={places} cardProps={cardProps}/>; break;
    case 'map': content = <MapPage key={route.params.get('place') || 'map'} places={places} initialId={route.params.get('place')} onOpen={cardProps.onOpen}/>; break;
    case 'community': content = <Community places={community} cardProps={cardProps} onSubmit={addCommunity}/>; break;
    case 'wishlist': content = <main className="page-shell inner-page"><div className="page-intro"><div className="section-kicker">YOUR COLLECTION</div><h1>Wishlist</h1><p>Your saved places, all in one spot.</p></div>{favorites.length ? <PlaceGrid places={[...places,...legacyPlaces].filter(p => favorites.includes(p.id))} {...cardProps}/> : <div className="empty-state"><Bookmark size={32}/><h3>Your wishlist is empty</h3><p>Save a gem to find it here later.</p><button className="primary-button" onClick={() => go('explore')}>Explore places <ArrowRight size={16}/></button></div>}</main>; break;
    default: content = <Home cardProps={cardProps} places={places}/>;
  }
  return <><Header page={route.page} favorites={favorites}/>{content}
    <footer className="site-footer"><span><Flower size={25}/> Hidden Gems</span><small>Delhi NCR discovery</small></footer>
    {current && <Details place={current} saved={favorites.includes(current.id)} onSave={save} onClose={() => setOpened(null)} reviews={reviews[current.id] || []} onReview={addReview} onMap={() => { setOpened(null); go('map', { place: current.id }); }}/>}
    {notice && <div className="toast" role="status">{notice}</div>}
    {connectionError && <div className="connection-note" role="status">Community storage is unavailable. Sample places and your wishlist still work.</div>}
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
