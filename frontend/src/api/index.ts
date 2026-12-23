/**
 * Wails v3 绑定封装
 * 所有后端调用统一走 wails3 generate bindings 生成的强类型绑定（frontend/bindings/）
 */
import * as Hosts from "../../bindings/itjun-iperf3/internal/app/hosts";
import * as Groups from "../../bindings/itjun-iperf3/internal/app/groups";
import * as SpeedTest from "../../bindings/itjun-iperf3/internal/app/speedtest";
import * as System from "../../bindings/itjun-iperf3/internal/app/system";

export * as main from "../../bindings/itjun-iperf3/internal/app/models";
export * as speedtest from "../../bindings/itjun-iperf3/internal/speedtest/models";
export * as sshconfig from "../../bindings/itjun-iperf3/internal/sshconfig/models";
export * as groups from "../../bindings/itjun-iperf3/internal/groups/models";

import type { CancellablePromise } from "@wailsio/runtime";
import type * as groups from "../../bindings/itjun-iperf3/internal/groups/models";
import type * as main from "../../bindings/itjun-iperf3/internal/app/models";
import type * as speedtest from "../../bindings/itjun-iperf3/internal/speedtest/models";
import type * as sshconfig from "../../bindings/itjun-iperf3/internal/sshconfig/models";

/** v3 调用可能以 null 解析（如后端返回零值时），统一兜底 */
async function arr<T>(p: CancellablePromise<T[] | null>): Promise<T[]> {
  return (await p) ?? [];
}
async function str(p: CancellablePromise<string | null>): Promise<string> {
  return (await p) ?? "";
}
async function must<T>(p: CancellablePromise<T | null>): Promise<T> {
  const r = await p;
  if (r === null || r === undefined) throw new Error("后端返回空值");
  return r;
}

const apiImpl = {
  // ============ 主机 ============
  listHosts: (): Promise<sshconfig.HostConfig[]> => arr(Hosts.ListHosts()),
  addHost: (input: main.AddHostInput): Promise<string> => str(Hosts.AddHost(input)),
  updateHost: (input: main.UpdateHostInput): Promise<string> =>
    str(Hosts.UpdateHost(input)),
  deleteHost: async (name: string): Promise<void> => {
    await Hosts.DeleteHost(name);
  },
  getHostPassword: (name: string): Promise<string> =>
    str(Hosts.GetHostPassword(name)),

  // ============ 分组 ============
  listGroups: (): Promise<groups.Group[]> => arr(Groups.ListGroups()),
  upsertGroup: async (g: groups.Group): Promise<void> => {
    await Groups.UpsertGroup(g);
  },
  renameGroup: (id: string, newName: string): Promise<string> =>
    str(Groups.RenameGroup(id, newName)),
  previewDeleteGroup: (id: string): Promise<groups.DeleteStats> =>
    must(Groups.PreviewDeleteGroup(id)),
  deleteGroup: async (id: string): Promise<void> => {
    await Groups.DeleteGroup(id);
  },
  assignHost: async (host: string, groupID: string): Promise<void> => {
    await Groups.AssignHost(host, groupID);
  },

  // ============ 网络测速（内置 iperf3） ============
  speedtestDetect: (a: string, b: string, port = 0): Promise<speedtest.PathReport> =>
    must(SpeedTest.DetectPaths(a, b, port)),
  speedtestStart: (req: speedtest.StartRequest): Promise<string> =>
    str(SpeedTest.Start(req)),
  speedtestStartGroup: (req: speedtest.GroupRequest): Promise<string> =>
    str(SpeedTest.StartGroup(req)),
  speedtestStop: async (id: string): Promise<void> => {
    await SpeedTest.Stop(id);
  },
  speedtestActiveId: (): Promise<string> => str(SpeedTest.ActiveID()),
  speedtestHistory: (): Promise<speedtest.HistoryItem[]> =>
    arr(SpeedTest.ListHistory()),
  speedtestRecord: (id: string): Promise<speedtest.Record> =>
    must(SpeedTest.GetHistory(id)),
  speedtestDeleteRecord: async (id: string): Promise<void> => {
    await SpeedTest.DeleteHistory(id);
  },

  // ============ 窗口外观 ============
  focusMainWindow: async (): Promise<void> => {
    await System.FocusMainWindow();
  },
  setThemeAppearance: async (mode: string): Promise<void> => {
    await System.SetThemeAppearance(mode);
  },
  getWindowThemeState: (): Promise<main.WindowThemeState> =>
    must(System.GetWindowThemeState()),
  windowThemeReady: (revision: number): Promise<boolean> =>
    System.WindowThemeReady(revision),
};

export const api = apiImpl;
export type Api = typeof apiImpl;
