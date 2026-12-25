/**
 * Bus Service - Mock bus data and operations
 */

// Mock bus database
const buses = [
  {
    id: 'BUS101',
    name: 'Volvo Multi-Axle AC Sleeper',
    operator: 'RedBus Express',
    type: 'AC_SLEEPER',
    source: 'delhi',
    destination: 'mumbai',
    departure: '18:00',
    arrival: '08:00',
    duration: '14h 00m',
    fare: 1800,
    seats_available: 24,
    amenities: ['WiFi', 'Charging Point', 'Water Bottle', 'Blanket']
  },
  {
    id: 'BUS102',
    name: 'Scania AC Semi-Sleeper',
    operator: 'Orange Tours',
    type: 'AC_SEMI_SLEEPER',
    source: 'delhi',
    destination: 'mumbai',
    departure: '20:00',
    arrival: '10:30',
    duration: '14h 30m',
    fare: 1500,
    seats_available: 35,
    amenities: ['Charging Point', 'Water Bottle']
  },
  {
    id: 'BUS103',
    name: 'Non-AC Seater',
    operator: 'Economy Travels',
    type: 'NON_AC_SEATER',
    source: 'delhi',
    destination: 'mumbai',
    departure: '17:00',
    arrival: '09:00',
    duration: '16h 00m',
    fare: 800,
    seats_available: 45,
    amenities: ['Water Bottle']
  },
  {
    id: 'BUS201',
    name: 'Volvo AC Sleeper',
    operator: 'Sharma Travels',
    type: 'AC_SLEEPER',
    source: 'bangalore',
    destination: 'chennai',
    departure: '22:00',
    arrival: '05:30',
    duration: '7h 30m',
    fare: 900,
    seats_available: 28,
    amenities: ['WiFi', 'Charging Point', 'Blanket']
  },
  {
    id: 'BUS202',
    name: 'AC Semi-Sleeper',
    operator: 'VRL Travels',
    type: 'AC_SEMI_SLEEPER',
    source: 'bangalore',
    destination: 'chennai',
    departure: '23:00',
    arrival: '06:00',
    duration: '7h 00m',
    fare: 700,
    seats_available: 40,
    amenities: ['Charging Point']
  },
  {
    id: 'BUS301',
    name: 'Luxury AC Sleeper',
    operator: 'Neeta Travels',
    type: 'AC_SLEEPER',
    source: 'pune',
    destination: 'goa',
    departure: '21:00',
    arrival: '07:00',
    duration: '10h 00m',
    fare: 1200,
    seats_available: 20,
    amenities: ['WiFi', 'Charging Point', 'Water Bottle', 'Snacks']
  },
  {
    id: 'BUS302',
    name: 'AC Seater',
    operator: 'Paulo Travels',
    type: 'AC_SEATER',
    source: 'pune',
    destination: 'goa',
    departure: '19:00',
    arrival: '05:00',
    duration: '10h 00m',
    fare: 800,
    seats_available: 32,
    amenities: ['Charging Point', 'Water Bottle']
  },
  {
    id: 'BUS401',
    name: 'Mercedes Multi-Axle',
    operator: 'SRS Travels',
    type: 'AC_SLEEPER',
    source: 'hyderabad',
    destination: 'bangalore',
    departure: '20:30',
    arrival: '06:30',
    duration: '10h 00m',
    fare: 1100,
    seats_available: 26,
    amenities: ['WiFi', 'Charging Point', 'Blanket', 'Movie']
  },
  {
    id: 'BUS501',
    name: 'Volvo AC Sleeper',
    operator: 'Parveen Travels',
    type: 'AC_SLEEPER',
    source: 'jaipur',
    destination: 'delhi',
    departure: '22:30',
    arrival: '05:00',
    duration: '6h 30m',
    fare: 750,
    seats_available: 30,
    amenities: ['Charging Point', 'Water Bottle']
  },
  {
    id: 'BUS502',
    name: 'Non-AC Sleeper',
    operator: 'Rajasthan Roadways',
    type: 'NON_AC_SLEEPER',
    source: 'jaipur',
    destination: 'delhi',
    departure: '21:00',
    arrival: '04:30',
    duration: '7h 30m',
    fare: 450,
    seats_available: 48,
    amenities: ['Water Bottle']
  }
];

// Mock real-time bus tracking data
const busTracking = {
  'BUS101': { current_location: 'Mathura', eta_minutes: 45, status: 'ON_TIME' },
  'BUS102': { current_location: 'Agra', eta_minutes: 90, status: 'DELAYED' },
  'BUS103': { current_location: 'Gwalior', eta_minutes: 120, status: 'ON_TIME' },
  'BUS201': { current_location: 'Vellore', eta_minutes: 60, status: 'ON_TIME' },
  'BUS202': { current_location: 'Krishnagiri', eta_minutes: 75, status: 'ON_TIME' },
  'BUS301': { current_location: 'Kolhapur', eta_minutes: 180, status: 'ON_TIME' },
  'BUS302': { current_location: 'Satara', eta_minutes: 240, status: 'DELAYED' },
  'BUS401': { current_location: 'Kurnool', eta_minutes: 150, status: 'ON_TIME' },
  'BUS501': { current_location: 'Neemrana', eta_minutes: 50, status: 'ON_TIME' },
  'BUS502': { current_location: 'Behror', eta_minutes: 80, status: 'ON_TIME' }
};

/**
 * Search for buses based on source, destination, and date
 */
const searchBuses = (source, destination, date) => {
  if (!source || !destination) {
    return { error: 'Source and destination are required', buses: [] };
  }
  
  const sourceLower = source.toLowerCase();
  const destLower = destination.toLowerCase();
  
  const matchingBuses = buses.filter(bus => 
    bus.source === sourceLower && bus.destination === destLower
  );
  
  if (matchingBuses.length === 0) {
    return { 
      error: null, 
      message: `No buses found from ${source} to ${destination}`,
      buses: [] 
    };
  }
  
  return {
    error: null,
    search_params: { source, destination, date },
    buses: matchingBuses.map(bus => ({
      ...bus,
      travel_date: date || 'Any'
    }))
  };
};

/**
 * Get ETA for a specific bus
 */
const getBusETA = (busId) => {
  if (!busId) {
    return { error: 'Bus ID is required' };
  }
  
  const busIdUpper = busId.toUpperCase();
  const tracking = busTracking[busIdUpper];
  
  if (!tracking) {
    return { 
      error: `Bus ${busId} not found or not currently tracked`,
      bus_id: busIdUpper
    };
  }
  
  const bus = buses.find(b => b.id === busIdUpper);
  
  return {
    error: null,
    bus_id: busIdUpper,
    bus_name: bus?.name || 'Unknown',
    current_location: tracking.current_location,
    eta_minutes: tracking.eta_minutes,
    eta_formatted: formatETA(tracking.eta_minutes),
    status: tracking.status
  };
};

/**
 * Get bus details by ID
 */
const getBusById = (busId) => {
  const busIdUpper = busId.toUpperCase();
  return buses.find(b => b.id === busIdUpper) || null;
};

/**
 * Format ETA minutes to readable string
 */
const formatETA = (minutes) => {
  if (minutes < 60) {
    return `${minutes} minutes`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
};

module.exports = {
  searchBuses,
  getBusETA,
  getBusById,
  buses
};
