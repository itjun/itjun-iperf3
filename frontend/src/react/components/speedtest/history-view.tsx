import { Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, type speedtest } from "@/api";
import { FlashNotices, Page } from "@/react/components/page";
import { Badge } from "@/react/components/ui/badge";
import { Button } from "@/react/components/ui/button";
import { confirmDialog } from "@/react/components/ui/confirm-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/react/components/ui/table";
import { useFlashMessage } from "@/react/lib/use-flash-message";
import { cn } from "@/react/lib/utils";
import { formatErr } from "@/utils/format";
import { RELATION_LABEL, endpointLabel, formatBps, formatMs, formatTime, paramsText } from "./format";
import { LiveChart, StatStrip } from "./live-chart";
import { PATH_KIND_LABEL, PHASE_LABEL, Section, phaseTone } from "./pair-view";
import type { PathRunState } from "./store";
import { useSpeedtestRun } from "./store";
import { evaluate } from "./verdict";
import { VerdictPanel } from "./verdict-panel";

function resultText(it: speedtest.HistoryItem): string {
  const results = it.results || [];
  if (results.length) {
    return results
      .map((res) => {
        const label = PATH_KIND_LABEL[res.kind] || res.kind;
        if (res.status === "done" && res.summary) {
          return `${label} ${formatBps(res.summary.ab)}`;
        }
        return `${label} ${PHASE_LABEL[res.status] || res.status}`;
      })
      .join(" / ");
  }
  if (it.summary) return formatBps(it.summary.ab);
  return "—";
}

function resultsOf(rec: speedtest.Record): PathRunState[] {
  const results = rec.results || [];
  if (results.length) {
    return results.map((res) => ({
      kind: res.kind,
      status: res.status,
      message: res.reason,
      path: res.path,
      samples: res.samples || [],
      summary: res.summary,
    }));
  }
  if (rec.summary) {
    return [
      {
        kind: rec.path?.kind || "lan",
        status: rec.status,
        path: rec.path,
        samples: rec.samples || [],
        summary: rec.summary,
      },
    ];
  }
  return [];
}

function RecordDetail({ rec }: { rec: speedtest.Record }) {
  const protocol = rec.params?.protocol || "tcp";
  const paths = resultsOf(rec);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink">
          {endpointLabel(rec.a || rec.aId || "")} → {endpointLabel(rec.b || rec.bId || "")}
        </span>
        <span className="text-xs text-muted">{paramsText(rec.params)}</span>
      </div>
      {rec.error && paths.length === 0 ? <p className="text-sm text-danger">{rec.error}</p> : null}
      {paths.length ? (
        <div className="grid grid-cols-1 gap-card">
          {paths.map((res, index) => {
            const title = PATH_KIND_LABEL[res.kind] || res.kind || "测速";
            const done = res.status === "done";
            const verdict =
              done && res.summary
                ? evaluate({ summary: res.summary, protocol, path: res.path, params: rec.params })
                : null;
            const pathInfo = res.path
              ? `${RELATION_LABEL[res.path.relation] || res.path.relation} ${res.path.target.ip}`
              : "";
            return (
              <div key={`${res.kind}-${index}`} className="flex min-w-0 flex-col gap-3 rounded-panel border border-line bg-raised p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-ink">{title}</h4>
                  <Badge variant={phaseTone(res.status)}>{PHASE_LABEL[res.status] || res.status}</Badge>
                  {pathInfo ? <span className="min-w-0 truncate text-xs text-muted">{pathInfo}</span> : null}
                </div>
                {res.message && res.status !== "done" ? (
                  <p className={res.status === "failed" ? "text-sm text-danger" : "text-sm text-muted"}>
                    {res.message}
                  </p>
                ) : null}
                {verdict ? <VerdictPanel verdict={verdict} /> : null}
                {res.summary ? (
                  <>
                    <StatStrip
                      samples={res.samples}
                      summary={res.summary}
                      protocol={protocol}
                      fallbackRtt={res.path?.rttMs}
                    />
                    <LiveChart samples={res.samples} height={220} />
                    <p className="text-xs text-muted tabular-nums">
                      {res.summary.ab > 0 ? `A→B 平均 ${formatBps(res.summary.ab)}` : ""}
                      {res.summary.ba > 0 ? `　B→A 平均 ${formatBps(res.summary.ba)}` : ""}
                      {res.summary.rttMs > 0 ? `　RTT ${formatMs(res.summary.rttMs)}` : ""}
                    </p>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function HistoryView() {
  const flash = useFlashMessage();
  const run = useSpeedtestRun();
  const [items, setItems] = useState<speedtest.HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [record, setRecord] = useState<speedtest.Record | null>(null);

  const load = useCallback(async (isManualRefresh = false) => {
    setLoading(true);
    try {
      setItems(await api.speedtestHistory());
    } catch (e) {
      flash.showError(formatErr(e));
      if (isManualRefresh) throw e;
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load, run?.recordId]);

  useEffect(() => {
    setRecord(null);
    if (!selectedId) return;
    let alive = true;
    api
      .speedtestRecord(selectedId)
      .then((r) => alive && setRecord(r))
      .catch((e) => alive && flash.showError(formatErr(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function remove(it: speedtest.HistoryItem) {
    const ok = await confirmDialog({ title: "删除这条测速记录？", theme: "danger", confirmText: "删除" });
    if (!ok) return;
    try {
      await api.speedtestDeleteRecord(it.id);
      if (selectedId === it.id) setSelectedId("");
      await load();
      flash.showToast("已删除");
    } catch (e) {
      flash.showError(formatErr(e));
    }
  }

  const head = ["时间", "主机", "结果", "状态", ""];
  return (
    <Page onRefresh={async () => { await load(true); return true; }} refreshing={loading}>
      <FlashNotices flash={flash} />
      <div className="flex flex-col gap-section">
        <div className="surface-float overflow-auto">
          <Table className="min-w-[640px]">
            <TableHeader className="sticky top-0 z-[1] bg-surface text-xs font-semibold text-muted">
              <TableRow className="h-table-head border-b border-line">
                {head.map((h, i) => (
                  <TableHead key={i} className="whitespace-nowrap px-3 font-semibold">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow className="h-table-row">
                  <TableCell className="px-3 text-muted" colSpan={head.length}>
                    {loading ? "加载中…" : "暂无测速记录"}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((it) => (
                  <TableRow
                    key={it.id}
                    onClick={() => setSelectedId(it.id === selectedId ? "" : it.id)}
                    className={cn(
                      "h-table-row cursor-pointer border-b border-line",
                      it.id === selectedId ? "bg-item-selected" : "hover:bg-item-hover",
                    )}
                  >
                    <TableCell className="whitespace-nowrap px-3 tabular-nums text-muted">{formatTime(it.createdAt)}</TableCell>
                    <TableCell className="max-w-[260px] truncate px-3 text-ink">
                      {it.a || it.b ? `${endpointLabel(it.a || "")} → ${endpointLabel(it.b || "")}` : "—"}
                    </TableCell>
                    <TableCell className="max-w-[320px] truncate px-3 tabular-nums">{resultText(it)}</TableCell>
                    <TableCell className="px-3">
                      <Badge variant={phaseTone(it.status)}>{PHASE_LABEL[it.status] || it.status}</Badge>
                    </TableCell>
                    <TableCell className="px-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="删除"
                        onClick={(e) => {
                          e.stopPropagation();
                          void remove(it);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {selectedId ? (
          <Section title="详情">
            {record ? <RecordDetail key={record.id} rec={record} /> : <p className="text-sm text-muted">加载中…</p>}
          </Section>
        ) : null}
      </div>
    </Page>
  );
}
