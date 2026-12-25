import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { getMockBuses } from "@/lib/mock-data";
import {
  AppColors,
  Spacing,
  BorderRadius,
  Typography,
  Shadows,
} from "@/constants/theme";

export default function MapScreen() {
  const [buses, setBuses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const loadBuses = async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      // Demo mode - use mock data
      const mockBuses = getMockBuses();
      setBuses(mockBuses);
    } catch (error) {
      console.error("Load buses error:", error);
      const mockBuses = getMockBuses();
      setBuses(mockBuses);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadBuses();

    // Auto-refresh every 5 seconds for smoother updates
    const interval = setInterval(() => loadBuses(true), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleViewDetails = (busId: string) => {
    router.push(`/bus-tracking?busId=${busId}`);
  };

  const handleBookTicket = (bus: any) => {
    router.push(`/book-ticket?busId=${bus.bus_id}&routeId=${bus.route_id}&routeName=${encodeURIComponent(bus.route_name)}`);
  };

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
        return t('home.live_map.load_low');
      case "medium":
        return t('home.live_map.load_medium');
      case "high":
        return t('home.live_map.load_high');
      default:
        return t('home.live_map.load_low');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('home.live_map.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('home.live_map.active_buses')}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{t('home.live_map.loading')}</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{t('home.live_map.title')}</Text>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>{t('home.live_map.live')}</Text>
            </View>
          </View>
          <Text style={styles.headerSubtitle}>
            {t('home.live_map.active_buses_count', { count: buses.length })}
          </Text>
        </View>

        {/* Bus List */}
        <ScrollView
          style={styles.busListContainer}
          contentContainerStyle={styles.busListContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadBuses(true)}
              tintColor={AppColors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {buses.map((bus) => (
            <View key={bus.bus_id} style={styles.busCard}>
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

              <Text style={styles.routeName}>{bus.route_name}</Text>

              <View style={styles.busDetails}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>{t('home.live_map.route')}</Text>
                  <Text style={styles.detailValue}>{bus.route_id}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>{t('home.live_map.speed')}</Text>
                  <Text style={styles.detailValue}>
                    {bus.speed_kmph
                      ? `${Math.round(bus.speed_kmph)} km/h`
                      : t('home.live_map.stopped')}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>{t('home.live_map.load')}</Text>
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

              {/* Status Badge */}
              <View style={styles.statusContainer}>
                <View style={styles.statusIndicator}>
                  <Text style={styles.statusDot}>●</Text>
                </View>
                <Text style={styles.statusText}>
                  {bus.speed_kmph > 0 ? t('home.live_map.moving') : t('home.live_map.stopped')}
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={styles.viewDetailsButton}
                  onPress={() => handleViewDetails(bus.bus_id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.viewDetailsText}>{t('home.bus_card.view_details')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.bookTicketButton}
                  onPress={() => handleBookTicket(bus)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.bookTicketText}>{t('home.bus_card.book_ticket')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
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
  header: {
    backgroundColor: AppColors.primary,
    paddingTop: 60,
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  headerTitle: {
    fontSize: Typography.huge,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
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
  headerSubtitle: {
    fontSize: Typography.sm,
    color: AppColors.textInverse,
    opacity: 0.9,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: Typography.base,
    color: AppColors.textSecondary,
  },
  busListContainer: {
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
  routeName: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginBottom: Spacing.md,
  },
  busDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: AppColors.borderLight,
  },
  detailItem: {
    flex: 1,
    alignItems: "center",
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
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
    justifyContent: "center",
    alignItems: "center",
  },
  statusDot: {
    fontSize: 8,
    color: AppColors.accent,
  },
  statusText: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textSecondary,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  viewDetailsButton: {
    flex: 1,
    backgroundColor: AppColors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    ...Shadows.sm,
  },
  viewDetailsText: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textInverse,
  },
  bookTicketButton: {
    flex: 1,
    backgroundColor: AppColors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    ...Shadows.sm,
  },
  bookTicketText: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textInverse,
  },
});

