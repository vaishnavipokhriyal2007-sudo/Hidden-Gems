import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function MapView({ places, selected, onSelect }) {
  const container = useRef(null);
  const map = useRef(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const instance = L.map(container.current, { scrollWheelZoom: true }).setView([28.60, 77.21], 12);
    const bounds = [[28.47, 77.06], [28.76, 77.36]];
    L.imageOverlay('/images/delhi-map.svg', bounds, { interactive: false, pane: 'tilePane', zIndex: 0, className: 'map-illustration' }).addTo(instance);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors · Illustrative fallback',
      maxZoom: 19, zIndex: 1,
    }).addTo(instance);
    if (places.length) instance.fitBounds(L.latLngBounds(places.map(p => [p.lat, p.lng])), { padding: [35,35], maxZoom: 12 });
    map.current = instance;
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(container.current);
    return () => { observer.disconnect(); instance.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const layer = L.layerGroup().addTo(instance);
    const gem = '<span class="gem-pin"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 4-5h10l4 5-9 11zM3 9h18M8 4l4 16 4-16"/></svg></span>';
    function addPin(place, offset = [0,0]) {
      const icon = L.divIcon({ className: 'gem-pin-wrap'+(selected === place.id ? ' selected-pin' : ''),
        html: gem, iconSize: [36,36], iconAnchor: [18-offset[0],34-offset[1]] });
      L.marker([place.lat,place.lng], { icon, title: place.name, zIndexOffset: selected === place.id ? 1000 : 0 })
        .on('click', () => selectRef.current(place.id)).addTo(layer);
    }
    function draw() {
      layer.clearLayers();
      const groups = [];
      places.filter(p => p.id !== selected).forEach(place => {
        const point = instance.latLngToLayerPoint([place.lat,place.lng]);
        const group = groups.find(g => g.point.distanceTo(point) < 35);
        if (group) group.places.push(place);
        else groups.push({ point, places: [place] });
      });
      groups.forEach(group => {
        if (group.places.length === 1) return addPin(group.places[0]);
        if (instance.getZoom() >= 15) {
          group.places.forEach((place,i) => {
            const angle = 2 * Math.PI * i / group.places.length;
            addPin(place, [30*Math.cos(angle),30*Math.sin(angle)]);
          });
          return;
        }
        const icon = L.divIcon({ className: 'gem-cluster-wrap', html: '<span class="gem-cluster">'+group.places.length+'</span>',
          iconSize: [36,36], iconAnchor: [18,18] });
        const bounds = L.latLngBounds(group.places.map(p => [p.lat,p.lng]));
        L.marker(bounds.getCenter(), { icon, title: group.places.length+' nearby places' })
          .on('click', () => instance.setView(bounds.getCenter(), Math.min(15, instance.getZoom()+2))).addTo(layer);
      });
      const active = places.find(p => p.id === selected);
      if (active) addPin(active);
    }
    draw(); instance.on('zoomend', draw);
    return () => { instance.off('zoomend', draw); layer.remove(); };
  }, [places, selected]);

  useEffect(() => {
    const active = places.find(p => p.id === selected);
    if (map.current && active) map.current.panTo([active.lat,active.lng]);
  }, [selected, places]);

  return <div ref={container} className="map-canvas" aria-label="Interactive map of Delhi NCR places" />;
}
