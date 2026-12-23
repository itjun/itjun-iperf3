import type { ReactNode } from "react";
import { ModuleRail } from "./module-rail";
import { WorkspaceRail } from "./workspace-rail";
import { useSettingsShortcut, useToolbarDoubleClickMaximize, WindowControls } from "./window-chrome";
import { detectAppOs } from "@/react/lib/platform";
import { useSession } from "@/react/state/session";

/** 三端共用纵向布局。 */
export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = useSession();
  const appOs = detectAppOs();
  const module = session.workspace;
  useToolbarDoubleClickMaximize(appOs === "linux");
  useSettingsShortcut();

  return (
    <div
      className="react-root relative flex h-full min-h-0"
      data-os={appOs}
      data-module={module}
    >
      <ModuleRail />
      <div
        className="shell-columns relative grid min-h-0 min-w-0 flex-1 grid-rows-1"
        style={{ gridTemplateColumns: "208px minmax(0, 1fr)" }}
      >
        <div className="workspace-sidebar flex min-h-0 min-w-0 shrink-0 border-r border-line bg-sidebar">
          <WorkspaceRail />
        </div>
        <section
          className="shell-content relative flex min-h-0 min-w-0 flex-col"
        >
          {appOs === "mac" ? null : (
            <div className="shell-window-controls bg-surface in-data-workspace-toolbar:bg-transparent shell-toolbar box-border h-10 min-h-10 max-h-10 shrink-0 py-0 absolute top-0 right-0 z-30 flex items-center pr-1">
              <WindowControls />
            </div>
          )}
          <main className="glass-chrome-main relative flex min-h-0 min-w-0 flex-1">
            <div className="relative min-h-0 min-w-0 flex-1">{children}</div>
          </main>
        </section>
      </div>
    </div>
  );
}
