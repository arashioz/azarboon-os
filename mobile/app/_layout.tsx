import {
  Vazirmatn_400Regular,
  Vazirmatn_500Medium,
  Vazirmatn_600SemiBold,
  Vazirmatn_700Bold,
  useFonts,
} from "@expo-google-fonts/vazirmatn";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { I18nManager, View, StyleSheet, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { colors } from "../src/constants/theme";
import { StatusBar } from "expo-status-bar";
import { AppLoading } from "../src/components/AppLoading";

SplashScreen.preventAutoHideAsync().catch(() => {});

if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const onLogin = segments[0] === "login";
    const onApiSetup = segments[0] === "api-setup";
    if (!token && !onLogin && !onApiSetup) {
      router.replace("/login");
    } else if (token && onLogin) {
      router.replace("/(tabs)");
    }
  }, [token, loading, segments, router]);

  if (loading) {
    return <AppLoading label="در حال بارگذاری…" style={styles.loader} />;
  }
  return <>{children}</>;
}

function RootWithFonts() {
  const [fontsLoaded, fontError] = useFonts({
    Vazirmatn_400Regular,
    Vazirmatn_500Medium,
    Vazirmatn_600SemiBold,
    Vazirmatn_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return <AppLoading style={styles.loader} />;
  }

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <AuthGate>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen
            name="api-setup"
            options={{
              headerShown: true,
              title: "تنظیم API",
              headerTitleStyle: { fontFamily: "Vazirmatn_600SemiBold" },
              headerStyle: { backgroundColor: colors.background },
            }}
          />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </AuthGate>
    </AuthProvider>
  );
}

export default function RootLayout() {
  const wrapWeb = Platform.OS === "web";
  const inner = <RootWithFonts />;
  return (
    <SafeAreaProvider>
      {wrapWeb ? <View style={styles.webRoot}>{inner}</View> : inner}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webRoot: {
    flex: 1,
    height: "100%",
    maxHeight: "100dvh",
    overflow: "hidden",
  },
  loader: {
    flex: 1,
    backgroundColor: colors.background,
  },
});