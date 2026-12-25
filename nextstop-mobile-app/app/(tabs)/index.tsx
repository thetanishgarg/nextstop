import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { useTranslation } from "react-i18next";

import {
  AppColors,
  BorderRadius,
  Shadows,
  Spacing,
  Typography,
} from "@/constants/theme";
import { useAuth } from "@/contexts/auth-context";
import { getAllStops, getMockBuses, searchBusesByStops } from "@/lib/mock-data";
import {
  USE_MOCK_DATA,
  getLiveBuses,
  searchBusesByStops as apiSearchBusesByStops,
  getAllStops as apiGetAllStops,
} from "@/lib/api-client";

export default function HomeScreen() {
  const { isAuthReady } = useAuth();
  const [sourceQuery, setSourceQuery] = useState("");
  const [destinationQuery, setDestinationQuery] = useState("");
  const [showSourceSuggestions, setShowSourceSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [location, setLocation] = useState<string | null>(null);
  const [nearbyBuses, setNearbyBuses] = useState<any[]>([]);
  const router = useRouter();
  const { t } = useTranslation();
  
  // Get voice-extracted params from voice agent
  const { voiceSource, voiceDestination } = useLocalSearchParams<{
    voiceSource?: string;
    voiceDestination?: string;
  }>();

  // Refs for timeout cleanup to prevent blinking
  const sourceBlurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const destBlurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (sourceBlurTimeoutRef.current)
        clearTimeout(sourceBlurTimeoutRef.current);
      if (destBlurTimeoutRef.current) clearTimeout(destBlurTimeoutRef.current);
    };
  }, []);

  // Auto-fill FROM/TO when voice agent extracts entities
  useEffect(() => {
    if (voiceSource) {
      setSourceQuery(voiceSource);
    }
    if (voiceDestination) {
      setDestinationQuery(voiceDestination);
    }
  }, [voiceSource, voiceDestination]);

  // Get all available stops for suggestions
  const allStops = useMemo(() => getAllStops(), []);

  // Filter suggestions based on query
  const sourceSuggestions = useMemo(() => {
    if (!sourceQuery.trim()) return [];
    const query = sourceQuery.toLowerCase();
    return allStops
      .filter((stop) => stop.toLowerCase().includes(query))
      .slice(0, 5);
  }, [sourceQuery, allStops]);

  const destSuggestions = useMemo(() => {
    if (!destinationQuery.trim()) return [];
    const query = destinationQuery.toLowerCase();
    return allStops
      .filter((stop) => stop.toLowerCase().includes(query))
      .slice(0, 5);
  }, [destinationQuery, allStops]);

  // Wait for auth to be ready before loading buses
  useEffect(() => {
    requestLocationPermission();
    if (isAuthReady) {
      loadNearbyBuses();
    }
  }, [isAuthReady]);

  const requestLocationPermission = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t('common.error'), "Permission to access location was denied");
      return;
    }

    let loc = await Location.getCurrentPositionAsync({});
    // Display friendly location text instead of raw JSON coordinates
    setLocation("Current Location");
  };

  const loadNearbyBuses = async () => {
    try {
        const buses = USE_MOCK_DATA ? getMockBuses() : (await getLiveBuses()).buses;
        setNearbyBuses((buses || []).slice(0, 3));
    } catch (error) {
        console.error("Failed to load buses", error);
        // Fallback to mock data if API fails
        const buses = getMockBuses();
        setNearbyBuses(buses.slice(0, 3));
    }
  };

  const handleSearch = async () => {
    if (!sourceQuery.trim() || !destinationQuery.trim()) {
      Alert.alert(
        t('common.error'),
        t('home.search.missing_fields_alert')
      );
      return;
    }

    setIsSearching(true);
    setShowSourceSuggestions(false);
    setShowDestSuggestions(false);
    setSearchResults([]); // clear prev

    const searchPayload = {
      source: sourceQuery.trim(),
      destination: destinationQuery.trim(),
    };

    try {
      let results;
      if (USE_MOCK_DATA) {
        // Mock mode – use local search by stops
        results = searchBusesByStops(
          searchPayload.source,
          searchPayload.destination
        );
      } else {
        // Real API mode – search buses by source/destination
        const response = await apiSearchBusesByStops(
          searchPayload.source,
          searchPayload.destination
        );
        results = response.buses || [];
      }
      setSearchResults(results);

      if (results.length === 0) {
        Alert.alert(
          t('home.search.no_buses_found_title'),
          t('home.search.no_buses_found_message')
        );
      }
    } catch (error: any) {
      console.error("Search error:", error);
      Alert.alert(t('common.error'), error?.message || t('home.search.failed_message'));

      // Fallback: try mock search so app still feels alive
      const buses = searchBusesByStops(
        searchPayload.source,
        searchPayload.destination
      );
      if (buses.length > 0) setSearchResults(buses);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRoutePress = (routeId: string) => {
    router.push(`/route-details?routeId=${routeId}`);
  };

  const handleBusPress = (busId: string) => {
    router.push(`/bus-tracking?busId=${busId}`);
  };

  const handleClearSearch = () => {
    setSourceQuery("");
    setDestinationQuery("");
    setSearchResults([]);
  };

  const handleSelectSource = (stop: string) => {
    setSourceQuery(stop);
    setShowSourceSuggestions(false);
  };

  const handleSelectDest = (stop: string) => {
    setDestinationQuery(stop);
    setShowDestSuggestions(false);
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

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('home.greeting')}</Text>
          <Text style={styles.headerSubtitle}>{t('home.search_placeholder')}</Text>
          <TouchableOpacity
            style={styles.locationContainer}
            onPress={requestLocationPermission}
            activeOpacity={0.7}
          >
            <Text style={styles.locationIcon}>●</Text>
            <Text style={styles.locationText}>
              {location === "Current Location" ? t('home.current_location') : (location || t('home.getting_location'))}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Card */}
        <View style={styles.searchCard}>
            <View style={styles.inputsRow}>
            {/* Source Input */}
            <View style={[styles.inputWrapper, { zIndex: showSourceSuggestions ? 1000 : 1 }]}>
                <Text style={styles.searchLabel}>{t('home.from_label')}</Text>
                <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>○</Text>
                <TextInput
                    style={styles.searchInput}
                    placeholder={t('home.pickup_stop_placeholder')}
                    placeholderTextColor={AppColors.textTertiary}
                    value={sourceQuery}
                    onChangeText={(text) => {
                        if (sourceBlurTimeoutRef.current) {
                            clearTimeout(sourceBlurTimeoutRef.current);
                            sourceBlurTimeoutRef.current = null;
                        }
                        setSourceQuery(text);
                        setShowSourceSuggestions(text.length > 0);
                    }}
                    onFocus={() => {
                        if (sourceBlurTimeoutRef.current) {
                            clearTimeout(sourceBlurTimeoutRef.current);
                            sourceBlurTimeoutRef.current = null;
                        }
                        setShowSourceSuggestions(sourceQuery.length > 0);
                    }}
                    onBlur={() => {
                        sourceBlurTimeoutRef.current = setTimeout(() => {
                            setShowSourceSuggestions(false);
                        }, 250);
                    }}
                />
                </View>
                {/* Suggestions List for Source */}
                {showSourceSuggestions && sourceSuggestions.length > 0 && (
                <View style={styles.suggestionsDropdown}>
                    {sourceSuggestions.map((stop, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.suggestionItem}
                        onPress={() => {
                            setSourceQuery(stop);
                            setShowSourceSuggestions(false);
                        }}
                    >
                        <Text style={styles.suggestionText}>{stop}</Text>
                    </TouchableOpacity>
                    ))}
                </View>
                )}
            </View>

            {/* Destination Input */}
            <View style={[styles.inputWrapper, { zIndex: showDestSuggestions ? 1000 : 1 }]}>
                <Text style={styles.searchLabel}>{t('home.to_label')}</Text>
                <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>●</Text>
                <TextInput
                    style={styles.searchInput}
                    placeholder={t('home.drop_stop_placeholder')}
                    placeholderTextColor={AppColors.textTertiary}
                    value={destinationQuery}
                    onChangeText={(text) => {
                        if (destBlurTimeoutRef.current) {
                            clearTimeout(destBlurTimeoutRef.current);
                            destBlurTimeoutRef.current = null;
                        }
                        setDestinationQuery(text);
                        setShowDestSuggestions(text.length > 0);
                    }}
                    onFocus={() => {
                        if (destBlurTimeoutRef.current) {
                            clearTimeout(destBlurTimeoutRef.current);
                            destBlurTimeoutRef.current = null;
                        }
                        setShowDestSuggestions(destinationQuery.length > 0);
                    }}
                    onBlur={() => {
                        destBlurTimeoutRef.current = setTimeout(() => {
                            setShowDestSuggestions(false);
                        }, 250);
                    }}
                />
                </View>
                {/* Suggestions List for Dest */}
                {showDestSuggestions && destSuggestions.length > 0 && (
                <View style={styles.suggestionsDropdown}>
                    {destSuggestions.map((stop, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.suggestionItem}
                        onPress={() => {
                            setDestinationQuery(stop);
                            setShowDestSuggestions(false);
                        }}
                    >
                        <Text style={styles.suggestionText}>{stop}</Text>
                    </TouchableOpacity>
                    ))}
                </View>
                )}
            </View>
            </View>

            {/* Search Button */}
            <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
            disabled={isSearching}
            activeOpacity={0.8}
            >
            {isSearching ? (
                <ActivityIndicator color="#fff" size="small" />
            ) : (
                <Text style={styles.searchButtonText}>{t('home.search_button')}</Text>
            )}
            </TouchableOpacity>
        </View>

        {/* Output Results */}
        <ScrollView
          style={styles.resultsContainer}
          contentContainerStyle={styles.resultsContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Nearby Buses (no search results) */}

          {searchResults.length === 0 && nearbyBuses.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('home.nearby.title')}</Text>
                <Text style={styles.sectionSubtitle}>
                  {t('home.nearby.subtitle')}
                </Text>
              </View>
              {nearbyBuses.map((bus) => (
                <View key={bus.bus_id} style={styles.nearbyBusCard}>
                  <TouchableOpacity
                    onPress={() => handleBusPress(bus.bus_id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.nearbyBusHeader}>
                      <View style={styles.nearbyBusInfo}>
                        <View style={styles.busIdBadge}>
                          <Text style={styles.nearbyBusId}>{bus.bus_id}</Text>
                        </View>
                        <Text style={styles.nearbyRouteName}>
                          {bus.route_name}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.nearbyLoadBadge,
                          { backgroundColor: getLoadColor(bus.load_category) },
                        ]}
                      >
                        <Text style={styles.nearbyLoadText}>
                          {Math.round(bus.passenger_load_pct)}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.nearbyBusDetails}>
                      <View style={styles.stopRow}>
                        <Text style={styles.stopLabel}>{t('home.bus_card.current')}</Text>
                        <Text style={styles.stopValue}>
                          {bus.current_stop}
                        </Text>
                      </View>
                      <View style={styles.stopRow}>
                        <Text style={styles.stopLabel}>{t('home.bus_card.next')}</Text>
                        <Text style={styles.stopValue}>
                          {bus.next_stop} ({bus.eta_minutes} min)
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                  <View className="busActionButtons" style={styles.busActionButtons}>
                    <TouchableOpacity
                      style={styles.trackBusButton}
                      onPress={() => handleBusPress(bus.bus_id)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.trackBusButtonText}>{t('home.bus_card.view_details')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.bookTicketButton}
                      onPress={() =>
                        router.push(
                          `/book-ticket?busId=${bus.bus_id}&routeId=${
                            bus.route_id
                          }&routeName=${encodeURIComponent(bus.route_name)}`
                        )
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={styles.bookTicketButtonText}>{t('home.bus_card.book_ticket')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <Text style={styles.quickActionsTitle}>{t('home.quick_actions.title')}</Text>
                <View style={styles.quickActionsGrid}>
                  <TouchableOpacity
                    style={styles.quickActionCard}
                    onPress={() => setSourceQuery("Ludhiana")}
                    activeOpacity={0.7}
                  >
                    <View style={styles.quickActionIconContainer}>
                      <Text style={styles.quickActionIconText}>S</Text>
                    </View>
                    <Text style={styles.quickActionText}>{t('home.quick_actions.search_routes')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickActionCard}
                    onPress={() => router.push("/(tabs)/map")}
                    activeOpacity={0.7}
                  >
                    <View style={styles.quickActionIconContainer}>
                      <Text style={styles.quickActionIconText}>M</Text>
                    </View>
                    <Text style={styles.quickActionText}>{t('home.quick_actions.live_map')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}

          {/* Search Results */}
          {searchResults.length > 0 && (
            <>
              <View className="resultsHeader" style={styles.resultsHeader}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={handleClearSearch}
                  activeOpacity={0.7}
                >
                  <Text style={styles.backButtonText}>← {t('common.back')}</Text>
                </TouchableOpacity>
                <Text style={styles.resultsTitle}>
                  {searchResults.length}{" "}
                  {searchResults.length === 1 ? "Bus" : "Buses"} {t('home.search.found')}
                </Text>
              </View>
              {searchResults.map((bus) => (
                <TouchableOpacity
                  key={bus.bus_id}
                  style={styles.nearbyBusCard}
                  onPress={() => handleBusPress(bus.bus_id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.nearbyBusHeader}>
                    <View style={styles.nearbyBusInfo}>
                      <View style={styles.busIdBadge}>
                        <Text style={styles.nearbyBusId}>{bus.bus_id}</Text>
                      </View>
                      <Text style={styles.nearbyRouteName}>
                        {bus.route_name}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.nearbyLoadBadge,
                        { backgroundColor: getLoadColor(bus.load_category) },
                      ]}
                    >
                      <Text style={styles.nearbyLoadText}>
                        {Math.round(bus.passenger_load_pct)}%
                      </Text>
                    </View>
                  </View>
                  <View style={styles.nearbyBusDetails}>
                    <View style={styles.stopRow}>
                      <Text style={styles.stopLabel}>{t('home.bus_card.current')}</Text>
                      <Text style={styles.stopValue}>{bus.current_stop}</Text>
                    </View>
                    <View style={styles.stopRow}>
                      <Text style={styles.stopLabel}>{t('home.bus_card.next')}</Text>
                      <Text style={styles.stopValue}>
                        {bus.next_stop} ({bus.eta_minutes} min)
                      </Text>
                    </View>
                    <View style={styles.stopRow}>
                      <Text style={styles.stopLabel}>{t('home.bus_card.speed')}</Text>
                      <Text style={styles.stopValue}>
                        {bus.speed_kmph > 0
                          ? `${Math.round(bus.speed_kmph)} km/h`
                          : t('home.bus_card.stopped')}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.busActionButtons}>
                    <TouchableOpacity
                      style={styles.trackBusButton}
                      onPress={() => handleBusPress(bus.bus_id)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.trackBusButtonText}>{t('home.bus_card.track_bus')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.bookTicketButton}
                      onPress={() =>
                        router.push(
                          `/book-ticket?busId=${bus.bus_id}&routeId=${
                            bus.route_id
                          }&routeName=${encodeURIComponent(bus.route_name)}`
                        )
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={styles.bookTicketButtonText}>{t('home.bus_card.book_ticket')}</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* Empty state (no nearby, but user typed something) */}
          {searchResults.length === 0 &&
            (sourceQuery || destinationQuery) &&
            !isSearching && (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <Text style={styles.emptyIconText}>!</Text>
                </View>
                <Text style={styles.emptyText}>{t('home.search.no_buses_found_title')}</Text>
                <Text style={styles.emptyHint}>
                   {t('home.search.try_stops_hint')}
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
  header: {
    backgroundColor: AppColors.primary,
    paddingTop: 60,
    paddingBottom: Spacing.xxxl,
    paddingHorizontal: Spacing.lg,
  },
  headerTitle: {
    fontSize: Typography.huge,
    fontWeight: "700",
    color: AppColors.textInverse,
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    fontSize: Typography.base,
    color: AppColors.textInverse,
    opacity: 0.9,
    marginBottom: Spacing.sm,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    alignSelf: "flex-start",
  },
  locationIcon: {
    fontSize: 14,
    color: AppColors.textInverse,
  },
  locationText: {
    fontSize: Typography.sm,
    color: AppColors.textInverse,
    fontWeight: "600",
  },
  searchCard: {
    backgroundColor: AppColors.surface,
    marginHorizontal: Spacing.lg,
    marginTop: -Spacing.xxl,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    zIndex: 10,
    ...Shadows.lg,
  },
  inputsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    zIndex: 100,
  },
  inputWrapper: {
    flex: 1,
    marginBottom: Spacing.sm,
    position: "relative",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  inputIcon: {
    fontSize: 12,
    color: AppColors.primary,
    paddingLeft: Spacing.md,
  },
  searchLabel: {
    fontSize: Typography.xs,
    fontWeight: "600",
    color: AppColors.textSecondary,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.base,
    color: AppColors.textPrimary,
  },
  suggestionsDropdown: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderColor: AppColors.border,
    ...Shadows.lg,
    zIndex: 100,
  },
  suggestionItem: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderLight,
  },
  suggestionText: {
    fontSize: Typography.base,
    color: AppColors.textPrimary,
  },
  searchButton: {
    backgroundColor: AppColors.primaryDark,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.sm,
    ...Shadows.sm,
  },
  searchButtonText: {
    color: AppColors.textInverse,
    fontSize: Typography.base,
    fontWeight: "700",
  },
  resultsContainer: {
    flex: 1,
  },
  resultsContent: {
    padding: Spacing.lg,
  },
  sectionHeader: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.xs,
  },
  sectionSubtitle: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
  },
  nearbyBusCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  nearbyBusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  nearbyBusInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  busIdBadge: {
    backgroundColor: AppColors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    alignSelf: "flex-start",
  },
  nearbyBusId: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  nearbyRouteName: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
  },
  nearbyLoadBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  nearbyLoadText: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  nearbyBusDetails: {
    backgroundColor: AppColors.accentLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  stopLabel: {
    fontSize: Typography.xs,
    color: AppColors.textSecondary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  stopValue: {
    fontSize: Typography.sm,
    color: AppColors.textPrimary,
    fontWeight: "700",
    flex: 1,
  },
  quickActions: {
    marginTop: Spacing.lg,
  },
  quickActionsTitle: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.md,
  },
  quickActionsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: "center",
    ...Shadows.sm,
  },
  quickActionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: AppColors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  quickActionIconText: {
    fontSize: 20,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  quickActionText: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textPrimary,
    textAlign: "center",
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  backButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.sm,
    ...Shadows.sm,
  },
  backButtonText: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.primary,
  },
  resultsTitle: {
    fontSize: Typography.lg,
    fontWeight: "600",
    color: AppColors.textPrimary,
    flex: 1,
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
    paddingHorizontal: Spacing.xxxl,
  },
  busActionButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  trackBusButton: {
    flex: 1,
    backgroundColor: AppColors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  trackBusButtonText: {
    color: AppColors.textInverse,
    fontSize: Typography.sm,
    fontWeight: "700",
  },
  bookTicketButton: {
    flex: 1,
    backgroundColor: AppColors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  bookTicketButtonText: {
    color: AppColors.textInverse,
    fontSize: Typography.sm,
    fontWeight: "700",
  },
});
