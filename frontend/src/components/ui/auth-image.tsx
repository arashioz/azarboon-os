"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getToken } from "@/lib/auth-storage";
import {
  isPublicCatalogImageUrl,
  resolveImageFetchUrl,
} from "@/lib/image-url";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type AuthImageProps = {
  src: string;
  alt: string;
  className?: string;
};

export function AuthImage({ src, alt, className }: AuthImageProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;

    const url = resolveImageFetchUrl(src);
    const isPublic = isPublicCatalogImageUrl(url);
    const token = getToken();

    const headers: HeadersInit = {};
    if (!isPublic && token) {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(url, { headers, credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error("fail");
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        const objectUrl = URL.createObjectURL(blob);
        revoked = objectUrl;
        setBlobUrl(objectUrl);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [src]);

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground",
          className,
        )}
      >
        تصویر
      </div>
    );
  }

  if (!blobUrl) {
    return <Skeleton className={cn("rounded-lg", className)} />;
  }

  return (
    <Image
      src={blobUrl}
      alt={alt}
      width={256}
      height={256}
      unoptimized
      className={cn("rounded-lg object-cover", className)}
    />
  );
}