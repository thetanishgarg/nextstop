import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { AppColors } from "@/constants/theme";
import { AuthProvider } from "@/contexts/auth-context";
import { TicketsProvider } from "@/contexts/tickets-context";
import { useColorScheme } from "@/hooks/use-color-scheme";
import "@/i18n"; // Initialize i18n

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <TicketsProvider>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: AppColors.primary,
              },
              headerTintColor: AppColors.textInverse,
              headerTitleStyle: {
                fontWeight: "600",
                fontSize: 18,
              },
              headerBackTitle: "Back",
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="route-details"
              options={{
                title: "Route Details",
                headerShown: true,
              }}
            />
            <Stack.Screen
              name="bus-tracking"
              options={{
                title: "Track Bus",
                headerShown: true,
              }}
            />
            <Stack.Screen
              name="book-ticket"
              options={{
                title: "Book Ticket",
                headerShown: true,
              }}
            />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </TicketsProvider>
    </AuthProvider>
  );
}
