import { Stack } from "expo-router";
import { Platform } from "react-native";
import { webHeaderTitle } from "../../../src/components/HeaderBrand";
import { colors } from "../../../src/constants/theme";
import { fonts } from "../../../src/constants/typography";

export default function ProductsLayout() {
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
      <Stack.Screen name="index" options={{ ...webHeaderTitle("محصولات") }} />
      <Stack.Screen name="new" options={{ ...webHeaderTitle("محصول جدید") }} />
      <Stack.Screen
        name="[id]"
        options={{ ...webHeaderTitle("ویرایش محصول") }}
      />
    </Stack>
  );
}