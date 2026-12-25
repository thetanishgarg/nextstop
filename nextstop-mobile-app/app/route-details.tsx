import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { getMockBuses } from "@/lib/mock-data";
import { USE_MOCK_DATA, getRouteLiveBuses } from "@/lib/api-client";
import {
  AppColors,
  Spacing,
  BorderRadius,
  Typography,
  Shadows,
} from "@/constants/theme";

export default function RouteDetailsScreen() {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();
  const [buses, setBuses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const loadBuses = async () => {
    if (!routeId) return;

    try {
      if (USE_MOCK_DATA) {
        // Demo mode - use mock data
        const mockBuses = getMockBuses(routeId);
        setBuses(mockBuses);
      } else {
        // Real API mode
        const response = await getRouteLiveBuses(routeId);
        setBuses(response.buses || []);
      }
    } catch (error: any) {
      console.error("Load buses error:", error);
      // Fallback to mock data
      const mockBuses = getMockBuses(routeId);
      setBuses(mockBuses);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBuses();
    const interval = setInterval(loadBuses, 10000);
    return () => clearInterval(interval);
  }, [routeId]);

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

  const getLoadLabel = (category: string) => {
    switch (category) {
      case "low":
        return "Low";
      case "medium":
        return "Medium";
      case "high":
        return "High";
      default:
        return "Unknown";
    }
  };

  const handleBusPress = (busId: string) => {
    router.push(`/bus-tracking?busId=${busId}`);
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
            <Text style={styles.loadingText}>Loading buses...</Text>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.container}>
        {/* Info Header */}
        <View style={styles.infoHeader}>
          <Text style={styles.infoText}>
            {buses.length} {buses.length === 1 ? "bus" : "buses"} active on
            Route {routeId}
          </Text>
        </View>

        {/* Bus List */}
        <ScrollView
          style={styles.busList}
          contentContainerStyle={styles.busListContent}
          showsVerticalScrollIndicator={false}
        >
          {buses.map((bus) => (
            <TouchableOpacity
              key={bus.bus_id}
              style={styles.busCard}
              onPress={() => handleBusPress(bus.bus_id)}
              activeOpacity={0.7}
            >
              <View style={styles.busHeader}>
                <View style={styles.busIdBadge}>
                  <Text style={styles.busId}>{bus.bus_id}</Text>
                </View>
                <View
                  style={[
                    styles.loadBadge,
                    { backgroundColor: getLoadColor(bus.load_category) },
                  ]}
                >
                  <Text style={styles.loadText}>
                    {Math.round(bus.passenger_load_pct)}%
                  </Text>
                </View>
              </View>

              <View style={styles.busDetails}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Current Stop</Text>
                  <Text style={styles.detailValue}>{bus.current_stop}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Next Stop</Text>
                  <Text style={[styles.detailValue]}>
                    {bus.next_stop} ({bus.eta_minutes} min)
                  </Text>
                </View>
              </View>

              <View style={styles.busDetails}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Speed</Text>
                  <Text style={styles.detailValue}>
                    {bus.speed_kmph ? `${bus.speed_kmph} km/h` : "Stopped"}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Load</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: getLoadColor(bus.load_category) },
                    ]}
                  >
                    {getLoadLabel(bus.load_category)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.trackButton}
                onPress={() => handleBusPress(bus.bus_id)}
                activeOpacity={0.8}
              >
                <Text style={styles.trackButtonText}>Track Bus</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}

          {buses.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIconText}>!</Text>
              </View>
              <Text style={styles.emptyText}>No active buses</Text>
              <Text style={styles.emptyHint}>
                No buses are currently running on this route
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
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
  infoHeader: {
    backgroundColor: AppColors.primaryLight,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
  },
  infoText: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textInverse,
    textAlign: "center",
  },
  busList: {
    flex: 1,
  },
  busListContent: {
    padding: Spacing.lg,
  },
  busCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  busHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  busIdBadge: {
    backgroundColor: AppColors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  busId: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  loadBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  loadText: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  busDetails: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderColor: AppColors.borderLight,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    marginBottom: Spacing.xs,
  },
  detailValue: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textPrimary,
  },
  trackButton: {
    backgroundColor: AppColors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    marginTop: Spacing.sm,
    ...Shadows.sm,
  },
  trackButtonText: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textInverse,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl * 2,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.full,
    backgroundColor: AppColors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  emptyIconText: {
    fontSize: 40,
    fontWeight: "700",
    color: AppColors.textSecondary,
  },
  emptyText: {
    fontSize: Typography.lg,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptyHint: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
    textAlign: "center",
  },
});
