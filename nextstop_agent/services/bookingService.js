/**
 * Booking Service - Handle ticket bookings
 */

const { v4: uuidv4 } = require('uuid');
const { getBusById } = require('./busService');

// In-memory booking storage
const bookings = new Map();

/**
 * Create a new booking
 */
const createBooking = (busId, passengerCount = 1, date, userId = 'guest') => {
  if (!busId) {
    return { error: 'Bus ID is required', booking: null };
  }
  
  const bus = getBusById(busId);
  if (!bus) {
    return { error: `Bus ${busId} not found`, booking: null };
  }
  
  if (bus.seats_available < passengerCount) {
    return { 
      error: `Only ${bus.seats_available} seats available`, 
      booking: null 
    };
  }
  
  const ticketId = `TKT${uuidv4().substring(0, 8).toUpperCase()}`;
  const totalFare = bus.fare * passengerCount;
  
  const booking = {
    ticket_id: ticketId,
    bus_id: bus.id,
    bus_name: bus.name,
    operator: bus.operator,
    source: bus.source,
    destination: bus.destination,
    travel_date: date || 'Not specified',
    departure_time: bus.departure,
    arrival_time: bus.arrival,
    passenger_count: passengerCount,
    fare_per_person: bus.fare,
    total_fare: totalFare,
    status: 'PENDING_PAYMENT',
    booked_at: new Date().toISOString(),
    user_id: userId
  };
  
  bookings.set(ticketId, booking);
  
  return { error: null, booking };
};

/**
 * Get booking by ticket ID
 */
const getBooking = (ticketId) => {
  if (!ticketId) {
    return { error: 'Ticket ID is required', booking: null };
  }
  
  const ticketIdUpper = ticketId.toUpperCase();
  const booking = bookings.get(ticketIdUpper);
  
  if (!booking) {
    return { error: `Booking ${ticketId} not found`, booking: null };
  }
  
  return { error: null, booking };
};

/**
 * Cancel a booking
 */
const cancelBooking = (ticketId) => {
  if (!ticketId) {
    return { error: 'Ticket ID is required', success: false };
  }
  
  const ticketIdUpper = ticketId.toUpperCase();
  const booking = bookings.get(ticketIdUpper);
  
  if (!booking) {
    return { error: `Booking ${ticketId} not found`, success: false };
  }
  
  if (booking.status === 'CANCELLED') {
    return { error: 'Booking is already cancelled', success: false };
  }
  
  // Calculate refund based on cancellation time
  const refundPercentage = calculateRefundPercentage(booking);
  const refundAmount = Math.round(booking.total_fare * refundPercentage);
  
  booking.status = 'CANCELLED';
  booking.cancelled_at = new Date().toISOString();
  booking.refund_amount = refundAmount;
  booking.refund_percentage = refundPercentage * 100;
  
  bookings.set(ticketIdUpper, booking);
  
  return { 
    error: null, 
    success: true,
    ticket_id: ticketIdUpper,
    refund_amount: refundAmount,
    refund_percentage: `${refundPercentage * 100}%`,
    message: `Booking cancelled. Refund of ₹${refundAmount} will be processed.`
  };
};

/**
 * Update booking status (e.g., after payment)
 */
const updateBookingStatus = (ticketId, status) => {
  const ticketIdUpper = ticketId.toUpperCase();
  const booking = bookings.get(ticketIdUpper);
  
  if (!booking) {
    return { error: `Booking ${ticketId} not found`, success: false };
  }
  
  booking.status = status;
  if (status === 'CONFIRMED') {
    booking.confirmed_at = new Date().toISOString();
  }
  
  bookings.set(ticketIdUpper, booking);
  
  return { error: null, success: true, booking };
};

/**
 * Modify booking details
 */
const modifyBooking = (ticketId, updates) => {
  const ticketIdUpper = ticketId.toUpperCase();
  const booking = bookings.get(ticketIdUpper);
  
  if (!booking) {
    return { error: `Booking ${ticketId} not found`, booking: null };
  }
  
  if (booking.status === 'CANCELLED') {
    return { error: 'Cannot modify a cancelled booking', booking: null };
  }
  
  // Apply allowed updates
  const allowedUpdates = ['travel_date', 'passenger_count'];
  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      booking[key] = updates[key];
    }
  }
  
  // Recalculate fare if passenger count changed
  if (updates.passenger_count) {
    booking.total_fare = booking.fare_per_person * updates.passenger_count;
  }
  
  booking.modified_at = new Date().toISOString();
  bookings.set(ticketIdUpper, booking);
  
  return { error: null, booking };
};

/**
 * Calculate refund percentage based on cancellation timing
 */
const calculateRefundPercentage = (booking) => {
  // Simple logic: full refund for demo purposes
  // In production, this would check time until departure
  return 0.85; // 85% refund
};

/**
 * Get all bookings for a user
 */
const getUserBookings = (userId) => {
  const userBookings = [];
  for (const [, booking] of bookings) {
    if (booking.user_id === userId) {
      userBookings.push(booking);
    }
  }
  return userBookings;
};

module.exports = {
  createBooking,
  getBooking,
  cancelBooking,
  updateBookingStatus,
  modifyBooking,
  getUserBookings
};
