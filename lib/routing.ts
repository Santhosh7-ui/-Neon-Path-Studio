/** Fetch a driving route from OSRM between multiple [lng,lat] points */
export async function fetchOSRMRoute(
    waypoints: [number, number][]
): Promise<[number, number][]> {
    if (waypoints.length < 2) return waypoints;

    const coords = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;

    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
        const data = await res.json();
        if (data.code !== 'Ok' || !data.routes?.[0]) throw new Error('OSRM error');
        return data.routes[0].geometry.coordinates as [number, number][];
    } catch {
        // Fallback: straight-line coords
        console.warn('OSRM unavailable, using straight-line path');
        return waypoints;
    }
}

/** Interpolate along a polyline to get N evenly-spaced coords */
export function interpolateRoute(
    coords: [number, number][],
    steps: number
): [number, number][] {
    if (coords.length < 2) return coords;
    const result: [number, number][] = [];
    const total = coords.length - 1;
    for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * total;
        const idx = Math.floor(t);
        const frac = t - idx;
        if (idx >= total) {
            result.push(coords[total]);
        } else {
            const a = coords[idx], b = coords[idx + 1];
            result.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
        }
    }
    return result;
}
