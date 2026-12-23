/**
 * ModuleRail — 一级图标栏：测速 / 主机 / 设置。
 */
import { Button } from "@/react/components/ui/button";
import { Gauge, Server, Settings, type LucideIcon } from "lucide-react";
import { RailSelection } from "./rail-selection";
import { detectAppOs } from "@/react/lib/platform";
import { useSession } from "@/react/state/session";

type ModuleIcon = {
  outline: LucideIcon;
  filledPath: string;
};

const MODULE_ICONS = {
  speedtest: {
    outline: Gauge,
    filledPath: `M3.34 19a10 10 0 1 1 17.32 0c-.31.54-.88 1-1.5 1H4.84c-.62 0-1.19-.46-1.5-1Z
      M10.9 12.9a1.56 1.56 0 1 0 2.2 2.2l4.4-5.4a.85.85 0 0 0-1.2-1.2Z`,
  },
  hosts: {
    outline: Server,
    filledPath: `M4 1.5h16A2.5 2.5 0 0 1 22.5 4v4a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 8V4A2.5 2.5 0 0 1 4 1.5Z
      M4 13.5h16a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 20v-4A2.5 2.5 0 0 1 4 13.5Z
      M5 6a1.1 1.1 0 1 0 2.2 0A1.1 1.1 0 0 0 5 6Z
      M5 18a1.1 1.1 0 1 0 2.2 0A1.1 1.1 0 0 0 5 18Z`,
  },
  settings: {
    outline: Settings,
    filledPath: `M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915Z
      M8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0Z`,
  },
} satisfies Record<string, ModuleIcon>;

export function ModuleRail() {
  const session = useSession();
  const isMac = detectAppOs() === "mac";
  const ws = session.workspace;

  return (
    <aside className="module-rail flex h-full w-18 min-w-18 flex-col items-center border-r border-rail-line bg-rail shrink-0" aria-label="一级功能">
      <div className="module-rail-drag drag-region flex h-10 w-full shrink-0 items-center justify-center">
        {isMac ? null : (
          <Gauge size={18} strokeWidth={1.75} className="select-none text-rail-icon" aria-hidden="true" />
        )}
      </div>
      <nav className="relative flex min-h-0 w-full flex-1 flex-col items-center gap-1 pb-2" aria-label="切换模块">
        <RailSelection selection={ws} />
        <RailModule icon={MODULE_ICONS.speedtest} label="测速" active={ws === "speedtest"} onClick={() => session.setWorkspace("speedtest")} />
        <RailModule icon={MODULE_ICONS.hosts} label="主机" active={ws === "hosts"} onClick={() => session.setWorkspace("hosts")} />
        <div className="flex-1" />
        <RailModule icon={MODULE_ICONS.settings} label="设置" active={ws === "settings"} onClick={() => session.setWorkspace("settings")} />
      </nav>
    </aside>
  );
}

function RailModule({
  icon: { outline: OutlineIcon, filledPath },
  label,
  active,
  onClick,
}: {
  icon: ModuleIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button variant="plain"
      aria-current={active ? "page" : undefined}
      className="module-rail-item relative flex h-13 w-14 shrink-0 flex-col gap-1 rounded-control text-xs text-muted transition-[color,background-color] duration-(--duration-base) ease-standard not-aria-[current=page]:hover:bg-item-hover focus-visible:outline-offset-0 motion-reduce:transition-none"
      onClick={onClick}
    >
      {active ? (
        <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d={filledPath} />
        </svg>
      ) : (
        <OutlineIcon size={20} strokeWidth={1.5} aria-hidden="true" />
      )}
      <span className="max-w-full truncate px-1">{label}</span>
    </Button>
  );
}
