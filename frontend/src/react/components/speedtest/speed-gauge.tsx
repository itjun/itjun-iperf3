import type { speedtest } from "@/api";
import { insight } from "./verdict";
import { endpointLabel, formatBps, formatMs, pickBpsScale } from "./format";
import type { PathRunState } from "./store";

const arc = "M45.46 300A190 190 0 1 1 374.54 300";
const ticks = Array.from({ length: 81 }, (_, i) => i);

type Direction = "ab" | "ba";

function SpeedGauge({ current, peak, phase, caption }: {
  current: number;
  peak: number;
  phase: string;
  caption: string;
}) {
  const { divisor, unit } = pickBpsScale(peak);
  // 以峰值定量程，避免瞬时波动让刻度反复跳动。
  const order = 10 ** Math.floor(Math.log10(peak / divisor || 1));
  const max = peak ? [1, 2, 2.5, 5, 10].map(n => n * order).find(n => n >= peak / divisor) ?? order * 10 : 1000;
  const ratio = Math.min(1, current / divisor / max);
  const value = Number((current / divisor).toFixed(unit === "Gbps" || current / divisor < 10 ? 2 : 1));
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

function SpeedTrend({ samples, direction, duration, peak, scale }: {
  samples: speedtest.Sample[];
  direction: Direction;
  duration: number;
  peak: number;
  scale: number;
}) {
  const points = samples.map(sample => [Math.min(1, sample.t / duration) * 500, 92 - 84 * sample[direction] / (scale || 1)]);
  return (
    <div className="speed-trend">
      <svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 8H500 M0 50H500 M0 92H500" stroke="var(--color-line)" />
        {points.length > 0 && <>
          <polygon points={`${points[0][0]},92 ${points.join(" ")} ${points[points.length - 1][0]},92`} fill="currentColor" opacity=".09" />
          <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {points.map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="2.5" fill="currentColor" />
              <rect x={(x + (points[i - 1]?.[0] ?? 0)) / 2} y="0" height="100"
                width={((points[i + 1]?.[0] ?? 500) - (points[i - 1]?.[0] ?? 0)) / 2} fill="transparent">
                <title>{samples[i].t.toFixed(1)} 秒　{formatBps(samples[i][direction])}</title>
              </rect>
            </g>
          ))}
        </>}
      </svg>
      <div className="flex justify-between text-muted"><span>0 秒</span><span>{"峰值 " + formatBps(peak)}</span><span>{duration} 秒</span></div>
    </div>
  );
}

export function DirectionResults({ a, b, params, path, phase, caption, compact = false }: {
  a: string;
  b: string;
  params: speedtest.Params;
  path?: PathRunState;
  phase: string;
  caption: string;
  compact?: boolean;
}) {
  const sequential = params.direction === "sequential";
  const all = path?.samples.filter(sample => !sample.omitted) ?? [];
  const summary = path?.status === "done" ? path.summary : null;
  const peaks = {
    ab: Math.max(summary?.peakAB ?? 0, ...all.map(sample => sample.ab)),
    ba: Math.max(summary?.peakBA ?? 0, ...all.map(sample => sample.ba)),
  };
  const scale = Math.max(peaks.ab, peaks.ba, summary?.ab ?? 0, summary?.ba ?? 0);
  const directions: Direction[] = sequential || params.direction === "bidir" ? ["ab", "ba"]
    : params.direction === "reverse" ? ["ba"] : ["ab"];
  const note = summary && insight(summary, path?.path);
  return (
    <>
      <div className="direction-grid" data-single={directions.length === 1}>
        {directions.map(direction => {
          const from = endpointLabel(direction === "ab" ? a : b);
          const to = endpointLabel(direction === "ab" ? b : a);
          const forward = direction === "ab";
          const samples = sequential
            ? all.filter(sample => sample.direction === (forward ? "forward" : "reverse")) : all;
          const firstDone = sequential && !!path?.summary && (path.status === "running" || path.summary.ab > 0);
          const finished = !!summary || (forward && firstDone);
          const waiting = sequential && !forward && !firstDone && !finished;
          const last = samples[samples.length - 1];
          const value = finished ? path?.summary?.[direction] ?? 0 : last?.[direction] ?? 0;
          const live = path?.status === "running";
          const label = finished ? "平均速率" : waiting && path ? (live ? "等待测速" : "未开始") : phase;
          const progress = finished ? "已完成" : waiting || !path ? ""
            : live ? `${Math.floor(last?.t ?? 0)} / ${params.duration} 秒` : "";
          const detail = path ? [caption, progress].filter(Boolean).join(" ") : caption;
          return (
            <section key={direction} className="direction" data-dir={direction}>
              <h2 title={from + " → " + to}><span>{from}</span> → <span>{to}</span></h2>
              {compact ? <strong>{finished ? formatBps(value) : "—"}</strong> :
                <SpeedGauge current={value} peak={scale} phase={label} caption={detail} />}
              {path && <SpeedTrend samples={samples} duration={params.duration || 10}
                peak={peaks[direction]} scale={scale} direction={direction} />}
            </section>
          );
        })}
      </div>
      {summary && <div className="result-facts">
        <span>往返延迟 <b>{formatMs(summary.rttMs || path?.path?.rttMs)}</b></span>
        {params.protocol === "udp" ? <span>丢包率 <b>{summary.lostPct}%</b></span> :
          <span>TCP 重传 <b>{summary.retransmits} 次</b></span>}
        {note && <span>{note}</span>}
      </div>}
    </>
  );
}
