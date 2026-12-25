import { Tabs, useRouter } from "expo-router";
import React, {useState} from "react";
import { useTranslation } from "react-i18next";


import { View, TouchableOpacity,  } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppColors } from "@/constants/theme";
import { VoiceAgentModal } from "@/components/VoiceAgentModal";

export default function TabLayout() {
  const [voiceModalVisible, setVoiceModalVisible] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  // Handle extracted entities from voice agent
  const handleEntitiesExtracted = (entities: { source?: string; destination?: string }) => {
    // Navigate to search tab with the extracted entities as params
    if (entities.source || entities.destination) {
      router.push({
        pathname: '/(tabs)',
        params: {
          voiceSource: entities.source || '',
          voiceDestination: entities.destination || ''
        }
      });
    }
  };

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: AppColors.primary,
          tabBarInactiveTintColor: AppColors.textTertiary,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarStyle: {
            backgroundColor: AppColors.surface,
            borderTopColor: AppColors.borderLight,
            borderTopWidth: 1,
            paddingTop: 8,
            paddingBottom: 8,
            height: 60,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "600",
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.home'),
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="magnifyingglass" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="map"
          options={{
            title: t('home.live_tracking'), // Or create a new key tabs.map if needed, repurposing live_tracking
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="map.fill" color={color} />
            ),
          }}
        />
        
        <Tabs.Screen
          name="voice"
          options={{
            title: "Voice",
            tabBarLabel: () => null,
            tabBarButton: (props) => {
               const { delayLongPress, disabled, onBlur, onFocus, onPressIn, onPressOut, onLongPress, ref, ...rest } = props;
               return (
                <TouchableOpacity
                  {...rest}
                  delayLongPress={delayLongPress ?? undefined}
                  disabled={disabled ?? undefined}
                  onBlur={onBlur ?? undefined}
                  onFocus={onFocus ?? undefined}
                  onPressIn={onPressIn ?? undefined}
                  onPressOut={onPressOut ?? undefined}
                  onLongPress={onLongPress ?? undefined}
                  style={{
                     top: -20,
                     justifyContent: 'center',
                     alignItems: 'center',
                  }}
                  onPress={() => setVoiceModalVisible(true)}
                >
                  <View style={{
                     width: 60,
                     height: 60,
                     borderRadius: 30,
                     backgroundColor: AppColors.primary,
                     justifyContent: 'center',
                     alignItems: 'center',
                     shadowColor: "#3B82F6",
                     shadowOffset: { width: 0, height: 4 },
                     shadowOpacity: 0.3,
                     shadowRadius: 8,
                     elevation: 5,
                  }}>
                     <IconSymbol size={28} name="mic.fill" color="white" />
                  </View>
                </TouchableOpacity>
               );
            },
          }}
        />

        <Tabs.Screen
          name="tickets"
          options={{
            title: t('tabs.tickets'),
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="ticket.fill" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('tabs.profile'),
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="person.fill" color={color} />
            ),
          }}
        />
      </Tabs>

      <VoiceAgentModal 
        visible={voiceModalVisible} 
        onClose={() => setVoiceModalVisible(false)}
        onEntitiesExtracted={handleEntitiesExtracted}
      />
    </>
  );
}

