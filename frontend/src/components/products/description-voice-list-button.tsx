"use client";

import { useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { getToken } from "@/lib/auth-storage";
import { resolveApiBase } from "@/lib/api-base";
import { cn } from "@/lib/utils";

type Props = {
  voiceUrl: string | null | undefined;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
};

export function DescriptionVoiceListButton({
  voiceUrl,
  className,
  onClick,
}: Props) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const voiceSrc = voiceUrl?.trim() ?? "";
  if (!voiceSrc) return null;

  async function toggle(e: React.MouseEvent) {
    onClick?.(e);
    e.stopPropagation();
    e.preventDefault();
    if (playing && audioRef.current) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }
    const token = getToken();
    if (!token) return;
    const base = resolveApiBase();
    const url = voiceSrc.startsWith("http")
      ? voiceSrc
      : `${base.replace(/\/api$/, "")}${voiceSrc}`;
    try {
      if (!audioRef.current) {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = blobUrl;
        const audio = new Audio(blobUrl);
        audio.onended = () => setPlaying(false);
        audioRef.current = audio;
      }
      await audioRef.current.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }

  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[0.65rem] font-medium text-primary",
        playing && "border-primary/40 bg-secondary",
        className,
      )}
      onClick={(e) => void toggle(e)}
      aria-label="پخش ویس توضیحات"
    >
      {playing ? (
        <Square className="size-3 fill-current" />
      ) : (
        <Volume2 className="size-3" />
      )}
      ویس
    </button>
  );
}