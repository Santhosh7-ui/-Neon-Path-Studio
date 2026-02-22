'use client';
import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export type MapRef = maplibregl.Map | null;

const CARTO_DARK =
    'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

interface MapProviderProps {
    children?: React.ReactNode;
    onReady?: (map: maplibregl.Map) => void;
}

let _globalMap: maplibregl.Map | null = null;

export function getMap() { return _globalMap; }

export default function MapProvider({ children, onReady }: MapProviderProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;
        const map = new maplibregl.Map({
            container: containerRef.current,
            style: CARTO_DARK,
            center: [78.9629, 20.5937],
            zoom: 4.5,
            attributionControl: true,
        });
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
        map.on('load', () => {
            mapRef.current = map;
            _globalMap = map;
            onReady?.(map);
        });
        return () => { map.remove(); mapRef.current = null; _globalMap = null; };
    }, [onReady]);

    return (
        <div className="relative w-full h-full" ref={containerRef}>
            {children}
        </div>
    );
}
