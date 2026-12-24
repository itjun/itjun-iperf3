import type { speedtest } from "@/api";

// 只提示本次采样能支持的结论，避免从速率直接推断网络拓扑。
export function insight(summary: speedtest.Summary, path?: speedtest.Candidate | null): string {
  const { ab, ba, cpuClient, cpuServer } = summary;
  const cpu = Math.max(cpuClient, cpuServer);
  if (cpu >= 90) return `iperf3 ${cpuClient >= cpuServer ? "客户端" : "服务端"} CPU 占用 ${Math.round(cpu)}%，吞吐量可能受限。`;
  if (path?.linkMbps && Math.max(ab, ba) > path.linkMbps * 1.1e6)
    return "实测速率超过网卡标称速率，请核对虚拟网卡和实际传输路径。";
  if (ab > 0 && ba > 0) {
    const diff = Math.round(100 * Math.abs(ab - ba) / Math.max(ab, ba));
    return diff < 1 ? "双向平均速率相差不到 1%" : `${ab < ba ? "A → B" : "B → A"} 比反向慢 ${diff}%`;
  }
  return "";
}
