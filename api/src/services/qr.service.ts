import QRCode from 'qrcode';
import crypto from 'crypto';

const QR_SECRET = process.env.QR_SECRET || 'sih_qr_secret_2024';

// Booking data interface for QR generation
export interface BookingQRData {
  bookingId: string;
  routeId: string;
  journeyDate: string; // YYYY-MM-DD format
  boardingStop: string;
  destinationStop: string;
  passengerCount: number;
  fareAmount: number;
  paymentStatus: 'pending' | 'completed' | 'failed';
}

/**
 * Generate enhanced QR code with full booking details for conductor verification
 * Uses shortened keys to minimize QR size
 */
export async function generateBookingQR(data: BookingQRData): Promise<{ qrData: string; qrImage: string }> {
  const timestamp = Date.now();
  
  // Create compact QR payload with shortened keys
  const payload = {
    v: 1,                              // Version for future compatibility
    b: data.bookingId,                 // Booking ID
    r: data.routeId,                   // Route ID
    d: data.journeyDate,               // Journey Date
    f: data.boardingStop,              // From (boarding stop)
    t: data.destinationStop,           // To (destination stop)
    p: data.passengerCount,            // Passenger count
    a: data.fareAmount,                // Amount paid
    ps: data.paymentStatus === 'completed' ? 'paid' : 'pending',  // Payment status
    ts: timestamp,                     // Timestamp
  };

  // Sign the payload (excluding signature itself)
  const signature = createSignature(JSON.stringify(payload));
  
  const qrData = JSON.stringify({
    ...payload,
    sig: signature,  // Signature
  });

  // Generate QR code as base64 data URL
  const qrImage = await QRCode.toDataURL(qrData, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'M', // Medium error correction for better reliability
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });

  return { qrData, qrImage };
}

/**
 * Parsed QR data returned after verification
 */
export interface VerifiedQRData {
  valid: boolean;
  bookingId?: string;
  routeId?: string;
  journeyDate?: string;
  boardingStop?: string;
  destinationStop?: string;
  passengerCount?: number;
  fareAmount?: number;
  paymentStatus?: string;
  error?: string;
}

/**
 * Verify QR code data from conductor scan
 * Returns all ticket details for display
 */
export function verifyBookingQR(qrData: string): VerifiedQRData {
  try {
    const parsed = JSON.parse(qrData);

    // Check version (support v1 and legacy format)
    const isV1 = parsed.v === 1;
    
    // Handle legacy format (just bookingId, timestamp, signature)
    if (!isV1 && parsed.bookingId) {
      return verifyLegacyQR(parsed);
    }

    // Validate required fields for v1
    if (!parsed.b || !parsed.ts || !parsed.sig) {
      return { valid: false, error: 'Invalid QR format' };
    }

    // Recreate payload without signature for verification
    const payload = {
      v: parsed.v,
      b: parsed.b,
      r: parsed.r,
      d: parsed.d,
      f: parsed.f,
      t: parsed.t,
      p: parsed.p,
      a: parsed.a,
      ps: parsed.ps,
      ts: parsed.ts,
    };

    // Verify signature
    const expectedSignature = createSignature(JSON.stringify(payload));
    
    if (parsed.sig !== expectedSignature) {
      return { valid: false, error: 'Invalid signature - QR may be tampered' };
    }

    // Check if QR is too old (24 hours)
    const age = Date.now() - parsed.ts;
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    if (age > maxAge) {
      return { valid: false, error: 'QR code expired (>24 hours old)' };
    }

    // Return all verified data
    return {
      valid: true,
      bookingId: parsed.b,
      routeId: parsed.r,
      journeyDate: parsed.d,
      boardingStop: parsed.f,
      destinationStop: parsed.t,
      passengerCount: parsed.p,
      fareAmount: parsed.a,
      paymentStatus: parsed.ps,
    };
  } catch (error) {
    return { valid: false, error: 'Failed to parse QR data' };
  }
}

/**
 * Verify legacy QR format for backward compatibility
 */
function verifyLegacyQR(parsed: any): VerifiedQRData {
  if (!parsed.bookingId || !parsed.timestamp || !parsed.signature) {
    return { valid: false, error: 'Invalid legacy QR format' };
  }

  const payload = {
    bookingId: parsed.bookingId,
    timestamp: parsed.timestamp,
    type: parsed.type || 'BOOKING',
  };

  const expectedSignature = createSignature(JSON.stringify(payload));
  
  if (parsed.signature !== expectedSignature) {
    return { valid: false, error: 'Invalid signature' };
  }

  const age = Date.now() - parsed.timestamp;
  const maxAge = 24 * 60 * 60 * 1000;
  
  if (age > maxAge) {
    return { valid: false, error: 'QR code expired' };
  }

  return { valid: true, bookingId: parsed.bookingId };
}

/**
 * Create HMAC signature for data
 */
function createSignature(data: string): string {
  return crypto
    .createHmac('sha256', QR_SECRET)
    .update(data)
    .digest('hex')
    .substring(0, 16); // Use first 16 chars for shorter QR
}

/**
 * Check if journey date is today (for conductor verification)
 */
export function isJourneyToday(journeyDate: string): boolean {
  const today = new Date().toISOString().split('T')[0];
  return journeyDate === today;
}
