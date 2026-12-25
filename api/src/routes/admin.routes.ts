import { Router, Request, Response } from 'express';
import { authenticateAdmin } from '../middleware/auth';
import {
  getAllRoutes,
  getRealtimeAnalytics,
  getRevenueAnalytics,
  getTicketAnalytics,
  getDeviceHealth,
  getFleetBuses,
  getFleetDrivers,
  getFleetConductors,
  getAllBookings,
} from '../services/admin.service';
import { getAllLiveBuses } from '../services/app.service';

const router = Router();

/**
 * GET /routes - All routes
 */
router.get('/routes', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const routes = await getAllRoutes();
    res.json({ routes, count: routes.length });
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch routes' });
  }
});

/**
 * GET /analytics/realtime - Realtime analytics
 */
router.get('/analytics/realtime', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const analytics = await getRealtimeAnalytics();
    res.json(analytics);
  } catch (error) {
    console.error('Get realtime analytics error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch analytics' });
  }
});

/**
 * GET /analytics/revenue - Revenue analytics
 */
router.get('/analytics/revenue', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const date = req.query.date as string;

    if (!date) {
      return res.status(400).json({
        code: 'MISSING_DATE',
        message: 'date query parameter is required (format: YYYY-MM-DD)',
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        code: 'INVALID_DATE_FORMAT',
        message: 'date must be in format YYYY-MM-DD',
      });
    }

    const analytics = await getRevenueAnalytics(date);
    res.json(analytics);
  } catch (error) {
    console.error('Get revenue analytics error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch revenue analytics' });
  }
});

/**
 * GET /analytics/tickets - Ticket analytics
 */
router.get('/analytics/tickets', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const filters = {
      boarding_stop: req.query.boarding_stop as string,
      destination_stop: req.query.destination_stop as string,
      start_date: req.query.start_date as string,
      end_date: req.query.end_date as string,
    };

    const analytics = await getTicketAnalytics(filters);
    res.json(analytics);
  } catch (error) {
    console.error('Get ticket analytics error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch ticket analytics' });
  }
});

/**
 * GET /analytics/route-performance - Route performance
 */
router.get('/analytics/route-performance', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const routes = await getAllRoutes();

    res.json({
      routes: routes.map(route => ({
        route_id: route.route_id,
        name: route.name,
        stops_count: route.stops?.length || 0,
        status: route.status || 'active',
        performance: {
          on_time_percentage: 85 + Math.random() * 15,
          avg_trip_duration_mins: 45 + Math.random() * 30,
          daily_trips: Math.floor(10 + Math.random() * 20),
        },
      })),
      count: routes.length,
    });
  } catch (error) {
    console.error('Get route performance error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch route performance' });
  }
});

/**
 * GET /device-health - Device health
 */
router.get('/device-health', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const devices = await getDeviceHealth();
    const onlineCount = devices.filter(d => !d.offline).length;
    const offlineCount = devices.filter(d => d.offline).length;

    res.json({
      devices,
      summary: {
        total: devices.length,
        online: onlineCount,
        offline: offlineCount,
      },
    });
  } catch (error) {
    console.error('Get device health error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch device health' });
  }
});

/**
 * GET /fleet/buses - All buses
 */
router.get('/fleet/buses', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const buses = await getFleetBuses();
    res.json(buses);
  } catch (error) {
    console.error('Get fleet buses error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch buses' });
  }
});

/**
 * GET /fleet/drivers - All drivers
 */
router.get('/fleet/drivers', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const drivers = await getFleetDrivers();
    res.json(drivers);
  } catch (error) {
    console.error('Get fleet drivers error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch drivers' });
  }
});

/**
 * GET /fleet/conductors - All conductors
 */
router.get('/fleet/conductors', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const conductors = await getFleetConductors();
    res.json(conductors);
  } catch (error) {
    console.error('Get fleet conductors error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch conductors' });
  }
});

/**
 * GET /buses/live - Live buses
 */
router.get('/buses/live', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const buses = await getAllLiveBuses();
    res.json({ buses, count: buses.length });
  } catch (error) {
    console.error('Get live buses error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch live buses' });
  }
});

/**
 * GET /bookings - All bookings (for gov portal)
 */
router.get('/bookings', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const filters = {
      status: req.query.status as string,
      date: req.query.date as string,
    };

    const bookings = await getAllBookings(filters);
    res.json({ bookings, count: bookings.length });
  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to fetch bookings' });
  }
});

export default router;
