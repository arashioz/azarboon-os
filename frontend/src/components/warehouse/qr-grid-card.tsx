"use client";

import { Link2, PackagePlus, Trash2, Unlink } from "lucide-react";
import type { WarehouseQrItem } from "@/lib/api-warehouse";
import { qrItemCaption } from "@/lib/warehouse-qr-display";
import { AuthImage } from "@/components/ui/auth-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { QrSmallPrintButton } from "@/components/warehouse/qr-small-print-button";
import { QrThumbnailButton } from "@/components/warehouse/qr-preview-dialog";

type QrGridCardProps = {
  item: WarehouseQrItem;
  onPreviewQr: () => void;
  onNewProduct: () => void;
  onLink: () => void;
  onUnassign: () => void;
  onDelete: () => void;
};

export function QrGridCard({
  item,
  onPreviewQr,
  onNewProduct,
  onLink,
  onUnassign,
  onDelete,
}: QrGridCardProps) {
  const isAssigned = item.status === "assigned";
  const title =
    qrItemCaption(item) ??
    (isAssigned ? "محصول متصل" : "برچسب خام");

  return (
    <Card size="sm" className="flex h-full flex-col overflow-hidden">
      <CardContent className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-1">
          <Badge
            variant={isAssigned ? "default" : "outline"}
            className="text-[0.65rem]"
          >
            {isAssigned ? "متصل" : "خام"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {item.imageUrl ? (
            <QrThumbnailButton
              imageSrc={item.imageUrl}
              alt="QR"
              className="aspect-square w-full"
              onOpen={onPreviewQr}
            />
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-border text-[0.6rem] text-muted-foreground">
              QR
            </div>
          )}
          {isAssigned && item.productImageUrl ? (
            <AuthImage
              src={item.productImageUrl}
              alt={title}
              className="aspect-square w-full rounded-xl object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-[0.6rem] text-muted-foreground">
              {isAssigned ? "بدون عکس" : "—"}
            </div>
          )}
        </div>

        <p
          className={cn(
            "line-clamp-5 min-h-[3.25rem] text-start text-[0.7rem] leading-relaxed",
            isAssigned ? "font-medium text-foreground" : "text-muted-foreground",
          )}
          title={title}
        >
          {isAssigned ? title : "آمادهٔ اتصال به محصول"}
        </p>

        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          <QrSmallPrintButton
            imageSrc={item.imageUrl}
            caption={isAssigned ? title : null}
          />
          {item.status === "raw" ? (
            <>
              <Button type="button" size="xs" onClick={onNewProduct}>
                <PackagePlus className="size-3" />
                جدید
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={onLink}
              >
                <Link2 className="size-3" />
                اتصال
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={onUnassign}
            >
              <Unlink className="size-3" />
              قطع
            </Button>
          )}
          <Button type="button" size="xs" variant="ghost" onClick={onDelete}>
            <Trash2 className="size-3 text-destructive" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}