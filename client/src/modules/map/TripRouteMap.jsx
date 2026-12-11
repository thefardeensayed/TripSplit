import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapPin, Plus, Search, Trash2, Loader2 } from 'lucide-react';

// Fix default Leaflet marker icons in Vite bundles
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

function FitRouteBounds({ stops }) {
  const map = useMap();

  useEffect(() => {
    if (!stops || stops.length === 0) return;
    if (stops.length === 1) {
      map.setView([stops[0].lat, stops[0].lng], 10);
    } else {
      const bounds = L.latLngBounds(stops.map((s) => [s.lat, s.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [map, stops]);

  return null;
}

export default function TripRouteMap({ trip, onUpdateTrip, onNotify }) {
  const [placeQuery, setPlaceQuery] = useState('');
  const [dayNumber, setDayNumber] = useState('1');
  const [searching, setSearching] = useState(false);

  const stops = (trip?.routeStops || []).filter(
    (s) => Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng))
  );

  const defaultCenter =
    stops.length > 0 ? [Number(stops[0].lat), Number(stops[0].lng)] : [10.8505, 76.2711];

  const handleAddStop = async (e) => {
    e.preventDefault();
    const query = placeQuery.trim();
    if (!query) return;

    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const results = await res.json();

      if (!Array.isArray(results) || results.length === 0) {
        onNotify?.(`Could not locate "${query}" on map`);
        return;
      }

      const match = results[0];
      const cleanName = match.display_name?.split(',')[0]?.trim() || query;
      const newStop = {
        id: `stop_${Date.now()}`,
        name: cleanName,
        day: Math.max(1, Number(dayNumber) || stops.length + 1),
        lat: parseFloat(match.lat),
        lng: parseFloat(match.lon)
      };

      onUpdateTrip?.((prev) => ({
        ...prev,
        routeStops: [...(prev.routeStops || []), newStop]
      }));

      setPlaceQuery('');
      setDayNumber(String((Number(dayNumber) || 1) + 1));
      onNotify?.(`Pinned "${cleanName}" to route`);
    } catch {
      onNotify?.('Map lookup failed — check your internet connection');
    } finally {
      setSearching(false);
    }
  };

  const handleRemoveStop = (indexToRemove) => {
    onUpdateTrip?.((prev) => ({
      ...prev,
      routeStops: (prev.routeStops || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const polylinePositions = stops.map((s) => [Number(s.lat), Number(s.lng)]);

  return (
    <div className="module-grid perspective-wrap">
      {/* Stop Controls & Sequence */}
      <div className="card-box card-3d">
        <h3>
          <MapPin size={18} color="#ea580c" /> Route Stops ({stops.length})
        </h3>
        <p className="muted" style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
          Search any city, beach, or landmark to pin it to your connected trip route.
        </p>

        <form onSubmit={handleAddStop} style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.55rem' }}>
            <input
              type="text"
              placeholder="Search place (e.g., Alleppey, Varkala, Gokarna)"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              style={{ marginBottom: 0 }}
            />
            <input
              type="number"
              min="1"
              placeholder="Day"
              value={dayNumber}
              onChange={(e) => setDayNumber(e.target.value)}
              style={{ maxWidth: '78px', marginBottom: 0 }}
              title="Day number"
            />
          </div>
          <button type="submit" className="primary-btn" disabled={searching}>
            {searching ? <Loader2 size={16} /> : <Search size={16} />}
            {searching ? 'Locating...' : 'Pin Stop to Map'}
          </button>
        </form>

        {stops.length === 0 ? (
          <p className="muted">No stops pinned yet. Add your first destination above.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {stops.map((stop, idx) => (
              <div key={stop.id || `${stop.name}_${idx}`} className="settle-row" style={{ marginBottom: 0 }}>
                <div>
                  <span className="mode-badge" style={{ marginRight: '0.45rem' }}>
                    Stop {idx + 1} • Day {stop.day || idx + 1}
                  </span>
                  <strong>{stop.name}</strong>
                </div>
                <button
                  type="button"
                  className="ghost-btn"
                  style={{ padding: '0.3rem 0.5rem' }}
                  onClick={() => handleRemoveStop(idx)}
                  aria-label={`Remove ${stop.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Leaflet Map */}
      <div className="card-box card-3d" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
        <h3 style={{ marginBottom: '0.65rem' }}>Live Route Map</h3>
        <div
          style={{
            flex: 1,
            minHeight: '350px',
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1px solid #ebd9c7'
          }}
        >
          <MapContainer
            key={trip?._id || trip?.id || 'trip-map'}
            center={defaultCenter}
            zoom={7}
            style={{ height: '100%', minHeight: '350px', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitRouteBounds stops={stops} />
            {stops.map((stop, idx) => (
              <Marker
                key={stop.id || `${stop.name}_${idx}`}
                position={[Number(stop.lat), Number(stop.lng)]}
              >
                <Popup>
                  <strong>
                    #{idx + 1} {stop.name}
                  </strong>
                  <br />
                  Day {stop.day || idx + 1}
                </Popup>
              </Marker>
            ))}
            {polylinePositions.length >= 2 && (
              <Polyline
                positions={polylinePositions}
                pathOptions={{ color: '#ea580c', weight: 4, dashArray: '8 6' }}
              />
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}