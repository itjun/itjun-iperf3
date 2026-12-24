import type { speedtest } from "@/api";

export const LOCAL_ID = "@local";

/** bit/s 自动换算为 Kbps / Mbps / Gbps（十进制，与 iperf3 一致） */
export function formatBps(bps: number | undefined, digits = 1): string {
  const v = Number(bps) || 0;
  if (v <= 0) return "—";
  if (v >= 1e9) return `${(v / 1e9).toFixed(digits + 1)} Gbps`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(digits)} Mbps`;
  return `${(v / 1e3).toFixed(digits)} Kbps`;
}

/** 图表纵轴：按最大值选单位，返回除数与单位名 */
export function pickBpsScale(maxBps: number): { divisor: number; unit: string } {
  if (maxBps >= 1e9) return { divisor: 1e9, unit: "Gbps" };
  if (maxBps >= 1e6 || maxBps <= 0) return { divisor: 1e6, unit: "Mbps" };
  return { divisor: 1e3, unit: "Kbps" };
}

export function formatMs(ms: number | undefined): string {
  const v = Number(ms) || 0;
  if (v <= 0) return "—";
  return v < 1 ? `${v.toFixed(2)} ms` : `${v.toFixed(1)} ms`;
}

export const RELATION_LABEL: Record<string, string> = {
  same: "同网段",
  routed: "跨网段内网",
  overlay: "虚拟内网",
  public: "公网",
  nat: "出口 IP（可能 NAT）",
};

export const DIRECTION_LABEL: Record<string, string> = {
  forward: "正向 A→B",
  reverse: "反向 B→A",
  bidir: "双向同时",
  sequential: "双向依次",
};

export function endpointLabel(id: string): string {
  return id === LOCAL_ID ? "本机" : id;
}

export function addrText(a: speedtest.Addr | null | undefined): string {
  if (!a) return "";
  return a.prefix > 0 ? `${a.ip}/${a.prefix}` : a.ip;
}

/** 网卡协商速率：1000 → 1G，2500 → 2.5G，100 → 100M；未知为空串 */
export function linkSpeedText(mbps: number | undefined): string {
  const v = Number(mbps) || 0;
  if (v <= 0) return "";
  return v >= 1000 ? `${+(v / 1000).toFixed(1)}G` : `${v}M`;
}

/** 候选路径两端网卡速率：A 1G / B 2.5G（未知一端写「未知」） */
export function linkSidesText(c: speedtest.Candidate): string {
  const server = linkSpeedText(c.target.speedMbps) || "未知";
  const client = linkSpeedText(c.clientAddr?.speedMbps) || "未知";
  const [a, b] = c.server === "a" ? [server, client] : [client, server];
  return `A ${a} / B ${b}`;
}

/** 参数摘要：TCP / 4 并发 / 10 秒 / 正向 */
export function paramsText(p: speedtest.Params): string {
  const parts = [
    (p.protocol || "tcp").toUpperCase(),
    `${p.parallel} 并发`,
    `${p.direction === "sequential" ? "每方向 " : ""}${p.duration} 秒`,
    DIRECTION_LABEL[p.direction] || p.direction,
  ];
  if (p.protocol === "udp") {
    parts.push(p.udpBandwidthMbps > 0 ? `目标 ${p.udpBandwidthMbps} Mbps` : "不限速");
  }
  return parts.join(" / ");
}

export function timeAgo(ms: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - ms) / 1000));
  if (seconds < 60) return "刚刚";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days) return days + " 天" + (hours % 24 ? " " + hours % 24 + " 小时" : "") + "前";
  if (hours) return hours + " 小时" + (minutes % 60 ? " " + minutes % 60 + " 分钟" : "") + "前";
  return minutes + " 分钟前";
}

export function formatTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 两机结果的纯文本（复制用） */
export function summaryText(opts: {
  a: string;
  b: string;
  params: speedtest.Params;
  path?: speedtest.Candidate | null;
  summary?: speedtest.Summary | null;
  insight?: string;
}): string {
  const { a, b, params, path, summary, insight } = opts;
  const lines = [
    `网络测速 ${endpointLabel(a)} ⇄ ${endpointLabel(b)}`,
    `参数：${paramsText(params)}`,
  ];
  if (path) {
    const link = path.linkMbps ? `，链路上限 ${linkSpeedText(path.linkMbps)}（${linkSidesText(path)}）` : "";
    lines.push(`路径：${RELATION_LABEL[path.relation] || path.relation} ${path.target.ip}${link}`);
  }
  if (summary) {
    if (summary.ab > 0) lines.push(`A→B 平均 ${formatBps(summary.ab)}，峰值 ${formatBps(summary.peakAB)}`);
    if (summary.ba > 0) lines.push(`B→A 平均 ${formatBps(summary.ba)}，峰值 ${formatBps(summary.peakBA)}`);
    if (summary.rttMs > 0) lines.push(`RTT ${formatMs(summary.rttMs)}`);
    if (params.protocol === "udp") {
      lines.push(`抖动 ${formatMs(summary.jitterMs)}，丢包 ${summary.lostPct.toFixed(2)}%`);
    } else {
      lines.push(`重传 ${summary.retransmits}`);
    }
  }
  if (insight) lines.push(insight);
  return lines.join("\n");
}

/** 固定测速配置：TCP、1 并发、每方向 10 秒、先正向再反向、端口 5201 */
export function fixedParams(): speedtest.Params {
  return {
    protocol: "tcp",
    parallel: 1,
    duration: 10,
    direction: "sequential",
    udpBandwidthMbps: 0,
    port: 5201,
    omit: 0,
    windowKB: 0,
    mss: 0,
    congestion: "",
    interval: 1,
  };
}
