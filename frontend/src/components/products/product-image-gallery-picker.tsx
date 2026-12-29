"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { AuthImage } from "@/components/ui/auth-image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_IMAGES = 6;

type ProductImageGalleryPickerProps = {
  files: File[];
  onChange: (files: File[]) => void;
  existingUrls?: string[];
  max?: number;
  className?: string;
};

export function ProductImageGalleryPicker({
  files,
  onChange,
  existingUrls = [],
  max = MAX_IMAGES,
  className,
}: ProductImageGalleryPickerProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [files]);

  function appendFiles(incoming: FileList | null) {
    if (!incoming?.length) return;
    const merged = [...files, ...Array.from(incoming)].slice(
      0,
      Math.max(0, max - existingUrls.length),
    );
    onChange(merged);
  }

  function removeAt(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  const totalCount = files.length + existingUrls.length;
  const canAdd = totalCount < max;
  const hasAny = totalCount > 0;

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-sm text-muted-foreground">
        گالری این رنگ — حداقل یک عکس. تا {max} تصویر.
      </p>

      {hasAny ? (
        <div className="grid grid-cols-4 auto-rows-[minmax(4.5rem,1fr)] gap-2">
          {existingUrls.map((src, index) => (
            <div
              key={src}
              className={cn(
                "relative overflow-hidden rounded-xl border border-border bg-muted/40",
                index === 0 ? "col-span-2 row-span-2 min-h-[11rem]" : "aspect-square",
              )}
            >
              <AuthImage
                src={src}
                alt={`ذخیره‌شده ${index + 1}`}
                className="size-full object-cover"
              />
            </div>
          ))}
          {previewUrls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={cn(
                "relative overflow-hidden rounded-xl border border-border bg-muted/40",
                index === 0 && existingUrls.length === 0
                  ? "col-span-2 row-span-2 min-h-[11rem]"
                  : "aspect-square",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`پیش‌نمایش ${index + 1}`}
                className="size-full object-cover"
              />
              {index === 0 && existingUrls.length === 0 ? (
                <span className="absolute top-2 right-2 rounded-md bg-black/55 px-2 py-0.5 text-[0.65rem] text-white">
                  تصویر اصلی
                </span>
              ) : null}
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                className="absolute bottom-2 left-2 bg-background/90"
                aria-label="حذف تصویر"
                onClick={() => removeAt(index)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            </div>
          ))}
          {canAdd ? (
            <button
              type="button"
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-muted/20 text-xs text-muted-foreground transition hover:border-primary/40 hover:bg-muted/40"
              onClick={() => galleryInputRef.current?.click()}
            >
              <ImagePlus className="size-5" />
              افزودن
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 text-sm transition hover:border-primary/40"
            onClick={() => galleryInputRef.current?.click()}
          >
            <ImagePlus className="size-7 text-muted-foreground" />
            انتخاب از گالری
          </button>
          <button
            type="button"
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 text-sm transition hover:border-primary/40"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="size-7 text-muted-foreground" />
            گرفتن با دوربین
          </button>
        </div>
      )}

      {hasAny && canAdd ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => galleryInputRef.current?.click()}
          >
            <ImagePlus className="size-4" />
            افزودن از گالری
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="size-4" />
            عکس با دوربین
          </Button>
        </div>
      ) : null}

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          appendFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          appendFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}