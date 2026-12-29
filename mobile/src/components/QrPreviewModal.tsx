import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuthImage } from "./AuthImage";
import { AppText } from "./AppText";
import { Btn } from "./ui";
import { colors, spacing } from "../constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  imageUrl: string | null;
  title: string;
  subtitle?: string | null;
  onPrint?: () => void;
  printing?: boolean;
};

export function QrPreviewModal({
  visible,
  onClose,
  imageUrl,
  title,
  subtitle,
  onPrint,
  printing,
}: Props) {
  const { width, height } = useWindowDimensions();
  const qrSize = Math.min(width * 0.92, height * 0.55, 420);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.closeHit} onPress={onClose}>
          <Ionicons name="close" size={28} color={colors.primaryForeground} />
        </Pressable>
        <View style={styles.content}>
          <AppText variant="title" style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" muted style={styles.sub}>
              {subtitle}
            </AppText>
          ) : null}
          {imageUrl ? (
            <AuthImage
              src={imageUrl}
              style={{ width: qrSize, height: qrSize, borderRadius: 12 }}
            />
          ) : null}
          {onPrint ? (
            <View style={styles.printBtn}>
              <Btn label="چاپ" onPress={onPrint} loading={printing} />
            </View>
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
  sub: { color: "#e8dfd0", textAlign: "center", marginBottom: spacing.sm },
  printBtn: { marginTop: spacing.md, minWidth: 160 },
});