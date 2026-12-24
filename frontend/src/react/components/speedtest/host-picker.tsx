import { ChevronRight, Monitor, RefreshCw, Search, Server, X } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/react/state/session";
import { Input } from "@/react/components/ui/input";
import { LOCAL_ID } from "./format";

export function HostPicker({ exclude, onPick }: { exclude?: string; onPick: (id: string) => void }) {
  const { hosts, loading, refresh } = useSession();
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const filtered = hosts.filter(h => [h.name, h.hostName, h.user, h.port]
    .some(v => String(v ?? "").toLowerCase().includes(term)));

  function row(id: string, name: string, info: string) {
    const isLocal = id === LOCAL_ID;
    return (
      <button key={id} className="host-row" data-local={isLocal} disabled={id === exclude}
        onClick={() => onPick(id)} title={name + "  " + info}>
        <span className="host-icon">{isLocal ? <Monitor size={20} /> : <Server size={19} />}</span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate">{name}</strong>
          <span className="block truncate text-muted">{info}</span>
        </span>
        {id === exclude ? <span className="text-muted">已选为 A</span> : <ChevronRight size={16} className="text-muted" />}
      </button>
    );
  }

  return (
    <>
      {row(LOCAL_ID, "本机", "当前设备，无需 SSH")}
      <div className="my-3 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted" />
          <Input aria-label="搜索 SSH 主机" placeholder="搜索 SSH 主机、地址或用户" value={query}
            onChange={event => setQuery(event.target.value)} className="h-11 w-full rounded-lg px-10" />
          {query && <button className="speed-icon absolute top-1 right-1" aria-label="清空搜索"
            onClick={() => setQuery("")}><X size={16} /></button>}
        </div>
        <button className="speed-icon size-11 border border-line" disabled={loading}
          onClick={refresh} aria-label="重新读取 SSH 配置" title="重新读取 SSH 配置">
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </div>
      <div className="host-list" style={{ height: `calc(${Math.max(1, hosts.length)} * var(--host-height))` }}>
        {filtered.map(h => row(h.name, h.name,
          (h.user ? h.user + "@" : "") + (h.hostName || h.name) + (h.port && Number(h.port) !== 22 ? ":" + h.port : "")))}
        {!filtered.length && <p className="py-5 text-muted">
          {loading ? "正在读取主机…" : hosts.length ? "没有匹配的 SSH 主机" : "请在 ~/.ssh/config 中添加目标主机。"}
        </p>}
      </div>
      <div className="flex justify-between border-t border-line pt-3 text-muted">
        <span>~/.ssh/config</span><span>{term ? filtered.length + " / " : ""}{hosts.length} 台 SSH 主机</span>
      </div>
    </>
  );
}
