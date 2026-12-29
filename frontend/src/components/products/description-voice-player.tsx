"use client";

import { useEffect, useState } from "react";
import { getToken } from "@/lib/auth-storage";
import { resolveApiBase } from "@/lib/api-base";
import { Label } from "@/components/ui/label";

type Props = {
  productId: string;
  voiceUrl: string | null;
};

export function DescriptionVoicePlayer({ productId, voiceUrl }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;

    async function load() {
      if (!voiceUrl) {
        setSrc(null);
        return;
      }
      const token = getToken();
      if (!token) return;
      const base = resolveApiBase();
      const url = voiceUrl.startsWith("http")
        ? voiceUrl
        : `${base.replace(/\/api$/, "")}${voiceUrl}`;
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("fail");
        const blob = await res.blob();
        if (cancelled) return;
        const blobUrl = URL.createObjectURL(blob);
        revoked = blobUrl;
        setSrc(blobUrl);
      } catch {
        if (!cancelled) setSrc(null);
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [voiceUrl, productId]);

  if (!voiceUrl) return null;

  return (
    <div className="mt-4 space-y-2">
      <Label>توضیحات صوتی</Label>
      {src ? (
        <audio controls src={src} className="w-full max-w-md" />
      ) : (
        <p className="text-xs text-muted-foreground">در حال بارگذاری ویس…</p>
      )}
    </div>
  );
}