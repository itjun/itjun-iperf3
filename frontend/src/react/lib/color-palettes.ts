export type PaletteMode = "light" | "dark";
export type ColorTokens = Record<`--${string}`, string>;

// 麦芽黄主题：浅色色值按确认稿；深色用暖底和琥珀强调。
// 在线点、成功、警告、危险、读写方向色沿用语义色。编辑器石墨面不在这里改。
const roles: readonly [string, string, readonly (`--${string}`)[]][] = [
  ["#f7f6ee", "#221f1a", ["--color-rail"]],
  ["#fafaf7", "#2b2721", ["--color-sidebar"]],
  ["#fffefa", "#161410", ["--color-canvas"]],
  ["#fffefa", "#24201b", ["--color-surface"]],
  ["#fffefa", "#2e2a24", ["--color-toolbar"]],
  ["#fef8ec", "#322e27", ["--color-raised"]],
  ["#f6f4ea", "#3a342c", ["--color-item-hover"]],
  ["#e9e7da", "#4a443b", ["--color-line", "--color-rail-line", "--color-line-veil"]],
  ["#f2ecde", "#3f392f", ["--meter-off", "--color-card-track"]],
  ["#d4d0bc", "#6e675c", ["--color-line-strong"]],
  ["#20201c", "#f4efe6", ["--color-ink", "--color-nav-label"]],
  ["#915b09", "#f6d48a", ["--color-item-selected-text", "--color-nav-selected-text", "--color-tab-selected-text", "--color-rail-selected-label"]],
  ["#66655b", "#cbbfa8", ["--color-muted", "--color-rail-label", "--color-rail-icon", "--color-nav-icon"]],
  ["rgba(32, 32, 28, 0.4)", "rgba(244, 239, 230, 0.4)", ["--color-placeholder"]],
  ["rgba(32, 32, 28, 0.26)", "rgba(244, 239, 230, 0.26)", ["--color-disabled"]],
  ["#fef3dc", "#3a3018", ["--color-item-selected", "--color-rail-selected", "--color-nav-selected", "--color-tab-selected", "--color-accent-soft", "--color-accent-tint", "--color-accent-veil", "--color-info-soft"]],
  ["linear-gradient(90deg, #fef3dc 0%, #fef3dc 100%)", "linear-gradient(90deg, #3a3018 0%, #3a3018 100%)", ["--color-nav-selected-gradient"]],
  ["#faf0d4", "#463a22", ["--color-info-soft-hover"]],
  ["#f6e7c0", "#5c4a28", ["--color-info-track"]],
  ["#e7c36a", "#a06a20", ["--color-selection"]],
  ["#e8971c", "#e8971c", ["--color-rail-selected-text", "--color-nav-selected-icon", "--color-chart-1"]],
  ["#fcc96b", "#fcc96b", ["--color-accent", "--color-primary"]],
  ["#e8b04a", "#e8b04a", ["--color-accent-hover", "--color-primary-hover"]],
  ["#d9a03a", "#f8dc9a", ["--color-accent-active", "--color-primary-active"]],
  ["#9a6310", "#f0c36a", ["--color-link", "--color-info"]],
  ["#915b09", "#f0c36a", ["--color-accent-focus"]],
  ["#31230c", "#31230c", ["--color-on-accent", "--color-on-accent-hover"]],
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
  ["#fef8ec", "#3a3018", ["--color-heat-low"]],
  ["#f6e0b0", "#5c4520", ["--color-heat-mid"]],
  ["#e8c56a", "#7a5a28", ["--color-heat-high"]],
  ["#0080b0", "#41b8f2", ["--color-io-read", "--color-chart-2", "--color-chart-gc"]],
  ["#c43695", "#ff79cd", ["--color-io-write", "--color-chart-3"]],
  ["#8e56dd", "#c69cff", ["--color-chart-comparison"]],
  ["#b38500", "#ffd36d", ["--color-category-yellow"]],
  ["#c43695", "#ff79cd", ["--color-category-pink"]],
  ["rgba(0, 0, 0, 0.6)", "rgba(0, 0, 0, 0.4)", ["--color-scrim"]],
  ["#2a241c", "#f4efe6", ["--color-tooltip"]],
  ["#fffefa", "#241c12", ["--color-tooltip-text"]],
  ["#181818", "#181818", ["--color-graphite"]],
  ["#e8e8e8", "#e8e8e8", ["--color-graphite-text"]],
  ["rgba(247, 246, 238, 0.6)", "rgba(34, 31, 26, 0.72)", ["--color-rail-translucent"]],
  ["#20201c", "#f4efe6", ["--color-shell-muted"]],
  ["#2a1c08", "#ffe7b0", ["--color-shell-accent"]],
  ["#fef8ec", "#322c22", ["--color-panel"]],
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
  root.classList.add("malt");
  for (const [name, value] of Object.entries(paletteTokens(mode))) root.style.setProperty(name, value);
}
