import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { MatchedWorker } from '../types';

interface MapViewProps {
  centerLat: number;
  centerLng: number;
  customerLabel?: string;
  radiusKm?: number;
  workers?: MatchedWorker[];
  selectedWorkerId?: string;
  onSelectWorker?: (workerId: string) => void;
  liveWorkerPos?: { lat: number; lng: number; name: string } | null;
  heightClass?: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function MapView({
  centerLat,
  centerLng,
  customerLabel = 'Your Location',
  radiusKm,
  workers = [],
  selectedWorkerId,
  onSelectWorker,
  liveWorkerPos,
  heightClass = 'h-72 sm:h-80',
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const boundsPoints: L.LatLngExpression[] = [[centerLat, centerLng]];

    // Optional search radius circle
    if (radiusKm && !liveWorkerPos) {
      L.circle([centerLat, centerLng], {
        radius: radiusKm * 1000,
        color: '#ea580c',
        weight: 1.5,
        opacity: 0.45,
        fillColor: '#fb923c',
        fillOpacity: 0.08,
      }).addTo(group);
    }

    // Customer Pin
    const customerIcon = L.divIcon({
      className: 'worklink-custom-marker',
      iconSize: [140, 36],
      iconAnchor: [70, 18],
      html: `<div style="display:flex;align-items:center;justify-content:center;gap:6px;background:#0f172a;color:#ffffff;padding:5px 10px;border-radius:10px;font-size:12px;font-weight:700;box-shadow:0 4px 12px rgba(15,23,42,0.28);white-space:nowrap;border:2px solid #ffffff;">
        <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#fb923c;"></span>
        <span>${escapeHtml(customerLabel)}</span>
      </div>`,
    });

    L.marker([centerLat, centerLng], { icon: customerIcon }).addTo(group);

    // Nearby Workers Pins
    workers.forEach((w) => {
      const isSelected = w.user.id === selectedWorkerId;
      boundsPoints.push([w.profile.lat, w.profile.lng]);

      const bg = isSelected ? '#ea580c' : '#ffffff';
      const color = isSelected ? '#ffffff' : '#0f172a';
      const border = isSelected ? '#ffffff' : '#ea580c';

      const workerIcon = L.divIcon({
        className: 'worklink-custom-marker',
        iconSize: [130, 36],
        iconAnchor: [65, 18],
        html: `<div style="display:inline-flex;align-items:center;gap:5px;background:${bg};color:${color};padding:5px 9px;border-radius:10px;font-size:11px;font-weight:700;box-shadow:0 3px 10px rgba(15,23,42,0.18);border:2px solid ${border};white-space:nowrap;cursor:pointer;">
          <span>${escapeHtml(w.user.name.split(' ')[0])}</span>
          <span style="opacity:0.85;">₹${w.profile.pricePerVisit}</span>
        </div>`,
      });

      const marker = L.marker([w.profile.lat, w.profile.lng], { icon: workerIcon }).addTo(group);
      marker.bindTooltip(
        `${escapeHtml(w.user.name)} · ${w.distanceKm} km · ★${w.profile.ratingAvg}`,
        { direction: 'top' }
      );
      if (onSelectWorker) {
        marker.on('click', () => onSelectWorker(w.user.id));
      }
    });

    // Live Moving Worker Pin + Route Line
    if (liveWorkerPos) {
      boundsPoints.push([liveWorkerPos.lat, liveWorkerPos.lng]);

      L.polyline(
        [
          [liveWorkerPos.lat, liveWorkerPos.lng],
          [centerLat, centerLng],
        ],
        {
          color: '#ea580c',
          weight: 3.5,
          dashArray: '8 8',
          opacity: 0.85,
        }
      ).addTo(group);

      const liveIcon = L.divIcon({
        className: 'worklink-custom-marker',
        iconSize: [150, 38],
        iconAnchor: [75, 19],
        html: `<div style="display:inline-flex;align-items:center;gap:6px;background:#047857;color:#ffffff;padding:6px 11px;border-radius:12px;font-size:12px;font-weight:700;box-shadow:0 6px 16px rgba(4,120,87,0.35);border:2px solid #ffffff;white-space:nowrap;">
          <span>${escapeHtml(liveWorkerPos.name.split(' ')[0])} (Live)</span>
        </div>`,
      });

      L.marker([liveWorkerPos.lat, liveWorkerPos.lng], { icon: liveIcon }).addTo(group);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [44, 44], maxZoom: 15 });
    } else {
      map.setView([centerLat, centerLng], 14);
    }

    map.invalidateSize();
  }, [centerLat, centerLng, customerLabel, radiusKm, workers, selectedWorkerId, liveWorkerPos, onSelectWorker]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 bg-slate-100`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
