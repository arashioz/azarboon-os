import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  Image,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuthImage } from "./AuthImage";
import { AppText } from "./AppText";
import { colors, spacing } from "../constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  imageUrl: string | null;
  localUri?: string | null;
  title?: string;
};

export function ImagePreviewModal({
  visible,
  onClose,
  imageUrl,
  localUri,
  title,
}: Props) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * 0.94, height * 0.7, 480);
  const uri = localUri ?? imageUrl;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.closeHit} onPress={onClose}>
          <Ionicons name="close" size={28} color={colors.primaryForeground} />
        </Pressable>
        <View style={styles.content}>
          {title ? (
            <AppText variant="title" style={styles.title}>
              {title}
            </AppText>
          ) : null}
          {uri ? (
            localUri ? (
              <Image
                source={{ uri: localUri }}
                style={{ width: size, height: size, borderRadius: 12 }}
                resizeMode="contain"
              />
            ) : (
              <AuthImage
                src={imageUrl!}
                style={{ width: size, height: size, borderRadius: 12 }}
              />
            )
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(45, 35, 28, 0.94)",
    justifyContent: "center",
    padding: spacing.md,
  },
  closeHit: {
    position: "absolute",
    top: 48,
    left: spacing.md,
    zIndex: 2,
    padding: 8,
  },
  content: { alignItems: "center", gap: spacing.sm },
  title: { color: colors.primaryForeground, textAlign: "center" },
});