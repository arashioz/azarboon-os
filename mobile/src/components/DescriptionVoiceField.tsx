import { useEffect, useRef, useState } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { Audio } from "expo-av";
import { AppText } from "./AppText";
import { Btn, Card, Title } from "./ui";
import { colors, spacing } from "../constants/theme";
import { resolveApiBase } from "../lib/api-base";
import type { PickedImage } from "../lib/api-products";

export type VoicePick = PickedImage;

type Props = {
  token: string | null;
  existingVoiceUrl: string | null;
  pending: VoicePick | null;
  onPending: (file: VoicePick | null) => void;
  clearVoice: boolean;
  onClearVoice: (v: boolean) => void;
};

export function DescriptionVoiceField({
  token,
  existingVoiceUrl,
  pending,
  onPending,
  clearVoice,
  onClearVoice,
}: Props) {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    return () => {
      void sound?.unloadAsync();
    };
  }, [sound]);

  function micDeniedMessage(): string {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (!window.isSecureContext) {
        return "ضبط ویس فقط با HTTPS باز شود (مثلاً https://IP/m/).";
      }
      return (
        "اجازه میکروفون داده نشد. در مرورگر: قفل کنار آدرس → میکروفون → Allow. " +
        "روی آیفون اگر از آیکن Home استفاده می‌کنید، یک‌بار از Safari همان آدرس را باز کنید."
      );
    }
    return "اجازه میکروفون داده نشد.";
  }

  async function start() {
    if (busy.current) return;
    busy.current = true;
    setStatus(null);
    try {
      if (
        Platform.OS === "web" &&
        typeof navigator !== "undefined" &&
        !navigator.mediaDevices?.getUserMedia
      ) {
        setStatus("مرورگر از ضبط صوت پشتیبانی نمی‌کند.");
        return;
      }
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        setStatus(micDeniedMessage());
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      await rec.startAsync();
      setRecording(rec);
      onClearVoice(false);
    } catch (e) {
      const name =
        e && typeof e === "object" && "name" in e
          ? String((e as { name?: string }).name)
          : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus(micDeniedMessage());
      } else {
        setStatus("شروع ضبط ناموفق بود.");
      }
    } finally {
      busy.current = false;
    }
  }

  async function stop() {
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setRecording(null);
    if (!uri) return;
    const name =
      Platform.OS === "ios" ? `voice-${Date.now()}.m4a` : `voice-${Date.now()}.webm`;
    onPending({
      uri,
      name,
      type: Platform.OS === "ios" ? "audio/m4a" : "audio/webm",
    });
  }

  async function play() {
    await sound?.unloadAsync();
    setSound(null);
    let uri = pending?.uri;
    if (!uri && existingVoiceUrl && !clearVoice && token) {
      const base = await resolveApiBase();
      const url = existingVoiceUrl.startsWith("http")
        ? existingVoiceUrl
        : `${base.replace(/\/api$/, "")}${existingVoiceUrl}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setStatus("پخش ویس ناموفق بود.");
        return;
      }
      const blob = await res.blob();
      uri = URL.createObjectURL(blob);
    }
    if (!uri) return;
    const { sound: s } = await Audio.Sound.createAsync({ uri });
    setSound(s);
    await s.playAsync();
  }

  function remove() {
    onPending(null);
    onClearVoice(true);
    void sound?.unloadAsync();
    setSound(null);
  }

  const hasVoice = Boolean(pending) || (Boolean(existingVoiceUrl) && !clearVoice);

  return (
    <Card>
      <Title>توضیحات صوتی</Title>
      <View style={styles.actions}>
        {recording ? (
          <Btn label="توقف ضبط" variant="outline" onPress={() => void stop()} />
        ) : (
          <Btn label="ضبط ویس" variant="outline" onPress={() => void start()} />
        )}
        {hasVoice ? (
          <>
            <Btn label="پخش" variant="ghost" onPress={() => void play()} />
            <Btn label="حذف ویس" variant="ghost" onPress={remove} />
          </>
        ) : null}
      </View>
      {status ? (
        <AppText variant="caption" style={styles.err}>
          {status}
        </AppText>
      ) : (
        <AppText variant="caption" muted>
          ویس همراه توضیحات متنی ذخیره می‌شود.
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.xs, marginBottom: spacing.sm },
  err: { color: colors.destructive },
});