import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";
import { AppLogo } from "../../src/components/AppLogo";
import { AppText } from "../../src/components/AppText";
import { Btn, Card, Screen, Title } from "../../src/components/ui";
import { spacing } from "../../src/constants/theme";

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <AppLogo size={56} style={styles.homeLogo} />
        <Title>سلام، {user?.displayName ?? "مدیر"}</Title>
        <AppText variant="caption" muted style={styles.lead}>
          دسترسی سریع به همان API اذربون OS
        </AppText>
        <Card>
          <Btn
            label="محصولات"
            variant="outline"
            onPress={() => router.push("/(tabs)/products")}
          />
          <Btn
            label="برچسب و اسکن QR"
            variant="outline"
            onPress={() => router.push("/(tabs)/warehouse")}
          />
          <Btn
            label="اسکن با دوربین"
            onPress={() => router.push("/(tabs)/warehouse/scan")}
          />
          <Btn
            label="مشتریان"
            variant="outline"
            onPress={() => router.push("/(tabs)/customers")}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  homeLogo: { alignSelf: "center", marginBottom: spacing.sm },
  lead: { marginBottom: spacing.md },
});