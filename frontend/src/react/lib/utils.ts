import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { applyColorPalette, paletteTokens, type PaletteMode } from "./color-palettes";

// Tailwind 自定义 token 也参与同组覆盖，例如 Card 的 rounded-surface 可以由调用者换成 rounded-panel。
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["panel", "surface", "control", "tag"],
      spacing: ["section", "table-head", "table-row"],
    },
    classGroups: { gap: ["gap-card"] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 读取当前主题 CSS 变量（图表 / SVG 内联色用） */
export function readThemeColor(varName: string, fallback: string, mode?: PaletteMode): string {
  if (typeof document === "undefined") return fallback;
  if (mode && !document.documentElement.classList.contains("board-http")) {
    const color = paletteTokens(mode)[varName as `--${string}`];
    if (color) return color;
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return value || fallback;
}

/** 启动时按系统明暗模式铺主题（外观固定跟随系统，不读取本地配置）。 */
export function applyInitialAppearance() {
  const root = document.documentElement;
  const resolved: PaletteMode =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : "light";
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  applyColorPalette(root, resolved);
  root.style.background = "var(--color-canvas)";
}
