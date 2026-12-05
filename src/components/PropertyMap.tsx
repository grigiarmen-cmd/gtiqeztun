'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatPrice } from '@/lib/format';
import type { CurrencyCode, PropertyListing } from '@/lib/types';

interface PropertyMapProps {
  listings: PropertyListing[];
  currency: CurrencyCode;
  onSelect: (property: PropertyListing) => void;
}

export function PropertyMap({
  listings,
  currency,
  onSelect,
}: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [40.1872, 44.5152],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validCoords: [number, number][] = [];

    for (const property of listings) {
      const lat = property.lat ?? 40.1872;
      const lng = property.lng ?? 44.5152;
      validCoords.push([lat, lng]);

      const priceLabel = formatPrice(property, currency);
      const icon = L.divIcon({
        className: 'gtnelqotun-map-pin',
        html: `<div style="background:#D96B43;color:#fff;font-weight:800;font-size:11px;padding:4px 9px;border-radius:9999px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;cursor:pointer;">${priceLabel}</div>`,
        iconSize: [90, 28],
        iconAnchor: [45, 14],
      });

      const marker = L.marker([lat, lng], { icon });

      const popupEl = document.createElement('div');
      popupEl.style.width = '230px';
      popupEl.style.fontFamily = 'inherit';
      popupEl.innerHTML = `
        <div style="border-radius:10px;overflow:hidden;">
          <img src="${property.images[0] || ''}" alt="" style="width:100%;height:115px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-weight:800;font-size:14px;color:#D96B43;">${priceLabel}</span>
            <span style="background:#10B981;color:#fff;font-weight:700;font-size:10px;padding:2px 6px;border-radius:999px;">${property.matchScore}% Match</span>
          </div>
          <div style="font-weight:700;font-size:12px;color:#141413;margin-bottom:4px;line-height:1.3;">${property.title}</div>
          <div style="font-size:11px;color:#666;margin-bottom:8px;">${property.rooms} Zi. · ${property.areaSqm} m² · ${property.sourceName}</div>
          <button type="button" class="open-detail-btn" style="width:100%;background:#141413;color:#fff;border:none;border-radius:8px;padding:7px 10px;font-weight:700;font-size:11px;cursor:pointer;">Details & KI-Buddy öffnen</button>
        </div>
      `;

      const btn = popupEl.querySelector('.open-detail-btn');
      btn?.addEventListener('click', () => {
        onSelect(property);
      });

      marker.bindPopup(popupEl);
      marker.addTo(layer);
    }

    if (validCoords.length > 0) {
      const bounds = L.latLngBounds(validCoords);
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 13 });
    }
  }, [listings, currency, onSelect]);

  return (
    <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-900">
      <div className="px-4 py-2.5 border-b border-stone-200/80 dark:border-zinc-800 flex items-center justify-between text-xs">
        <span className="font-bold text-stone-700 dark:text-zinc-200">
          Interaktive Welt- & Stadtkarte ({listings.length} Häuser)
        </span>
        <span className="text-stone-500 dark:text-zinc-400">
          Klicke auf einen Preis-Pin für Vorschau & KI-Buddy
        </span>
      </div>
      <div ref={containerRef} className="w-full h-[580px] z-0" />
    </div>
  );
}
