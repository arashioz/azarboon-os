"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { ScanResultSheet } from "@/components/warehouse/scan-result-sheet";
import { WarehouseQrCamera } from "@/components/warehouse/warehouse-qr-camera";
import {
  apiLookupWarehouseQr,
  type QrLookupResult,
} from "@/lib/api-warehouse";
import { getToken } from "@/lib/auth-storage";
import {
  parseWarehouseQrCode,
  sanitizeQrScanInput,
} from "@/lib/parse-qr-code";
import {
  httpsDevUrl,
  needsHttpsForCamera,
} from "@/lib/scanner-errors";
import { resolvePublicAppOrigin, warehouseScanUrl } from "@/lib/public-app-origin";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function WarehouseScanPage() {
  return (
    <DashboardGate title="اسکن QR">
      <ScanContent />
    </DashboardGate>
  );
}

function ScanContent() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QrLookupResult | null>(null);
  const [lastScannedRaw, setLastScannedRaw] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [insecureHttp, setInsecureHttp] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scanPaused, setScanPaused] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [scanSession, setScanSession] = useState(0);
  const [showNetworkHint, setShowNetworkHint] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    const host = window.location.hostname;
    if (needsHttpsForCamera(host)) {
      setInsecureHttp(true);
    }
    const origin = resolvePublicAppOrigin();
    setShowNetworkHint(
      (host === "localhost" || host === "127.0.0.1") &&
        !origin.includes("localhost"),
    );
  }, []);

  const runLookup = useCallback(async (text: string) => {
    if (busyRef.current) return;

    const trimmed = sanitizeQrScanInput(text);
    const code = parseWarehouseQrCode(trimmed);
    if (!code) {
      const msg =
        "QR شناخته نشد. باید لینک catalog/qr/… یا کد UUID باشد.";
      setError(msg);
      setLookupError(msg);
      setLastScannedRaw(trimmed);
      setDialogOpen(true);
      setResult(null);
      return;
    }

    const token = getToken();
    if (!token) {
      setError("وارد حساب نشده‌اید — دوباره وارد شوید.");
      return;
    }

    busyRef.current = true;
    setScanPaused(true);
    setError(null);
    setLookupError(null);
    setDialogOpen(true);
    setLoading(true);
    setLastScannedRaw(trimmed);
    setResult(null);
    try {
      const data = await apiLookupWarehouseQr(token, code);
      setResult(data);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "اسکن ناموفق بود";
      setLookupError(msg);
      setError(msg);
      setScanPaused(false);
    } finally {
      setLoading(false);
      busyRef.current = false;
    }
  }, []);

  async function refreshAfterLink() {
    const token = getToken();
    if (!token || !result) return;
    const data = await apiLookupWarehouseQr(token, result.qr.code);
    setResult(data);
  }

  function resetScan() {
    setDialogOpen(false);
    setResult(null);
    setError(null);
    setLastScannedRaw(null);
    setScanPaused(false);
    busyRef.current = false;
    setScanSession((n) => n + 1);
  }

  const httpsUrl = httpsDevUrl("/dashboard/warehouse/scan");

  return (
    <div className="space-y-4">
      {showNetworkHint ? (
        <Alert>
          <AlertTitle>اسکن روی گوشی</AlertTitle>
          <AlertDescription className="space-y-2">
            <p className="text-sm">
              به‌جای localhost از آدرس شبکهٔ فرانت استفاده کنید:
            </p>
            <p className="break-all font-mono text-xs">{warehouseScanUrl()}</p>
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full"
              onClick={() => {
                window.location.href = warehouseScanUrl();
              }}
            >
              باز کردن صفحهٔ اسکن با IP شبکه
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      <Link
        href="/dashboard/warehouse"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت به انبار
      </Link>

      {insecureHttp ? (
        <Alert variant="destructive">
          <AlertTitle>دوربین روی HTTP کار نمی‌کند</AlertTitle>
          <AlertDescription className="space-y-2">
            <p className="break-all font-mono text-xs">{httpsUrl}</p>
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full"
              onClick={() => {
                window.location.href = httpsUrl;
              }}
            >
              باز کردن نسخهٔ HTTPS
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>دوربین</CardTitle>
          <CardDescription>
            بعد از اسکن، پنجرهٔ محصول باز می‌شود تا وصل یا بسازید.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          {!insecureHttp ? (
            <WarehouseQrCamera
              key={scanSession}
              paused={scanPaused || loading}
              pausedAfterScan={dialogOpen && !!result}
              onDetected={(text) => void runLookup(text)}
              onError={(msg) => setCameraError(msg)}
            />
          ) : null}

          {loading ? (
            <p className="text-center text-sm text-muted-foreground">
              در حال بررسی QR…
            </p>
          ) : null}

          {cameraError ? (
            <Alert variant="destructive">
              <AlertTitle>دوربین</AlertTitle>
              <AlertDescription>{cameraError}</AlertDescription>
            </Alert>
          ) : null}

          <Button
            type="button"
            variant="outline"
            className="h-10 w-full"
            onClick={resetScan}
          >
            <RotateCcw className="size-4" />
            اسکن دوباره
          </Button>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-base">ورود دستی</CardTitle>
          <CardDescription>لینک کاتالوگ یا کد UUID را بچسبانید.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Label htmlFor="manual-qr" className="sr-only">
            کد QR
          </Label>
          <Input
            id="manual-qr"
            placeholder="https://…/catalog/qr/…"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={!manualCode.trim() || loading}
            onClick={() => void runLookup(manualCode)}
          >
            بررسی کد
          </Button>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>خطا</AlertTitle>
          <AlertDescription className="space-y-1">
            <span>{error}</span>
            {lastScannedRaw ? (
              <span className="block break-all font-mono text-xs opacity-90">
                متن خام: {lastScannedRaw}
              </span>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <ScanResultSheet
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setScanPaused(false);
            busyRef.current = false;
            setLookupError(null);
          }
        }}
        result={result}
        loading={loading}
        lookupError={lookupError}
        scannedRaw={lastScannedRaw}
        onLinked={() => void refreshAfterLink()}
      />
    </div>
  );
}