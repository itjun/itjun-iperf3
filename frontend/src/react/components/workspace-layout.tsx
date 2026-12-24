import { useState, type ReactNode } from "react";
import { ArrowLeft, History } from "lucide-react";
import appIcon from "../../../../build/appicon.svg?inline";
import { detectAppOs } from "@/react/lib/platform";
import { useToolbarDoubleClickMaximize, WindowControls } from "./window-chrome";
import { HistoryView } from "./speedtest/history-view";
import "../styles/speedtest.css";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [isHistory, setHistory] = useState(false);
  const appOs = detectAppOs();
  useToolbarDoubleClickMaximize(appOs === "linux");
  return (
    <div className="react-root speed-shell" data-os={appOs}>
      <header className="shell-app-toolbar drag-region speed-toolbar">
        {isHistory ? (
          <button className="inline-flex items-center gap-2 text-accent" onClick={() => setHistory(false)}>
            <ArrowLeft size={19} />返回测速
          </button>
        ) : (
          <>
            <img src={appIcon} alt="" draggable={false} className="pointer-events-none -mx-1 size-8 shrink-0" />
            <strong className="text-base">网络测速</strong>
          </>
        )}
        <div className="flex-1" />
        {!isHistory && (
          <button className="speed-icon" aria-label="测速历史" title="测速历史" onClick={() => setHistory(true)}>
            <History size={21} />
          </button>
        )}
        {appOs !== "mac" && <div className="no-drag border-l border-line pl-2"><WindowControls /></div>}
      </header>
      {/* 查看历史时保留主机选择、探测和实时采样。 */}
      <main className="speed-body" hidden={isHistory}>{children}</main>
      {isHistory && <HistoryView />}
    </div>
  );
}
