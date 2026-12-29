"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Loader2, Printer, Trash2 } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { AuthImage } from "@/components/ui/auth-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getToken } from "@/lib/auth-storage";
import { printAuthQrImages } from "@/lib/print-qr-labels";
import {
  clearPrintQueue,
  getPrintQueue,
  removeFromPrintQueue,
  type QueuedQrLabel,
} from "@/lib/qr-print-queue";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function WarehousePrintQueuePage() {
  return (
    <DashboardGate title="صف چاپ برچسب">
      <PrintQueueContent />
    </DashboardGate>
  );
}

function PrintQueueContent() {
  const [queue, setQueue] = useState<QueuedQrLabel[]>([]);
  const [printing, setPrinting] = useState(false);

  const reload = useCallback(() => {
    setQueue(getPrintQueue());
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  async function printAll() {
    const token = getToken();
    if (!token || queue.length === 0) return;
    setPrinting(true);
    try {
      await printAuthQrImages(
        queue.map((q) => ({
          imageSrc: q.imageUrl,
          caption: q.label,
        })),
        token,
      );
    } finally {
      setPrinting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/warehouse/create"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        برچسب‌های QR
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>صف چاپ A4</CardTitle>
          <CardDescription>
            برچسب‌ها را از پیش‌نمایش QR اضافه کنید؛ اینجا همه با هم چاپ
            می‌شوند (۳ تایی در ردیف، اندازهٔ متوسط).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            type="button"
            className="h-11 w-full"
            disabled={queue.length === 0 || printing}
            onClick={() => void printAll()}
          >
            {printing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Printer className="size-4" />
            )}
            چاپ همه ({queue.length})
          </Button>
          {queue.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                clearPrintQueue();
                reload();
              }}
            >
              خالی کردن صف
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {queue.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          صف خالی است.
        </p>
      ) : (
        <ul className="space-y-2">
          {queue.map((item) => (
            <li
              key={item.code}
              className="flex items-center gap-3 rounded-xl border border-border p-3"
            >
              <AuthImage
                src={item.imageUrl}
                alt=""
                className="size-14 shrink-0 rounded-lg object-contain"
              />
              <div className="min-w-0 flex-1 text-right">
                <p className="truncate text-sm font-medium">
                  {item.label ?? item.code}
                </p>
                <p className="font-mono text-[0.65rem] text-muted-foreground">
                  {item.code}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  removeFromPrintQueue(item.code);
                  reload();
                }}
                aria-label="حذف از صف"
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}