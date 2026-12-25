/**
 * API Client for New Gov API Backend
 * Connects to the MongoDB-based backend at new-gov-api
 */

import { Platform } from 'react-native';

// API Configuration
// Use LAN IP for physical devices, localhost for simulators
const LAN_IP = '10.7.15.209'; // Your computer's LAN IP
export const API_BASE_URL = Platform.select({
  ios: `http://${LAN_IP}:3001`, // iOS physical device
  android: `http://${LAN_IP}:3001`, // Android physical device
  default: 'http://localhost:3001', // Web or simulator
}) as string;

// Set to false to use real API, true to use mock data
export const USE_MOCK_DATA = false;

// Auth token storage
let authToken: string | null = null;

export function setAuthToken(token: string) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function clearAuthToken() {
  authToken = null;
}

// Helper for API requests
async function apiRequest(
  endpoint: string, 
  options: RequestInit = {}
): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add auth token if available
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `API Error: ${response.status}`);
    }

    return data;
  } catch (error: any) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

// ============ Auth ============

export async function login(mobile: string) {
  const data = await apiRequest('/app/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ mobile }),
  });
  
  if (data.token) {
    setAuthToken(data.token);
  }
  
  return data;
}

// ============ Routes ============

export async function searchRoutes(query: string) {
  return apiRequest(`/app/v1/routes/search?query=${encodeURIComponent(query)}`);
}

export async function searchRoutesByStops(source: string, destination: string) {
  return apiRequest(
    `/app/v1/routes/search-by-stops?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`
  );
}

export async function getAllStops() {
  return apiRequest('/app/v1/stops');
}

// Search for live buses between source and destination stops
export async function searchBusesByStops(source: string, destination: string) {
  // First find routes that connect these stops
  const routesResponse = await searchRoutesByStops(source, destination);
  const routes = routesResponse.routes || [];
  
  if (routes.length === 0) {
    return { buses: [] };
  }
  
  // Get live buses for each matching route
  const allBuses: any[] = [];
  for (const route of routes) {
    try {
      const busesResponse = await apiRequest(`/app/v1/routes/${encodeURIComponent(route.route_id)}/live-buses`);
      if (busesResponse.buses) {
        allBuses.push(...busesResponse.buses.map((bus: any) => ({
          ...bus,
          route_name: route.name,
        })));
      }
    } catch (err) {
      // Continue if one route fails
      console.warn(`Failed to get buses for route ${route.route_id}:`, err);
    }
  }
  
  return { buses: allBuses };
}

// ============ Buses ============

export async function getLiveBuses() {
  return apiRequest('/app/v1/buses/live');
}

export async function getRouteLiveBuses(routeId: string) {
  return apiRequest(`/app/v1/routes/${encodeURIComponent(routeId)}/live-buses`);
}

export async function getBusTracking(busId: string) {
  return apiRequest(`/app/v1/bus/${encodeURIComponent(busId)}/track`);
}

// ============ Bookings ============

export async function createBooking(bookingData: {
  route_id: string;
  boarding_stop: string;
  destination_stop: string;
  journey_date: string;
  passenger_count?: number;
  passenger_type?: string;
}) {
  return apiRequest('/app/v1/booking', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
}

export async function getBooking(bookingId: string) {
  return apiRequest(`/app/v1/booking/${encodeURIComponent(bookingId)}`);
}

export async function getUserBookings() {
  return apiRequest('/app/v1/bookings');
}

export async function cancelBooking(bookingId: string) {
  return apiRequest(`/app/v1/booking/${encodeURIComponent(bookingId)}`, {
    method: 'DELETE',
  });
}

// ============ Payments ============

export async function createPaymentOrder(bookingId: string, amount: number) {
  return apiRequest('/app/v1/payment/create-order', {
    method: 'POST',
    body: JSON.stringify({ booking_id: bookingId, amount }),
  });
}

export async function verifyPayment(
  bookingId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
  razorpaySignature: string
) {
  return apiRequest('/app/v1/payment/verify', {
    method: 'POST',
    body: JSON.stringify({
      booking_id: bookingId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_order_id: razorpayOrderId,
      razorpay_signature: razorpaySignature,
    }),
  });
}

export async function handlePaymentFailure(bookingId: string, reason?: string) {
  return apiRequest('/app/v1/payment/failure', {
    method: 'POST',
    body: JSON.stringify({ booking_id: bookingId, reason }),
  });
}

// Get Razorpay key for frontend (from env or hardcoded test key)
export function getRazorpayKey(): string {
  // This should match the key in your backend .env
  return 'rzp_test_YOUR_KEY_HERE'; // Will be replaced by actual key
}
