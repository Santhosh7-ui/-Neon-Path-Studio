'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import MapProvider from './MapProvider';
import PinMarkers from './PinMarkers';
import TourAnimator from './TourAnimator';
import { RouteManager } from '@/lib/routeManager';
import { useTourStore } from '@/store/useTourStore';
import { fetchOSRMRoute } from '@/lib/routing';

export default function MapCanvas() {
    const [map, setMap] = useState<maplibregl.Map | null>(null);
    const [routeManager, setRouteManager] = useState<RouteManager | null>(null);
    const managerRef = useRef<RouteManager | null>(null);
    const pins = useTourStore(s => s.pins);
    const fetchAbortRef = useRef<AbortController | null>(null);

    const handleReady = useCallback((m: maplibregl.Map) => {
        setMap(m);
        const rm = new RouteManager(m);
        managerRef.current = rm;
        setRouteManager(rm);
    }, []);

    // When pins change: fetch OSRM road route and update background
    useEffect(() => {
        const rm = managerRef.current;
        if (!rm) return;

        if (pins.length < 2) {
            rm.setBackground([]);
            return;
        }

        // Abort any in-flight fetch
        fetchAbortRef.current?.abort();
        const ctrl = new AbortController();
        fetchAbortRef.current = ctrl;

        const waypoints: [number, number][] = pins.map(p => [p.lng, p.lat]);

        fetchOSRMRoute(waypoints).then(roadCoords => {
            if (ctrl.signal.aborted) return;
            rm.setBackground(roadCoords);  // road-following background lines!
        });

        return () => ctrl.abort();
    }, [pins]);

    useEffect(() => {
        return () => { managerRef.current?.destroy(); };
    }, []);

    return (
        <div className="relative w-full h-full">
            <MapProvider onReady={handleReady}>
                {map && (
                    <>
                        <PinMarkers map={map} />
                        {routeManager && <TourAnimator map={map} routeManager={routeManager} />}
                    </>
                )}
            </MapProvider>
        </div>
    );
}
