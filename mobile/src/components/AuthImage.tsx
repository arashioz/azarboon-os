import { useEffect, useState } from "react";
import { View, StyleSheet, type ImageStyle, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { useAuth } from "../context/AuthContext";
import { resolveApiBase, resolveImageUrl } from "../lib/api-base";
import { colors } from "../constants/theme";

type AuthImageProps = {
  src: string;
  style?: ImageStyle;
  containerStyle?: ViewStyle;
};

export function AuthImage({ src, style, containerStyle }: AuthImageProps) {
  const { token } = useAuth();
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const base = await resolveApiBase();
      const url = resolveImageUrl(base, src);
      if (!cancelled) setUri(url);
    })();
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!uri || !token) {
    return (
      <View
        style={[styles.placeholder, containerStyle, style as ViewStyle]}
      />
    );
  }

  return (
    <Image
      source={{ uri, headers: { Authorization: `Bearer ${token}` } }}
      style={[styles.image, style]}
      contentFit="cover"
    />
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.border },
  placeholder: { backgroundColor: colors.border },
});