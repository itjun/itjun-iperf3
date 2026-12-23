import { useSyncExternalStore } from "react";
import { api } from "@/api";
import { applyColorPalette } from "@/react/lib/color-palettes";

const STORAGE_KEY = "ipannel.settings.v1";

export type AppearancePref = "light" | "dark" | "system";
export type ResolvedAppearance = "light" | "dark";

export type AppSettings = {
  appearance: AppearancePref;
  fontSize: number;
};

export const SETTINGS_DEFAULTS: AppSettings = {
  appearance: "system",
  fontSize: 14,
};

function parseAppearance(value: unknown): AppearancePref {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return SETTINGS_DEFAULTS.appearance;
}


function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...SETTINGS_DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      appearance: parseAppearance(parsed.appearance),
      fontSize:
        typeof parsed.fontSize === "number" && Number.isFinite(parsed.fontSize)
          ? Math.min(20, Math.max(11, Math.round(parsed.fontSize)))
          : SETTINGS_DEFAULTS.fontSize,
    };
  } catch {
    return { ...SETTINGS_DEFAULTS };
  }
}

let current = loadSettings();
const listeners = new Set<() => void>();
let mediaQuery: MediaQueryList | null = null;
let mediaListener: (() => void) | null = null;

export function resolveAppearance(pref: AppearancePref): ResolvedAppearance {
  if (pref === "light" || pref === "dark") {
    return pref;
  }
  if (typeof window === "undefined" || !window.matchMedia) {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** 把偏好映射到原生窗口外观 API（跟随系统用 auto）。 */
export function appearanceToNativeMode(pref: AppearancePref): string {
  if (pref === "system") {
    return "auto";
  }
  return pref;
}

export function applyAppearanceToDocument(
  appearance: AppearancePref,
  fontSize?: number,
  forcedResolved?: ResolvedAppearance,
) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const resolved = forcedResolved ?? resolveAppearance(appearance);
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  applyColorPalette(root, resolved);
  root.style.background =
    root.dataset.windowMaterial && root.dataset.windowMaterial !== "classic"
      ? "transparent"
      : "var(--color-canvas)";
  if (typeof fontSize === "number" && Number.isFinite(fontSize)) {
    root.style.setProperty("--app-font-size", `${fontSize}px`);
    document.body.style.fontSize = `${fontSize}px`;
  }
}

function stopSystemAppearanceWatch() {
  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener("change", mediaListener);
  }
  mediaQuery = null;
  mediaListener = null;
}

function syncSystemAppearanceWatch(pref: AppearancePref) {
  stopSystemAppearanceWatch();
  if (pref !== "system" || typeof window === "undefined" || !window.matchMedia) {
    return;
  }
  mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaListener = () => {
    applyAppearanceToDocument(
      current.appearance,
      current.fontSize,
    );
  };
  mediaQuery.addEventListener("change", mediaListener);
}

function applySettings(settings: AppSettings) {
  applyAppearanceToDocument(
    settings.appearance,
    settings.fontSize,
  );
  syncSystemAppearanceWatch(settings.appearance);
}

/** Linux：WebKitGTK 对 prefers-color-scheme 翻转是否派发 matchMedia change
 * 事件随版本而异，Go 侧监听桌面门户后发 system-appearance-changed，这里按
 * 事件值重铺主题。 */
export function applySystemAppearanceHint(dark: boolean) {
  if (current.appearance !== "system") return;
  applyAppearanceToDocument(
    current.appearance,
    current.fontSize,
    dark ? "dark" : "light",
  );
}

function syncNativeAppearance() {
  if (typeof window === "undefined") return;
  void api
    .setThemeAppearance(appearanceToNativeMode(current.appearance))
    .then(() =>
      applyAppearanceToDocument(
        current.appearance,
        current.fontSize,
      ),
    )
    .catch(() => {});
}

function emit() {
  applySettings(current);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  listeners.forEach((listener) => listener());
  syncNativeAppearance();
}

export function updateSettings(patch: Partial<AppSettings>) {
  current = { ...current, ...patch };
  if (patch.appearance !== undefined) {
    current.appearance = parseAppearance(patch.appearance);
  }
  if (patch.fontSize !== undefined) {
    current.fontSize = Math.min(20, Math.max(11, Math.round(patch.fontSize)));
  }
  emit();
}

export function resetSettings() {
  current = { ...SETTINGS_DEFAULTS };
  emit();
}

export function readSettings(): AppSettings {
  return current;
}

export function useSettings() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}

applySettings(current);
syncNativeAppearance();
