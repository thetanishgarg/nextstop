import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppColors, BorderRadius, Spacing, Typography, Shadows } from '@/constants/theme';
import { IconSymbol } from './ui/icon-symbol';

interface LanguageSelectorProps {
  compact?: boolean; // For header usage vs full settings usage
}

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { t, i18n } = useTranslation();
  const [modalVisible, setModalVisible] = React.useState(false);

  const languages = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  ];

  const currentLang = languages.find(l => l.code === i18n.language) || languages[0];

  const changeLanguage = (langCode: string) => {
    i18n.changeLanguage(langCode);
    setModalVisible(false);
  };

  return (
    <View>
      <TouchableOpacity 
        style={[styles.trigger, compact && styles.triggerCompact]} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={[styles.triggerText, compact && styles.triggerTextCompact]}>
            {compact ? currentLang.code.toUpperCase() : currentLang.native}
        </Text>
        <IconSymbol name="chevron.down" size={12} color={AppColors.textSecondary} />
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('login.language_select')}</Text>
            
            {languages.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                    styles.langOption, 
                    i18n.language === lang.code && styles.langOptionActive
                ]}
                onPress={() => changeLanguage(lang.code)}
              >
                <Text style={[
                    styles.langText,
                    i18n.language === lang.code && styles.langTextActive
                ]}>
                    {lang.native} ({lang.label})
                </Text>
                {i18n.language === lang.code && (
                    <IconSymbol name="checkmark" size={16} color={AppColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: AppColors.border,
    gap: Spacing.xs,
  },
  triggerCompact: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  triggerText: {
    fontSize: Typography.sm,
    color: AppColors.textPrimary,
    fontWeight: '600',
  },
  triggerTextCompact: {
    fontSize: Typography.xs,
    color: AppColors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalContent: {
    backgroundColor: AppColors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 300,
    ...Shadows.lg,
  },
  modalTitle: {
    fontSize: Typography.lg,
    fontWeight: '700',
    marginBottom: Spacing.lg,
    color: AppColors.textPrimary,
    textAlign: 'center',
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  langOptionActive: {
    backgroundColor: AppColors.surfaceAlt,
  },
  langText: {
    fontSize: Typography.base,
    color: AppColors.textPrimary,
  },
  langTextActive: {
    fontWeight: '600',
    color: AppColors.primary,
  },
});
