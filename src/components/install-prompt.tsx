"use client";

import { useEffect, useState } from "react";
import { Check, Download, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Inline script for <head>: catches `beforeinstallprompt` even if it fires before hydration. */
export const INSTALL_CATCHER_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__bip=e;window.dispatchEvent(new Event("bip-ready"))});window.addEventListener("appinstalled",function(){window.__bip=null;window.dispatchEvent(new Event("bip-ready"))});`;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
declare global {
  interface Window {
    __bip?: BeforeInstallPromptEvent | null;
  }
}

type Mode = "unknown" | "installed" | "prompt" | "ios" | "manual" | "insecure";

function detect(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (window.__bip) return "prompt";
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (!window.isSecureContext) return "insecure";
  return "manual";
}

function useInstallMode() {
  const [mode, setMode] = useState<Mode>("unknown");
  useEffect(() => {
    const update = () => setMode(detect());
    queueMicrotask(update);
    window.addEventListener("bip-ready", update);
    return () => window.removeEventListener("bip-ready", update);
  }, []);
  return [mode, setMode] as const;
}

/** Install button (Android/desktop Chrome) or "Add to Home Screen" instructions (iOS). */
export function InstallPrompt({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useInstallMode();

  if (mode === "unknown") return null;
  if (mode === "installed") {
    return compact ? null : (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Check className="size-4 text-emerald-600" /> Installed. You&apos;re using the app.
      </p>
    );
  }

  if (mode === "prompt") {
    return (
      <Button
        variant={compact ? "outline" : "default"}
        className="h-11 rounded-full"
        onClick={async () => {
          const e = window.__bip;
          if (!e) return;
          await e.prompt();
          const { outcome } = await e.userChoice;
          window.__bip = null;
          setMode(outcome === "accepted" ? "installed" : "manual");
        }}
      >
        <Download className="size-4" /> Install Daily Spark
      </Button>
    );
  }

  if (mode === "ios") {
    return (
      <div className="rounded-xl border bg-muted/40 px-4 py-3 text-sm leading-relaxed">
        <p className="mb-1 font-medium">Add to your Home Screen</p>
        <p className="text-muted-foreground">
          In Safari, tap <Share className="inline size-4 align-text-bottom" aria-label="Share" /> Share, then{" "}
          <SquarePlus className="inline size-4 align-text-bottom" aria-hidden /> <span className="font-medium text-foreground">Add to Home Screen</span>.
        </p>
      </div>
    );
  }

  if (compact) return null;
  return (
    <p className="text-sm text-muted-foreground">
      {mode === "insecure"
        ? "Installing needs HTTPS. It will work once the app is served from your domain."
        : "Use your browser's menu → Install app (or Add to Home screen)."}
    </p>
  );
}
