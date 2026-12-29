"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import { getToken } from "@/lib/auth-storage";
import { resolveApiBase } from "@/lib/api-base";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Props = {
  productId?: string;
  existingVoiceUrl: string | null;
  pendingFile: File | null;
  onPendingFile: (file: File | null) => void;
  clearVoice: boolean;
  onClearVoice: (clear: boolean) => void;
};

export function DescriptionVoiceField({
  productId,
  existingVoiceUrl,
  pendingFile,
  onPendingFile,
  clearVoice,
  onClearVoice,
}: Props) {
  const [recording, setRecording] = useState(false);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;

    async function load() {
      if (pendingFile) {
        const url = URL.createObjectURL(pendingFile);
        revoked = url;
        setPlaybackUrl(url);
        return;
      }
      if (clearVoice || !existingVoiceUrl) {
        setPlaybackUrl(null);
        return;
      }
      const token = getToken();
      if (!token) return;
      const base = resolveApiBase();
      const url = existingVoiceUrl.startsWith("http")
        ? existingVoiceUrl
        : `${base.replace(/\/api$/, "")}${existingVoiceUrl}`;
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("fail");
        const blob = await res.blob();
        if (cancelled) return;
        const blobUrl = URL.createObjectURL(blob);
        revoked = blobUrl;
        setPlaybackUrl(blobUrl);
      } catch {
        if (!cancelled) setPlaybackUrl(null);
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [pendingFile, existingVoiceUrl, clearVoice]);

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      const file = new File([blob], `voice-${Date.now()}.webm`, {
        type: "audio/webm",
      });
      onPendingFile(file);
      onClearVoice(false);
    };
    mediaRef.current = recorder;
    recorder.start();
    setRecording(true);
  }

  function stopRecording() {
    mediaRef.current?.stop();
    mediaRef.current = null;
    setRecording(false);
  }

  function removeVoice() {
    onPendingFile(null);
    onClearVoice(true);
  }

  const hasVoice = Boolean(playbackUrl) && !clearVoice;

  return (
    <div className="space-y-2">
      <Label>توضیحات صوتی (ویس)</Label>
      <div className="flex flex-wrap items-center gap-2">
        {!recording ? (
          <Button type="button" variant="outline" size="sm" onClick={() => void startRecording()}>
            <Mic className="ms-1 size-4" />
            ضبط ویس
          </Button>
        ) : (
          <Button type="button" variant="destructive" size="sm" onClick={stopRecording}>
            <Square className="ms-1 size-4" />
            توقف ضبط
          </Button>
        )}
        {hasVoice ? (
          <Button type="button" variant="ghost" size="sm" onClick={removeVoice}>
            <Trash2 className="ms-1 size-4" />
            حذف ویس
          </Button>
        ) : null}
      </div>
      {hasVoice && playbackUrl ? (
        <audio controls src={playbackUrl} className="w-full max-w-md" />
      ) : (
        <p className="text-xs text-muted-foreground">
          {productId
            ? "می‌توانید برای این محصول یک پیام صوتی در توضیحات ضبط کنید."
            : "پس از ذخیره محصول، ویس همراه فرم ارسال می‌شود."}
        </p>
      )}
    </div>
  );
}