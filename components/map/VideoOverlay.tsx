'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, VolumeX, Play } from 'lucide-react';
import { NEON_COLORS } from '@/store/useTourStore';

interface Props {
    url: string;
    name: string;
    idx: number;
    onDone: () => void;
}

export default function VideoOverlay({ url, name, idx, onDone }: Props) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [progress, setProgress] = useState(0);
    const [muted, setMuted] = useState(true);       // start muted to satisfy autoplay policy
    const [playing, setPlaying] = useState(false);
    const [needsClick, setNeedsClick] = useState(false); // browser blocked autoplay
    const color = NEON_COLORS[idx % NEON_COLORS.length];

    // Mount effect — setup video once
    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;

        v.muted = true;
        v.currentTime = 0;

        const onTimeUpdate = () => setProgress(v.duration ? v.currentTime / v.duration : 0);
        const onEnded = () => { setProgress(1); setTimeout(onDone, 500); };
        const onPlay = () => setPlaying(true);
        const onPause = () => setPlaying(false);

        v.addEventListener('timeupdate', onTimeUpdate);
        v.addEventListener('ended', onEnded);
        v.addEventListener('play', onPlay);
        v.addEventListener('pause', onPause);

        // Try autoplay (muted — should always succeed)
        v.play()
            .then(() => setNeedsClick(false))
            .catch(() => setNeedsClick(true));

        return () => {
            v.removeEventListener('timeupdate', onTimeUpdate);
            v.removeEventListener('ended', onEnded);
            v.removeEventListener('play', onPlay);
            v.removeEventListener('pause', onPause);
            v.pause();
        };
        // Only run once on mount — onDone captured via closure ref
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url]);

    const toggleMute = () => {
        if (!videoRef.current) return;
        const newMuted = !muted;
        videoRef.current.muted = newMuted;
        setMuted(newMuted);
    };

    const handlePlay = () => {
        videoRef.current?.play().catch(() => { });
        setNeedsClick(false);
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.34, 1.2, 0.64, 1] }}
            className="absolute inset-0 z-[500] flex items-center justify-center"
            style={{ background: 'rgba(0,6,16,0.85)', backdropFilter: 'blur(6px)' }}
        >
            <div
                className="flex flex-col overflow-hidden"
                style={{
                    width: 'min(700px, 94vw)',
                    borderRadius: 16,
                    background: '#060e1c',
                    border: `1px solid ${color}55`,
                    boxShadow: `0 0 0 1px ${color}22, 0 32px 80px rgba(0,0,0,0.8), 0 0 60px ${color}18`,
                }}
            >
                {/* Top neon bar */}
                <div style={{ height: 3, background: `linear-gradient(90deg,${color},#00d4ff)`, boxShadow: `0 0 14px ${color}` }} />

                {/* Header */}
                <div className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div
                        className="w-7 h-7 rounded-full flex items-center justify-center font-black text-white text-xs flex-shrink-0"
                        style={{ background: color, boxShadow: `0 0 12px ${color}88` }}
                    >
                        {idx + 1}
                    </div>
                    <span className="flex-1 font-semibold text-white text-sm truncate">{name}</span>
                    <button onClick={toggleMute} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white rounded-lg transition-colors" aria-label="Toggle mute">
                        {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                    </button>
                    <button onClick={onDone} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-400 rounded-lg transition-colors" aria-label="Skip">
                        <X size={15} />
                    </button>
                </div>

                {/* Video */}
                <div className="relative bg-black" style={{ aspectRatio: '16/9' }}>
                    <video
                        ref={videoRef}
                        src={url}
                        className="w-full h-full object-contain"
                        playsInline
                        muted={muted}
                    />
                    {/* Needs-click overlay */}
                    {needsClick && (
                        <button
                            onClick={handlePlay}
                            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60"
                        >
                            <div
                                className="w-16 h-16 rounded-full flex items-center justify-center"
                                style={{ background: color, boxShadow: `0 0 32px ${color}88` }}
                            >
                                <Play size={28} className="text-white ml-1" />
                            </div>
                            <span className="text-gray-300 text-sm">Tap to play</span>
                        </button>
                    )}
                </div>

                {/* Progress bar */}
                <div style={{ height: 3, background: 'rgba(255,255,255,0.06)' }}>
                    <div
                        style={{
                            height: '100%',
                            width: `${progress * 100}%`,
                            background: `linear-gradient(90deg,${color},#00d4ff)`,
                            boxShadow: `0 0 8px ${color}`,
                            transition: 'width 0.25s linear',
                        }}
                    />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-5 py-2.5">
                    <span className="text-xs text-gray-600 font-mono tabular-nums">
                        {Math.round(progress * 100)}%
                    </span>
                    <button onClick={onDone} className="text-xs text-gray-500 hover:text-white transition-colors">
                        Skip →
                    </button>
                </div>
            </div>
        </motion.div>
    );
}
