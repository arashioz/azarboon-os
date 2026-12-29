import { Stack } from "expo-router";
import { Platform } from "react-native";
import { webHeaderTitle } from "../../../src/components/HeaderBrand";
import { colors } from "../../../src/constants/theme";
import { fonts } from "../../../src/constants/typography";

export default function WarehouseLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
          ...(Platform.OS === "web"
            ? { position: "sticky", top: 0, zIndex: 900 }
            : {}),
        },
        headerShadowVisible: false,
        headerTintColor: colors.foreground,
        headerTitleAlign: "center",
        headerTitleStyle: { fontFamily: fonts.semiBold, fontSize: 17 },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ ...webHeaderTitle("انبار") }} />
      <Stack.Screen
        name="inventory"
        options={{ ...webHeaderTitle("موجودی") }}
      />
      <Stack.Screen name="create" options={{ ...webHeaderTitle("ساخت QR") }} />
      <Stack.Screen
        name="labels"
        options={{ ...webHeaderTitle("برچسب‌های QR") }}
      />
      <Stack.Screen name="scan" options={{ ...webHeaderTitle("اسکن QR") }} />
      <Stack.Screen
        name="link"
        options={{ ...webHeaderTitle("اتصال به محصول") }}
      />
    </Stack>
  );
}