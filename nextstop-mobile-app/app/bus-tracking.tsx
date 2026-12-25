import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { getMockBusTracking } from "@/lib/mock-data";
import { USE_MOCK_DATA, getBusTracking } from "@/lib/api-client";
import {
  AppColors,
  Spacing,
  BorderRadius,
  Typography,
  Shadows,
} from "@/constants/theme";

export default function BusTrackingScreen() {
  const { busId } = useLocalSearchParams<{ busId: string }>();
  const router = useRouter();
  const { t } = useTranslation();
  const [trackingData, setTrackingData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTrackingData = async (isRefresh = false) => {
    if (!busId) return;

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      if (USE_MOCK_DATA) {
        // Demo mode - use mock data
        const mockData = getMockBusTracking(busId);
        if (!mockData) {
          Alert.alert("Error", "Bus tracking data not available");
          return;
        }
        setTrackingData(mockData);
      } else {
        // Real API mode
        const response = await getBusTracking(busId);
        setTrackingData(response);
      }
    } catch (error: any) {
      console.error("Bus tracking error:", error);
      // Fallback to mock data
      const mockData = getMockBusTracking(busId);
      if (mockData) {
        setTrackingData(mockData);
      } else {
        Alert.alert("Error", "Failed to load tracking data");
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadTrackingData();
    // Auto-refresh every 5 seconds for smoother updates
    const interval = setInterval(() => loadTrackingData(true), 5000);
    return () => clearInterval(interval);
  }, [busId]);

  const getLoadColor = (category: string) => {
    switch (category) {
      case "low":
        return AppColors.loadLow;
      case "medium":
        return AppColors.loadMedium;
      case "high":
        return AppColors.loadHigh;
      default:
        return AppColors.textTertiary;
    }
  };

  const getStopStatusColor = (status: string) => {
    switch (status) {
      case "passed":
        return AppColors.accent;
      case "current":
        return AppColors.primary;
      case "upcoming":
        return AppColors.textTertiary;
      default:
        return AppColors.textTertiary;
    }
  };

  if (isLoading) {
    return (
      <>
        <StatusBar
          barStyle="light-content"
          backgroundColor={AppColors.primary}
        />
        <View style={styles.container}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={AppColors.primary} />
            <Text style={styles.loadingText}>Loading tracking data...</Text>
          </View>
        </View>
      </>
    );
  }

  if (!trackingData) {
    return (
      <>
        <StatusBar
          barStyle="light-content"
          backgroundColor={AppColors.primary}
        />
        <View style={styles.container}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>No tracking data available</Text>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.mainContainer}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadTrackingData(true)}
              tintColor={AppColors.primary}
            />
          }
        >
          {/* Bus Info Header */}
          <View style={styles.busInfoHeader}>
            <View style={styles.busInfoRow}>
              <View style={styles.busIdBadge}>
                <Text style={styles.busIdText}>{trackingData.bus_id}</Text>
              </View>
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>
            <Text style={styles.busInfoText}>{trackingData.route_name}</Text>
            <Text style={styles.updateText}>Updates every 5 seconds</Text>
          </View>

          {/* Info Cards */}
          <View style={styles.infoCardsContainer}>
            <View style={styles.infoCard}>
              <Text style={styles.infoCardLabel}>Passenger Load</Text>
              <View
                style={[
                  styles.loadBadge,
                  {
                    backgroundColor: getLoadColor(trackingData.load_category),
                  },
                ]}
              >
                <Text style={styles.loadText}>
                  {Math.round(trackingData.passenger_load_pct)}%
                </Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoCardLabel}>Speed</Text>
              <Text style={styles.infoCardValue}>
                {Math.round(trackingData.current_location.speed_kmph || 0)}
              </Text>
              <Text style={styles.infoCardUnit}>km/h</Text>
            </View>
          </View>

          {/* Current Status */}
          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Current Status</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusIndicator}>
                <Text style={styles.statusDot}>●</Text>
              </View>
              <Text style={styles.statusText}>
                {trackingData.current_location.speed_kmph > 0
                  ? "Bus is moving"
                  : "Bus is stopped"}
              </Text>
            </View>
          </View>

          {/* Timeline */}
          <View style={styles.timelineSection}>
            <Text style={styles.sectionTitle}>Stop Timeline</Text>

            {trackingData.stop_timeline.map((stop: any, index: number) => (
              <View key={index} style={styles.stopItem}>
                <View style={styles.stopIndicator}>
                  <View
                    style={[
                      styles.stopDot,
                      {
                        backgroundColor: getStopStatusColor(stop.status),
                      },
                    ]}
                  />
                  {index < trackingData.stop_timeline.length - 1 && (
                    <View
                      style={[
                        styles.stopLine,
                        {
                          backgroundColor:
                            stop.status === "passed"
                              ? AppColors.borderLight
                              : AppColors.border,
                        },
                      ]}
                    />
                  )}
                </View>

                <View style={styles.stopContent}>
                  <Text
                    style={[
                      styles.stopName,
                      stop.status === "current" && styles.stopNameCurrent,
                    ]}
                  >
                    {stop.name}
                  </Text>

                  {stop.status === "current" && (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current Stop</Text>
                    </View>
                  )}

                  {stop.status === "upcoming" && stop.eta_minutes !== null && (
                    <View style={styles.etaBadge}>
                      <Text style={styles.etaBadgeText}>
                        {stop.eta_minutes} min
                      </Text>
                    </View>
                  )}

                  {stop.status === "passed" && (
                    <Text style={styles.stopPassed}>✓ Passed</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Sticky Book Ticket Button */}
        <View style={styles.stickyFooter}>
          <TouchableOpacity
            style={styles.bookTicketButton}
            onPress={() => {
              router.push(
                `/book-ticket?busId=${trackingData.bus_id}&routeId=${trackingData.route_id}&routeName=${encodeURIComponent(trackingData.route_name)}`
              );
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.bookTicketText}>{t('home.bus_card.book_ticket')}</Text>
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
  scrollContent: {
    paddingBottom: Spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: Typography.base,
    color: AppColors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xxxl,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  errorText: {
    fontSize: Typography.base,
    color: AppColors.textSecondary,
    textAlign: "center",
  },
  busInfoHeader: {
    backgroundColor: AppColors.primaryLight,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
  },
  busInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  busIdBadge: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  busIdText: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.accent,
  },
  liveText: {
    fontSize: Typography.xs,
    fontWeight: "700",
    color: AppColors.textInverse,
    letterSpacing: 1,
  },
  busInfoText: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textInverse,
    marginBottom: Spacing.xs,
  },
  updateText: {
    fontSize: Typography.xs,
    color: AppColors.textInverse,
    opacity: 0.8,
  },
  infoCardsContainer: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  infoCard: {
    flex: 1,
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: "center",
    ...Shadows.md,
  },
  infoCardLabel: {
    fontSize: Typography.xs,
    color: AppColors.textSecondary,
    marginBottom: Spacing.sm,
  },
  infoCardValue: {
    fontSize: Typography.xxl,
    fontWeight: "700",
    color: AppColors.textPrimary,
  },
  infoCardUnit: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    marginTop: Spacing.xs,
  },
  loadBadge: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  loadText: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  statusCard: {
    backgroundColor: AppColors.surface,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  statusLabel: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
    marginBottom: Spacing.sm,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: BorderRadius.full,
    justifyContent: "center",
    alignItems: "center",
  },
  statusDot: {
    fontSize: 12,
    color: AppColors.accent,
  },
  statusText: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textPrimary,
  },
  timelineSection: {
    backgroundColor: AppColors.surface,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.md,
  },
  sectionTitle: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.lg,
  },
  stopItem: {
    flexDirection: "row",
    marginBottom: Spacing.sm,
  },
  stopIndicator: {
    alignItems: "center",
    marginRight: Spacing.md,
  },
  stopDot: {
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    ...Shadows.sm,
  },
  stopLine: {
    width: 3,
    flex: 1,
    marginVertical: Spacing.xs,
  },
  stopContent: {
    flex: 1,
    paddingBottom: Spacing.lg,
  },
  stopName: {
    fontSize: Typography.base,
    color: AppColors.textPrimary,
    marginBottom: Spacing.xs,
  },
  stopNameCurrent: {
    fontWeight: "700",
    color: AppColors.primary,
  },
  currentBadge: {
    backgroundColor: AppColors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: "flex-start",
  },
  currentBadgeText: {
    fontSize: Typography.xs,
    color: AppColors.textInverse,
    fontWeight: "600",
  },
  etaBadge: {
    backgroundColor: AppColors.textSecondary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: "flex-start",
  },
  etaBadgeText: {
    fontSize: Typography.xs,
    color: AppColors.textInverse,
    fontWeight: "600",
  },
  stopPassed: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
  },
  stickyFooter: {
    // backgroundColor: AppColors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    // borderTopWidth: 1,
    // borderTopColor: AppColors.border,
    ...Shadows.lg,
  },
  bookTicketButton: {
    backgroundColor: AppColors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    ...Shadows.sm,
  },
  bookTicketText: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
});
