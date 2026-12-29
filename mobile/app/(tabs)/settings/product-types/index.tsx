import { useCallback, useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  Alert,
  Pressable,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "../../../../src/context/AuthContext";
import {
  apiCreateProductType,
  apiListProductTypes,
  type ProductTypeItem,
} from "../../../../src/lib/api-product-types";
import { AppText } from "../../../../src/components/AppText";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../../src/components/ui";
import { colors, radius, spacing } from "../../../../src/constants/theme";

export default function ProductTypesListScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<ProductTypeItem[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiListProductTypes(token);
    setItems(res.items);
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function createType() {
    if (!token || !newName.trim()) return;
    setLoading(true);
    try {
      await apiCreateProductType(token, {
        name: newName.trim(),
        fields: [
          {
            key: "model",
            label: "مدل / نام",
            kind: "suggest",
            legacyKey: "model",
            suggestions: [],
            required: true,
          },
        ],
      });
      setNewName("");
      await load();
    } catch (e) {
      Alert.alert("خطا", e instanceof Error ? e.message : "ناموفق");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Card>
          <Title>دسته جدید</Title>
          <Field
            label="نام دسته"
            value={newName}
            onChangeText={setNewName}
            placeholder="مثلاً یراق، دستگیره…"
          />
          <Btn
            label="افزودن دسته"
            onPress={() => void createType()}
            loading={loading}
          />
        </Card>
        <Muted>روی هر دسته بزنید تا فیلدها را ویرایش کنید.</Muted>
        {items.map((t) => (
          <Pressable
            key={t.slug}
            style={styles.row}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/settings/product-types/edit",
                params: { slug: t.slug },
              })
            }
          >
            <View style={styles.rowBody}>
              <AppText variant="subtitle">{t.name}</AppText>
              <AppText variant="caption" muted>
                {t.fields.length} فیلد — {t.slug}
                {t.canDelete === false ? " · پایه (درب)" : " · قابل حذف"}
              </AppText>
            </View>
            <AppText variant="caption" style={styles.chev}>
              ‹
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    marginBottom: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  rowBody: { flex: 1, alignItems: "flex-end" },
  chev: { color: colors.muted, fontSize: 22, paddingHorizontal: 8 },
});