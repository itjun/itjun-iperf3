import { ChevronDown, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, type speedtest } from "@/api";
import { FlashNotices } from "@/react/components/page";
import { Badge } from "@/react/components/ui/badge";
import { confirmDialog } from "@/react/components/ui/confirm-dialog";
import { useFlashMessage } from "@/react/lib/use-flash-message";
import { formatErr } from "@/utils/format";
import { endpointLabel, formatBps, formatTime, timeAgo, paramsText } from "./format";
import { DirectionResults } from "./speed-gauge";
import { PATH_KIND_LABEL, PHASE_LABEL, phaseTone } from "./pair-view";
import { useSpeedtestRun, type PathRunState } from "./store";

function resultsOf(rec: speedtest.Record | speedtest.HistoryItem): PathRunState[] {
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
        samples: "samples" in rec ? rec.samples || [] : [],
        summary: rec.summary,
      },
    ];
  }
  return [];
}

function RecordDetail({ rec }: { rec: speedtest.Record }) {
  const paths = resultsOf(rec);
  return (
    <div className="history-detail">
      <p className="text-muted">{paramsText(rec.params)}</p>
      {!paths.length && <p className="text-danger">{rec.error || "没有采样数据"}</p>}
      {paths.map(p => (
        <section key={p.kind}>
          <h3>{PATH_KIND_LABEL[p.kind]}　{p.path?.target.ip}</h3>
          {p.status !== "done" ? <p>{p.message || rec.error || PHASE_LABEL[p.status]}</p> : null}
          {(p.status === "done" || (rec.params.direction === "sequential" && !!p.summary?.ab)) &&
            <DirectionResults compact a={rec.a || rec.aId || "A"} b={rec.b || rec.bId || "B"}
              path={p} params={rec.params} phase="" caption="" />}
        </section>
      ))}
    </div>
  );
}

export function HistoryView() {
  const flash = useFlashMessage();
  const recordId = useSpeedtestRun()?.recordId;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const [items, setItems] = useState<speedtest.HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [record, setRecord] = useState<speedtest.Record | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await api.speedtestHistory());
    } catch (e) {
      flash.showError(formatErr(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load, recordId]);

  useEffect(() => {
    setRecord(null);
    if (!selectedId) return;
    let alive = true;
    api
      .speedtestRecord(selectedId)
      .then((r) => alive && setRecord(r))
      .catch((e) => {
        if (alive) {
          setSelectedId("");
          flash.showError(formatErr(e));
        }
      });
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

  return (
    <main className="history-page">
      <div className="history-content">
        <h1>测速历史</h1>
        <FlashNotices flash={flash} />
        <div className="history-grid history-head">
          <span>测试时间</span><span>主机 A / B</span><span>路径</span><span>A → B</span><span>B → A</span><span>状态</span>
        </div>
        {!items.length && <p className="py-12 text-center text-muted">{loading ? "加载中…" : "暂无测速记录"}</p>}
        {items.map(it => {
          const expanded = selectedId === it.id;
          const paths = resultsOf(it);
          const a = endpointLabel(it.a || "A");
          const b = endpointLabel(it.b || "B");
          const direction = it.params?.direction;
          const arrow = direction === "bidir" || direction === "sequential" ? "⇄" : direction === "reverse" ? "←" : "→";
          return (
            <article key={it.id} className="history-item">
              <div className="relative">
                <button className="history-grid history-row" aria-expanded={expanded}
                  onClick={() => setSelectedId(expanded ? "" : it.id)}>
                  <span><b>{timeAgo(it.createdAt, now)}</b><time>{formatTime(it.createdAt)}</time></span>
                  <span className="history-host" title={a + " " + arrow + " " + b}>
                    <span>{a}</span> {arrow} <span>{b}</span>
                  </span>
                  <span>{paths.map(p => <span className="block" key={p.kind}>{PATH_KIND_LABEL[p.kind] || p.kind}</span>)}</span>
                  {(["ab", "ba"] as const).map(dir => (
                    <span key={dir} className="history-rate">
                      {paths.map(p => <span className="block" key={p.kind}>
                        {p.status === "done" || direction === "sequential" ? formatBps(p.summary?.[dir]) : "—"}
                      </span>)}
                    </span>
                  ))}
                  <span><Badge className="h-6 text-sm" variant={phaseTone(it.status)}>{PHASE_LABEL[it.status] || it.status}</Badge></span>
                  <ChevronDown size={17} className={expanded ? "rotate-180" : ""} />
                </button>
                <button className="speed-icon absolute top-1/2 right-0 -translate-y-1/2"
                  aria-label="删除记录" title="删除记录" onClick={() => remove(it)}><Trash2 size={17} /></button>
              </div>
              {expanded && (record?.id === it.id ? <RecordDetail rec={record} /> : <p className="p-4">加载中…</p>)}
            </article>
          );
        })}
      </div>
    </main>
  );
}
