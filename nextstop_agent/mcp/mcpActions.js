/**
 * MCP Actions - Handler functions for each MCP action
 * With enhanced validation and conversational responses
 */

const busService = require('../services/busService');
const bookingService = require('../services/bookingService');
const qrService = require('../services/qrService');

/**
 * Search for buses
 * Intent: INFO
 */
const search_buses = async (entities) => {
  const { source, destination, date } = entities;
  
  if (!source || !destination) {
    return {
      success: false,
      can_proceed: false,
      error: 'Source and destination are required',
      missing_info: !source && !destination ? 'source, destination' : 
                   !source ? 'source' : 'destination',
      message: "I need both the source and destination cities to search for buses."
    };
  }
  
  const result = busService.searchBuses(source, destination, date);
  
  // Check if route exists
  if (!result.buses || result.buses.length === 0) {
    return {
      success: false,
      can_proceed: false,
      route_exists: false,
      search_params: { source, destination, date },
      message: `Sorry, we don't have any bus services from ${source.charAt(0).toUpperCase() + source.slice(1)} to ${destination.charAt(0).toUpperCase() + destination.slice(1)}. 🚫\n\nThis route might not be available. Please try a different route or check nearby cities.`,
      suggestion: "Try searching for routes between major cities like Delhi, Mumbai, Bangalore, Chennai, Pune, Hyderabad, Jaipur, etc."
    };
  }
  
  return {
    success: true,
    can_proceed: true,
    route_exists: true,
    message: `Found ${result.buses.length} bus(es) from ${source.charAt(0).toUpperCase() + source.slice(1)} to ${destination.charAt(0).toUpperCase() + destination.slice(1)}! 🚌`,
    ...result
  };
};

/**
 * Get ETA for a bus
 * Intent: ETA
 */
const get_eta = async (entities) => {
  const { bus_id } = entities;
  
  if (!bus_id) {
    return {
      success: false,
      can_proceed: false,
      error: 'Bus ID is required',
      missing_info: 'bus_id',
      message: "Please provide the bus number you want to track (e.g., BUS101)."
    };
  }
  
  const result = busService.getBusETA(bus_id);
  
  if (result.error) {
    return {
      success: false,
      can_proceed: false,
      ...result,
      message: `I couldn't find bus ${bus_id}. Please check the bus number and try again.`
    };
  }
  
  return {
    success: true,
    can_proceed: true,
    message: `🚌 Bus ${result.bus_id} (${result.bus_name}) is currently at ${result.current_location}. ETA: ${result.eta_formatted}. Status: ${result.status}`,
    ...result
  };
};

/**
 * Book a ticket
 * Intent: BOOKING
 * Enhanced with route validation and seat availability check
 */
const book_ticket = async (entities) => {
  const { bus_id, source, destination, date, passenger_count } = entities;
  
  // Step 1: Validate we have source and destination
  if (!source || !destination) {
    const missing = [];
    if (!source) missing.push('source (pickup city)');
    if (!destination) missing.push('destination');
    
    return {
      success: false,
      can_proceed: false,
      booking_stage: 'COLLECTING_INFO',
      missing_info: missing.join(', '),
      message: `To book a ticket, I need to know ${missing.join(' and ')}.`
    };
  }
  
  // Step 2: Check if route exists (search for buses)
  const searchResult = busService.searchBuses(source, destination, date);
  
  if (!searchResult.buses || searchResult.buses.length === 0) {
    return {
      success: false,
      can_proceed: false,
      booking_stage: 'ROUTE_NOT_FOUND',
      route_exists: false,
      search_params: { source, destination, date },
      message: `Sorry, we don't have any bus services from ${source.charAt(0).toUpperCase() + source.slice(1)} to ${destination.charAt(0).toUpperCase() + destination.slice(1)}. 🚫\n\nThis could be because:\n• The route doesn't exist\n• The cities are too far apart\n• No operators service this route\n\nPlease try a different route.`,
      available_routes: [
        'Delhi ↔ Mumbai', 'Bangalore ↔ Chennai', 'Pune ↔ Goa',
        'Hyderabad ↔ Bangalore', 'Jaipur ↔ Delhi'
      ]
    };
  }
  
  // Step 3: If we have a specific bus_id, use that, otherwise auto-select
  let selectedBus = null;
  
  if (bus_id) {
    selectedBus = searchResult.buses.find(b => b.id === bus_id.toUpperCase());
    if (!selectedBus) {
      return {
        success: false,
        can_proceed: false,
        booking_stage: 'BUS_SELECTION',
        message: `Bus ${bus_id} is not available on this route. Please select from available buses:`,
        available_buses: searchResult.buses,
        follow_up: "Which bus would you like to book? You can say 'Book BUS101' or select by name."
      };
    }
  } else {
    // Auto-select first available bus
    selectedBus = searchResult.buses[0];
  }
  
  // Step 4: Check seat availability
  const requestedSeats = passenger_count || 1;
  
  if (selectedBus.seats_available < requestedSeats) {
    return {
      success: false,
      can_proceed: false,
      booking_stage: 'INSUFFICIENT_SEATS',
      message: `Sorry, ${selectedBus.name} only has ${selectedBus.seats_available} seats available, but you need ${requestedSeats}. 😔`,
      selected_bus: selectedBus,
      available_buses: searchResult.buses.filter(b => b.seats_available >= requestedSeats),
      follow_up: searchResult.buses.filter(b => b.seats_available >= requestedSeats).length > 0 
        ? "Here are other buses with enough seats. Would you like to book one of these?"
        : "Unfortunately, no buses have enough seats for your group. Try reducing passengers or a different date."
    };
  }
  
  // Step 5: All validations passed - Create booking (but pending payment)
  const bookingResult = bookingService.createBooking(
    selectedBus.id,
    requestedSeats,
    date
  );
  
  if (bookingResult.error) {
    return {
      success: false,
      can_proceed: false,
      booking_stage: 'BOOKING_FAILED',
      error: bookingResult.error,
      message: `Booking failed: ${bookingResult.error}`
    };
  }
  
  // Success! Booking created, pending payment
  return {
    success: true,
    can_proceed: true,
    booking_stage: 'PENDING_PAYMENT',
    route_exists: true,
    auto_selected_bus: !bus_id,
    message: `🎉 Great news! Your booking is confirmed!\n\n📋 Booking Details:\n• Ticket ID: ${bookingResult.booking.ticket_id}\n• Bus: ${selectedBus.name} (${selectedBus.operator})\n• Route: ${source.charAt(0).toUpperCase() + source.slice(1)} → ${destination.charAt(0).toUpperCase() + destination.slice(1)}\n• Date: ${date || 'Not specified'}\n• Departure: ${selectedBus.departure}\n• Passengers: ${requestedSeats}\n• Total Fare: ₹${bookingResult.booking.total_fare}\n\n💳 Status: PENDING PAYMENT\n\nTo complete your booking, please make the payment and say "Payment done for ticket ${bookingResult.booking.ticket_id}" to get your QR code.`,
    booking: bookingResult.booking,
    selected_bus: selectedBus,
    available_buses: searchResult.buses,
    next_step: 'PAYMENT',
    payment_instruction: `Say "Payment done for ticket ${bookingResult.booking.ticket_id}" after completing payment.`
  };
};

/**
 * Cancel a ticket
 * Intent: CANCEL
 */
const cancel_ticket = async (entities) => {
  const { ticket_id } = entities;
  
  if (!ticket_id) {
    return {
      success: false,
      can_proceed: false,
      error: 'Ticket ID is required for cancellation',
      missing_info: 'ticket_id',
      message: "Please provide your ticket ID to cancel. It looks like 'TKT' followed by some characters (e.g., TKT3841F7F6)."
    };
  }
  
  const result = bookingService.cancelBooking(ticket_id);
  
  if (!result.success) {
    return {
      success: false,
      can_proceed: false,
      ...result,
      message: result.error || `Could not cancel ticket ${ticket_id}. Please check the ticket ID and try again.`
    };
  }
  
  return {
    success: true,
    can_proceed: true,
    ...result,
    message: `✅ Your ticket ${ticket_id} has been cancelled successfully!\n\n💰 Refund: ₹${result.refund_amount} (${result.refund_percentage})\n\nThe refund will be processed within 5-7 business days.`
  };
};

/**
 * Modify a booking
 * Intent: CHANGE
 */
const modify_booking = async (entities) => {
  const { ticket_id, date, passenger_count } = entities;
  
  if (!ticket_id) {
    return {
      success: false,
      can_proceed: false,
      error: 'Ticket ID is required to modify booking',
      missing_info: 'ticket_id',
      message: "Please provide your ticket ID to modify the booking."
    };
  }
  
  const updates = {};
  if (date) updates.travel_date = date;
  if (passenger_count) updates.passenger_count = passenger_count;
  
  if (Object.keys(updates).length === 0) {
    return {
      success: false,
      can_proceed: false,
      error: 'No changes specified',
      missing_info: 'date or passenger_count to update',
      message: "What would you like to change? You can modify the travel date or number of passengers.",
      follow_up_questions: [
        "What is the new travel date?",
        "How many passengers will be traveling?"
      ]
    };
  }
  
  const result = bookingService.modifyBooking(ticket_id, updates);
  
  if (result.error) {
    return {
      success: false,
      can_proceed: false,
      ...result,
      message: `Could not modify booking: ${result.error}`
    };
  }
  
  return {
    success: true,
    can_proceed: true,
    ...result,
    message: `✅ Your booking ${ticket_id} has been updated successfully!\n\nUpdated details:\n• Travel Date: ${result.booking.travel_date}\n• Passengers: ${result.booking.passenger_count}\n• Total Fare: ₹${result.booking.total_fare}`
  };
};

/**
 * Generate QR code after payment
 * Intent: PAYMENT
 */
const generate_qr = async (entities) => {
  const { ticket_id } = entities;
  
  if (!ticket_id) {
    return {
      success: false,
      can_proceed: false,
      error: 'Ticket ID is required to generate QR code',
      missing_info: 'ticket_id',
      message: "Please provide your ticket ID to confirm payment and generate QR code."
    };
  }
  
  // First, get the booking
  const bookingResult = bookingService.getBooking(ticket_id);
  if (bookingResult.error) {
    return {
      success: false,
      can_proceed: false,
      error: bookingResult.error,
      message: `I couldn't find a booking with ticket ID ${ticket_id}. Please check your ticket ID.`
    };
  }
  
  // Check if already cancelled
  if (bookingResult.booking.status === 'CANCELLED') {
    return {
      success: false,
      can_proceed: false,
      error: 'Booking is cancelled',
      message: `This booking (${ticket_id}) has been cancelled. Cannot process payment.`
    };
  }
  
  // Update booking status to confirmed
  bookingService.updateBookingStatus(ticket_id, 'CONFIRMED');
  
  // Generate QR code
  const qrResult = await qrService.generateQR(ticket_id, bookingResult.booking);
  
  if (qrResult.error) {
    return {
      success: false,
      can_proceed: false,
      ...qrResult,
      message: `Failed to generate QR code: ${qrResult.error}`
    };
  }
  
  return {
    success: true,
    can_proceed: true,
    booking: { ...bookingResult.booking, status: 'CONFIRMED' },
    ...qrResult,
    message: `🎫 Payment Confirmed! Your ticket is ready!\n\n📋 Ticket Details:\n• Ticket ID: ${ticket_id}\n• Bus: ${bookingResult.booking.bus_name}\n• Route: ${bookingResult.booking.source} → ${bookingResult.booking.destination}\n• Date: ${bookingResult.booking.travel_date}\n• Departure: ${bookingResult.booking.departure_time}\n• Passengers: ${bookingResult.booking.passenger_count}\n• Status: ✅ CONFIRMED\n\n📱 Your QR code has been generated! Show this at the bus station for boarding.`
  };
};

/**
 * Handle smalltalk
 * Intent: SMALLTALK
 */
const handle_smalltalk = async (entities, originalQuery) => {
  const lowerQuery = originalQuery?.toLowerCase() || '';
  
  let response = "Hello! 👋 I'm BusGPT, your intelligent bus travel assistant. I can help you with:\n\n• 🎫 Booking bus tickets\n• 🔍 Searching for buses\n• 📍 Tracking bus ETA\n• ❌ Cancelling bookings\n• ✏️ Modifying bookings\n\nHow can I assist you today?";
  
  if (lowerQuery.includes('thank')) {
    response = "You're welcome! 😊 Is there anything else I can help you with?";
  } else if (lowerQuery.includes('bye') || lowerQuery.includes('goodbye')) {
    response = "Goodbye! 👋 Have a safe and pleasant journey! Feel free to come back anytime you need help with bus travel.";
  } else if (lowerQuery.includes('help') || lowerQuery.includes('what can you do')) {
    response = "I'm BusGPT, your travel assistant! 🚌 Here's what I can do:\n\n• **Book a ticket**: 'Book a bus from Delhi to Mumbai tomorrow'\n• **Search buses**: 'Show buses from Bangalore to Chennai'\n• **Track ETA**: 'Where is bus 101?'\n• **Cancel ticket**: 'Cancel my ticket TKT123'\n• **Modify booking**: 'Change my ticket TKT123 to Monday'\n• **Get QR code**: 'Payment done for TKT123'\n\nJust tell me what you need!";
  } else if (lowerQuery.includes('how are you')) {
    response = "I'm doing great, thank you for asking! 😄 Ready to help you with your bus travel needs. Where would you like to go today?";
  }
  
  return {
    success: true,
    can_proceed: true,
    message: response
  };
};

/**
 * Handle unknown/other intents
 * Intent: OTHER
 */
const handle_other = async (entities, originalQuery) => {
  return {
    success: false,
    can_proceed: false,
    message: "I'm BusGPT, and I specialize in bus travel assistance. 🚌\n\nI can help you with:\n• Booking bus tickets\n• Searching for available buses\n• Tracking bus arrival times\n• Cancelling or modifying bookings\n\nCould you please rephrase your request in terms of bus travel?"
  };
};

module.exports = {
  search_buses,
  get_eta,
  book_ticket,
  cancel_ticket,
  modify_booking,
  generate_qr,
  handle_smalltalk,
  handle_other
};
