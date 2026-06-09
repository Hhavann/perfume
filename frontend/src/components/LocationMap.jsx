import { useEffect, useRef, useState } from 'react';

export default function LocationMap({ onLocationSelect }) {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [addressDisplay, setAddressDisplay] = useState('');
  const [selectedCoords, setSelectedCoords] = useState(null);

  // Initialize Map
  useEffect(() => {
    // Default to New Delhi coordinates
    const defaultLat = 28.6139;
    const defaultLng = 77.2090;

    // Check if Leaflet L is loaded globally
    if (typeof window.L === 'undefined') {
      setLocationError('Map library failed to load. Please check your internet connection.');
      return;
    }

    const L = window.L;

    // Create Map instance
    const map = L.map('leaflet-delivery-map').setView([defaultLat, defaultLng], 13);
    mapRef.current = map;

    // Load OpenStreetMap Tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Create dragable marker
    const marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);
    markerRef.current = marker;

    // Initial select
    handlePositionSelect(defaultLat, defaultLng);

    // Listen to marker drag events
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      handlePositionSelect(pos.lat, pos.lng);
    });

    // Listen to map clicks
    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      handlePositionSelect(lat, lng);
    });

    return () => {
      map.remove();
    };
  }, []);

  // Handle selected coordinates
  const handlePositionSelect = async (lat, lng) => {
    setSelectedCoords({ lat, lng });
    try {
      // Reverse geocode via Nominatim
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: { 'Accept-Language': 'en' }
      });
      const data = await res.json();
      if (data && data.display_name) {
        setAddressDisplay(data.display_name);
        onLocationSelect({
          latitude: lat,
          longitude: lng,
          addressString: data.display_name,
          city: data.address.city || data.address.town || data.address.village || '',
          state: data.address.state || '',
          pincode: data.address.postcode || ''
        });
      } else {
        setAddressDisplay(`Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        onLocationSelect({ latitude: lat, longitude: lng });
      }
    } catch (err) {
      console.error('Reverse geocoding failed:', err);
      setAddressDisplay(`Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      onLocationSelect({ latitude: lat, longitude: lng });
    }
  };

  // Search Address (Nominatim Geocoding)
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setGeocoding(true);
    setLocationError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`, {
        headers: { 'Accept-Language': 'en' }
      });
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const parsedLat = parseFloat(lat);
        const parsedLng = parseFloat(lon);

        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([parsedLat, parsedLng], 15);
          markerRef.current.setLatLng([parsedLat, parsedLng]);
          handlePositionSelect(parsedLat, parsedLng);
        }
      } else {
        setLocationError('Location not found. Try entering a city or pincode.');
      }
    } catch (err) {
      setLocationError('Geocoding search failed. Try again.');
    } finally {
      setGeocoding(false);
    }
  };

  // Detect User Geolocation
  const detectLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support location services.');
      return;
    }

    // Explicitly prompt for permission
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([latitude, longitude], 15);
          markerRef.current.setLatLng([latitude, longitude]);
          handlePositionSelect(latitude, longitude);
        }
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location permission denied. Please allow map access.');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information is unavailable.');
            break;
          case error.TIMEOUT:
            setLocationError('Location request timed out.');
            break;
          default:
            setLocationError('An unknown error occurred while locating.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{
        fontFamily: "'Cairo', sans-serif",
        fontSize: 12,
        color: 'var(--text-secondary)',
        letterSpacing: '0.05em',
        display: 'block',
        marginBottom: 8
      }}>
        Acquire Delivery Coordinates · <span style={{ color: 'var(--gold)' }}>موقع التسليم</span>
      </label>
      
      {/* Search Map Bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          type="text"
          placeholder="Search town, landmark, street, city..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{
            flex: 1,
            background: 'var(--obsidian-2)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            padding: '10px 14px',
            outline: 'none',
            fontSize: 13,
            borderRadius: 4
          }}
        />
        <button
          type="submit"
          disabled={geocoding}
          style={{
            background: 'var(--gold)',
            color: 'var(--obsidian)',
            border: 'none',
            fontFamily: 'var(--font-cinzel)',
            fontSize: 11,
            fontWeight: 600,
            padding: '0 16px',
            cursor: geocoding ? 'not-allowed' : 'pointer',
            borderRadius: 4
          }}
        >
          {geocoding ? 'Searching…' : 'Locate'}
        </button>
        <button
          type="button"
          onClick={detectLocation}
          style={{
            background: 'transparent',
            border: '1px solid var(--border-bright)',
            color: 'var(--gold)',
            fontFamily: 'var(--font-cinzel)',
            fontSize: 11,
            padding: '0 16px',
            cursor: 'pointer',
            borderRadius: 4
          }}
        >
          GPS
        </button>
      </form>

      {/* Map El */}
      <div
        id="leaflet-delivery-map"
        style={{
          height: 250,
          width: '100%',
          border: '1px solid var(--border)',
          background: 'var(--obsidian-2)',
          borderRadius: 4,
          position: 'relative',
          zIndex: 10
        }}
      />

      {/* Display Coordinates/Address */}
      {addressDisplay && (
        <div style={{ marginTop: 8, padding: '10px 14px', background: 'rgba(196,155,58,0.05)', border: '1px solid rgba(196,155,58,0.15)', borderRadius: 4 }}>
          <p style={{ fontSize: 11, fontFamily: 'var(--font-display)', color: 'var(--gold)', margin: 0, lineHeight: 1.5 }}>
            <strong>Selected Coordinates:</strong> {selectedCoords?.lat.toFixed(5)}, {selectedCoords?.lng.toFixed(5)}
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 0', lineHeight: 1.4 }}>
            <strong>Reverse Address:</strong> {addressDisplay}
          </p>
        </div>
      )}

      {locationError && (
        <p style={{ color: '#EF4444', fontSize: 12, marginTop: 6, margin: 0 }}>
          ⚠️ {locationError}
        </p>
      )}
    </div>
  );
}
