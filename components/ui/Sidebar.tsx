'use client';
import { useRef, useCallback } from 'react';
import { Trash2, GripVertical, Upload, Video, X } from 'lucide-react';
import { useTourStore, NEON_COLORS } from '@/store/useTourStore';

export default function Sidebar() {
    const { pins, updatePin, removePin, reorderPins, clearPins, isTourPlaying } = useTourStore();
    const dragIdx = useRef<number | null>(null);

    const handleVideoUpload = useCallback((id: string, file: File) => {
        const url = URL.createObjectURL(file);
        updatePin(id, { videoFile: file, videoURL: url });
    }, [updatePin]);

    return (
        <div
            className="absolute left-2 sm:left-4 z-40 flex flex-col"
            style={{
                // Responsive: on mobile sits near bottom, on desktop vertically centered
                top: 'clamp(72px, 10vh, 120px)',
                bottom: '16px',
                maxHeight: 'calc(100vh - 88px)',
                width: 'clamp(200px, 22vw, 280px)',
                background: 'rgba(6,13,24,0.92)',
                border: '1px solid rgba(255,255,255,0.08)',
                backdropFilter: 'blur(20px)',
                borderRadius: 16,
                boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {/* Header */}
            <div
                className="flex items-center justify-between px-3 sm:px-4 py-3 shrink-0"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
                <span className="text-sm font-semibold text-white">Stopovers</span>
                <span className="text-xs text-gray-500 tabular-nums">
                    {pins.length} {pins.length === 1 ? 'pin' : 'pins'}
                </span>
            </div>

            {/* Pin list */}
            <div
                className="flex-1 overflow-y-auto py-2 px-2"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
            >
                {pins.length === 0 && (
                    <p className="text-center text-xs text-gray-600 py-8 leading-relaxed">
                        Click <strong className="text-gray-400">Add Pin</strong><br />then tap anywhere on the map
                    </p>
                )}

                {pins.map((pin, idx) => {
                    const color = NEON_COLORS[idx % NEON_COLORS.length];
                    return (
                        <div
                            key={pin.id}
                            draggable={!isTourPlaying}
                            onDragStart={() => { dragIdx.current = idx; }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                                if (dragIdx.current !== null && dragIdx.current !== idx) {
                                    reorderPins(dragIdx.current, idx);
                                    dragIdx.current = null;
                                }
                            }}
                            className="flex flex-col gap-2 p-2.5 sm:p-3 mb-1.5 rounded-xl select-none"
                            style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.05)',
                                cursor: isTourPlaying ? 'default' : 'grab',
                                opacity: isTourPlaying ? 0.7 : 1,
                                transition: 'opacity 0.2s',
                            }}
                        >
                            {/* Row: drag handle + number + name + delete */}
                            <div className="flex items-center gap-2">
                                <GripVertical size={12} className="text-gray-700 flex-shrink-0" />
                                <div
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
                                    style={{ fontSize: 9, background: color, boxShadow: `0 0 8px ${color}66`, minWidth: 20 }}
                                >
                                    {idx + 1}
                                </div>
                                <input
                                    className="flex-1 bg-transparent text-xs text-white font-medium outline-none min-w-0"
                                    value={pin.name}
                                    onChange={(e) => updatePin(pin.id, { name: e.target.value })}
                                    placeholder="Name this stop"
                                    disabled={isTourPlaying}
                                    maxLength={40}
                                />
                                <button
                                    onClick={() => removePin(pin.id)}
                                    disabled={isTourPlaying}
                                    className="text-gray-700 hover:text-red-400 transition-colors flex-shrink-0"
                                    title="Remove pin"
                                    aria-label={`Remove ${pin.name}`}
                                >
                                    <X size={12} />
                                </button>
                            </div>

                            {/* Video row */}
                            {pin.videoURL ? (
                                <div
                                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs"
                                    style={{ background: `${color}14`, color }}
                                >
                                    <Video size={10} className="flex-shrink-0" />
                                    <span className="truncate flex-1 text-xs" title={pin.videoFile?.name}>
                                        {pin.videoFile?.name ?? 'Video attached'}
                                    </span>
                                    <button
                                        onClick={() => updatePin(pin.id, { videoFile: undefined, videoURL: undefined })}
                                        className="text-gray-500 hover:text-red-400 flex-shrink-0"
                                        aria-label="Remove video"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ) : (
                                <label
                                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-gray-500 cursor-pointer hover:text-gray-300 transition-colors"
                                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px dashed rgba(255,255,255,0.08)' }}
                                >
                                    <Upload size={10} className="flex-shrink-0" />
                                    <span>Upload video</span>
                                    <input
                                        type="file" accept="video/*" className="hidden"
                                        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideoUpload(pin.id, f); }}
                                    />
                                </label>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Footer */}
            <div
                className="px-3 sm:px-4 py-2.5 flex items-center justify-between shrink-0"
                style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
            >
                <span className="text-xs text-gray-600">⠿ Drag to reorder</span>
                {pins.length > 0 && !isTourPlaying && (
                    <button
                        onClick={clearPins}
                        className="text-xs text-gray-600 hover:text-red-400 transition-colors"
                        aria-label="Clear all pins"
                    >
                        Clear all
                    </button>
                )}
            </div>
        </div>
    );
}
