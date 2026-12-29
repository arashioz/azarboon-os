import { useEffect, useState } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  getDefaultApiBase,
  resolveApiBase,
  setApiBaseOverride,
} from "../../../src/lib/api-base";
import {
  apiGetFieldOptions,
  apiSetFieldOptions,
} from "../../../src/lib/api-products";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../src/components/ui";
import { colors } from "../../../src/constants/theme";

export default function SettingsScreen() {
  const { token, user, logout } = useAuth();
  const router = useRouter();
  const [apiUrl, setApiUrl] = useState("");
  const [colorOptions, setColorOptions] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void resolveApiBase().then(setApiUrl);
  }, []);

  useEffect(() => {
    if (!token) return;
    void apiGetFieldOptions(token).then((res) => {
      setColorOptions((res.options.color ?? []).join("، "));
    });
  }, [token]);

  async function saveApi() {
    await setApiBaseOverride(apiUrl.trim() || null);
    setMsg("آدرس API ذخیره شد.");
  }

  async function saveColors() {
    if (!token) return;
    const values = colorOptions
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    await apiSetFieldOptions(token, "color", values);
    setMsg("پالت رنگ بروز شد.");
  }

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <Screen>
      <ScrollView>
        <Title>تنظیمات</Title>
        <Muted>{user?.email}</Muted>
        {token ? (
          <Card>
            <Title>مدیریت محصول</Title>
            <Muted>
              دسته‌ها (درب، قفل، …) و فیلدهای فرم هر دسته را اینجا تعریف
              کنید؛ ساخت QR و ثبت محصول از همین فیلدها استفاده می‌کند.
            </Muted>
            <Btn
              label="دسته‌ها و فیلدهای محصول"
              onPress={() =>
                router.push("/(tabs)/settings/product-types/")
              }
            />
          </Card>
        ) : null}
        <Card>
          <Muted>پیش‌فرض: {getDefaultApiBase()}</Muted>
          <Muted>مرورگر: https://IP:8443 — Expo Go: http://IP:4000/api</Muted>
          <Field
            label="آدرس API"
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
          />
          <Btn label="ذخیره API" variant="outline" onPress={() => void saveApi()} />
        </Card>
        {token ? (
          <Card>
            <Field
              label="گزینه‌های رنگ (با ، جدا)"
              value={colorOptions}
              onChangeText={setColorOptions}
              multiline
            />
            <Btn
              label="ذخیره فیلد رنگ"
              variant="outline"
              onPress={() => void saveColors()}
            />
          </Card>
        ) : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        <Btn label="خروج" variant="outline" onPress={() => void onLogout()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  msg: { color: colors.primary, textAlign: "right", marginBottom: 12 },
});