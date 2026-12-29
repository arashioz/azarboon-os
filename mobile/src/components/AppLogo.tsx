import { Image, type ImageStyle, StyleSheet, View } from "react-native";
import { radius } from "../constants/theme";

const logoSource = require("../../assets/images/logo.png");

type Props = {
  size?: number;
  style?: ImageStyle;
  rounded?: boolean;
};

export function AppLogo({ size = 72, style, rounded = true }: Props) {
  return (
    <View
      style={[
        rounded && styles.rounded,
        { width: size, height: size, borderRadius: rounded ? radius.md : 0 },
      ]}
    >
      <Image
        source={logoSource}
        style={[{ width: size, height: size }, style]}
        resizeMode="contain"
        accessibilityLabel="لوگوی اذربون"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rounded: { overflow: "hidden" },
});