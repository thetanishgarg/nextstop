import Razorpay from 'razorpay';
import crypto from 'crypto';
import { UserBooking } from '../models';

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_TEST_KEY || '',
  key_secret: process.env.RAZORPAY_TEST_SECRET || '',
});

/**
 * Create a Razorpay order for booking payment
 */
export async function createPaymentOrder(bookingId: string, amount: number) {
  // Verify booking exists and is pending payment
  const booking = await UserBooking.findOne({ bookingId });
  
  if (!booking) {
    throw new Error('Booking not found');
  }
  
  if (booking.paymentStatus === 'completed') {
    throw new Error('Payment already completed for this booking');
  }
  
  // Amount should be in paise (multiply by 100)
  const amountInPaise = Math.round(amount * 100);
  
  const options = {
    amount: amountInPaise,
    currency: 'INR',
    receipt: bookingId,
    notes: {
      booking_id: bookingId,
      user_id: booking.userId,
    },
  };
  
  try {
    const order = await razorpay.orders.create(options);
    
    // Update booking with order ID
    booking.paymentOrderId = order.id;
    await booking.save();
    
    return {
      order_id: order.id,
      amount: amountInPaise,
      currency: 'INR',
      booking_id: bookingId,
      key_id: process.env.RAZORPAY_TEST_KEY,
    };
  } catch (error: any) {
    console.error('Razorpay order creation failed:', error);
    throw new Error('Failed to create payment order: ' + error.message);
  }
}

/**
 * Verify payment signature from Razorpay
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_TEST_SECRET || '')
    .update(body)
    .digest('hex');
  
  return expectedSignature === signature;
}

/**
 * Complete payment and update booking status
 */
export async function completePayment(
  bookingId: string,
  paymentId: string,
  orderId: string,
  signature: string
) {
  // Find booking
  const booking = await UserBooking.findOne({ bookingId });
  
  if (!booking) {
    throw new Error('Booking not found');
  }
  
  if (booking.paymentStatus === 'completed') {
    return {
      success: true,
      message: 'Payment already completed',
      booking_id: bookingId,
    };
  }
  
  // Verify signature (skip for test mode simulated payments)
  const isTestPayment = paymentId.startsWith('pay_test_') || signature === 'test_signature';
  
  if (!isTestPayment) {
    const isValid = verifyPaymentSignature(orderId, paymentId, signature);
    if (!isValid) {
      throw new Error('Payment verification failed: Invalid signature');
    }
  } else {
    console.log('[Payment] Test mode - skipping signature verification');
  }
  
  // Update booking with payment details
  booking.paymentStatus = 'completed';
  booking.paymentId = paymentId;
  booking.paymentOrderId = orderId;
  booking.paymentMode = 'razorpay';
  booking.updatedAt = new Date();
  
  // Regenerate QR code with updated payment status
  const { generateBookingQR } = require('./qr.service');
  const { qrData, qrImage } = await generateBookingQR({
    bookingId,
    routeId: booking.routeId,
    journeyDate: booking.journeyDate.toISOString().split('T')[0],
    boardingStop: booking.boardingStop,
    destinationStop: booking.destinationStop,
    passengerCount: booking.passengerCount,
    fareAmount: booking.fareAmount,
    paymentStatus: 'completed', // Now paid!
  });
  booking.qrData = qrData;
  booking.qrCode = qrImage;
  
  await booking.save();
  
  return {
    success: true,
    message: 'Payment completed successfully',
    booking_id: bookingId,
    payment_id: paymentId,
    qr_code: booking.qrCode,
  };
}

/**
 * Handle payment failure
 */
export async function handlePaymentFailure(
  bookingId: string,
  reason: string
) {
  const booking = await UserBooking.findOne({ bookingId });
  
  if (!booking) {
    throw new Error('Booking not found');
  }
  
  // Update booking status
  booking.paymentStatus = 'failed';
  booking.updatedAt = new Date();
  
  await booking.save();
  
  return {
    success: false,
    message: 'Payment failed: ' + reason,
    booking_id: bookingId,
  };
}
