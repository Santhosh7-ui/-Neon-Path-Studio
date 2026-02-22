'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Pin, NEON_COLORS } from '@/store/useTourStore';

interface HudCalloutProps {
    pin: Pin;
    idx: number;
    screenPos: { x: number; y: number };
    onDone: () => void;
}

// HUD geometry constants (mirrors the canvas calculations)
const DX = 20;
const DY = 55;
const BOX_W = 278;
const BOX_H = 210;

function getBoxPos(sx: number, sy: number) {
    const goRight = sx < window.innerWidth / 2;
    let bx = goRight ? sx + DX : sx - DX - BOX_W;
    let by = sy + DY;
    if (bx < 8) bx = sx + DX;
    if (bx + BOX_W > window.innerWidth - 8) bx = sx - DX - BOX_W;
    if (by + BOX_H > window.innerHeight - 8) by = sy - DY - BOX_H;
    return { bx: Math.max(8, bx), by: Math.max(56, by), goRight };
}

export default function HudCallout({ pin, idx, screenPos, onDone }: HudCalloutProps) {
    const color = NEON_COLORS[idx % NEON_COLORS.length];
    const { bx, by, goRight } = getBoxPos(screenPos.x, screenPos.y);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [progress, setProgress] = useState(0);

    // Video progress
    useEffect(() => {
        const vid = videoRef.current;
        if (!vid || !pin.videoURL) return;
        const update = () => setProgress((vid.currentTime / (vid.duration || 1)) * 100);
        vid.addEventListener('timeupdate', update);
        vid.addEventListener('ended', () => { setProgress(100); setTimeout(onDone, 300); });
        vid.play().catch(() => { });
        return () => { vid.removeEventListener('timeupdate', update); };
    }, [pin.videoURL, onDone]);

    // Fixed timer for no-video
    useEffect(() => {
        if (pin.videoURL) return;
        let elapsed = 0;
        const iv = setInterval(() => {
            elapsed += 100;
            setProgress((elapsed / 3000) * 100);
            if (elapsed >= 3000) { clearInterval(iv); onDone(); }
        }, 100);
        return () => clearInterval(iv);
    }, [pin.videoURL, onDone]);

    // HUD leader line on SVG
    const sx = screenPos.x, sy = screenPos.y;
    const targetX = goRight ? bx : bx + BOX_W;
    const targetY = by + 8;
    const stubX = sx + (goRight ? 16 : -16);
    const kneeX = targetX - (goRight ? 24 : -24);

    return (
        <AnimatePresence>
            {/* SVG HUD Arrow */}
            <svg
                className="absolute inset-0 pointer-events-none"
                style={{ width: '100%', height: '100%', zIndex: 200 }}
            >
                {/* Glow */}
                <path
                    d={`M ${sx} ${sy - 18} L ${stubX} ${sy - 18} L ${kneeX} ${targetY} L ${targetX} ${targetY}`}
                    stroke={color} strokeWidth="7" fill="none" opacity="0.25" strokeLinecap="round" strokeLinejoin="round"
                />
                {/* Main line */}
                <path
                    d={`M ${sx} ${sy - 18} L ${stubX} ${sy - 18} L ${kneeX} ${targetY} L ${targetX} ${targetY}`}
                    stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"
                />
                {/* Origin circle */}
                <circle cx={sx} cy={sy - 18} r="7" fill="none" stroke={color} strokeWidth="1.5" opacity="0.9" />
                <circle cx={sx} cy={sy - 18} r="3" fill={color} />
                {/* Corner bracket */}
                <path
                    d={`M ${targetX} ${targetY - 9} L ${targetX} ${targetY} L ${targetX + (goRight ? 9 : -9)} ${targetY}`}
                    stroke={color} strokeWidth="2" fill="none" strokeLinecap="round"
                />
                {/* Tick marks on diagonal */}
                <line
                    x1={(stubX + kneeX) / 2 - (targetY - sy + 18) / 10}
                    y1={(sy - 18 + targetY) / 2 - (kneeX - stubX) / 10}
                    x2={(stubX + kneeX) / 2 + (targetY - sy + 18) / 10}
                    y2={(sy - 18 + targetY) / 2 + (kneeX - stubX) / 10}
                    stroke={color} strokeWidth="1.5"
                />
            </svg>

            {/* HUD Box */}
            <motion.div
                key={pin.id}
                initial={{ scaleX: 0.5, scaleY: 0.7, opacity: 0 }}
                animate={{ scaleX: 1, scaleY: 1, opacity: 1 }}
                exit={{ scaleX: 0.5, scaleY: 0.7, opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
                style={{
                    position: 'absolute',
                    left: bx,
                    top: by,
                    width: BOX_W,
                    zIndex: 300,
                    transformOrigin: goRight ? 'top left' : 'top right',
                    '--hud-color': color,
                } as React.CSSProperties}
                className="hud-box flex flex-col pointer-events-auto"
            >
                {/* Neon top strip */}
                <div style={{ height: 2, background: color, boxShadow: `0 0 8px ${color}`, flexShrink: 0 }} />

                {/* Header */}
                <div
                    className="flex items-center gap-2 px-3 py-2"
                    style={{ borderBottom: `1px solid rgba(255,255,255,0.06)`, background: 'rgba(255,255,255,0.025)' }}
                >
                    <span
                        className="flex items-center justify-center w-5 h-5 rounded-full text-white font-bold"
                        style={{ fontSize: 10, background: color, boxShadow: `0 0 10px ${color}88`, flexShrink: 0 }}
                    >
                        {idx + 1}
                    </span>
                    <span
                        className="flex-1 text-xs font-semibold uppercase tracking-wider truncate"
                        style={{ color: 'var(--text-primary)', letterSpacing: '0.06em' }}
                    >
                        {pin.name}
                    </span>
                    <button
                        onClick={onDone}
                        className="w-5 h-5 flex items-center justify-center rounded text-gray-500 hover:text-red-400 transition-colors"
                    >
                        <X size={12} />
                    </button>
                </div>

                {/* Video area */}
                <div className="relative bg-black" style={{ aspectRatio: '16/9' }}>
                    {pin.videoURL ? (
                        <video
                            ref={videoRef}
                            src={pin.videoURL}
                            className="w-full h-full object-contain"
                            playsInline
                            muted={false}
                        />
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-gray-600">
                            <span className="text-lg">◈</span>
                            <span className="text-xs font-medium uppercase tracking-widest">No Video</span>
                        </div>
                    )}
                </div>

                {/* Progress bar */}
                <div style={{ height: 3, background: 'rgba(255,255,255,0.05)', flexShrink: 0 }}>
                    <div
                        style={{
                            height: '100%',
                            width: `${progress}%`,
                            background: `linear-gradient(90deg, ${color}, #247bff)`,
                            transition: 'width 0.1s linear',
                            boxShadow: `0 0 6px ${color}`,
                        }}
                    />
                </div>

                {/* Coords */}
                <div className="px-3 py-1.5 font-mono" style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                    {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
                </div>

                {/* Bottom-left corner bracket */}
                <div
                    className="absolute bottom-0 left-0"
                    style={{ width: 12, height: 12, borderLeft: `2px solid ${color}`, borderBottom: `2px solid ${color}`, opacity: 0.7 }}
                />
            </motion.div>
        </AnimatePresence>
    );
}
