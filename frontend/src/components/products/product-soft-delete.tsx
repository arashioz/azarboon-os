"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { apiArchiveProduct } from "@/lib/api-products";
import { getToken } from "@/lib/auth-storage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ProductSoftDeleteProps = {
  productId: string;
  productName: string;
  onDeleted: () => void;
  /** لیست: دکمهٔ کوچک؛ ویرایش: تمام‌عرض */
  variant?: "list" | "form";
};

export function ProductSoftDelete({
  productId,
  productName,
  onDeleted,
  variant = "list",
}: ProductSoftDeleteProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setStep(1);
    setError(null);
    setLoading(false);
  }

  function close() {
    setOpen(false);
    reset();
  }

  async function confirmDelete() {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      await apiArchiveProduct(token, productId);
      close();
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف ناموفق بود");
      setStep(1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={variant === "list" ? "ghost" : "destructive"}
        size={variant === "list" ? "xs" : "lg"}
        className={
          variant === "list"
            ? "h-8 text-destructive hover:text-destructive"
            : "h-11 w-full"
        }
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" />
        {variant === "form" ? "حذف از لیست" : "حذف"}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) close();
          else setOpen(true);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {step === 1 ? "مرحله ۱ از ۲" : "مرحله ۲ از ۲"}
            </DialogTitle>
            <DialogDescription>
              {step === 1
                ? `«${productName}» از لیست پنهان می‌شود؛ در دیتابیس می‌ماند.`
                : "برای حذف از نمایش، یک‌بار دیگر تأیید کنید."}
            </DialogDescription>
          </DialogHeader>

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>خطا</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-2 px-4 pb-4">
            {step === 1 ? (
              <>
                <Button type="button" className="h-11" onClick={() => setStep(2)}>
                  ادامه
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={close}
                >
                  انصراف
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  className="h-11"
                  disabled={loading}
                  onClick={() => void confirmDelete()}
                >
                  {loading ? "در حال حذف…" : "بله، حذف شود"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  disabled={loading}
                  onClick={close}
                >
                  انصراف
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}