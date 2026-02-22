import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Map Trailer — Neon Path Studio',
    description: 'Create immersive map tour trailers with realistic road traversal and HUD-style callouts.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="dark">
            <body>{children}</body>
        </html>
    );
}
