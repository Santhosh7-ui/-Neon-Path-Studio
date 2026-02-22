import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Topbar from '@/components/ui/Topbar';
import Sidebar from '@/components/ui/Sidebar';

// MapCanvas must be client-only (MapLibre needs window)
const MapCanvas = dynamic(() => import('@/components/map/MapCanvas'), { ssr: false });

export const metadata: Metadata = {
    title: 'Map Trailer — Neon Path Studio',
};

export default function HomePage() {
    return (
        <main className="relative w-screen h-screen overflow-hidden" style={{ background: '#060d18' }}>
            {/* Map fills the full screen */}
            <MapCanvas />

            {/* Top nav */}
            <Topbar />

            {/* Left sidebar */}
            <Sidebar />
        </main>
    );
}
