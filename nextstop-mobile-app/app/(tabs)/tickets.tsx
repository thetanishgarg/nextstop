import {
    AppColors,
    BorderRadius,
    Shadows,
    Spacing,
    Typography,
} from "@/constants/theme";
import { Ticket, useTickets } from "@/contexts/tickets-context";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
    Image,
    Modal,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useTranslation } from 'react-i18next';

export default function TicketsScreen() {
  const { tickets } = useTickets();
  const router = useRouter();
  const { t } = useTranslation();
  const [expandedQR, setExpandedQR] = useState<{ ticketId: string; qrCode: string } | null>(null);

  const getStatusColor = (status: Ticket["status"]) => {
    switch (status) {
      case "Confirmed":
        return AppColors.loadLow;
      case "Verified":
        return AppColors.primary;
      case "Cancelled":
        return AppColors.loadHigh;
      case "Completed":
        return AppColors.textSecondary;
      default:
        return AppColors.textTertiary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('tickets.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {tickets.length === 1 
              ? t('tickets.ticket_booked_singular', { count: tickets.length })
              : t('tickets.tickets_booked', { count: tickets.length })}
          </Text>
        </View>

        {/* Tickets List */}
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {tickets.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIcon}>🎫</Text>
              </View>
              <Text style={styles.emptyTitle}>{t('tickets.no_tickets')}</Text>
              <Text style={styles.emptySubtitle}>
                {t('tickets.no_tickets_subtitle')}
              </Text>
              <TouchableOpacity
                style={styles.browseButton}
                onPress={() => router.push("/(tabs)")}
                activeOpacity={0.8}
              >
                <Text style={styles.browseButtonText}>{t('tickets.search_buses')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            tickets.map((ticket) => (
              <View key={ticket.ticketId} style={styles.ticketCard}>
                {/* Ticket Header */}
                <View style={styles.ticketHeader}>
                  <View style={styles.ticketIdContainer}>
                    <Text style={styles.ticketIdLabel}>{t('tickets.ticket_id')}</Text>
                    <Text style={styles.ticketId}>{ticket.ticketId}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(ticket.status) },
                    ]}
                  >
                    <Text style={styles.statusText}>{ticket.status}</Text>
                  </View>
                </View>

                {/* Route Info */}
                <View style={styles.routeSection}>
                  <View style={styles.routeBadge}>
                    <Text style={styles.routeBadgeText}>{ticket.busId}</Text>
                  </View>
                  <Text style={styles.routeName}>{ticket.routeName}</Text>
                </View>

                {/* Journey Details */}
                <View style={styles.journeySection}>
                  <View style={styles.journeyPoint}>
                    <View style={styles.journeyDot} />
                    <View style={styles.journeyTextContainer}>
                      <Text style={styles.journeyLabel}>{t('tickets.from')}</Text>
                      <Text style={styles.journeyValue}>{ticket.source}</Text>
                    </View>
                  </View>
                  <View style={styles.journeyLine} />
                  <View style={styles.journeyPoint}>
                    <View style={[styles.journeyDot, styles.journeyDotFilled]} />
                    <View style={styles.journeyTextContainer}>
                      <Text style={styles.journeyLabel}>{t('tickets.to')}</Text>
                      <Text style={styles.journeyValue}>{ticket.destination}</Text>
                    </View>
                  </View>
                </View>

                {/* Ticket Details Grid */}
                <View style={styles.detailsGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>{t('tickets.travel_date')}</Text>
                    <Text style={styles.detailValue}>{ticket.travelDate}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>{t('tickets.seats')}</Text>
                    <Text style={styles.detailValue}>{ticket.numSeats}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>{t('tickets.amount')}</Text>
                    <Text style={[styles.detailValue, styles.priceValue]}>
                      ₹{ticket.totalPrice}
                    </Text>
                  </View>
                </View>

                {/* QR Code Section */}
                <View style={styles.qrSection}>
                  {ticket.qrCode ? (
                    <TouchableOpacity
                      onPress={() => setExpandedQR({ ticketId: ticket.ticketId, qrCode: ticket.qrCode! })}
                      activeOpacity={0.8}
                    >
                      <Image
                        source={{ uri: ticket.qrCode }}
                        style={styles.qrImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.qrPlaceholder}>
                      <Text style={styles.qrPlaceholderText}>QR</Text>
                    </View>
                  )}
                  <Text style={styles.qrHint}>
                    {ticket.qrCode 
                      ? t('tickets.qr_hint')
                      : t('tickets.qr_not_available')}
                  </Text>
                </View>

                {/* Booked Time */}
                <Text style={styles.bookedAt}>
                  {t('tickets.booked_on')} {formatDate(ticket.bookedAt)}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {/* Expanded QR Modal */}
      <Modal
        visible={expandedQR !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setExpandedQR(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setExpandedQR(null)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('tickets.qr_modal_title')}</Text>
            {expandedQR && (
              <Image
                source={{ uri: expandedQR.qrCode }}
                style={styles.modalQRImage}
                resizeMode="contain"
              />
            )}
            <Text style={styles.modalTicketId}>
              {expandedQR?.ticketId}
            </Text>
            <Text style={styles.modalHint}>
              {t('tickets.qr_modal_hint')}
            </Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setExpandedQR(null)}
            >
              <Text style={styles.modalCloseText}>{t('tickets.close')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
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
    paddingBottom: Spacing.xl,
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
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl * 2,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: AppColors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: Typography.base,
    color: AppColors.textSecondary,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  browseButton: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  browseButtonText: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  ticketCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  ticketIdContainer: {
    flex: 1,
  },
  ticketIdLabel: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  ticketId: {
    fontSize: Typography.sm,
    fontWeight: "700",
    color: AppColors.textPrimary,
    fontFamily: "monospace",
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: Typography.xs,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  routeSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderLight,
  },
  routeBadge: {
    backgroundColor: AppColors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  routeBadgeText: {
    fontSize: Typography.xs,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  routeName: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
    flex: 1,
  },
  journeySection: {
    marginBottom: Spacing.lg,
  },
  journeyPoint: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  journeyDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: AppColors.primary,
    backgroundColor: AppColors.surface,
  },
  journeyDotFilled: {
    backgroundColor: AppColors.primary,
  },
  journeyLine: {
    width: 2,
    height: 24,
    backgroundColor: AppColors.border,
    marginLeft: 5,
    marginVertical: 4,
  },
  journeyTextContainer: {
    flex: 1,
  },
  journeyLabel: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  journeyValue: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textPrimary,
  },
  detailsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: AppColors.borderLight,
  },
  detailItem: {
    flex: 1,
    alignItems: "center",
  },
  detailLabel: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textPrimary,
  },
  priceValue: {
    color: AppColors.accent,
  },
  qrSection: {
    alignItems: "center",
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: AppColors.borderLight,
  },
  qrCode: {
    width: 80,
    height: 80,
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: AppColors.border,
    borderStyle: "dashed",
  },
  qrText: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textTertiary,
  },
  qrHint: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
  },
  qrImage: {
    width: 120,
    height: 120,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  qrPlaceholder: {
    width: 80,
    height: 80,
    backgroundColor: AppColors.surfaceAlt,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: AppColors.border,
    borderStyle: "dashed",
  },
  qrPlaceholderText: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textTertiary,
  },
  bookedAt: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textAlign: "center",
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: AppColors.borderLight,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    width: "85%",
    ...Shadows.lg,
  },
  modalTitle: {
    fontSize: Typography.xl,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.lg,
  },
  modalQRImage: {
    width: 250,
    height: 250,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  modalTicketId: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textSecondary,
    fontFamily: "monospace",
    marginBottom: Spacing.sm,
  },
  modalHint: {
    fontSize: Typography.sm,
    color: AppColors.textTertiary,
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  modalCloseButton: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    ...Shadows.sm,
  },
  modalCloseText: {
    fontSize: Typography.base,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
});
