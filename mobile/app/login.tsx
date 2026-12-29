import { useEffect, useState } from "react";
import { pingApiHealth, resolveApiBase } from "../src/lib/api-base";
import { AppLogo } from "../src/components/AppLogo";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Link } from "expo-router";
import { useAuth } from "../src/context/AuthContext";
import { AppText } from "../src/components/AppText";
import { Btn, Card, Field, Screen } from "../src/components/ui";
import { AppLoadingOverlay } from "../src/components/AppLoading";
import { colors, spacing } from "../src/constants/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("admin@azarboon.local");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiHint, setApiHint] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const u = await resolveApiBase();
        const ok = await pingApiHealth();
        setApiHint(ok ? u : `${u} (پاسخ نداد)`);
      } catch {
        setApiHint(null);
      }
    })();
  }, []);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen edges={["top", "bottom"]} style={styles.screen}>
      <AppLoadingOverlay visible={loading} label="در حال ورود…" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <AppLogo size={88} />
            <AppText variant="display" style={styles.brand}>
              اذربون
            </AppText>
            <AppText variant="caption" muted>
              ورود به پنل مدیریت — موبایل
            </AppText>
            {apiHint ? (
              <AppText variant="caption" muted style={styles.apiHint}>
                API: {apiHint}
              </AppText>
            ) : null}
          </View>

          <Card>
            <AppText variant="subtitle" style={styles.cardTitle}>
              ورود مدیر
            </AppText>
            <Field
              label="ایمیل"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="username"
            />
            <Field
              label="رمز عبور"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />
            {error ? (
              <AppText variant="caption" style={styles.error}>
                {error}
              </AppText>
            ) : null}
            <Btn label="ورود" onPress={() => void onSubmit()} loading={loading} />
          </Card>

          <Link href="/api-setup" asChild>
            <AppText variant="caption" style={styles.link}>
              تنظیم آدرس API قبل از ورود
            </AppText>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", paddingVertical: spacing.lg },
  hero: { alignItems: "center", marginBottom: spacing.lg },
  brand: { color: colors.primary, marginBottom: spacing.xs, marginTop: spacing.sm },
  apiHint: { marginTop: spacing.sm, textAlign: "center", fontSize: 11 },
  cardTitle: { marginBottom: spacing.md, textAlign: "right" },
  error: { color: colors.destructive, marginBottom: spacing.sm },
  link: {
    color: colors.primary,
    textAlign: "center",
    marginTop: spacing.md,
  },
});