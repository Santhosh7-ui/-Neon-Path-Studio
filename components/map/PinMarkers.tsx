'use client';
import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { useTourStore, NEON_COLORS, Pin } from '@/store/useTourStore';

let _nanoid: ((size?: number) => string) | null = null;
async function uid() {
    if (!_nanoid) { const m = await import('nanoid'); _nanoid = m.nanoid; }
    return _nanoid!(8);
}

function createPinEl(color: string, num: number) {
    const el = document.createElement('div');
    // Container: the pin graphic is 32px wide, 44px tall
    // The TIP of the pin is at the VERY BOTTOM of this container
    // With anchor='bottom' + offset=[0,0], MapLibre places el.bottom at lngLat → tip = lngLat ✓
    el.style.cssText = 'width:32px;height:44px;cursor:pointer;position:relative;user-select:none;';

    // SVG pin — circle on top, pointed tip at bottom center
    // viewBox: 0 0 32 44 — tip at (16, 44)
    el.innerHTML = `
    <svg width="32" height="44" viewBox="0 0 32 44" fill="none" xmlns="http://www.w3.org/2000/svg"
         style="display:block;filter:drop-shadow(0 0 6px ${color});">
      <!-- Pin body -->
      <ellipse cx="16" cy="15" rx="13" ry="13" fill="${color}" fill-opacity="0.92"/>
      <!-- Outline ring -->
      <ellipse cx="16" cy="15" rx="13" ry="13" stroke="white" stroke-opacity="0.35" stroke-width="1.5" fill="none"/>
      <!-- Tail pointing to bottom center (16,44) -->
      <path d="M 7 24 Q 16 44 16 44 Q 16 44 25 24 Z" fill="${color}" fill-opacity="0.92"/>
      <!-- Number -->
      <text x="16" y="20" text-anchor="middle" font-family="Inter,system-ui,sans-serif"
            font-size="11" font-weight="700" fill="white" style="user-select:none">${num}</text>
    </svg>
  `;
    return el;
}

export default function PinMarkers({ map }: { map: maplibregl.Map | null }) {
    const { pins, addingPin, setAddingPin, addPin, updatePin } = useTourStore();
    const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());

    // Click handler — place pin at exact click lngLat
    useEffect(() => {
        if (!map) return;
        const handler = async (e: maplibregl.MapMouseEvent) => {
            if (!useTourStore.getState().addingPin) return;
            e.originalEvent.stopPropagation();
            const id = await uid();
            addPin({
                id,
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                name: `Stop ${useTourStore.getState().pins.length + 1}`,
            });
            setAddingPin(false);
        };
        map.on('click', handler as any);
        return () => { map.off('click', handler as any); };
    }, [map, addPin, setAddingPin]);

    useEffect(() => {
        if (!map) return;
        map.getCanvas().style.cursor = addingPin ? 'crosshair' : '';
    }, [map, addingPin]);

    // Sync markers to store
    useEffect(() => {
        if (!map) return;
        const existing = markersRef.current;

        // Remove deleted pins
        existing.forEach((m, id) => {
            if (!pins.find(p => p.id === id)) { m.remove(); existing.delete(id); }
        });

        pins.forEach((pin, idx) => {
            const color = NEON_COLORS[idx % NEON_COLORS.length];

            if (existing.has(pin.id)) {
                existing.get(pin.id)!.setLngLat([pin.lng, pin.lat]);
                const txt = existing.get(pin.id)!.getElement().querySelector('text');
                if (txt) txt.textContent = String(idx + 1);
                return;
            }

            const el = createPinEl(color, idx + 1);

            // anchor:'bottom' = bottom-center (16,44) aligned to coordinate
            // The SVG tip is at (16,44) of the 32x44 element → exactly at lngLat
            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: true })
                .setLngLat([pin.lng, pin.lat])
                .addTo(map);

            marker.on('dragend', () => {
                const ll = marker.getLngLat();
                updatePin(pin.id, { lng: ll.lng, lat: ll.lat });
            });

            existing.set(pin.id, marker);
        });
    }, [map, pins, updatePin]);

    return null;
}
