"use client";

import { Plus } from "lucide-react";
import type { ColorVariantDraft } from "@/lib/product-display";
import { swatchForColor } from "@/lib/color-palette";
import { ProductImageGalleryPicker } from "@/components/products/product-image-gallery-picker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ProductColorVariantsEditorProps = {
  variants: ColorVariantDraft[];
  onChange: (variants: ColorVariantDraft[]) => void;
  colorOptions: string[];
  activeColor: string | null;
  onActiveColorChange: (color: string) => void;
};

export function ProductColorVariantsEditor({
  variants,
  onChange,
  colorOptions,
  activeColor,
  onActiveColorChange,
}: ProductColorVariantsEditorProps) {
  const used = new Set(variants.map((v) => v.color));
  const available = colorOptions.filter((c) => !used.has(c));
  const active =
    variants.find((v) => v.color === activeColor) ?? variants[0] ?? null;

  function updateActive(patch: Partial<ColorVariantDraft>) {
    if (!active) return;
    onChange(
      variants.map((v) => (v.color === active.color ? { ...v, ...patch } : v)),
    );
  }

  function addColor(color: string) {
    if (used.has(color)) return;
    const next = [...variants, { color, files: [], existingImages: [] }];
    onChange(next);
    onActiveColorChange(color);
  }

  function removeColor(color: string) {
    const next = variants.filter((v) => v.color !== color);
    onChange(next);
    if (activeColor === color) {
      onActiveColorChange(next[0]?.color ?? null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        پالت رنگ — برای هر رنگ گالری جدا
      </p>

      <div className="flex flex-wrap gap-2">
        {variants.map((v) => (
          <div key={v.color} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onActiveColorChange(v.color)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
                activeColor === v.color
                  ? "border-primary bg-primary/10 font-medium"
                  : "border-border",
              )}
            >
              <span
                className="size-4 rounded-full border border-black/10"
                style={{ backgroundColor: swatchForColor(v.color) }}
              />
              {v.color}
              <span className="opacity-60">
                ({v.existingImages.length + v.files.length})
              </span>
            </button>
            {variants.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-destructive"
                onClick={() => removeColor(v.color)}
              >
                ×
              </Button>
            ) : null}
          </div>
        ))}
      </div>

      {available.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {available.map((c) => (
            <Button
              key={c}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => addColor(c)}
            >
              <Plus className="size-3" />
              {c}
            </Button>
          ))}
        </div>
      ) : null}

      {active ? (
        <ProductImageGalleryPicker
          files={active.files}
          onChange={(files) => updateActive({ files })}
          existingUrls={active.existingImages}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          یک رنگ از پالت اضافه کنید.
        </p>
      )}
    </div>
  );
}