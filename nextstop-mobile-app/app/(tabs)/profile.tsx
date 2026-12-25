import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  StatusBar,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import {
  AppColors,
  Spacing,
  BorderRadius,
  Typography,
  Shadows,
} from "@/constants/theme";

import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '@/components/LanguageSelector';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  const handleLogout = () => {
    Alert.alert(t('profile.logout'), "Are you sure you want to logout?", [
      { text: t('common.cancel'), style: "cancel" },
      {
        text: t('profile.logout'),
        style: "destructive",
        onPress: () => {
          logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleCallHelpline = () => {
    Linking.openURL('tel:181');
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={AppColors.primary} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('profile.title')}</Text>
          <Text style={styles.headerSubtitle}>{t('login.subtitle')}</Text>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.mobile.charAt(0) || "U"}
              </Text>
            </View>
            <Text style={styles.mobile}>{user?.mobile}</Text>
            <View style={styles.userIdBadge}>
              <Text style={styles.userId}>ID: {user?.user_id}</Text>
            </View>
          </View>

          {/* Settings Card */}
          <View style={styles.infoCard}>
             <Text style={styles.infoTitle}>{t('profile.language_preference')}</Text>
             <View style={{ marginTop: 8 }}>
                 <LanguageSelector />
             </View>
          </View>

          {/* App Info Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>{t('app_info.title')}</Text>
            <Text style={styles.infoText}>
              {t('app_info.description')}
            </Text>
            <View style={styles.featureList}>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>✓</Text>
                <Text style={styles.featureText}>{t('app_info.feature_1')}</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>✓</Text>
                <Text style={styles.featureText}>{t('app_info.feature_2')}</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>✓</Text>
                <Text style={styles.featureText}>{t('app_info.feature_3')}</Text>
              </View>
              <View style={styles.featureItem}>
                <Text style={styles.featureIcon}>✓</Text>
                <Text style={styles.featureText}>{t('app_info.feature_4')}</Text>
              </View>
            </View>
          </View>

          {/* Women Helpline Card */}
          <View style={styles.helplineCard}>
            <View style={styles.helplineHeader}>
              <Text style={styles.helplineIcon}>🆘</Text>
              <Text style={styles.helplineTitle}>{t('profile.women_helpline.title')}</Text>
            </View>
            <Text style={styles.helplineDescription}>
              {t('profile.women_helpline.description')}
            </Text>
            <View style={styles.helplineNumberContainer}>
              <Text style={styles.helplineNumber}>181</Text>
              <TouchableOpacity
                style={styles.callButton}
                onPress={handleCallHelpline}
                activeOpacity={0.8}
              >
                <Text style={styles.callButtonText}>{t('profile.women_helpline.call')}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.helplineNote}>
              {t('profile.women_helpline.note')}
            </Text>
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutText}>{t('profile.logout')}</Text>
          </TouchableOpacity>

          {/* Footer */}
          <Text style={styles.footer}>
            Smart India Hackathon 2024{"\n"}
            Government of India Initiative
          </Text>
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
  },
  profileCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xxl,
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.full,
    backgroundColor: AppColors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  avatarText: {
    fontSize: 40,
    fontWeight: "700",
    color: AppColors.textInverse,
  },
  mobile: {
    fontSize: Typography.xl,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  userIdBadge: {
    backgroundColor: AppColors.surfaceAlt,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  userId: {
    fontSize: Typography.xs,
    color: AppColors.textSecondary,
    fontWeight: "600",
  },
  infoCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  infoTitle: {
    fontSize: Typography.lg,
    fontWeight: "700",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  infoText: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  featureList: {
    gap: Spacing.md,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  featureIcon: {
    fontSize: Typography.base,
    color: AppColors.accent,
    fontWeight: "700",
  },
  featureText: {
    fontSize: Typography.sm,
    color: AppColors.textPrimary,
  },
  logoutButton: {
    backgroundColor: AppColors.danger,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  logoutText: {
    color: AppColors.textInverse,
    fontSize: Typography.base,
    fontWeight: "600",
  },
  footer: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textAlign: "center",
    lineHeight: 18,
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxxl,
  },
  helplineCard: {
    backgroundColor: '#FFF0F5',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 2,
    borderColor: '#FF1493',
    ...Shadows.md,
  },
  helplineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  helplineIcon: {
    fontSize: 24,
  },
  helplineTitle: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: '#C71585',
  },
  helplineDescription: {
    fontSize: Typography.sm,
    color: AppColors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  helplineNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFE4E1',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  helplineNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: '#DC143C',
    letterSpacing: 4,
  },
  callButton: {
    backgroundColor: '#FF1493',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  callButtonText: {
    color: AppColors.textInverse,
    fontWeight: '600',
    fontSize: Typography.sm,
  },
  helplineNote: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
