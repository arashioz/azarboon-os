"use client";

import { useEffect, useId, useRef } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { parseWarehouseQrCode, sanitizeQrScanInput } from "@/lib/parse-qr-code";

const CONFIRM_READS = 2;
const CONFIRM_WINDOW_MS = 1500;

type WarehouseQrCameraProps = {
  paused?: boolean;
  /** When paused because a scan succeeded (sheet open), show a softer message. */
  pausedAfterScan?: boolean;
  onDetected: (text: string) => void;
  onError?: (message: string) => void;
};

export function WarehouseQrCamera({
  paused = false,
  pausedAfterScan = false,
  onDetected,
  onError,
}: WarehouseQrCameraProps) {
  const elementId = useId().replace(/:/g, "");
  const readerId = `qr-reader-${elementId}`;
  const qrRef = useRef<Html5Qrcode | null>(null);
  const onDetectedRef = useRef(onDetected);
  const onErrorRef = useRef(onError);
  const confirmRef = useRef<{
    code: string;
    lastRaw: string;
    count: number;
    since: number;
  } | null>(null);
  const firedRef = useRef<string | null>(null);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (paused) {
      const instance = qrRef.current;
      if (instance?.isScanning) {
        void instance.stop().catch(() => undefined);
      }
      return;
    }

    let cancelled = false;
    const html5Qr = new Html5Qrcode(readerId, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    });
    qrRef.current = html5Qr;
    confirmRef.current = null;
    firedRef.current = null;

    async function start() {
      try {
        const config = {
          fps: 10,
          disableFlip: false,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const side = Math.floor(
              Math.min(viewfinderWidth, viewfinderHeight) * 0.72,
            );
            return { width: Math.max(side, 220), height: Math.max(side, 220) };
          },
        };

        const onFrame = (decodedText: string) => {
          const raw = sanitizeQrScanInput(decodedText);
          const code = parseWarehouseQrCode(raw);
          if (!code) return;
          if (firedRef.current === code) return;

          const now = Date.now();
          const prev = confirmRef.current;
          if (
            !prev ||
            prev.code !== code ||
            now - prev.since > CONFIRM_WINDOW_MS
          ) {
            confirmRef.current = { code, lastRaw: raw, count: 1, since: now };
            return;
          }
          prev.count += 1;
          prev.lastRaw = raw;
          if (prev.count >= CONFIRM_READS) {
            firedRef.current = code;
            confirmRef.current = null;
            onDetectedRef.current(raw);
          }
        };

        const cameras = await Html5Qrcode.getCameras();
        if (cancelled) return;

        const preferred =
          cameras.find((c) =>
            /back|rear|environment|عقب|پشت/i.test(c.label),
          ) ?? cameras[cameras.length - 1];

        if (preferred?.id) {
          await html5Qr.start(preferred.id, config, onFrame, () => undefined);
        } else {
          await html5Qr.start(
            { facingMode: { ideal: "environment" } },
            config,
            onFrame,
            () => undefined,
          );
        }
      } catch (err) {
        if (cancelled) return;
        try {
          await html5Qr.start(
            { facingMode: { ideal: "environment" } },
            {
              fps: 10,
              disableFlip: false,
              qrbox: { width: 250, height: 250 },
            },
            (decodedText) => {
              const raw = sanitizeQrScanInput(decodedText);
              const code = parseWarehouseQrCode(raw);
              if (!code || firedRef.current === code) return;
              firedRef.current = code;
              onDetectedRef.current(raw);
            },
            () => undefined,
          );
        } catch (fallbackErr) {
          const msg =
            fallbackErr instanceof Error
              ? fallbackErr.message
              : err instanceof Error
                ? err.message
                : "راه‌اندازی دوربین ناموفق بود";
          onErrorRef.current?.(msg);
        }
      }
    }

    void start();

    return () => {
      cancelled = true;
      const instance = qrRef.current;
      qrRef.current = null;
      if (!instance) return;
      if (instance.isScanning) {
        void instance.stop().finally(() => {
          try {
            instance.clear();
          } catch {
            /* ignore */
          }
        });
      } else {
        try {
          instance.clear();
        } catch {
          /* ignore */
        }
      }
    };
  }, [paused, readerId]);

  useEffect(() => {
    if (!paused) {
      confirmRef.current = null;
      firedRef.current = null;
    }
  }, [paused]);

  return (
    <div className="relative overflow-hidden rounded-xl bg-black">
      <div
        id={readerId}
        className="min-h-[280px] w-full [&_video]:object-cover"
      />
      {!paused ? (
        <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 text-center text-xs text-white">
          QR را داخل کادر نگه دارید — همان کد دو بار پشت‌سرهم تأیید شود
        </p>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 px-4 text-center text-sm text-white">
          {pausedAfterScan
            ? "محصول باز شد — برای اسکن بعدی «اسکن دوباره»"
            : "دوربین متوقف — «اسکن دوباره» را بزنید"}
        </span>
      )}
    </div>
  );
}