// Mock data for demo mode

export const MOCK_ROUTES = [
    {
        route_id: "R19",
        name: "Ludhiana - Jagraon - Moga",
        fare_per_km: 2.5,
        stops: [
            "Ludhiana",
            "Civil Lines",
            "PAU",
            "Doraha",
            "Jagraon",
            "Sidhwan Bet",
            "Baghapurana",
            "Moga",
        ],
        stop_count: 8,
    },
    {
        route_id: "R20",
        name: "Ludhiana - Khanna - Samrala",
        fare_per_km: 2.5,
        stops: [
            "Ludhiana",
            "Model Town",
            "Samrala Chowk",
            "Khanna",
            "Machhiwara",
            "Raikot",
            "Samrala",
        ],
        stop_count: 7,
    },
];

export const MOCK_BUSES = [
    {
        bus_id: "BUS001",
        route_id: "R19",
        route_name: "Ludhiana - Jagraon - Moga",
        last_heartbeat: new Date().toISOString(),
        lat: 30.901,
        lng: 75.8573,
        speed_kmph: 45,
        bearing_deg: 90,
        passenger_load_pct: 35,
        load_category: "low",
        current_stop: "PAU",
        next_stop: "Doraha",
        eta_minutes: 8,
    },
    {
        bus_id: "BUS002",
        route_id: "R19",
        route_name: "Ludhiana - Jagraon - Moga",
        last_heartbeat: new Date().toISOString(),
        lat: 30.915,
        lng: 75.87,
        speed_kmph: 52,
        bearing_deg: 85,
        passenger_load_pct: 68,
        load_category: "medium",
        current_stop: "Jagraon",
        next_stop: "Sidhwan Bet",
        eta_minutes: 12,
    },
    {
        bus_id: "BUS003",
        route_id: "R20",
        route_name: "Ludhiana - Khanna - Samrala",
        last_heartbeat: new Date().toISOString(),
        lat: 30.89,
        lng: 75.84,
        speed_kmph: 38,
        bearing_deg: 120,
        passenger_load_pct: 85,
        load_category: "high",
        current_stop: "Model Town",
        next_stop: "Samrala Chowk",
        eta_minutes: 5,
    },
];

export const MOCK_BUS_TRACKING = {
    BUS001: {
        bus_id: "BUS001",
        route_id: "R19",
        route_name: "Ludhiana - Jagraon - Moga",
        current_location: { lat: 30.901, lng: 75.8573, speed_kmph: 45 },
        passenger_load_pct: 35,
        load_category: "low",
        stop_timeline: [
            {
                name: "Ludhiana Bus Stand",
                lat: 30.9,
                lng: 75.85,
                sequence: 1,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "Civil Lines",
                lat: 30.905,
                lng: 75.855,
                sequence: 2,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "PAU",
                lat: 30.901,
                lng: 75.8573,
                sequence: 3,
                status: "current",
                eta_minutes: 0,
            },
            {
                name: "Doraha",
                lat: 30.92,
                lng: 75.88,
                sequence: 4,
                status: "upcoming",
                eta_minutes: 12,
            },
            {
                name: "Jagraon",
                lat: 30.95,
                lng: 75.9,
                sequence: 5,
                status: "upcoming",
                eta_minutes: 25,
            },
            {
                name: "Sidhwan Bet",
                lat: 30.98,
                lng: 75.92,
                sequence: 6,
                status: "upcoming",
                eta_minutes: 38,
            },
            {
                name: "Baghapurana",
                lat: 31.0,
                lng: 75.94,
                sequence: 7,
                status: "upcoming",
                eta_minutes: 52,
            },
            {
                name: "Moga",
                lat: 31.02,
                lng: 75.96,
                sequence: 8,
                status: "upcoming",
                eta_minutes: 68,
            },
        ],
    },
    BUS002: {
        bus_id: "BUS002",
        route_id: "R19",
        route_name: "Ludhiana - Jagraon - Moga",
        current_location: { lat: 30.915, lng: 75.87, speed_kmph: 52 },
        passenger_load_pct: 68,
        load_category: "medium",
        stop_timeline: [
            {
                name: "Ludhiana Bus Stand",
                lat: 30.9,
                lng: 75.85,
                sequence: 1,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "Civil Lines",
                lat: 30.905,
                lng: 75.855,
                sequence: 2,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "PAU",
                lat: 30.901,
                lng: 75.8573,
                sequence: 3,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "Doraha",
                lat: 30.92,
                lng: 75.88,
                sequence: 4,
                status: "current",
                eta_minutes: 0,
            },
            {
                name: "Jagraon",
                lat: 30.95,
                lng: 75.9,
                sequence: 5,
                status: "upcoming",
                eta_minutes: 15,
            },
            {
                name: "Sidhwan Bet",
                lat: 30.98,
                lng: 75.92,
                sequence: 6,
                status: "upcoming",
                eta_minutes: 28,
            },
            {
                name: "Baghapurana",
                lat: 31.0,
                lng: 75.94,
                sequence: 7,
                status: "upcoming",
                eta_minutes: 42,
            },
            {
                name: "Moga",
                lat: 31.02,
                lng: 75.96,
                sequence: 8,
                status: "upcoming",
                eta_minutes: 58,
            },
        ],
    },
    BUS003: {
        bus_id: "BUS003",
        route_id: "R20",
        route_name: "Ludhiana - Khanna - Samrala",
        current_location: { lat: 30.89, lng: 75.84, speed_kmph: 38 },
        passenger_load_pct: 85,
        load_category: "high",
        stop_timeline: [
            {
                name: "Ludhiana Bus Stand",
                lat: 30.9,
                lng: 75.85,
                sequence: 1,
                status: "passed",
                eta_minutes: null,
            },
            {
                name: "Model Town",
                lat: 30.89,
                lng: 75.84,
                sequence: 2,
                status: "current",
                eta_minutes: 0,
            },
            {
                name: "Samrala Chowk",
                lat: 30.88,
                lng: 75.83,
                sequence: 3,
                status: "upcoming",
                eta_minutes: 8,
            },
            {
                name: "Khanna",
                lat: 30.86,
                lng: 75.81,
                sequence: 4,
                status: "upcoming",
                eta_minutes: 22,
            },
            {
                name: "Machhiwara",
                lat: 30.84,
                lng: 75.79,
                sequence: 5,
                status: "upcoming",
                eta_minutes: 35,
            },
            {
                name: "Raikot",
                lat: 30.82,
                lng: 75.77,
                sequence: 6,
                status: "upcoming",
                eta_minutes: 48,
            },
            {
                name: "Samrala",
                lat: 30.8,
                lng: 75.75,
                sequence: 7,
                status: "upcoming",
                eta_minutes: 62,
            },
        ],
    },
};

export function getMockRoutes(query?: string) {
    if (!query) return MOCK_ROUTES;
    const lowerQuery = query.toLowerCase();
    return MOCK_ROUTES.filter(
        (route) =>
            route.route_id.toLowerCase().includes(lowerQuery) ||
            route.name.toLowerCase().includes(lowerQuery) ||
            route.stops.some((stop) => stop.toLowerCase().includes(lowerQuery))
    );
}

export function getMockBuses(routeId?: string) {
    if (!routeId) return MOCK_BUSES;
    return MOCK_BUSES.filter((bus) => bus.route_id === routeId);
}

export function getMockBusTracking(busId: string) {
    return MOCK_BUS_TRACKING[busId as keyof typeof MOCK_BUS_TRACKING] || null;
}

// Get all unique stops from all routes for auto-suggest
export function getAllStops(): string[] {
    const allStops = new Set<string>();
    MOCK_ROUTES.forEach((route) => {
        route.stops.forEach((stop) => allStops.add(stop));
    });
    return Array.from(allStops).sort();
}

// Search routes by source and destination
export function searchRoutesByStops(source: string, destination: string) {
    const lowerSource = source.toLowerCase();
    const lowerDest = destination.toLowerCase();

    return MOCK_ROUTES.filter((route) => {
        const sourceIndex = route.stops.findIndex((s) => s.toLowerCase().includes(lowerSource));
        const destIndex = route.stops.findIndex((s) => s.toLowerCase().includes(lowerDest));

        // Both source and destination must exist, and source must come before destination
        return sourceIndex !== -1 && destIndex !== -1 && sourceIndex < destIndex;
    })
}

// Search buses on routes by source and destination
export function searchBusesByStops(source: string, destination: string) {
    // First find matching routes
    const matchingRoutes = searchRoutesByStops(source, destination);
    const matchingRouteIds = matchingRoutes.map((route) => route.route_id);

    // Return buses that are on those routes
    return MOCK_BUSES.filter((bus) => matchingRouteIds.includes(bus.route_id));
}

