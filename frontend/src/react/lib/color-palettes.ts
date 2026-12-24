export type PaletteMode = "light" | "dark";
export type ColorTokens = Record<`--${string}`, string>;

// 测速界面浅色用蓝色，深色用青绿色。
// 在线点、成功、警告、危险、读写方向色沿用语义色。编辑器石墨面不在这里改。
const roles: readonly [string, string, readonly (`--${string}`)[]][] = [
  ["#f7f6ee", "#221f1a", ["--color-rail"]],
  ["#fafaf7", "#2b2721", ["--color-sidebar"]],
  ["#ffffff", "#101923", ["--color-canvas"]],
  ["#ffffff", "#101923", ["--color-surface"]],
  ["#ffffff", "#101923", ["--color-toolbar"]],
  ["#f8faff", "#16222f", ["--color-raised"]],
  ["#eff5ff", "#192e39", ["--color-item-hover"]],
  ["#e2e7ef", "#293949", ["--color-line", "--color-rail-line", "--color-line-veil"]],
  ["#f2ecde", "#3f392f", ["--meter-off", "--color-card-track"]],
  ["#cbd5e1", "#415469", ["--color-line-strong"]],
  ["#182336", "#f0f6ff", ["--color-ink", "--color-nav-label"]],
  ["#2363de", "#56dfc1", ["--color-item-selected-text", "--color-nav-selected-text", "--color-tab-selected-text", "--color-rail-selected-label"]],
  ["#627188", "#a0b5cc", ["--color-muted", "--color-rail-label", "--color-rail-icon", "--color-nav-icon"]],
  ["rgba(32, 32, 28, 0.4)", "rgba(244, 239, 230, 0.4)", ["--color-placeholder"]],
  ["rgba(32, 32, 28, 0.26)", "rgba(244, 239, 230, 0.26)", ["--color-disabled"]],
  ["#eff5ff", "#192e39", ["--color-item-selected", "--color-rail-selected", "--color-nav-selected", "--color-tab-selected", "--color-accent-soft", "--color-accent-tint", "--color-accent-veil", "--color-info-soft"]],
  ["linear-gradient(90deg, #eff5ff 0%, #eff5ff 100%)", "linear-gradient(90deg, #192e39 0%, #192e39 100%)", ["--color-nav-selected-gradient"]],
  ["#faf0d4", "#463a22", ["--color-info-soft-hover"]],
  ["#f6e7c0", "#5c4a28", ["--color-info-track"]],
  ["#c0dcff", "#236557", ["--color-selection"]],
  ["#e8971c", "#e8971c", ["--color-rail-selected-text", "--color-nav-selected-icon", "--color-chart-1"]],
  ["#2363de", "#56dfc1", ["--color-accent", "--color-primary"]],
  ["#1955c7", "#76eed2", ["--color-accent-hover", "--color-primary-hover"]],
  ["#184ba9", "#43c6ac", ["--color-accent-active", "--color-primary-active"]],
  ["#2363de", "#56dfc1", ["--color-link", "--color-info"]],
  ["#2363de", "#56dfc1", ["--color-accent-focus"]],
  ["#ffffff", "#101923", ["--color-on-accent", "--color-on-accent-hover"]],
  ["#ffffff", "#ffffff", ["--color-on-danger"]],
  ["#ad352f", "#a03f46", ["--color-danger-fill"]],
  ["#2ba471", "#059465", ["--color-success", "--meter-ok"]],
  ["#006c45", "#46bf96", ["--color-success-text"]],
  ["#e3f9e9", "#193a2a", ["--color-success-soft"]],
  ["#e37318", "#cf6e2d", ["--meter-warn"]],
  ["#954500", "#e8935c", ["--color-warn"]],
  ["#fff1e9", "#4f2a1d", ["--color-warn-soft"]],
  ["#ffe6d6", "#562f21", ["--color-warn-soft-hover"]],
  ["#f3d9c8", "#70402e", ["--color-warn-track"]],
  ["#d54941", "#c64751", ["--meter-danger"]],
  ["#ad352f", "#ec888e", ["--color-danger"]],
  ["#fff0ed", "#472324", ["--color-danger-soft"]],
  ["#ffe3de", "#4f2729", ["--color-danger-soft-hover"]],
  ["#f5d5d0", "#683638", ["--color-danger-track"]],
  ["#f8faff", "#192e39", ["--color-heat-low"]],
  ["#f6e0b0", "#5c4520", ["--color-heat-mid"]],
  ["#e8c56a", "#7a5a28", ["--color-heat-high"]],
  ["#0080b0", "#41b8f2", ["--color-io-read", "--color-chart-2", "--color-chart-gc"]],
  ["#2363de", "#56dfc1", ["--color-io-write", "--color-chart-3"]],
  ["#8e56dd", "#c69cff", ["--color-chart-comparison"]],
  ["#b38500", "#ffd36d", ["--color-category-yellow"]],
  ["#c43695", "#ff79cd", ["--color-category-pink"]],
  ["rgba(0, 0, 0, 0.6)", "rgba(0, 0, 0, 0.4)", ["--color-scrim"]],
  ["#2a241c", "#f0f6ff", ["--color-tooltip"]],
  ["#ffffff", "#241c12", ["--color-tooltip-text"]],
  ["#181818", "#181818", ["--color-graphite"]],
  ["#e8e8e8", "#e8e8e8", ["--color-graphite-text"]],
  ["rgba(247, 246, 238, 0.6)", "rgba(34, 31, 26, 0.72)", ["--color-rail-translucent"]],
  ["#182336", "#f0f6ff", ["--color-shell-muted"]],
  ["#2a1c08", "#ffe7b0", ["--color-shell-accent"]],
  ["#f8faff", "#322c22", ["--color-panel"]],
];

const colors: Record<PaletteMode, ColorTokens> = { light: {}, dark: {} };
for (const [light, dark, names] of roles) {
  for (const name of names) {
    colors.light[name] = light;
    colors.dark[name] = dark;
  }
}

export function paletteTokens(mode: PaletteMode): ColorTokens {
  return colors[mode];
}

export function applyColorPalette(root: HTMLElement, mode: PaletteMode) {
  for (const [name, value] of Object.entries(paletteTokens(mode))) root.style.setProperty(name, value);
}
