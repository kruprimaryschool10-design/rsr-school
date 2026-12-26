import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Plus, Minus, Crosshair } from 'lucide-react';

// Haversine distance in meters between two WGS84 coordinates
export function calcDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function SchoolLocationMap({
  schoolLat,
  schoolLng,
  radius = 200,
  userLat = null,
  userLng = null,
  userAccuracy = null,
  distanceMeters = null,
  isInside = false,
  isLowAccuracy = false,
  editable = false,
  onPickLocation = null,
  className = 'h-[300px] sm:h-[340px]'
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const overlaysRef = useRef(null);
  const layersRef = useRef(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;
  const [layerMode, setLayerMode] = useState('satellite'); // 'satellite' | 'street'

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialCenter = [Number(schoolLat) || 11.864255, Number(schoolLng) || 105.739841];
    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 16,
      zoomControl: false,
      attributionControl: false
    });

    const satImagery = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19 }
    );
    const satLabels = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, opacity: 0.9 }
    );
    const satGroup = L.layerGroup([satImagery, satLabels]);
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    });

    satGroup.addTo(map);
    layersRef.current = { satGroup, streetLayer };
    overlaysRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const sizeTimer = setTimeout(() => map.invalidateSize(), 120);

    return () => {
      clearTimeout(sizeTimer);
      map.remove();
      mapRef.current = null;
      overlaysRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Switch between Satellite & Street basemap
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;
    if (layerMode === 'satellite') {
      if (map.hasLayer(layers.streetLayer)) map.removeLayer(layers.streetLayer);
      if (!map.hasLayer(layers.satGroup)) map.addLayer(layers.satGroup);
    } else {
      if (map.hasLayer(layers.satGroup)) map.removeLayer(layers.satGroup);
      if (!map.hasLayer(layers.streetLayer)) map.addLayer(layers.streetLayer);
    }
  }, [layerMode]);

  // Handle click-to-pick when Director edits school coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !editable) return undefined;
    const handleClick = e => {
      if (onPickRef.current) {
        onPickRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [editable]);

  // Sync markers, geofence ring, dashed distance line, and bounds
  useEffect(() => {
    const map = mapRef.current;
    const group = overlaysRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const sLat = Number(schoolLat);
    const sLng = Number(schoolLng);
    const hasSchool = Number.isFinite(sLat) && Number.isFinite(sLng);
    const hasUser = Number.isFinite(userLat) && Number.isFinite(userLng);
    const safeRadius = Math.max(20, Number(radius) || 200);

    if (hasSchool) {
      // Geofence radius circle
      L.circle([sLat, sLng], {
        radius: safeRadius,
        color: '#3b82f6',
        weight: 2,
        opacity: 0.85,
        fillColor: '#60a5fa',
        fillOpacity: 0.16,
        dashArray: '5, 5'
      }).addTo(group);

      // School pin icon (green/white circle echoing PLP-SMS)
      const schoolIcon = L.divIcon({
        className: 'rsr-map-school-pin',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#ffffff;border:3px solid #16a34a;box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:13px;">🏫</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const schoolMarker = L.marker([sLat, sLng], {
        icon: schoolIcon,
        draggable: Boolean(editable)
      }).addTo(group);

      if (editable) {
        schoolMarker.on('dragend', () => {
          const pos = schoolMarker.getLatLng();
          if (onPickRef.current) {
            onPickRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
          }
        });
      }
    }

    if (hasUser) {
      const dotColor = isInside ? '#16a34a' : isLowAccuracy ? '#2563eb' : '#f59e0b';

      // Subtle accuracy circle only if accuracy is reasonable (<= 5000m) to avoid hiding map
      if (Number.isFinite(userAccuracy) && userAccuracy > 15 && userAccuracy <= 5000) {
        L.circle([userLat, userLng], {
          radius: userAccuracy,
          color: dotColor,
          weight: 1,
          opacity: 0.45,
          fillColor: dotColor,
          fillOpacity: 0.08
        }).addTo(group);
      }

      const userIcon = L.divIcon({
        className: 'rsr-map-user-pin',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:${dotColor};border:3px solid #ffffff;box-shadow:0 0 0 3px ${dotColor}40,0 2px 8px rgba(0,0,0,0.4);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      L.marker([userLat, userLng], { icon: userIcon }).addTo(group);

      if (hasSchool && !editable) {
        // Dashed distance line between School & User
        L.polyline(
          [
            [sLat, sLng],
            [userLat, userLng]
          ],
          {
            color: '#ffffff',
            weight: 2.5,
            opacity: 0.9,
            dashArray: '6, 8'
          }
        ).addTo(group);

        // Midpoint distance badge
        const dist =
          Number.isFinite(distanceMeters) ? distanceMeters : calcDistanceMeters(sLat, sLng, userLat, userLng);
        const midLat = (sLat + userLat) / 2;
        const midLng = (sLng + userLng) / 2;
        const labelIcon = L.divIcon({
          className: 'rsr-map-distance-label',
          html: `<div style="background:rgba(255,255,255,0.96);color:#0f172a;padding:3px 9px;border-radius:8px;font-weight:800;font-size:11px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:1px solid #e2e8f0;transform:translate(-50%,-50%);">${dist} ម៉ែត្រ</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        });
        L.marker([midLat, midLng], { icon: labelIcon, interactive: false }).addTo(group);
      }
    }

    // Fit map view smoothly
    if (hasSchool && hasUser && !editable) {
      const bounds = L.latLngBounds([
        [sLat, sLng],
        [userLat, userLng]
      ]);
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 17 });
    } else if (hasSchool) {
      const circleZoom = safeRadius <= 150 ? 17 : safeRadius <= 400 ? 16 : 15;
      map.setView([sLat, sLng], editable ? Math.max(map.getZoom(), 15) : circleZoom, { animate: false });
    }
  }, [schoolLat, schoolLng, radius, userLat, userLng, userAccuracy, distanceMeters, isInside, isLowAccuracy, editable]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const sLat = Number(schoolLat);
    const sLng = Number(schoolLng);
    if (Number.isFinite(userLat) && Number.isFinite(userLng) && !editable) {
      const bounds = L.latLngBounds([
        [sLat, sLng],
        [userLat, userLng]
      ]);
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 17 });
    } else if (Number.isFinite(sLat) && Number.isFinite(sLng)) {
      map.setView([sLat, sLng], 16);
    }
  };

  return (
    <div className={`isolate z-0 relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${className}`}>
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-Left Zoom Controls (isolated inside map stacking context) */}
      <div className="absolute top-2.5 left-2.5 z-[20] flex flex-col bg-white rounded-lg shadow-md border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 border-b border-slate-200"
          title="ពង្រីក"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 border-b border-slate-200"
          title="បង្រួម"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          className="w-8 h-8 flex items-center justify-center text-[#053463] hover:bg-slate-100"
          title="ត្រឡប់ទៅទីតាំងសាលា"
        >
          <Crosshair className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top-Right Layer Switcher (Satellite / Street) */}
      <button
        type="button"
        onClick={() => setLayerMode(m => (m === 'satellite' ? 'street' : 'satellite'))}
        className="absolute top-2.5 right-2.5 z-[20] inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white hover:bg-slate-50 shadow-md border border-slate-200 text-slate-700 text-[11px] font-bold"
        title={layerMode === 'satellite' ? 'ប្តូរទៅផែនទីផ្លូវថ្នល់' : 'ប្តូរទៅផែនទីផ្កាយរណប'}
      >
        <Layers className="w-4 h-4 text-[#053463]" />
        <span className="hidden sm:inline">{layerMode === 'satellite' ? 'ផ្កាយរណប' : 'ផ្លូវថ្នល់'}</span>
      </button>

      {editable && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[20] bg-[#053463]/90 text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-md whitespace-nowrap">
          ចុចលើផែនទី ឬអូសរូប 🏫 ដើម្បីកំណត់ទីតាំងសាលា
        </div>
      )}
    </div>
  );
}
