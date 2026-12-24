import { formatBps, pickBpsScale } from "./format";
import type { PathRunState } from "./store";

const arc = "M45.46 300A190 190 0 1 1 374.54 300";
const ticks = Array.from({ length: 81 }, (_, i) => i);

export function SpeedGauge({ path, phase, caption }: {
  path?: PathRunState;
  phase: string;
  caption: string;
}) {
  const samples = path?.samples.filter(sample => !sample.omitted) ?? [];
  const current = path?.summary?.ab ?? samples[samples.length - 1]?.ab ?? 0;
  const peak = Math.max(current, path?.summary?.peakAB ?? 0, ...samples.map(sample => sample.ab));
  const { divisor, unit } = pickBpsScale(peak);
  // 以峰值定量程，避免瞬时波动让刻度反复跳动。
  const order = 10 ** Math.floor(Math.log10(peak / divisor || 1));
  const max = peak ? [1, 2, 2.5, 5, 10].map(n => n * order).find(n => n >= peak / divisor) ?? order * 10 : 1000;
  const ratio = Math.min(1, current / divisor / max);
  const value = Number((current / divisor).toFixed(current / divisor < 10 ? 2 : 1));
  return (
    <svg className="speed-gauge" viewBox="0 0 420 321" role="img" aria-label={phase + " " + value + " " + unit}>
      <g fill="none" strokeWidth={11} strokeLinecap="round">
        <path d={arc} stroke="var(--color-line)" />
        <path d={arc} pathLength={1000} stroke="currentColor" strokeDasharray={ratio * 1000 + " 1001"} />
      </g>
      {ticks.map(i => (
        <path key={i} transform={`rotate(${i * 3 - 120} 210 205)`} d={i % 10 ? "M210 31v8" : "M210 31v15"}
          stroke={i <= ratio * 80 ? "currentColor" : "var(--color-muted)"}
          opacity={i % 10 ? 0.48 : 1} strokeWidth={i % 10 ? 1.4 : 2.5} />
      ))}
      {[0, 1, 2, 3, 4].map(i => {
        const angle = (i - 2) * Math.PI / 3;
        return <text key={i} x={210 + 137 * Math.sin(angle)} y={210 - 137 * Math.cos(angle)}>{max * i / 4}</text>;
      })}
      <circle transform={`rotate(${ratio * 240 - 120} 210 205)`} cx="210" cy="15" r="8" stroke="currentColor" fill="var(--color-surface)" strokeWidth="5" />
      <text x="210" y="144" className="gauge-phase">{phase}</text>
      <text x="210" y="218" className="gauge-value">{value}</text>
      <text x="210" y="250" fontSize="17">{unit}</text>
      <text x="210" y="296">{caption}</text>
    </svg>
  );
}

export function SpeedTrend({ path, duration }: { path: PathRunState; duration: number }) {
  const samples = path.samples.filter(sample => !sample.omitted);
  const peak = Math.max(path.summary?.peakAB ?? 0, ...samples.map(sample => sample.ab));
  const points = samples.map(sample => [Math.min(1, sample.t / duration) * 500, 92 - 84 * sample.ab / (peak || 1)]);
  return (
    <div className="speed-trend">
      <svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 8H500 M0 50H500 M0 92H500" stroke="var(--color-line)" />
        {points.length > 0 && <>
          <polygon points={`${points[0][0]},92 ${points.join(" ")} ${points[points.length - 1][0]},92`} fill="currentColor" opacity=".09" />
          <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="3" fill="currentColor" />
        </>}
      </svg>
      <div className="flex justify-between text-muted"><span>0 秒</span><span>{peak ? "峰值 " + formatBps(peak) : "等待采样"}</span><span>{duration} 秒</span></div>
    </div>
  );
}
