"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Camera, CameraOff, CheckCircle2, Clock } from "lucide-react";

interface ScanResult {
  kind: "checked_in" | "already_checked_in" | "error";
  message: string;
  detail?: string;
}

export function QrScanner({
  partyId,
  onCheckedIn,
}: {
  partyId: string;
  onCheckedIn: (memberId: string, checkedInAt: string) => void;
}) {
  const elementId = useId().replace(/:/g, "");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(
    null
  );
  const processingRef = useRef(false);
  const lastTokenRef = useRef<{ token: string; at: number } | null>(null);

  useEffect(() => {
    return () => {
      const s = scannerRef.current;
      if (s) {
        s.stop()
          .catch(() => {})
          .finally(() => {
            try {
              s.clear();
            } catch {
              // ignore cleanup errors
            }
          });
      }
    };
  }, []);

  async function handleToken(passToken: string) {
    const now = Date.now();
    if (
      lastTokenRef.current &&
      lastTokenRef.current.token === passToken &&
      now - lastTokenRef.current.at < 3000
    ) {
      return;
    }
    if (processingRef.current) return;

    processingRef.current = true;
    lastTokenRef.current = { token: passToken, at: now };

    try {
      const res = await fetch(`/api/parties/${partyId}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passToken }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult({
          kind: "error",
          message: data.error || "Pass is not valid for this party",
        });
        return;
      }

      onCheckedIn(data.guest.id, data.checkedInAt);
      const timeLabel = new Date(data.checkedInAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });

      if (data.alreadyCheckedIn) {
        setResult({
          kind: "already_checked_in",
          message: `Already checked in: ${data.guest.name}`,
          detail: `Checked in at ${timeLabel}`,
        });
      } else {
        setResult({
          kind: "checked_in",
          message: `Checked in: ${data.guest.name}`,
          detail: data.guest.dishName
            ? `Bringing ${data.guest.dishName}`
            : `At ${timeLabel}`,
        });
      }
    } catch {
      setResult({
        kind: "error",
        message: "Network error while checking pass",
      });
    } finally {
      processingRef.current = false;
    }
  }

  async function startScanner() {
    setResult(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode(elementId);
      scannerRef.current = scanner;
      setScanning(true);

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void handleToken(decodedText.trim());
        },
        () => {
          // ignore per-frame scan misses
        }
      );
    } catch (err) {
      setScanning(false);
      scannerRef.current = null;
      setResult({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Could not open camera. Check browser permissions.",
      });
    }
  }

  async function stopScanner() {
    const s = scannerRef.current;
    scannerRef.current = null;
    setScanning(false);
    if (s) {
      await s.stop().catch(() => {});
      try {
        s.clear();
      } catch {
        // ignore cleanup errors
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-emerald-950">
            Door check-in
          </h2>
          <p className="text-xs text-emerald-900/70">
            Scan a guest&apos;s QR pass or use the manual Check in button below.
          </p>
        </div>
        {scanning ? (
          <button
            type="button"
            onClick={stopScanner}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
          >
            <CameraOff className="h-3.5 w-3.5" />
            Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={startScanner}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-amber-50"
          >
            <Camera className="h-3.5 w-3.5" />
            Scan pass
          </button>
        )}
      </div>

      <div
        id={elementId}
        className={
          scanning
            ? "overflow-hidden rounded-2xl border border-emerald-900/15 bg-black"
            : "hidden"
        }
      />

      {result ? (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
            result.kind === "checked_in"
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : result.kind === "already_checked_in"
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          {result.kind === "checked_in" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : result.kind === "already_checked_in" ? (
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          )}
          <div>
            <p className="font-semibold">{result.message}</p>
            {result.detail ? <p className="mt-0.5 opacity-80">{result.detail}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
