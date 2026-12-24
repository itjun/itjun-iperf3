import type { speedtest } from "@/api";
import { Badge } from "@/react/components/ui/badge";
import { Card, CardHeader } from "@/react/components/ui/card";
import { cn } from "@/react/lib/utils";
import { RELATION_LABEL, addrText, endpointLabel, formatMs, linkSidesText, linkSpeedText } from "./format";

/** 状态灯：可用 success，不可用 line-strong（不亮） */
export function StatusLed({ on, className }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", on ? "bg-success" : "bg-line-strong", className)}
    />
  );
}

function PathCard({
  title,
  kind,
  report,
}: {
  title: string;
  kind: "lan" | "wan";
  report: speedtest.PathReport;
}) {
  const summary = kind === "lan" ? report.lan : report.wan;
  const list = (report.candidates || []).filter((c) => c.kind === kind);
  const available = summary.available && !!summary.best;

  return (
    <Card
      variant="plain"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-panel p-4",
        available ? "bg-raised" : "bg-surface",
      )}
    >
      <CardHeader className="justify-start">
        <StatusLed on={available} />
        <span className={cn("text-sm font-semibold", available ? "text-ink" : "text-muted")}>{title}</span>
        {available ? <Badge variant="accent">将自动测试</Badge> : <Badge variant="neutral">不可用</Badge>}
        <span className="ml-auto text-xs text-muted tabular-nums">
          {available && summary.best ? `可连通 / RTT ${formatMs(summary.best.rttMs)}` : "不参与测速"}
        </span>
      </CardHeader>
      {list.length === 0 ? (
        <p className="text-xs text-muted">
          {summary.reason || (kind === "lan" ? "没有可用的内网地址" : "没有可用的公网地址")}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {list.map((c) => {
            const server = c.server === "a" ? report.a : report.b;
            const port = c.port ? `:${c.port}` : "";
            return (
              <li
                key={`${c.server}-${c.target.ip}-${c.relation}`}
                className="flex min-w-0 flex-wrap items-center gap-2 rounded-control px-2 py-1 text-xs"
              >
                <StatusLed on={c.ok} className="size-1.5" />
                <span className={cn("min-w-0 flex-1 truncate", c.ok ? "text-ink" : "text-muted")}>
                  {RELATION_LABEL[c.relation] || c.relation} / {endpointLabel(server.id)} {c.target.ip}
                  {port}
                </span>
                {c.linkMbps ? (
                  <span
                    className="shrink-0 text-muted tabular-nums"
                    data-tip={`两端网卡协商速率：${linkSidesText(c)}`}
                  >
                    上限 {linkSpeedText(c.linkMbps)}
                  </span>
                ) : null}
                <span className="shrink-0 text-muted tabular-nums">
                  {c.ok ? formatMs(c.rttMs) : c.reason || "不通"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function EndpointSegments({ view, side }: { view: speedtest.EndpointView; side: "A" | "B" }) {
  const addrs = view.addrs || [];
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="text-xs text-muted">
        {side} 端 / {endpointLabel(view.id)}
      </div>
      {view.error ? (
        <div className="text-xs text-danger">{view.error}</div>
      ) : addrs.length === 0 ? (
        <div className="text-xs text-muted">未读到地址</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {addrs.map((a) => (
            <Badge
              key={`${a.source}-${a.ip}`}
              variant={a.kind === "overlay" ? "info" : "neutral"}
              title={a.speedMbps ? `${a.iface} / 协商速率 ${a.speedMbps} Mbps` : `${a.iface || a.source}`}
            >
              <span className="font-mono">{addrText(a)}</span>
              {a.speedMbps ? <span className="tabular-nums"> / {linkSpeedText(a.speedMbps)}</span> : null}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/** 只读路径状态：选满两台主机后展示内网 / 外网探测结果，不再手动选择路径。 */
export function PathCards({ report }: { report: speedtest.PathReport }) {
  const tone =
    report.decision === "none" ? "text-danger" : report.decision === "choose" ? "text-accent" : "text-muted";
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-card">
        <PathCard title="内网" kind="lan" report={report} />
        <PathCard title="外网" kind="wan" report={report} />
      </div>
      {report.message ? <p className={cn("text-sm", tone)}>{report.message}</p> : null}
      <div className="grid grid-cols-1 gap-card">
        <EndpointSegments view={report.a} side="A" />
        <EndpointSegments view={report.b} side="B" />
      </div>
    </div>
  );
}
