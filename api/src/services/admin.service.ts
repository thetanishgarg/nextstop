import { Route, Ticket, Trip, Heartbeat, Device, BusCapacity, UserBooking } from '../models';
import { calculatePassengerLoad, getLoadCategory } from './passenger-load.service';

/**
 * Get all routes with stops
 */
export async function getAllRoutes() {
  const routes = await Route.find({ status: 'active' }).lean();

  return routes.map(route => ({
    route_id: route.routeId,
    name: route.name,
    fare_per_km: route.farePerKm,
    status: route.status,
    stops: route.stops.map(stop => ({
      name: stop.name,
      lat: stop.lat,
      lng: stop.lng,
      sequence: stop.sequence,
    })),
  }));
}

/**
 * Get realtime analytics
 */
export async function getRealtimeAnalytics() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const heartbeats = await Heartbeat.aggregate([
    { $match: { timestamp: { $gte: fiveMinutesAgo } } },
    { $sort: { timestamp: -1 } },
    { $group: { _id: '$busId', lastHb: { $first: '$$ROOT' } } },
  ]);

  const activeBusCount = heartbeats.length;

  // Average speed
  const speeds = heartbeats
    .map(h => h.lastHb.speedKmph)
    .filter((s): s is number => s !== null && s !== undefined);
  const avgSpeed = speeds.length > 0
    ? speeds.reduce((sum, s) => sum + s, 0) / speeds.length
    : 0;

  // Crowding breakdown
  const crowding = { low: 0, medium: 0, high: 0 };

  for (const h of heartbeats) {
    const loadPct = await calculatePassengerLoad(h._id, h.lastHb.tripId);
    const category = getLoadCategory(loadPct);
    crowding[category]++;
  }

  return {
    active_buses: activeBusCount,
    avg_speed_kmph: Math.round(avgSpeed * 10) / 10,
    crowding_breakdown: crowding,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Get revenue analytics for a date
 */
export async function getRevenueAnalytics(date: string) {
  const startDate = new Date(`${date}T00:00:00Z`);
  const endDate = new Date(`${date}T23:59:59Z`);

  const tickets = await Ticket.find({
    issuedAt: { $gte: startDate, $lte: endDate },
  }).lean();

  const routeMap = new Map<string, { tickets: number; revenue: number; trips: Set<string> }>();

  for (const ticket of tickets) {
    if (!routeMap.has(ticket.routeId)) {
      routeMap.set(ticket.routeId, { tickets: 0, revenue: 0, trips: new Set() });
    }
    const data = routeMap.get(ticket.routeId)!;
    data.tickets++;
    data.revenue += ticket.fareAmount;
    data.trips.add(ticket.tripId);
  }

  const routes = Array.from(routeMap.entries()).map(([routeId, data]) => ({
    route_id: routeId,
    total_tickets: data.tickets,
    total_revenue: Math.round(data.revenue * 100) / 100,
    total_trips: data.trips.size,
  }));

  const totalTickets = tickets.length;
  const totalRevenue = tickets.reduce((sum, t) => sum + t.fareAmount, 0);

  return {
    date,
    total_tickets: totalTickets,
    total_revenue: Math.round(totalRevenue * 100) / 100,
    routes,
  };
}

/**
 * Get ticket analytics
 */
export async function getTicketAnalytics(filters: {
  boarding_stop?: string;
  destination_stop?: string;
  start_date?: string;
  end_date?: string;
}) {
  const query: any = {};

  if (filters.boarding_stop) {
    query.boardingStop = { $regex: filters.boarding_stop, $options: 'i' };
  }
  if (filters.destination_stop) {
    query.destinationStop = { $regex: filters.destination_stop, $options: 'i' };
  }
  if (filters.start_date || filters.end_date) {
    query.issuedAt = {};
    if (filters.start_date) query.issuedAt.$gte = new Date(`${filters.start_date}T00:00:00Z`);
    if (filters.end_date) query.issuedAt.$lte = new Date(`${filters.end_date}T23:59:59Z`);
  }

  const tickets = await Ticket.find(query).sort({ issuedAt: -1 }).lean();

  const totalTickets = tickets.length;
  const totalRevenue = tickets.reduce((sum, t) => sum + t.fareAmount, 0);
  const uniqueTrips = new Set(tickets.map(t => t.tripId));
  const uniqueBuses = new Set(tickets.map(t => t.busId));

  // Group by bus
  const busMap = new Map<string, any>();
  for (const ticket of tickets) {
    if (!busMap.has(ticket.busId)) {
      busMap.set(ticket.busId, {
        bus_id: ticket.busId,
        route_id: ticket.routeId,
        trips: new Set(),
        ticketCount: 0,
        revenue: 0,
      });
    }
    const busData = busMap.get(ticket.busId)!;
    busData.trips.add(ticket.tripId);
    busData.ticketCount++;
    busData.revenue += ticket.fareAmount;
  }

  const buses = Array.from(busMap.values()).map(bus => ({
    bus_id: bus.bus_id,
    route_id: bus.route_id,
    total_trips: bus.trips.size,
    total_tickets: bus.ticketCount,
    total_revenue: Math.round(bus.revenue * 100) / 100,
    avg_fare: bus.ticketCount > 0 ? Math.round((bus.revenue / bus.ticketCount) * 100) / 100 : 0,
  }));

  return {
    search_criteria: filters,
    combined_totals: {
      total_buses: uniqueBuses.size,
      total_trips: uniqueTrips.size,
      total_tickets: totalTickets,
      total_revenue: Math.round(totalRevenue * 100) / 100,
      avg_fare: totalTickets > 0 ? Math.round((totalRevenue / totalTickets) * 100) / 100 : 0,
    },
    buses,
  };
}

/**
 * Get device health
 */
export async function getDeviceHealth() {
  const devices = await Device.find().lean();
  const threshold = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes

  return devices.map(device => ({
    device_id: device.deviceId,
    bus_id: device.busId,
    status: device.status,
    last_seen: device.lastSeen?.toISOString() || null,
    offline: !device.lastSeen || device.lastSeen < threshold,
  }));
}

/**
 * Get fleet buses
 */
export async function getFleetBuses() {
  const devices = await Device.find({ busId: { $ne: null } }).lean();
  const capacities = await BusCapacity.find().lean();
  const capacityMap = new Map(capacities.map(bc => [bc.busId, bc.capacity]));

  const busMap = new Map<string, any>();

  for (const device of devices) {
    if (device.busId && !busMap.has(device.busId)) {
      busMap.set(device.busId, {
        bus_id: device.busId,
        status: device.status,
        last_seen: device.lastSeen,
        capacity: capacityMap.get(device.busId) || 50,
        type: 'Standard Non-AC',
      });
    }
  }

  return Array.from(busMap.values());
}

/**
 * Get fleet drivers
 */
export async function getFleetDrivers() {
  const trips = await Trip.find({ driverId: { $ne: null } })
    .sort({ createdAt: -1 })
    .lean();

  const driverMap = new Map<string, any>();

  for (const trip of trips) {
    if (trip.driverId && !driverMap.has(trip.driverId)) {
      driverMap.set(trip.driverId, {
        driver_id: trip.driverId,
        name: `Driver ${trip.driverId}`,
        status: trip.status === 'active' ? 'On Duty' : 'Off Duty',
        current_bus: trip.status === 'active' ? trip.busId : null,
        license_no: `DL-${trip.driverId.toUpperCase()}`,
        phone: '+91 98765 43210',
      });
    }
  }

  return Array.from(driverMap.values());
}

/**
 * Get fleet conductors
 */
export async function getFleetConductors() {
  const trips = await Trip.find({ conductorId: { $ne: null } })
    .sort({ createdAt: -1 })
    .lean();

  const conductorMap = new Map<string, any>();

  for (const trip of trips) {
    if (trip.conductorId && !conductorMap.has(trip.conductorId)) {
      conductorMap.set(trip.conductorId, {
        conductor_id: trip.conductorId,
        name: `Conductor ${trip.conductorId}`,
        status: trip.status === 'active' ? 'On Duty' : 'Off Duty',
        current_bus: trip.status === 'active' ? trip.busId : null,
        license_no: `CL-${trip.conductorId.toUpperCase()}`,
        phone: '+91 98765 43210',
      });
    }
  }

  return Array.from(conductorMap.values());
}

/**
 * Get all bookings for admin
 */
export async function getAllBookings(filters?: { status?: string; date?: string }) {
  const query: any = {};
  
  if (filters?.status) {
    query.status = filters.status;
  }
  if (filters?.date) {
    const startDate = new Date(`${filters.date}T00:00:00Z`);
    const endDate = new Date(`${filters.date}T23:59:59Z`);
    query.journeyDate = { $gte: startDate, $lte: endDate };
  }

  const bookings = await UserBooking.find(query)
    .sort({ createdAt: -1 })
    .lean();

  return bookings.map(b => ({
    booking_id: b.bookingId,
    user_id: b.userId,
    route_id: b.routeId,
    boarding_stop: b.boardingStop,
    destination_stop: b.destinationStop,
    journey_date: b.journeyDate,
    passenger_count: b.passengerCount,
    fare_amount: b.fareAmount,
    status: b.status,
    payment_status: b.paymentStatus,
    created_at: b.createdAt,
  }));
}
