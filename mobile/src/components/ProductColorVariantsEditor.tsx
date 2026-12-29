import { useState } from "react";
import {
  View,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { PickedImage } from "../lib/api-products";
import type { ColorVariantDraft } from "../lib/product-display";
import { swatchForColor } from "../lib/color-palette";
import { AuthImage } from "./AuthImage";
import { ImagePreviewModal } from "./ImagePreviewModal";
import { AppText } from "./AppText";
import { Btn, Field } from "./ui";
import { colors, radius, spacing } from "../constants/theme";

type Props = {
  variants: ColorVariantDraft[];
  onChange: (variants: ColorVariantDraft[]) => void;
  colorOptions: string[];
  activeColor: string | null;
  onActiveColorChange: (color: string | null) => void;
};

export function ProductColorVariantsEditor({
  variants,
  onChange,
  colorOptions,
  activeColor,
  onActiveColorChange,
}: Props) {
  const [customColor, setCustomColor] = useState("");
  const [preview, setPreview] = useState<{
    url: string | null;
    local: string | null;
  } | null>(null);
  const used = new Set(variants.map((v) => v.color));
  const available = colorOptions.filter((c) => !used.has(c));
  const active =
    variants.find((v) => v.color === activeColor) ?? variants[0] ?? null;

  function updateActive(patch: Partial<ColorVariantDraft>) {
    if (!active) return;
    onChange(
      variants.map((v) => (v.color === active.color ? { ...v, ...patch } : v)),
    );
  }

  function addColor(color: string) {
    const c = color.trim();
    if (!c || used.has(c)) return;
    const next = [...variants, { color: c, files: [], existingImages: [] }];
    onChange(next);
    onActiveColorChange(c);
    setCustomColor("");
  }

  function removeColor(color: string) {
    if (variants.length <= 1) return;
    const next = variants.filter((v) => v.color !== color);
    onChange(next);
    if (activeColor === color) {
      onActiveColorChange(next[0]?.color ?? null);
    }
  }

  async function pickImages() {
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      quality: 0.85,
      mediaTypes: ["images"],
    });
    if (res.canceled || !active) return;
    const picked: PickedImage[] = res.assets.map((a, i) => ({
      uri: a.uri,
      name: a.fileName ?? `photo-${Date.now()}-${i}.jpg`,
      type: a.mimeType ?? "image/jpeg",
    }));
    updateActive({ files: [...active.files, ...picked] });
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" muted>
        پالت رنگ — برای هر رنگ گالری جدا
      </AppText>

      <View style={styles.chips}>
        {variants.map((v) => {
          const selected = activeColor === v.color;
          return (
            <View key={v.color} style={styles.chipRow}>
              <Pressable
                onPress={() => onActiveColorChange(v.color)}
                style={[styles.chip, selected && styles.chipActive]}
              >
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: swatchForColor(v.color) },
                  ]}
                />
                <AppText variant="caption">
                  {v.color} ({v.existingImages.length + v.files.length})
                </AppText>
              </Pressable>
              {variants.length > 1 ? (
                <Pressable
                  onPress={() => removeColor(v.color)}
                  hitSlop={8}
                  style={styles.remove}
                >
                  <AppText variant="caption" style={styles.removeText}>
                    ×
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>

      {available.length > 0 ? (
        <View style={styles.addRow}>
          {available.slice(0, 6).map((c) => (
            <Btn
              key={c}
              label={`+ ${c}`}
              compact
              variant="outline"
              onPress={() => addColor(c)}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.customRow}>
        <Field
          label="رنگ دلخواه (متن)"
          value={customColor}
          onChangeText={setCustomColor}
          placeholder="مثلاً کرم مات"
        />
        <Btn
          label="افزودن رنگ"
          variant="secondary"
          compact
          onPress={() => addColor(customColor)}
        />
      </View>

      {active ? (
        <View>
          <AppText variant="label" muted style={styles.galleryTitle}>
            گالری «{active.color}»
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.gallery}>
              {active.existingImages.map((src) => (
                <View key={src} style={styles.thumbWrap}>
                  <Pressable onPress={() => setPreview({ url: src, local: null })}>
                    <AuthImage src={src} style={styles.thumb} />
                  </Pressable>
                  <Pressable
                    style={styles.thumbRemove}
                    onPress={() =>
                      updateActive({
                        existingImages: active.existingImages.filter(
                          (u) => u !== src,
                        ),
                      })
                    }
                    hitSlop={8}
                  >
                    <AppText variant="caption" style={styles.thumbRemoveText}>
                      ×
                    </AppText>
                  </Pressable>
                </View>
              ))}
              {active.files.map((f) => (
                <View key={f.uri} style={styles.thumbWrap}>
                  <Pressable
                    onPress={() => setPreview({ url: null, local: f.uri })}
                  >
                    <Image source={{ uri: f.uri }} style={styles.thumb} />
                  </Pressable>
                  <Pressable
                    style={styles.thumbRemove}
                    onPress={() =>
                      updateActive({
                        files: active.files.filter((x) => x.uri !== f.uri),
                      })
                    }
                    hitSlop={8}
                  >
                    <AppText variant="caption" style={styles.thumbRemoveText}>
                      ×
                    </AppText>
                  </Pressable>
                </View>
              ))}
            </View>
          </ScrollView>
          <Btn
            label="افزودن عکس به این رنگ"
            variant="outline"
            onPress={() => void pickImages()}
          />
        </View>
      ) : (
        <AppText variant="caption" muted>
          یک رنگ اضافه کنید.
        </AppText>
      )}
      <ImagePreviewModal
        visible={!!preview}
        onClose={() => setPreview(null)}
        imageUrl={preview?.url ?? null}
        localUri={preview?.local ?? null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  chips: { flexDirection: "row-reverse", flexWrap: "wrap", gap: spacing.xs },
  chipRow: { flexDirection: "row-reverse", alignItems: "center" },
  chip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginVertical: 2,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  remove: { paddingHorizontal: 6 },
  removeText: { color: colors.destructive, fontSize: 18 },
  addRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 4 },
  customRow: { marginTop: spacing.xs },
  galleryTitle: { marginBottom: spacing.xs },
  gallery: {
    flexDirection: "row-reverse",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  thumbWrap: { position: "relative" },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  thumbRemove: {
    position: "absolute",
    top: -4,
    left: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.destructive,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbRemoveText: { color: "#fff", fontWeight: "700", lineHeight: 18 },
});