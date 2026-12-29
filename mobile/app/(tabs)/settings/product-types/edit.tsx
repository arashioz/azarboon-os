import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Alert,
  View,
  Pressable,
} from "react-native";
import { useLocalSearchParams, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../../../../src/context/AuthContext";
import {
  apiDeleteProductType,
  apiGetProductType,
  apiUpdateProductType,
  type ProductTypeFieldDef,
  type ProductTypeFieldKind,
  type ProductTypeItem,
} from "../../../../src/lib/api-product-types";
import { AppText } from "../../../../src/components/AppText";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../../src/components/ui";
import {
  AppLoading,
  AppLoadingOverlay,
} from "../../../../src/components/AppLoading";
import { colors, radius, spacing } from "../../../../src/constants/theme";

const KINDS: { id: ProductTypeFieldKind; label: string }[] = [
  { id: "suggest", label: "پیشنهادی" },
  { id: "text", label: "متن" },
  { id: "boolean", label: "دارد/ندارد" },
];

export default function ProductTypeEditScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const [item, setItem] = useState<ProductTypeItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newKind, setNewKind] = useState<ProductTypeFieldKind>("suggest");

  const load = useCallback(async () => {
    if (!token || !slug) return;
    const res = await apiGetProductType(token, slug);
    setItem(res.item);
  }, [token, slug]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  function setFields(fields: ProductTypeFieldDef[]) {
    if (!item) return;
    setItem({ ...item, fields });
  }

  function addField() {
    if (!item || !newLabel.trim()) return;
    const key = `f_${Date.now().toString(36)}`;
    setFields([
      ...item.fields,
      {
        key,
        label: newLabel.trim(),
        kind: newKind,
        suggestions: newKind === "suggest" ? [] : [],
        required: false,
      },
    ]);
    setNewLabel("");
  }

  function removeField(key: string) {
    if (!item) return;
    setFields(item.fields.filter((f) => f.key !== key));
  }

  function updateField(key: string, patch: Partial<ProductTypeFieldDef>) {
    if (!item) return;
    setFields(
      item.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    );
  }

  function confirmDelete() {
    if (!item?.canDelete) {
      Alert.alert("حذف نشد", "دستهٔ درب همیشه باید در سیستم بماند.");
      return;
    }
    Alert.alert(
      "حذف دسته",
      `«${item.name}» حذف شود؟ اگر محصول یا QR داشته باشد امکان حذف نیست.`,
      [
        { text: "انصراف", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: () => {
            if (!token || !item) return;
            void (async () => {
              try {
                await apiDeleteProductType(token, item.slug);
                router.back();
              } catch (e) {
                Alert.alert(
                  "خطا",
                  e instanceof Error ? e.message : "حذف ناموفق",
                );
              }
            })();
          },
        },
      ],
    );
  }

  async function save() {
    if (!token || !item) return;
    setSaving(true);
    try {
      const res = await apiUpdateProductType(token, item.slug, {
        name: item.name,
        sortOrder: item.sortOrder,
        fields: item.fields,
      });
      setItem(res.item);
      Alert.alert("ذخیره شد");
    } catch (e) {
      Alert.alert("خطا", e instanceof Error ? e.message : "ناموفق");
    } finally {
      setSaving(false);
    }
  }

  if (!item) {
    return (
      <Screen>
        <AppLoading label="بارگذاری دسته…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={saving} label="در حال ذخیره…" />
      <ScrollView keyboardShouldPersistTaps="handled">
        <Card>
          <Field
            label="نام دسته"
            value={item.name}
            onChangeText={(name) => setItem({ ...item, name })}
          />
        </Card>
        {item.fields.map((f) => (
          <Card key={f.key}>
            <AppText variant="subtitle" style={styles.fieldTitle}>
              {f.label}
            </AppText>
            <Field
              label="برچسب"
              value={f.label}
              onChangeText={(label) => updateField(f.key, { label })}
            />
            <View style={styles.kindRow}>
              {KINDS.map((k) => (
                <Btn
                  key={k.id}
                  label={k.label}
                  compact
                  variant={f.kind === k.id ? "primary" : "outline"}
                  onPress={() => updateField(f.key, { kind: k.id })}
                />
              ))}
            </View>
            {f.kind === "suggest" ? (
              <Field
                label="پیشنهادها (با ، جدا)"
                value={(f.suggestions ?? []).join("، ")}
                onChangeText={(raw) =>
                  updateField(f.key, {
                    suggestions: raw
                      .split(/[،,]/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                multiline
              />
            ) : null}
            <Btn
              label="حذف فیلد"
              variant="ghost"
              onPress={() => removeField(f.key)}
            />
          </Card>
        ))}
        <Card>
          <Title>فیلد جدید</Title>
          <Field label="برچسب" value={newLabel} onChangeText={setNewLabel} />
          <View style={styles.kindRow}>
            {KINDS.map((k) => (
              <Pressable
                key={k.id}
                onPress={() => setNewKind(k.id)}
                style={[styles.kindChip, newKind === k.id && styles.kindChipOn]}
              >
                <AppText variant="caption">{k.label}</AppText>
              </Pressable>
            ))}
          </View>
          <Btn label="افزودن فیلد" variant="outline" onPress={addField} />
        </Card>
        <Btn label="ذخیره دسته" onPress={() => void save()} loading={saving} />
        {item.canDelete !== false ? (
          <Btn
            label="حذف این دسته"
            variant="outline"
            onPress={confirmDelete}
          />
        ) : (
          <Muted>دستهٔ درب قابل حذف نیست؛ فقط ویرایش فیلدها.</Muted>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fieldTitle: { textAlign: "right", marginBottom: spacing.sm },
  kindRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 6,
    marginVertical: spacing.sm,
  },
  kindChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kindChipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
});