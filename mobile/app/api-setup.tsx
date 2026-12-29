import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Platform } from "react-native";
import {
  getDefaultApiBase,
  pingApiHealth,
  resolveApiBase,
  setApiBaseOverride,
} from "../src/lib/api-base";
import { Btn, Card, Field, Muted, Screen, Title } from "../src/components/ui";

export default function ApiSetupScreen() {
  const router = useRouter();
  const [apiUrl, setApiUrl] = useState("");
  const [testMsg, setTestMsg] = useState<string | null>(null);

  useEffect(() => {
    void resolveApiBase().then(setApiUrl);
  }, []);

  return (
    <Screen>
      <ScrollView>
        <Title>آدرس سرور API</Title>
        <Card>
          <Muted>
            {Platform.OS === "web"
              ? "مرورگر: فقط https://IP-مک:8443 باز کنید — API خودکار همان /api است."
              : "Expo Go: http://IP-مک:4000/api (بدون https — گواهی self-signed روی اپ native کار نمی‌کند)."}
          </Muted>
          <Muted>پیش‌فرض env: {getDefaultApiBase()}</Muted>
          <Field
            label="API URL"
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
          />
          <Btn
            label="تست اتصال"
            variant="outline"
            onPress={async () => {
              await setApiBaseOverride(apiUrl.trim() || null);
              const ok = await pingApiHealth();
              setTestMsg(ok ? "اتصال OK" : "خطا — IP یا بک‌اند را چک کنید");
            }}
          />
          <Btn
            label="ذخیره و بازگشت"
            onPress={async () => {
              await setApiBaseOverride(apiUrl.trim() || null);
              router.back();
            }}
          />
          {testMsg ? <Muted>{testMsg}</Muted> : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}