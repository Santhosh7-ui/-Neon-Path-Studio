'use client';
import { MapPin, Trash2, Play, Square } from 'lucide-react';
import { useTourStore } from '@/store/useTourStore';

export default function Topbar() {
    const { addingPin, setAddingPin, pins, isTourPlaying, clearPins, resetTour, setIsTourPlaying } = useTourStore();

    return (
        <div
            className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-2xl max-w-[calc(100vw-16px)]"
            style={{
                background: 'rgba(6,13,24,0.92)',
                border: '1px solid rgba(255,255,255,0.10)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                flexWrap: 'nowrap',
            }}
        >
            {/* Brand */}
            <div className="flex items-center gap-2 pr-2 sm:pr-3 shrink-0" style={{ borderRight: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0" style={{ background: '#ff4d6d', boxShadow: '0 0 8px #ff4d6d' }} />
                <span className="text-xs sm:text-sm font-semibold text-white tracking-tight whitespace-nowrap">Map Trailer</span>
                <span className="text-xs text-gray-500 uppercase tracking-widest hidden lg:block">Neon Path Studio</span>
            </div>

            {/* Add Pin */}
            <button
                onClick={() => setAddingPin(!addingPin)}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0"
                style={{
                    background: addingPin ? 'rgba(255,77,109,0.18)' : 'rgba(255,255,255,0.05)',
                    color: addingPin ? '#ff4d6d' : '#8090b0',
                    border: `1px solid ${addingPin ? 'rgba(255,77,109,0.4)' : 'transparent'}`,
                    outline: 'none',
                }}
                aria-label="Add pin to map"
                aria-pressed={addingPin}
            >
                <MapPin size={12} />
                <span className="hidden xs:inline sm:inline">{addingPin ? 'Click map…' : 'Add Pin'}</span>
                <span className="xs:hidden sm:hidden">{addingPin ? '…' : '+'}</span>
            </button>

            {/* Clear — uses clearPins() atomic action */}
            <button
                onClick={() => { clearPins(); resetTour(); }}
                disabled={pins.length === 0}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0"
                style={{
                    background: 'rgba(255,255,255,0.05)',
                    color: pins.length === 0 ? 'rgba(128,144,176,0.35)' : '#8090b0',
                    cursor: pins.length === 0 ? 'not-allowed' : 'pointer',
                    outline: 'none',
                }}
                aria-label="Clear all pins"
            >
                <Trash2 size={12} />
                <span className="hidden sm:inline">Clear</span>
            </button>

            {/* Divider */}
            <div className="w-px h-5 bg-white/10 mx-0.5 shrink-0" />

            {/* Pin count badge */}
            {pins.length > 0 && (
                <span className="text-xs text-gray-500 shrink-0 hidden sm:block">
                    {pins.length} {pins.length === 1 ? 'pin' : 'pins'}
                </span>
            )}

            {/* Play / Stop */}
            {!isTourPlaying ? (
                <button
                    onClick={() => {
                        if (pins.length < 2) { alert('Add at least 2 pins to start a tour!'); return; }
                        setIsTourPlaying(true);
                    }}
                    disabled={pins.length < 2}
                    className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0"
                    style={{
                        background: pins.length < 2
                            ? 'rgba(36,123,255,0.25)'
                            : 'linear-gradient(135deg, #247bff, #a855f7)',
                        color: pins.length < 2 ? 'rgba(255,255,255,0.4)' : '#fff',
                        boxShadow: pins.length >= 2 ? '0 0 16px rgba(36,123,255,0.35)' : 'none',
                        cursor: pins.length < 2 ? 'not-allowed' : 'pointer',
                        outline: 'none',
                    }}
                    aria-label="Play tour"
                >
                    <Play size={12} />
                    <span>Play Tour</span>
                </button>
            ) : (
                <button
                    onClick={resetTour}
                    className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0"
                    style={{
                        background: 'rgba(255,77,109,0.18)',
                        color: '#ff4d6d',
                        border: '1px solid rgba(255,77,109,0.3)',
                        outline: 'none',
                    }}
                    aria-label="Stop tour"
                >
                    <Square size={12} />
                    <span>Stop</span>
                </button>
            )}
        </div>
    );
}
