import type { ReactElement } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { AppLogo } from "./AppLogo";
import { colors } from "../constants/theme";
import { fonts } from "../constants/typography";

type Props = {
  title: string;
  logoSize?: number;
};

export function HeaderBrand({ title, logoSize = 30 }: Props) {
  return (
    <View style={styles.row} accessibilityRole="header">
      <AppLogo size={logoSize} rounded />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

export function headerBrandTitle(title: string, logoSize?: number) {
  return () => <HeaderBrand title={title} logoSize={logoSize} />;
}

/** عنوان هدر با لوگو — فقط در PWA / وب. */
export function webHeaderTitle(title: string): {
  title?: string;
  headerTitle?: () => ReactElement;
} {
  if (Platform.OS === "web") {
    return { headerTitle: headerBrandTitle(title) };
  }
  return { title };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    maxWidth: 280,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 17,
    color: colors.foreground,
  },
});