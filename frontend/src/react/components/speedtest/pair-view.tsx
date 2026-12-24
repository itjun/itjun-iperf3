import { Check, Play, RefreshCw, Square, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { api, type speedtest } from "@/api";
import { FlashNotices } from "@/react/components/page";
import { Button } from "@/react/components/ui/button";
import { useFlashMessage } from "@/react/lib/use-flash-message";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";
import { DirectionResults } from "./speed-gauge";
import { copyText } from "@/utils/clipboard";
import { formatErr } from "@/utils/format";
import { HostPicker } from "./host-picker";
import {
  fixedParams,
  endpointLabel,
  summaryText,
} from "./format";
import { PathCards, StatusLed } from "./path-cards";
import { isFinished, speedtestStore, useSpeedtestRun, type PathRunState } from "./store";
import { insight } from "./verdict";

export const PHASE_LABEL: Record<string, string> = {
  pending: "待测试",
  prepare: "准备中",
  provision: "上传 iperf3",
  probe: "探测路径",
  running: "测速中",
  done: "已完成",
  failed: "失败",
  stopped: "已停止",
};

export function phaseTone(phase: string): "ok" | "danger" | "neutral" | "accent" {
  if (phase === "done") return "ok";
  if (phase === "failed") return "danger";
  if (phase === "stopped") return "neutral";
  return "accent";
}

export const PATH_KIND_LABEL: Record<string, string> = {
  lan: "内网",
  wan: "外网",
};

const PARAMS = fixedParams();
const PROBE_PORT = 5201;

function availablePaths(report: speedtest.PathReport | null): speedtest.Candidate[] {
  if (!report) return [];
  const out: speedtest.Candidate[] = [];
  if (report.lan?.available && report.lan.best) out.push(report.lan.best);
  if (report.wan?.available && report.wan.best) out.push(report.wan.best);
  return out;
}

export function PairView() {
  const flash = useFlashMessage();
  const run = useSpeedtestRun();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [report, setReport] = useState<speedtest.PathReport | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [selected, setSelected] = useState(0);
  const seq = useRef(0);
  const isStopPending = useRef(false);
  const [isStopping, setIsStopping] = useState(false);
  const running = !!run && !isFinished(run.phase);
  const paths = availablePaths(report);
  const step = running ? 4 : !a ? 1 : !b ? 2 : paths.length ? 4 : 3;
  const result = running || showResult ? run : null;
  const active = running
    ? run.paths.find(p => p.status === "running") ?? run.paths.find(p => p.status === "pending") ?? run.paths[run.paths.length - 1]
    : result?.paths[selected];

  useEffect(() => {
    void api.speedtestActiveId().then(id => {
      if (id && !speedtestStore.get()) speedtestStore.adopt(id);
    });
  }, []);

  function reset(first = "") {
    if (speedtestStore.isRunning()) return;
    seq.current++;
    flash.clear();
    setShowResult(false);
    setDetecting(false);
    setA(first);
    setB("");
    setReport(null);
  }

  async function detect(first: string, second: string) {
    if (first === second || speedtestStore.isRunning()) return;
    reset(first);
    const request = seq.current;
    setB(second);
    setDetecting(true);
    try {
      const next = await api.speedtestDetect(first, second, PROBE_PORT);
      if (request === seq.current) setReport(next);
    } catch (error) {
      if (request === seq.current) flash.showError(formatErr(error));
    } finally {
      if (request === seq.current) setDetecting(false);
    }
  }

  async function start() {
    if (!paths.length || detecting || speedtestStore.isRunning()) return;
    flash.clear();
    setSelected(0);
    setShowResult(true);
    speedtestStore.begin({
      a,
      b,
      params: PARAMS,
      paths: paths.map((p) => ({ kind: p.kind, status: "pending", path: p, samples: [] })),
    });
    try {
      const id = await api.speedtestStart({ a, b, paths, params: PARAMS });
      speedtestStore.confirm(id);
    } catch (e) {
      speedtestStore.fail(formatErr(e));
      flash.showError(formatErr(e));
    }
  }

  async function stop() {
    if (!run?.id || isStopPending.current) return;
    isStopPending.current = true;
    setIsStopping(true);
    try {
      await api.speedtestStop(run.id);
    } catch (e) {
      flash.showError(formatErr(e));
    } finally {
      isStopPending.current = false;
      setIsStopping(false);
    }
  }

  async function copyResult(pathState: PathRunState) {
    if (!pathState.summary) return;
    await copyText(
      summaryText({
        a,
        b,
        params: run?.params || PARAMS,
        path: pathState.path,
        summary: pathState.summary,
        insight: insight(pathState.summary, pathState.path),
      }),
    );
    flash.showToast("已复制测速结果");
  }

  const phase = detecting ? "探测中…" : step === 3 ? "路径不可用"
    : !result ? "准备就绪" : active?.status === "done" ? "平均速率"
    : result.phase === "running" ? "实时速率" : PHASE_LABEL[result.phase];
  const kind = active ? PATH_KIND_LABEL[active.kind] : "";
  const caption = result ? kind : `TCP · 每方向 ${PARAMS.duration} 秒`;

  return (
    <div className="speed-content" data-testing={step > 2}>
      <nav className="speed-steps" aria-label="测速步骤">
        {["主机 A", "主机 B", "探测路径", "测速"].map((label, index) => (
          <Fragment key={label}>
            {index > 0 && <i data-done={index < step} />}
            <button disabled={running || index + 1 >= step} aria-current={index + 1 === step ? "step" : undefined}
              onClick={() => index === 2 ? detect(a, b) : reset(index === 1 ? a : "")}>
              <span>{index + 1 < step ? <Check size={15} /> : index + 1}</span>{label}
            </button>
          </Fragment>
        ))}
      </nav>
      <FlashNotices flash={flash} />
      {step <= 2 ? (
        <>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h1 className="shrink-0">选择 {step === 1 ? "A" : "B"} 主机</h1>
            {step === 1 ? <span className="text-muted">先测 A → B，再测 B → A</span> :
              <button className="truncate text-accent" onClick={() => reset()}>A　{endpointLabel(a)}　重选</button>}
          </div>
          <HostPicker key={step} exclude={a} onPick={id => step === 1 ? reset(id) : detect(a, id)} />
        </>
      ) : (
        <div className="speed-test">
          {result && result.paths.length > 1 && <div className="path-tabs">
            {result.paths.map((p, index) => (
              <button key={p.kind} disabled={running} aria-pressed={p === active}
                onClick={() => setSelected(index)}>
                {PATH_KIND_LABEL[p.kind]}　{PHASE_LABEL[p.status]}
              </button>
            ))}
          </div>}
          <DirectionResults a={a} b={b} params={PARAMS} phase={phase} caption={caption} path={active} />
          {!active && (
            <div className="flex flex-wrap justify-center gap-3">
              {detecting ? "正在探测内网和外网路径…" : running ? run.message :
                paths.length ? paths.map(p => (
                  <span key={p.kind} className="flex items-center gap-2">
                    <StatusLed on />{PATH_KIND_LABEL[p.kind]}　{p.target.ip}:{p.port || PROBE_PORT}
                  </span>
                )) : report?.message || "未找到可用路径，请检查主机连接后重试。"}
            </div>
          )}
          {result && (active?.status === "failed" || result.phase === "failed") &&
            <p className="mt-2 break-words text-danger">{active?.message || result.message}</p>}
          <div className="speed-actions">
            {running ? (
              <Button variant="secondary" onClick={stop} disabled={!run.id || isStopping}>
                <Square size={16} />{isStopping ? "正在停止…" : "停止测速"}
              </Button>
            ) : detecting ? (
              <Button variant="ghost" onClick={() => reset(a)}>返回选择</Button>
            ) : paths.length ? (
              <Button variant="primary" onClick={start}><Play size={17} />{result ? "再次测速" : "开始测速"}</Button>
            ) : (
              <Button variant="secondary" onClick={() => detect(a, b)}><RefreshCw size={16} />重新探测</Button>
            )}
          </div>
          {!running && !detecting && <div className="mt-2 flex justify-center gap-5 text-accent">
            {result && <button onClick={() => reset()}>重选主机</button>}
            {active?.status === "done" && active.summary && <button onClick={() => copyResult(active)}>复制结果</button>}
            {report && <Dialog>
              <DialogTrigger>路径详情</DialogTrigger>
              <DialogContent className="w-[min(780px,94vw)]" aria-describedby={undefined}>
                <div className="mb-3 flex items-center justify-between">
                  <DialogTitle>{endpointLabel(a)} ⇄ {endpointLabel(b)}</DialogTitle>
                  <DialogClose className="speed-icon" aria-label="关闭详情"><X size={18} /></DialogClose>
                </div>
                <div className="flex flex-col gap-4">
                  <PathCards report={report} />
                </div>
              </DialogContent>
            </Dialog>}
          </div>}
        </div>
      )}
    </div>
  );
}
