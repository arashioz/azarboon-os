import type { ComponentProps } from "react";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { webHeaderTitle } from "../../src/components/HeaderBrand";
import { colors } from "../../src/constants/theme";
import { fonts } from "../../src/constants/typography";

const tabLabel = {
  fontFamily: fonts.medium,
  fontSize: 11,
};

const headerTitle = {
  fontFamily: fonts.semiBold,
  fontSize: 17,
};

const TAB_BAR_H = Platform.OS === "ios" ? 88 : 64;

const webTabBarStyle =
  Platform.OS === "web"
    ? ({
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
      } as const)
    : {};

type IonName = ComponentProps<typeof Ionicons>["name"];

function tabIcon(name: IonName, focusedName: IonName) {
  return ({
    color,
    size,
    focused,
  }: {
    color: string;
    size: number;
    focused: boolean;
  }) => (
    <Ionicons
      name={focused ? focusedName : name}
      size={size}
      color={color}
    />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          ...(Platform.OS === "web"
            ? { position: "sticky", top: 0, zIndex: 900 }
            : {}),
        },
        headerTitleStyle: headerTitle,
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: tabLabel,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          height: TAB_BAR_H,
          paddingTop: 6,
          ...webTabBarStyle,
        },
        sceneStyle: {
          backgroundColor: colors.background,
          ...(Platform.OS === "web"
            ? { paddingBottom: TAB_BAR_H, flex: 1, overflow: "hidden" }
            : {}),
        },
        ...(Platform.OS === "web"
          ? {
              sceneContainerStyle: {
                flex: 1,
                overflow: "hidden",
                maxHeight: "100%",
              },
            }
          : {}),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarLabel: "خانه",
          tabBarIcon: tabIcon("home-outline", "home"),
          ...webHeaderTitle("خانه"),
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          tabBarLabel: "محصولات",
          headerShown: false,
          tabBarIcon: tabIcon("cube-outline", "cube"),
        }}
      />
      <Tabs.Screen
        name="warehouse"
        options={{
          tabBarLabel: "انبار",
          headerShown: false,
          tabBarIcon: tabIcon("barcode-outline", "barcode"),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          tabBarLabel: "مشتریان",
          tabBarIcon: tabIcon("people-outline", "people"),
          ...webHeaderTitle("مشتریان"),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "بیشتر",
          tabBarLabel: "بیشتر",
          headerShown: false,
          tabBarIcon: tabIcon("settings-outline", "settings"),
        }}
      />
    </Tabs>
  );
}