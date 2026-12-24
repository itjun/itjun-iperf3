import { applyColorPalette } from "@/react/lib/color-palettes";

export type ResolvedAppearance = "light" | "dark";

/** 外观固定跟随系统，不再提供设置项。 */
export const APPEARANCE_NATIVE_MODE = "auto";

export function resolveSystemAppearance(): ResolvedAppearance {
  if (typeof window === "undefined" || !window.matchMedia) {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyAppearanceToDocument(forcedResolved?: ResolvedAppearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const resolved = forcedResolved ?? resolveSystemAppearance();
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  applyColorPalette(root, resolved);
  root.style.background =
    root.dataset.windowMaterial && root.dataset.windowMaterial !== "classic"
      ? "transparent"
      : "var(--color-canvas)";
}

let mediaQuery: MediaQueryList | null = null;
let mediaListener: (() => void) | null = null;

function stopSystemAppearanceWatch() {
  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener("change", mediaListener);
  }
  mediaQuery = null;
  mediaListener = null;
}

export function watchSystemAppearance() {
  stopSystemAppearanceWatch();
  if (typeof window === "undefined" || !window.matchMedia) return;
  mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaListener = () => applyAppearanceToDocument();
  mediaQuery.addEventListener("change", mediaListener);
}

/** Linux：WebKitGTK 对 prefers-color-scheme 翻转是否派发 matchMedia change
 * 事件随版本而异，Go 侧监听桌面门户后发 system-appearance-changed，这里按
 * 事件值重铺主题。 */
export function applySystemAppearanceHint(dark: boolean) {
  applyAppearanceToDocument(dark ? "dark" : "light");
}

export function initializeAppearance() {
  applyAppearanceToDocument();
  watchSystemAppearance();
}

initializeAppearance();
