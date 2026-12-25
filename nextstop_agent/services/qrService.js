/**
 * QR Code Service - Generate QR codes for tickets
 */

const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

// Ensure QR codes directory exists
const qrDir = path.join(__dirname, '..', 'qrcodes');
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

/**
 * Generate QR code for a ticket
 */
const generateQR = async (ticketId, bookingDetails) => {
  if (!ticketId) {
    return { error: 'Ticket ID is required', qr_code: null };
  }
  
  try {
    // Data to encode in QR
    const qrData = JSON.stringify({
      ticket_id: ticketId,
      bus_id: bookingDetails?.bus_id,
      source: bookingDetails?.source,
      destination: bookingDetails?.destination,
      travel_date: bookingDetails?.travel_date,
      passenger_count: bookingDetails?.passenger_count,
      generated_at: new Date().toISOString()
    });
    
    // Generate QR code as data URL
    const qrDataUrl = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    // Also save as file
    const qrFilePath = path.join(qrDir, `${ticketId}.png`);
    await QRCode.toFile(qrFilePath, qrData, {
      errorCorrectionLevel: 'M',
      type: 'png',
      width: 300,
      margin: 2
    });
    
    return {
      error: null,
      ticket_id: ticketId,
      qr_code: qrDataUrl,
      qr_file: qrFilePath,
      message: 'QR code generated successfully'
    };
  } catch (err) {
    return {
      error: `Failed to generate QR code: ${err.message}`,
      qr_code: null
    };
  }
};

/**
 * Generate QR code as string (for terminal display)
 */
const generateQRString = async (ticketId, bookingDetails) => {
  if (!ticketId) {
    return { error: 'Ticket ID is required', qr_string: null };
  }
  
  try {
    const qrData = JSON.stringify({
      ticket_id: ticketId,
      bus_id: bookingDetails?.bus_id,
      travel_date: bookingDetails?.travel_date
    });
    
    const qrString = await QRCode.toString(qrData, {
      type: 'terminal',
      small: true
    });
    
    return {
      error: null,
      ticket_id: ticketId,
      qr_string: qrString
    };
  } catch (err) {
    return {
      error: `Failed to generate QR code: ${err.message}`,
      qr_string: null
    };
  }
};

module.exports = {
  generateQR,
  generateQRString
};
