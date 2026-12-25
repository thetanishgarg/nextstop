/**
 * Entity Extractor for BusGPT
 * Extracts: source, destination, date, time, bus_id, ticket_id, passenger_count
 */

// Common Indian cities for bus travel
const cities = [
  'delhi', 'mumbai', 'bangalore', 'bengaluru', 'chennai', 'hyderabad',
  'kolkata', 'pune', 'jaipur', 'ahmedabad', 'surat', 'lucknow',
  'kanpur', 'nagpur', 'indore', 'thane', 'bhopal', 'visakhapatnam',
  'patna', 'vadodara', 'ghaziabad', 'ludhiana', 'agra', 'nashik',
  'faridabad', 'meerut', 'rajkot', 'varanasi', 'srinagar', 'aurangabad',
  'dhanbad', 'amritsar', 'allahabad', 'ranchi', 'gwalior', 'jabalpur',
  'coimbatore', 'vijayawada', 'jodhpur', 'madurai', 'raipur', 'kota',
  'chandigarh', 'guwahati', 'solapur', 'hubli', 'mysore', 'tiruchirappalli',
  'bareilly', 'aligarh', 'tiruppur', 'moradabad', 'jalandhar', 'bhubaneswar',
  'salem', 'warangal', 'guntur', 'bhiwandi', 'saharanpur', 'gorakhpur',
  'bikaner', 'amravati', 'noida', 'goa', 'shimla', 'manali', 'udaipur',
  'jaisalmer', 'rishikesh', 'haridwar', 'dehradun', 'nainital', 'mussoorie'
];

// Prepositions that indicate source/destination
const sourcePrepositions = ['from', 'leaving', 'departing', 'starting'];
const destPrepositions = ['to', 'towards', 'going', 'reaching', 'destination'];

/**
 * Extract source and destination cities
 */
const extractLocations = (text) => {
  const lowerText = text.toLowerCase();
  
  let source = null;
  let destination = null;
  
  // 1. Check known cities first (highest confidence)
  // Look for "from X to Y" pattern with known cities
  const fromToMatch = lowerText.match(/from\s+(\w+)\s+to\s+(\w+)/);
  if (fromToMatch) {
    const potentialSource = fromToMatch[1];
    const potentialDest = fromToMatch[2];
    
    if (cities.includes(potentialSource)) source = potentialSource;
    if (cities.includes(potentialDest)) destination = potentialDest;
  }
  
  // If known cities not found in from/to pattern, check individual prepositions
  if (!source) {
    const fromMatch = lowerText.match(/from\s+(\w+)/);
    if (fromMatch && cities.includes(fromMatch[1])) source = fromMatch[1];
  }
  
  if (!destination) {
    const toMatch = lowerText.match(/to\s+(\w+)/);
    if (toMatch && cities.includes(toMatch[1])) destination = toMatch[1];
  }
  
  // 2. If still not found, use the preposition matches even if not in known cities list
  // This allows catching "London", "Punjab", etc.
  if (!source) {
    const fromMatch = lowerText.match(/from\s+(\w+)/);
    if (fromMatch) source = fromMatch[1];
  }
  
  if (!destination) {
    const toMatch = lowerText.match(/to\s+(\w+)/);
    if (toMatch) destination = toMatch[1];
  }
  
  // 3. Fallback: Search for standalone known cities if structural parsing failed
  if (!source || !destination) {
    const foundCities = [];
    for (const city of cities) {
      if (lowerText.includes(city) && city !== source && city !== destination) {
        foundCities.push(city);
      }
    }
    
    // If we have 2 cities and neither is assigned, assign in order
    if (foundCities.length >= 2 && !source && !destination) {
      source = foundCities[0];
      destination = foundCities[1];
    } 
    // If we have 1 city and one slot open
    else if (foundCities.length === 1) {
      if (!source && !destination) destination = foundCities[0]; // Default to dest
      else if (!source) source = foundCities[0];
      else if (!destination) destination = foundCities[0];
    }
  }
  
  return { source, destination };
};

/**
 * Extract date from text
 */
const extractDate = (text) => {
  const lowerText = text.toLowerCase();
  const today = new Date();
  
  // Check for relative dates
  if (lowerText.includes('today')) {
    return formatDate(today);
  }
  if (lowerText.includes('tomorrow')) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return formatDate(tomorrow);
  }
  if (lowerText.includes('day after tomorrow')) {
    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 2);
    return formatDate(dayAfter);
  }
  
  // Check for specific date formats
  // DD/MM/YYYY or DD-MM-YYYY
  const dateMatch = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (dateMatch) {
    const day = parseInt(dateMatch[1]);
    const month = parseInt(dateMatch[2]) - 1;
    const year = dateMatch[3].length === 2 ? 2000 + parseInt(dateMatch[3]) : parseInt(dateMatch[3]);
    return formatDate(new Date(year, month, day));
  }
  
  // Check for "on <day>"
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < days.length; i++) {
    if (lowerText.includes(days[i])) {
      const targetDay = i;
      const currentDay = today.getDay();
      let daysToAdd = targetDay - currentDay;
      if (daysToAdd <= 0) daysToAdd += 7;
      
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + daysToAdd);
      return formatDate(targetDate);
    }
  }
  
  // Check for month names
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 
                  'july', 'august', 'september', 'october', 'november', 'december'];
  const monthMatch = lowerText.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)/i);
  if (monthMatch) {
    const day = parseInt(monthMatch[1]);
    const month = months.indexOf(monthMatch[2].toLowerCase());
    const year = today.getFullYear();
    return formatDate(new Date(year, month, day));
  }
  
  return null;
};

/**
 * Format date as YYYY-MM-DD
 */
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Extract time from text
 */
const extractTime = (text) => {
  const lowerText = text.toLowerCase();
  
  // Check for specific times
  // HH:MM format
  const timeMatch = text.match(/(\d{1,2}):(\d{2})(?:\s*(am|pm))?/i);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1]);
    const minutes = timeMatch[2];
    const ampm = timeMatch[3]?.toLowerCase();
    
    if (ampm === 'pm' && hours < 12) hours += 12;
    if (ampm === 'am' && hours === 12) hours = 0;
    
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }
  
  // Check for "X am/pm" format
  const simpleTimeMatch = text.match(/(\d{1,2})\s*(am|pm)/i);
  if (simpleTimeMatch) {
    let hours = parseInt(simpleTimeMatch[1]);
    const ampm = simpleTimeMatch[2].toLowerCase();
    
    if (ampm === 'pm' && hours < 12) hours += 12;
    if (ampm === 'am' && hours === 12) hours = 0;
    
    return `${String(hours).padStart(2, '0')}:00`;
  }
  
  // Relative times
  if (lowerText.includes('morning')) return '08:00';
  if (lowerText.includes('afternoon')) return '14:00';
  if (lowerText.includes('evening')) return '18:00';
  if (lowerText.includes('night')) return '21:00';
  
  return null;
};

/**
 * Extract bus ID
 */
const extractBusId = (text) => {
  // Look for patterns like "bus 101", "bus#123", "bus-456"
  const busIdMatch = text.match(/bus[\s#\-]?(\d+)/i);
  if (busIdMatch) {
    return `BUS${busIdMatch[1]}`;
  }
  
  // Look for standalone ID patterns
  const idMatch = text.match(/\b(BUS\d+)\b/i);
  if (idMatch) {
    return idMatch[1].toUpperCase();
  }
  
  return null;
};

/**
 * Extract ticket ID
 */
const extractTicketId = (text) => {
  // Look for TKT prefix first (highest priority)
  const tktMatch = text.match(/\b(TKT[A-Z0-9]+)\b/i);
  if (tktMatch) {
    return tktMatch[1].toUpperCase();
  }
  
  // Look for patterns like "ticket 123", "ticket#456"
  const ticketMatch = text.match(/ticket[\s#\-]?([a-z0-9]+)/i);
  if (ticketMatch) {
    const ticketValue = ticketMatch[1].toUpperCase();
    // Don't add TKT prefix if it already starts with TKT
    return ticketValue.startsWith('TKT') ? ticketValue : `TKT${ticketValue}`;
  }
  
  // Look for booking ID patterns
  const bookingMatch = text.match(/booking[\s#\-]?([a-z0-9]+)/i);
  if (bookingMatch) {
    const bookingValue = bookingMatch[1].toUpperCase();
    return bookingValue.startsWith('TKT') ? bookingValue : `TKT${bookingValue}`;
  }
  
  return null;
};

/**
 * Extract passenger count
 */
const extractPassengerCount = (text) => {
  const lowerText = text.toLowerCase();
  
  // Look for patterns like "2 tickets", "3 passengers", "for 4 people"
  const countMatch = text.match(/(\d+)\s*(ticket|passenger|seat|person|people)/i);
  if (countMatch) {
    return parseInt(countMatch[1]);
  }
  
  // Look for "for X" pattern
  const forMatch = text.match(/for\s+(\d+)/i);
  if (forMatch) {
    return parseInt(forMatch[1]);
  }
  
  // Word numbers
  const wordNumbers = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
    'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10
  };
  
  for (const [word, num] of Object.entries(wordNumbers)) {
    if (lowerText.includes(`${word} ticket`) || 
        lowerText.includes(`${word} passenger`) ||
        lowerText.includes(`${word} seat`)) {
      return num;
    }
  }
  
  return null;
};

/**
 * Extract all entities from text
 * @param {string} text - User input text
 * @returns {object} - Extracted entities
 */
const extractEntities = (text) => {
  const locations = extractLocations(text);
  
  return {
    source: locations.source,
    destination: locations.destination,
    date: extractDate(text),
    time: extractTime(text),
    bus_id: extractBusId(text),
    ticket_id: extractTicketId(text),
    passenger_count: extractPassengerCount(text)
  };
};

module.exports = {
  extractEntities,
  extractLocations,
  extractDate,
  extractTime,
  extractBusId,
  extractTicketId,
  extractPassengerCount
};
