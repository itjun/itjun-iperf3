import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, type groups, type sshconfig } from "@/api";

export const UNGROUPED_ID = "__ungrouped__";
const NAV_KEY = "itjun-iperf3-nav";

export type Workspace = "speedtest" | "hosts" | "settings";
export type SpeedtestSection = "pair" | "group" | "history";
/** 从历史记录等入口跳进测速时的预填 */
export type SpeedtestPrefill = { a?: string; b?: string; groupId?: string; nonce: number };

type Nav = {
  workspace: Workspace;
  speedtestSection: SpeedtestSection;
};

function defaultNav(): Nav {
  return { workspace: "speedtest", speedtestSection: "pair" };
}

function restoreNav(): Nav {
  try {
    const raw = localStorage.getItem(NAV_KEY);
    if (!raw) return defaultNav();
    const parsed = JSON.parse(raw) as Partial<Nav>;
    const workspace: Workspace =
      parsed.workspace === "hosts" || parsed.workspace === "settings" || parsed.workspace === "speedtest"
        ? parsed.workspace
        : "speedtest";
    const speedtestSection: SpeedtestSection =
      parsed.speedtestSection === "group" || parsed.speedtestSection === "history" || parsed.speedtestSection === "pair"
        ? parsed.speedtestSection
        : "pair";
    return { workspace, speedtestSection };
  } catch {
    return defaultNav();
  }
}

type SessionValue = Nav & {
  settingsOpen: boolean;
  hosts: sshconfig.HostConfig[];
  groups: groups.Group[];
  /** 全部主机按分组顺序排列：分组顺序 → 组内顺序，最后是未分组 */
  orderedHosts: sshconfig.HostConfig[];
  loading: boolean;
  refresh: () => Promise<void>;
  setWorkspace: (workspace: Workspace) => void;
  openSettings: (open?: boolean) => void;
  setSpeedtestSection: (section: SpeedtestSection) => void;
  speedtestPrefill: SpeedtestPrefill | null;
  /** 跳到测速工作区并预填端点或分组 */
  openSpeedtest: (section: SpeedtestSection, prefill?: Omit<SpeedtestPrefill, "nonce">) => void;
  groupName: (id: string) => string;
  hostsOf: (groupId: string) => sshconfig.HostConfig[];
  /** 主机当前所在分组 id；未分组返回空字符串。 */
  groupIdOf: (hostName: string) => string;
  /** 主机改名后同步本地缓存里的名字引用。 */
  renameHostRefs: (oldName: string, newName: string) => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [nav, setNav] = useState<Nav>(restoreNav);
  const [hosts, setHosts] = useState<sshconfig.HostConfig[]>([]);
  const [groups, setGroups] = useState<groups.Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [speedtestPrefill, setSpeedtestPrefill] = useState<SpeedtestPrefill | null>(null);

  const patch = useCallback((partial: Partial<Nav>) => {
    setNav((prev) => ({ ...prev, ...partial }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(NAV_KEY, JSON.stringify(nav));
    } catch {
      /* ignore */
    }
  }, [nav]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [nextHosts, listedGroups] = await Promise.all([
        api.listHosts(),
        api.listGroups(),
      ]);
      setHosts(nextHosts);
      setGroups([...listedGroups].sort((a, b) => a.order - b.order));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const groupName = useCallback(
    (id: string) => {
      if (id === UNGROUPED_ID) return "未分组";
      return groups.find((group) => group.id === id)?.name || id;
    },
    [groups],
  );

  const hostsOf = useCallback(
    (groupId: string) => {
      if (groupId === UNGROUPED_ID) {
        const assigned = new Set(groups.flatMap((group) => group.hosts || []));
        return hosts.filter((host) => !assigned.has(host.name));
      }
      const names = groups.find((group) => group.id === groupId)?.hosts || [];
      const byName = new Map(hosts.map((host) => [host.name, host]));
      return names
        .map((name) => byName.get(name))
        .filter((host): host is sshconfig.HostConfig => !!host);
    },
    [groups, hosts],
  );

  const groupIdOf = useCallback(
    (hostName: string) => {
      const found = groups.find((group) => (group.hosts || []).includes(hostName));
      return found?.id || "";
    },
    [groups],
  );

  const orderedHosts = useMemo(() => {
    const seen = new Set<string>();
    const list: sshconfig.HostConfig[] = [];
    for (const id of [...groups.map((group) => group.id), UNGROUPED_ID]) {
      for (const host of hostsOf(id)) {
        if (seen.has(host.name)) continue;
        seen.add(host.name);
        list.push(host);
      }
    }
    return list;
  }, [groups, hostsOf]);

  const value = useMemo<SessionValue>(
    () => ({
      ...nav,
      settingsOpen: nav.workspace === "settings",
      hosts,
      groups,
      orderedHosts,
      loading,
      refresh,
      setWorkspace: (workspace) => patch({ workspace }),
      openSettings: (open = true) =>
        patch({ workspace: open ? "settings" : "speedtest" }),
      setSpeedtestSection: (speedtestSection) =>
        patch({ speedtestSection, workspace: "speedtest" }),
      speedtestPrefill,
      openSpeedtest: (speedtestSection, prefill) => {
        if (prefill) setSpeedtestPrefill({ ...prefill, nonce: Date.now() });
        patch({ speedtestSection, workspace: "speedtest" });
      },
      groupName,
      hostsOf,
      groupIdOf,
      renameHostRefs: (oldName, newName) => {
        if (!oldName || !newName || oldName === newName) return;
        setHosts((prev) =>
          prev.map((h) => (h.name === oldName ? { ...h, name: newName } : h)),
        );
        setGroups((prev) =>
          prev.map((g) => ({
            ...g,
            hosts: (g.hosts || []).map((name) => (name === oldName ? newName : name)),
          })),
        );
      },
    }),
    [
      groupIdOf,
      groupName,
      groups,
      hosts,
      hostsOf,
      orderedHosts,
      loading,
      nav,
      patch,
      refresh,
      speedtestPrefill,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession 必须在 SessionProvider 内使用");
  return value;
}
