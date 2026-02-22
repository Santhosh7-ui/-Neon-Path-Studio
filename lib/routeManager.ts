/**
 * RouteManager — pure imperative MapLibre route layer manager.
 * 
 * animateSegment(fixed, newSeg, duration, onDone):
 *   - fixed: coords ALREADY drawn (stays visible immediately, no animation)
 *   - newSeg: NEW segment coords to animate from t=0→1
 *   - The lit path at any moment = fixed + lerp(newSeg, t)
 *   This prevents the path from restarting from pin 1 on each segment.
 */
import maplibregl from 'maplibre-gl';
import { gsap } from 'gsap';

const S_BG = 'rm-bg';
const S_LIT = 'rm-lit';
const L_BG_GLOW = 'rm-bg-glow';
const L_BG_LINE = 'rm-bg-line';
const L_LT_GLOW = 'rm-lt-glow';
const L_LT_LINE = 'rm-lt-line';

function fc(coords: [number, number][]): GeoJSON.FeatureCollection {
    return {
        type: 'FeatureCollection',
        features: coords.length >= 2 ? [{
            type: 'Feature', properties: {},
            geometry: { type: 'LineString', coordinates: coords },
        }] : [],
    };
}

/** Interpolate `newSeg` from 0→t, return (fixed + newSeg[1..partial]) */
function buildLit(fixed: [number, number][], newSeg: [number, number][], t: number): [number, number][] {
    if (newSeg.length < 2) return fixed;
    const n = newSeg.length - 1;
    const p = t * n;
    const i = Math.min(Math.floor(p), n - 1);
    const f = p - i;
    const partial: [number, number][] = [
        ...newSeg.slice(0, i + 1),
        [newSeg[i][0] + (newSeg[i + 1][0] - newSeg[i][0]) * f,
        newSeg[i][1] + (newSeg[i + 1][1] - newSeg[i][1]) * f],
    ];
    // Combine: fixed ends at newSeg[0]; skip duplicating the join point
    if (fixed.length === 0) return partial;
    return [...fixed, ...partial.slice(1)];
}

export class RouteManager {
    private map: maplibregl.Map;
    private tween: gsap.core.Tween | null = null;

    constructor(map: maplibregl.Map) {
        this.map = map;
        this.init();
    }

    private init() {
        const m = this.map;
        [L_LT_LINE, L_LT_GLOW, L_BG_LINE, L_BG_GLOW].forEach(l => {
            if (m.getLayer(l)) m.removeLayer(l);
        });
        [S_LIT, S_BG].forEach(s => {
            if (m.getSource(s)) m.removeSource(s);
        });

        m.addSource(S_BG, { type: 'geojson', data: fc([]), lineMetrics: true });
        m.addSource(S_LIT, { type: 'geojson', data: fc([]), lineMetrics: true });

        // Background dim lines (all pins connected via roads)
        m.addLayer({
            id: L_BG_GLOW, type: 'line', source: S_BG,
            paint: { 'line-color': '#00d4ff', 'line-width': 20, 'line-opacity': 0.1, 'line-blur': 16 }
        });
        m.addLayer({
            id: L_BG_LINE, type: 'line', source: S_BG,
            paint: { 'line-color': '#0c2a50', 'line-width': 2, 'line-opacity': 0.55 },
            layout: { 'line-cap': 'round', 'line-join': 'round' }
        });

        // Animated bright neon path
        m.addLayer({
            id: L_LT_GLOW, type: 'line', source: S_LIT,
            paint: { 'line-color': '#00d4ff', 'line-width': 28, 'line-opacity': 0.3, 'line-blur': 18 }
        });
        m.addLayer({
            id: L_LT_LINE, type: 'line', source: S_LIT,
            paint: {
                'line-width': 4, 'line-opacity': 1,
                'line-gradient': ['interpolate', ['linear'], ['line-progress'],
                    0, '#00d4ff', 1, '#c0f8ff'],
            },
            layout: { 'line-cap': 'round', 'line-join': 'round' }
        });
    }

    setBackground(coords: [number, number][]) {
        (this.map.getSource(S_BG) as maplibregl.GeoJSONSource)?.setData(fc(coords));
    }

    clearLit() {
        this.tween?.kill();
        (this.map.getSource(S_LIT) as maplibregl.GeoJSONSource)?.setData(fc([]));
    }

    /**
     * fixed  — coords already drawn (shown immediately, no animation)
     * newSeg — new road segment to animate from t=0→1
     * 
     * At t=0: lit = fixed (existing path preserved)
     * At t=1: lit = fixed + newSeg (full new segment visible)
     */
    animateSegment(
        fixed: [number, number][],
        newSeg: [number, number][],
        duration: number,
        onDone: () => void
    ) {
        this.tween?.kill();
        const src = this.map.getSource(S_LIT) as maplibregl.GeoJSONSource;
        if (!src || newSeg.length < 2) { onDone(); return; }

        // Immediately show already-drawn portion
        src.setData(fc(fixed.length >= 2 ? fixed : [newSeg[0], newSeg[0]]));

        const obj = { t: 0 };
        this.tween = gsap.to(obj, {
            t: 1, duration,
            ease: 'power1.inOut',
            onUpdate: () => src.setData(fc(buildLit(fixed, newSeg, obj.t))),
            onComplete: onDone,
        });
    }

    destroy() {
        this.tween?.kill();
        const m = this.map;
        if (!m || !m.getStyle()) return;
        [L_LT_LINE, L_LT_GLOW, L_BG_LINE, L_BG_GLOW].forEach(l => {
            if (m.getLayer(l)) m.removeLayer(l);
        });
        [S_LIT, S_BG].forEach(s => { if (m.getSource(s)) m.removeSource(s); });
    }
}
