import type { ReactNode } from "react";
import { Gauge, History, X } from "lucide-react";
import { detectAppOs } from "@/react/lib/platform";
import { useToolbarDoubleClickMaximize, WindowControls } from "./window-chrome";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { HistoryView } from "./speedtest/history-view";
import "../styles/speedtest.css";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const appOs = detectAppOs();
  useToolbarDoubleClickMaximize(appOs === "linux");
  return (
    <div className="react-root speed-shell" data-os={appOs}>
      <header className="shell-app-toolbar drag-region speed-toolbar">
        <Gauge className="size-6 text-accent" />
        <strong className="flex-1 text-base">网络测速</strong>
        <Dialog>
          <DialogTrigger className="speed-icon" aria-label="测速历史" title="测速历史">
            <History size={21} />
          </DialogTrigger>
          <DialogContent className="flex h-[min(760px,85vh)] w-[min(960px,94vw)] flex-col p-0" aria-describedby={undefined}>
            <div className="flex items-center justify-between border-b border-line px-4 py-2">
              <DialogTitle>测速历史</DialogTitle>
              <DialogClose className="speed-icon" aria-label="关闭历史"><X size={18} /></DialogClose>
            </div>
            <div className="min-h-0 flex-1"><HistoryView /></div>
          </DialogContent>
        </Dialog>
        {appOs !== "mac" && <div className="no-drag border-l border-line pl-2"><WindowControls /></div>}
      </header>
      <main className="speed-body">{children}</main>
    </div>
  );
}
