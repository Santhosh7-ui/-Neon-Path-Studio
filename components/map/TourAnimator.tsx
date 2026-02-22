'use client';
import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { useTourStore } from '@/store/useTourStore';
import { fetchOSRMRoute } from '@/lib/routing';
import { RouteManager } from '@/lib/routeManager';
import VideoOverlay from './VideoOverlay';

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

interface Props {
    map: maplibregl.Map;
    routeManager: RouteManager;
}

export default function TourAnimator({ map, routeManager }: Props) {
    const { pins, isTourPlaying, resetTour, markVisited, setActivePinId } = useTourStore();
    const [video, setVideo] = useState<{ url: string; name: string; idx: number } | null>(null);
    const abortRef = useRef(false);

    useEffect(() => {
        if (!isTourPlaying || pins.length < 2) return;
        abortRef.current = false;

        async function run() {
            // ── Fit all pins in view, stay fixed ──────────────────────────
            const bounds = new maplibregl.LngLatBounds();
            pins.forEach(p => bounds.extend([p.lng, p.lat]));
            map.fitBounds(bounds, { padding: 100, maxZoom: 12, duration: 1400, animate: true });
            await sleep(1600);
            if (abortRef.current) return;

            routeManager.clearLit();

            // ── fixed = all coords drawn so far (accumulates each segment) ─
            let fixed: [number, number][] = [];

            for (let i = 0; i < pins.length - 1; i++) {
                if (abortRef.current) break;
                const from = pins[i];
                const to = pins[i + 1];

                // Fetch road coords for this segment only
                const newSeg = await fetchOSRMRoute([[from.lng, from.lat], [to.lng, to.lat]]);
                if (abortRef.current) break;

                // Segment duration based on distance
                const dist = Math.hypot(to.lng - from.lng, to.lat - from.lat);
                const duration = Math.max(2, Math.min(6, dist * 22));

                // ── Animate: fixed stays visible, only newSeg draws ─────────
                await new Promise<void>(res => {
                    routeManager.animateSegment(fixed, newSeg, duration, res);
                });
                if (abortRef.current) break;

                // Accumulate: fixed for next iteration = everything drawn so far
                if (fixed.length === 0) {
                    fixed = newSeg;
                } else {
                    fixed = [...fixed, ...newSeg.slice(1)]; // avoid duplicating join point
                }

                // ── Arrive at pin[i+1] ────────────────────────────────────────
                markVisited(to.id);
                setActivePinId(to.id);

                // Brief pause at each pin (cinematic beat) before showing video
                await sleep(600);
                if (abortRef.current) break;

                // ── Show video if available ─────────────────────────────────
                if (to.videoURL) {
                    await new Promise<void>(resolve => {
                        setVideo({ url: to.videoURL!, name: to.name, idx: i + 1 });
                        (window as any).__tourNext = resolve;
                    });
                    setVideo(null);
                    (window as any).__tourNext = null;
                } else {
                    // No video: 1-second pause then continue
                    await sleep(1000);
                }

                setActivePinId(null);
                await sleep(300);
            }

            routeManager.clearLit();
            if (!abortRef.current) resetTour();
        }

        run();
        return () => {
            abortRef.current = true;
            routeManager.clearLit();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isTourPlaying]);

    return video ? (
        <VideoOverlay
            url={video.url}
            name={video.name}
            idx={video.idx}
            onDone={() => (window as any).__tourNext?.()}
        />
    ) : null;
}
