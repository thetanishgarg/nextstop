import {
  AppColors,
  BorderRadius,
  Shadows,
  Spacing,
  Typography,
} from "@/constants/theme";
import { useTickets } from "@/contexts/tickets-context";
import { MOCK_ROUTES } from "@/lib/mock-data";
import { USE_MOCK_DATA, createBooking, createPaymentOrder, verifyPayment, handlePaymentFailure } from "@/lib/api-client";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Linking,
} from "react-native";
import * as WebBrowser from 'expo-web-browser';

export default function BookTicketScreen() {
  const { busId, routeId, routeName, source: paramSource, destination: paramDestination, date: paramDate, numSeats: paramNumSeats } = useLocalSearchParams<{
    busId: string;
    routeId: string;
    routeName: string;
    source?: string;
    destination?: string;
    date?: string;
    numSeats?: string;
  }>();

  useEffect(() => {
      if (paramSource) setSource(paramSource);
      if (paramDestination) setDestination(paramDestination);
      if (paramDate) {
          // Convert YYYY-MM-DD to DD/MM/YYYY
          try {
              const [year, month, day] = paramDate.split('-');
              setTravelDate(`${day}/${month}/${year}`);
          } catch (e) {
              setTravelDate(paramDate);
          }
      }
      if (paramNumSeats) setNumSeats(paramNumSeats);
  }, [paramSource, paramDestination, paramDate, paramNumSeats]);
  const router = useRouter();
  const { addTicket } = useTickets();

  // Get stops for this route
  const route = MOCK_ROUTES.find((r) => r.route_id === routeId);
  const stops = route?.stops || [];
  const farePerKm = route?.fare_per_km || 2.5;

  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [numSeats, setNumSeats] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate price based on stops
  const calculatePrice = () => {
    if (!source || !destination) return null;
    
    const sourceIndex = stops.findIndex((s) => s.toLowerCase() === source.toLowerCase());
    const destIndex = stops.findIndex((s) => s.toLowerCase() === destination.toLowerCase());
    
    if (sourceIndex === -1 || destIndex === -1) return null;
    if (sourceIndex >= destIndex) return null; // Invalid: source must be before destination
    
    // Calculate distance (mock: ~15km per stop)
    const numStops = Math.abs(destIndex - sourceIndex);
    const estimatedDistance = numStops * 15; // 15km average between stops
    const pricePerSeat = Math.round(estimatedDistance * farePerKm);
    const totalSeats = parseInt(numSeats) || 1;
    
    return {
      distance: estimatedDistance,
      pricePerSeat,
      totalPrice: pricePerSeat * totalSeats,
      numStops,
    };
  };

  const priceInfo = calculatePrice();

  const handleBookNow = async () => {
    // Validation
    if (!source.trim()) {
      Alert.alert("Missing Field", "Please enter a source location");
      return;
    }
    if (!destination.trim()) {
      Alert.alert("Missing Field", "Please enter a destination");
      return;
    }
    if (!travelDate.trim()) {
      Alert.alert("Missing Field", "Please enter a travel date");
      return;
    }
    if (!numSeats || parseInt(numSeats) < 1) {
      Alert.alert("Invalid Input", "Please enter at least 1 seat");
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert date from DD/MM/YYYY to YYYY-MM-DD for API
      const dateParts = travelDate.split("/");
      const journeyDateISO = dateParts.length === 3
        ? `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`
        : new Date().toISOString().split("T")[0];

      let bookingResult: any = null;
      const totalAmount = priceInfo?.totalPrice || 0;

      if (!USE_MOCK_DATA) {
        // Step 1: Create booking with pending payment status
        try {
          bookingResult = await createBooking({
            route_id: routeId || "R19",
            boarding_stop: source,
            destination_stop: destination,
            journey_date: journeyDateISO,
            passenger_count: parseInt(numSeats) || 1,
          });
          
          console.log('[Booking] Created booking:', bookingResult.booking_id);

          // Step 2: Create Razorpay payment order
          const paymentOrder = await createPaymentOrder(
            bookingResult.booking_id,
            bookingResult.fare_amount || totalAmount
          );
          
          console.log('[Payment] Created order:', paymentOrder.order_id);
          
          // Step 3: Open Razorpay payment (using test mode simulation)
          // In production, you would use react-native-razorpay SDK
          // For Expo, we'll simulate payment success for testing
          Alert.alert(
            "Razorpay Payment",
            `Amount: ₹${paymentOrder.amount / 100}\nOrder ID: ${paymentOrder.order_id}\n\nThis is TEST MODE. In production, Razorpay checkout will open.`,
            [
              {
                text: "Simulate Payment Success",
                onPress: async () => {
                  try {
                    // Simulate payment verification (in real app, this comes from Razorpay callback)
                    // For testing, we'll mark as paid directly
                    const verifyResult = await verifyPayment(
                      bookingResult.booking_id,
                      `pay_test_${Date.now()}`, // Simulated payment ID
                      paymentOrder.order_id,
                      'test_signature' // In real flow, Razorpay provides this
                    );
                    
                    console.log('[Payment] Verified:', verifyResult);
                    
                    // Save ticket locally
                    const ticket = addTicket({
                      busId: busId || "BUS001",
                      routeId: routeId || "R19",
                      routeName: routeName || "Unknown Route",
                      source: source,
                      destination: destination,
                      travelDate: travelDate,
                      numSeats: parseInt(numSeats) || 1,
                      totalPrice: bookingResult.fare_amount || totalAmount,
                      qrCode: verifyResult.qr_code || bookingResult.qr_code,
                      bookingId: bookingResult.booking_id,
                    });
                    
                    setIsSubmitting(false);
                    Alert.alert(
                      "Payment Successful! 🎉",
                      `Your ticket has been booked and paid!\n\nTicket ID: ${bookingResult.booking_id}\nAmount: ₹${totalAmount}`,
                      [
                        {
                          text: "View Ticket",
                          onPress: () => router.replace("/(tabs)/tickets"),
                        },
                      ]
                    );
                  } catch (verifyError: any) {
                    console.error('[Payment] Verification failed:', verifyError);
                    setIsSubmitting(false);
                    Alert.alert("Payment Verification Failed", verifyError.message);
                  }
                },
              },
              {
                text: "Cancel Payment",
                style: "cancel",
                onPress: async () => {
                  try {
                    await handlePaymentFailure(bookingResult.booking_id, "User cancelled");
                  } catch (e) {
                    console.error('[Payment] Failed to handle cancellation:', e);
                  }
                  setIsSubmitting(false);
                  Alert.alert("Payment Cancelled", "Your booking was not completed.");
                },
              },
            ]
          );
          return; // Exit here, payment flow continues in Alert callbacks
          
        } catch (apiError: any) {
          console.error("API booking/payment error:", apiError);
          if (apiError.message?.includes("12:01") || apiError.message?.includes("opens at")) {
            throw apiError;
          }
          // Fallback to mock booking for demo
        }
      }

      // Mock/Fallback booking flow (for demo mode)
      const ticket = addTicket({
        busId: busId || "BUS001",
        routeId: routeId || "R19",
        routeName: routeName || "Unknown Route",
        source: source,
        destination: destination,
        travelDate: travelDate,
        numSeats: parseInt(numSeats) || 1,
        totalPrice: bookingResult?.fare_amount || totalAmount,
        qrCode: bookingResult?.qr_code,
        bookingId: bookingResult?.booking_id,
      });

      setIsSubmitting(false);
      const ticketId = bookingResult?.booking_id || ticket.ticketId;
      const price = priceInfo ? `₹${priceInfo.totalPrice}` : "N/A";
      
      Alert.alert(
        "Booking Confirmed! 🎉",
        `Your ticket has been booked!\n\nTicket ID: ${ticketId}\nBus: ${busId}\nRoute: ${routeName}\nFrom: ${source}\nTo: ${destination}\nDate: ${travelDate}\nSeats: ${numSeats}\nTotal: ${price}`,
        [
          {
            text: "View Ticket",
            onPress: () => router.replace("/(tabs)/tickets"),
          },
        ]
      );
    } catch (error: any) {
      setIsSubmitting(false);
      Alert.alert(
        "Booking Failed",
        error?.message || "Could not complete booking. Please try again."
      );
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.mainContainer}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
        {/* Route Info */}
        <View style={styles.routeInfoCard}>
          <View style={styles.busIdBadge}>
            <Text style={styles.busIdText}>{busId}</Text>
          </View>
          <Text style={styles.routeName}>{routeName}</Text>
          <Text style={styles.routeId}>Route: {routeId}</Text>
        </View>

        {/* Booking Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Book Your Ticket</Text>

          {/* Source */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Source</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter boarding point"
              placeholderTextColor={AppColors.textTertiary}
              value={source}
              onChangeText={setSource}
            />
            {stops.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.suggestionsContainer}
              >
                {stops.slice(0, 4).map((stop, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.suggestionChip}
                    onPress={() => setSource(stop)}
                  >
                    <Text style={styles.suggestionText}>{stop}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Destination */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Destination</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter drop-off point"
              placeholderTextColor={AppColors.textTertiary}
              value={destination}
              onChangeText={setDestination}
            />
            {stops.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.suggestionsContainer}
              >
                {stops.slice(-4).map((stop, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.suggestionChip}
                    onPress={() => setDestination(stop)}
                  >
                    <Text style={styles.suggestionText}>{stop}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Travel Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Travel Date</Text>
            <TextInput
              style={styles.input}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={AppColors.textTertiary}
              value={travelDate}
              onChangeText={setTravelDate}
              keyboardType={Platform.OS === "ios" ? "numbers-and-punctuation" : "default"}
            />
            {/* Quick date options */}
            <View style={styles.dateChipsContainer}>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const today = new Date();
                  setTravelDate(
                    `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1)
                      .toString()
                      .padStart(2, "0")}/${today.getFullYear()}`
                  );
                }}
              >
                <Text style={styles.dateChipText}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dateChip}
                onPress={() => {
                  const tomorrow = new Date();
                  tomorrow.setDate(tomorrow.getDate() + 1);
                  setTravelDate(
                    `${tomorrow.getDate().toString().padStart(2, "0")}/${(tomorrow.getMonth() + 1)
                      .toString()
                      .padStart(2, "0")}/${tomorrow.getFullYear()}`
                  );
                }}
              >
                <Text style={styles.dateChipText}>Tomorrow</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Number of Seats */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Number of Seats</Text>
            <View style={styles.seatsContainer}>
              <TouchableOpacity
                style={styles.seatButton}
                onPress={() => {
                  const current = parseInt(numSeats) || 1;
                  if (current > 1) setNumSeats((current - 1).toString());
                }}
              >
                <Text style={styles.seatButtonText}>−</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.seatInput}
                value={numSeats}
                onChangeText={(text) => {
                  const num = text.replace(/[^0-9]/g, "");
                  setNumSeats(num);
                }}
                keyboardType="number-pad"
                textAlign="center"
              />
              <TouchableOpacity
                style={styles.seatButton}
                onPress={() => {
                  const current = parseInt(numSeats) || 0;
                  if (current < 10) setNumSeats((current + 1).toString());
                }}
              >
                <Text style={styles.seatButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Price Card */}
          {priceInfo && (
            <View style={styles.priceCard}>
              <Text style={styles.priceTitle}>Fare Summary</Text>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Distance ({priceInfo.numStops} stops)</Text>
                <Text style={styles.priceValue}>~{priceInfo.distance} km</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Fare per seat</Text>
                <Text style={styles.priceValue}>₹{priceInfo.pricePerSeat}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Number of seats</Text>
                <Text style={styles.priceValue}>× {numSeats}</Text>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceRow}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalValue}>₹{priceInfo.totalPrice}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Info Note */}
        <Text style={styles.infoNote}>
          {USE_MOCK_DATA
            ? "* This is a demo booking. No actual reservation will be made."
            : "* Your booking will be saved. Ticket valid from 12:01 AM on travel date."}
        </Text>
      </ScrollView>

      {/* Sticky Book Now Button */}
      <View style={styles.stickyFooter}>
        <TouchableOpacity
          style={[styles.bookButton, isSubmitting && styles.bookButtonDisabled]}
          onPress={handleBookNow}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={styles.bookButtonText}>
            {isSubmitting ? "Booking..." : priceInfo ? `Book Now - ₹${priceInfo.totalPrice}` : "Book Now"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
    </>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  routeInfoCard: {
    backgroundColor: AppColors.primaryLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  busIdBadge: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  busIdText: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  routeName: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textInverse,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  routeId: {
    fontSize: Typography.sm,
    color: AppColors.textInverse,
    opacity: 0.9,
  },
  formCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  formTitle: {
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.lg,
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: AppColors.textPrimary,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  suggestionsContainer: {
    marginTop: Spacing.sm,
  },
  suggestionChip: {
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  suggestionText: {
    fontSize: Typography.xs,
    color: AppColors.textSecondary,
  },
  dateChipsContainer: {
    flexDirection: "row",
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  dateChip: {
    backgroundColor: AppColors.primaryLight,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  dateChipText: {
    fontSize: Typography.xs,
    fontWeight: "600",
    color: AppColors.textInverse,
  },
  seatsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  seatButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: AppColors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...Shadows.sm,
  },
  seatButtonText: {
    fontSize: Typography.xxl,
    fontWeight: "600",
    color: AppColors.textInverse,
  },
  seatInput: {
    flex: 1,
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.textPrimary,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  bookButton: {
    backgroundColor: AppColors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    marginTop: Spacing.md,
    ...Shadows.md,
  },
  bookButtonDisabled: {
    opacity: 0.6,
  },
  bookButtonText: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  priceCard: {
    backgroundColor: AppColors.accentLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  priceTitle: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.md,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  priceLabel: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
  },
  priceValue: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textPrimary,
  },
  priceDivider: {
    height: 1,
    backgroundColor: AppColors.border,
    marginVertical: Spacing.sm,
  },
  totalLabel: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textPrimary,
  },
  totalValue: {
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.accent,
  },
  stickyFooter: {
    // backgroundColor: AppColors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.lg,
    // borderTopWidth: 1,
    // borderTopColor: AppColors.border,
    ...Shadows.lg,
  },
  infoNote: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textAlign: "center",
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxxl,
  },
});
