'use client';
import { useEffect, useRef, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import { gsap } from 'gsap';
import { useTourStore } from '@/store/useTourStore';

// IDs
const S_BG = 'rt-bg';
const S_LIT = 'rt-lit';
const L_BGLOW = 'rt-bg-glow';
const L_BGLN = 'rt-bg-ln';
const L_GLOW = 'rt-glow';
const L_LINE = 'rt-line';
const ALL_LAYERS = [L_LINE, L_GLOW, L_BGLN, L_BGLOW];
const ALL_SOURCES = [S_LIT, S_BG];

function makeFC(coords: [number, number][]): GeoJSON.FeatureCollection {
    return {
        type: 'FeatureCollection',
        features: coords.length >= 2 ? [{
            type: 'Feature', properties: {},
            geometry: { type: 'LineString', coordinates: coords },
        }] : [],
    };
}

function lerpRoute(coords: [number, number][], t: number): [number, number][] {
    if (coords.length < 2) return coords;
    const n = coords.length - 1;
    const p = t * n;
    const i = Math.min(Math.floor(p), n - 1);
    const f = p - i;
    return [...coords.slice(0, i + 1), [
        coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f,
        coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f,
    ]];
}

export type RouteLayerRef = {
    animateSegment: (coords: [number, number][], duration: number, onDone: () => void) => void;
    clearLit: () => void;
    setBackground: (coords: [number, number][]) => void;
};

interface Props {
    map: maplibregl.Map | null;
    refCallback: (r: RouteLayerRef | null) => void;
}

export default function RouteLayer({ map, refCallback }: Props) {
    const { pins } = useTourStore();
    const tweenRef = useRef<gsap.core.Tween | null>(null);
    const readyRef = useRef(false);

    // Safe remove helper
    const safeRemove = useCallback((m: maplibregl.Map) => {
        ALL_LAYERS.forEach(l => { if (m.getLayer(l)) m.removeLayer(l); });
        ALL_SOURCES.forEach(s => { if (m.getSource(s)) m.removeSource(s); });
    }, []);

    // Build layers after map style loads
    useEffect(() => {
        if (!map) return;
        readyRef.current = false;

        function build() {
            if (!map) return;
            safeRemove(map);

            map.addSource(S_BG, { type: 'geojson', data: makeFC([]), lineMetrics: true });
            map.addSource(S_LIT, { type: 'geojson', data: makeFC([]), lineMetrics: true });

            // Dim connecting background
            map.addLayer({
                id: L_BGLOW, type: 'line', source: S_BG,
                paint: { 'line-color': '#00c8ff', 'line-width': 16, 'line-opacity': 0.08, 'line-blur': 12 }
            });
            map.addLayer({
                id: L_BGLN, type: 'line', source: S_BG,
                paint: { 'line-color': '#0d2640', 'line-width': 1.5, 'line-opacity': 0.55 },
                layout: { 'line-cap': 'round', 'line-join': 'round' }
            });

            // Bright animated path
            map.addLayer({
                id: L_GLOW, type: 'line', source: S_LIT,
                paint: { 'line-color': '#00d4ff', 'line-width': 22, 'line-opacity': 0.22, 'line-blur': 14 }
            });
            map.addLayer({
                id: L_LINE, type: 'line', source: S_LIT,
                paint: {
                    'line-width': 3.5, 'line-opacity': 1,
                    'line-gradient': ['interpolate', ['linear'], ['line-progress'],
                        0, '#00d4ff', 1, '#b0f0ff'],
                },
                layout: { 'line-cap': 'round', 'line-join': 'round' }
            });

            readyRef.current = true;
        }

        if (map.isStyleLoaded()) {
            build();
        } else {
            map.once('load', build);
        }

        return () => { if (map && map.loaded()) safeRemove(map); readyRef.current = false; };
    }, [map, safeRemove]);

    // Update background (dim lines) whenever pins change
    useEffect(() => {
        if (!map || !readyRef.current) return;
        const bgSrc = map.getSource(S_BG) as maplibregl.GeoJSONSource | undefined;
        if (!bgSrc) return;
        const coords: [number, number][] = pins.map(p => [p.lng, p.lat]);
        bgSrc.setData(makeFC(coords));
    }, [map, pins]);

    // Expose imperative API
    useEffect(() => {
        const api: RouteLayerRef = {
            animateSegment(coords, duration, onDone) {
                tweenRef.current?.kill();
                if (!map || !readyRef.current) { onDone(); return; }
                const obj = { t: 0 };
                tweenRef.current = gsap.to(obj, {
                    t: 1, duration,
                    ease: 'power2.inOut',
                    onUpdate() {
                        const src = map.getSource(S_LIT) as maplibregl.GeoJSONSource | undefined;
                        src?.setData(makeFC(lerpRoute(coords, obj.t)));
                    },
                    onComplete: onDone,
                });
            },
            clearLit() {
                tweenRef.current?.kill();
                if (!map || !readyRef.current) return;
                (map.getSource(S_LIT) as maplibregl.GeoJSONSource | undefined)?.setData(makeFC([]));
            },
            setBackground(coords) {
                if (!map || !readyRef.current) return;
                (map.getSource(S_BG) as maplibregl.GeoJSONSource | undefined)?.setData(makeFC(coords));
            },
        };
        refCallback(api);
        return () => refCallback(null);
    }, [map, refCallback]);

    return null;
}
