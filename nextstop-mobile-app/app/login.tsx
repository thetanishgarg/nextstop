import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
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

export default function LoginScreen() {
  const [mobile, setMobile] = useState("");
  const { login, isLoading } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  const handleLogin = async () => {
    if (!mobile || mobile.length < 10) {
      Alert.alert(t('common.error'), "Please enter a valid mobile number"); // Keep validation msg simple or add to json
      return;
    }

    try {
      await login(mobile);
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('common.error'));
    }
  };

  return (
    <>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={AppColors.background}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.content}>
          {/* Header Section */}
          <View style={styles.header}>
             <View style={styles.languageContainer}>
                <LanguageSelector />
             </View>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>NS</Text>
            </View>
            <Text style={styles.title}>{t('login.title')}</Text>
            <Text style={styles.subtitle}>{t('login.subtitle')}</Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.label}>{t('login.mobile_placeholder')}</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.countryCode}>+91</Text>
              <TextInput
                style={styles.input}
                placeholder={t('login.mobile_placeholder')}
                placeholderTextColor={AppColors.textTertiary}
                keyboardType="phone-pad"
                value={mobile}
                onChangeText={setMobile}
                maxLength={10}
                editable={!isLoading}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{t('login.get_otp')}</Text>
              )}
            </TouchableOpacity>

            <Text style={styles.helperText}>
              For demo, any 10-digit number works
            </Text>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            By continuing, you agree to our{"\n"}Terms & Privacy Policy
          </Text>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: Spacing.xxxl,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.xxxl * 2,
    position: 'relative',
    width: '100%',
  },
  languageContainer: {
    position: 'absolute',
    top: -50,
    right: 0,
    zIndex: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.xl,
    backgroundColor: AppColors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  icon: {
    fontSize: 32,
    fontWeight: "700",
    color: AppColors.textInverse,
    letterSpacing: 2,
  },
  title: {
    fontSize: Typography.huge,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: Spacing.xs,
    color: AppColors.textPrimary,
  },
  subtitle: {
    fontSize: Typography.base,
    textAlign: "center",
    color: AppColors.textSecondary,
  },
  formCard: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xxl,
    ...Shadows.lg,
  },
  label: {
    fontSize: Typography.sm,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: AppColors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: AppColors.surfaceAlt,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  countryCode: {
    fontSize: Typography.base,
    fontWeight: "600",
    color: AppColors.textPrimary,
    marginRight: Spacing.sm,
    paddingRight: Spacing.sm,
    borderRightWidth: 1,
    borderRightColor: AppColors.border,
  },
  input: {
    flex: 1,
    fontSize: Typography.base,
    color: AppColors.textPrimary,
    paddingVertical: Spacing.md,
  },
  button: {
    backgroundColor: AppColors.primaryDark,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  buttonDisabled: {
    backgroundColor: AppColors.primaryLight,
    opacity: 0.6,
  },
  buttonText: {
    color: AppColors.textInverse,
    fontSize: Typography.base,
    fontWeight: "600",
  },
  helperText: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textAlign: "center",
  },
  footer: {
    fontSize: Typography.xs,
    color: AppColors.textTertiary,
    textAlign: "center",
    marginTop: Spacing.xxxl,
    lineHeight: 18,
  },
});
