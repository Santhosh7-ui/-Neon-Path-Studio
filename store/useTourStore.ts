import { create } from 'zustand';

export interface Pin {
    id: string;
    lng: number;
    lat: number;
    name: string;
    videoFile?: File;
    videoURL?: string;
}

interface TourStore {
    pins: Pin[];
    addingPin: boolean;
    isTourPlaying: boolean;
    activePinId: string | null;
    visitedIds: Set<string>;
    routeCoords: [number, number][] | null;

    setAddingPin: (v: boolean) => void;
    addPin: (p: Pin) => void;
    updatePin: (id: string, updates: Partial<Pin>) => void;
    removePin: (id: string) => void;
    clearPins: () => void;           // ← atomic clear (fixes Clear button bug)
    reorderPins: (from: number, to: number) => void;
    setIsTourPlaying: (v: boolean) => void;
    setActivePinId: (id: string | null) => void;
    markVisited: (id: string) => void;
    setRouteCoords: (coords: [number, number][] | null) => void;
    resetTour: () => void;
}

export const useTourStore = create<TourStore>((set) => ({
    pins: [],
    addingPin: false,
    isTourPlaying: false,
    activePinId: null,
    visitedIds: new Set(),
    routeCoords: null,

    setAddingPin: (v) => set({ addingPin: v }),
    addPin: (p) => set((s) => ({ pins: [...s.pins, p] })),
    updatePin: (id, updates) =>
        set((s) => ({ pins: s.pins.map((p) => (p.id === id ? { ...p, ...updates } : p)) })),
    removePin: (id) => set((s) => ({ pins: s.pins.filter((p) => p.id !== id) })),

    // Atomic clear — replaces array in one setState call
    clearPins: () => set({ pins: [], routeCoords: null }),

    reorderPins: (from, to) =>
        set((s) => {
            const pins = [...s.pins];
            const [moved] = pins.splice(from, 1);
            pins.splice(to, 0, moved);
            return { pins };
        }),

    setIsTourPlaying: (v) => set({ isTourPlaying: v }),
    setActivePinId: (id) => set({ activePinId: id }),
    markVisited: (id) =>
        set((s) => {
            const next = new Set(s.visitedIds);
            next.add(id);
            return { visitedIds: next };
        }),
    setRouteCoords: (coords) => set({ routeCoords: coords }),
    resetTour: () =>
        set({ isTourPlaying: false, activePinId: null, visitedIds: new Set(), routeCoords: null }),
}));

export const NEON_COLORS = ['#00d4ff', '#00f0c0', '#38bdf8', '#7dd3fc', '#a5f3fc'];
