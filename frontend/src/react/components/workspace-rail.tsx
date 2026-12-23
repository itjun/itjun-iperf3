/**
 * WorkspaceRail — 二级标签栏：当前一级模块的分区。
 */
import { Button } from "@/react/components/ui/button";
import { cn } from "@/react/lib/utils";
import { useSession, type SpeedtestSection } from "@/react/state/session";
import { RailSelection } from "./rail-selection";

const SPEEDTEST_SECTIONS: { id: SpeedtestSection; label: string }[] = [
  { id: "pair", label: "两机测速" },
  { id: "group", label: "分组测速" },
  { id: "history", label: "历史记录" },
];

const TITLES = {
  speedtest: "网络测速",
  hosts: "主机与分组",
  settings: "设置",
} as const;

export function WorkspaceRail() {
  const session = useSession();
  const ws = session.workspace;
  const selection =
    ws === "speedtest" ? session.speedtestSection : ws;

  return (
    <aside
      className="glass-chrome flex w-[208px] min-w-[208px] shrink-0 flex-col pb-2.5"
      aria-label="二级导航"
    >
      <div className="workspace-rail-heading drag-region flex h-10 min-h-10 max-h-10 shrink-0 items-center px-4 text-ink">
        <h2 className="m-0 text-base leading-6 font-semibold">{TITLES[ws]}</h2>
      </div>
      <div
        key={ws}
        className="motion-fade-in relative isolate flex min-h-0 flex-1 flex-col overflow-auto"
      >
        <RailSelection selection={selection} />
        {ws === "speedtest"
          ? SPEEDTEST_SECTIONS.map((item) => (
              <RailNavButton
                key={item.id}
                label={item.label}
                active={session.speedtestSection === item.id}
                onClick={() => session.setSpeedtestSection(item.id)}
              />
            ))
          : null}
        {ws === "hosts" ? (
          <RailNavButton label="主机与分组" active onClick={() => undefined} />
        ) : null}
        {ws === "settings" ? (
          <RailNavButton label="外观" active onClick={() => undefined} />
        ) : null}
      </div>
    </aside>
  );
}

function RailNavButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="row"
      className={cn(
        "rail-item relative mx-2 h-11 min-h-11 w-[calc(100%-16px)] shrink-0 gap-2 rounded-panel px-3",
        active ? "rail-item-active" : "text-muted",
      )}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
    >
      <span className="truncate">{label}</span>
    </Button>
  );
}
