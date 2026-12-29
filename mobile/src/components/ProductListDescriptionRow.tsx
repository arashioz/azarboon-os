import { useEffect, useRef, useState } from "react";
import { Pressable, View, StyleSheet } from "react-native";
import { Audio } from "expo-av";
import { AppText } from "./AppText";
import { colors, radius, spacing } from "../constants/theme";
import { resolveApiBase } from "../lib/api-base";

type Props = {
  token: string | null;
  description: string | null | undefined;
  descriptionVoiceUrl: string | null | undefined;
  onPressVoice?: () => void;
};

export function ProductListDescriptionRow({
  token,
  description,
  descriptionVoiceUrl,
  onPressVoice,
}: Props) {
  const text = description?.trim();
  const hasVoice = Boolean(descriptionVoiceUrl?.trim());
  if (!text && !hasVoice) return null;

  return (
    <View style={styles.row}>
      {text ? (
        <AppText variant="caption" style={styles.text} numberOfLines={2}>
          {text}
        </AppText>
      ) : null}
      {hasVoice ? (
        <ListVoicePlay
          token={token}
          voiceUrl={descriptionVoiceUrl!}
          onBeforePlay={onPressVoice}
        />
      ) : null}
    </View>
  );
}

function ListVoicePlay({
  token,
  voiceUrl,
  onBeforePlay,
}: {
  token: string | null;
  voiceUrl: string;
  onBeforePlay?: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    return () => {
      void soundRef.current?.unloadAsync();
      soundRef.current = null;
    };
  }, []);

  async function toggle() {
    if (busy.current) return;
    onBeforePlay?.();
    busy.current = true;
    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded && status.isPlaying) {
          await soundRef.current.pauseAsync();
          setPlaying(false);
          return;
        }
        if (status.isLoaded) {
          await soundRef.current.playAsync();
          setPlaying(true);
          return;
        }
      }
      if (!token) return;
      const base = await resolveApiBase();
      const url = voiceUrl.startsWith("http")
        ? voiceUrl
        : `${base.replace(/\/api$/, "")}${voiceUrl}`;
      const { sound } = await Audio.Sound.createAsync({
        uri: url,
        headers: { Authorization: `Bearer ${token}` },
      });
      sound.setOnPlaybackStatusUpdate((s) => {
        if (s.isLoaded && s.didJustFinish) setPlaying(false);
      });
      soundRef.current = sound;
      await sound.playAsync();
      setPlaying(true);
    } finally {
      busy.current = false;
    }
  }

  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation?.();
        void toggle();
      }}
      style={[styles.voiceBtn, playing && styles.voiceBtnOn]}
      hitSlop={6}
    >
      <AppText variant="caption" style={styles.voiceLabel}>
        {playing ? "■" : "▶"} ویس
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: spacing.xs,
    marginTop: 4,
  },
  text: {
    flex: 1,
    textAlign: "right",
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  voiceBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  voiceBtnOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  voiceLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "600",
  },
});