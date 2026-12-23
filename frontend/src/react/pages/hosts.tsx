import { useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, type groups, type sshconfig } from "@/api";
import { FlashNotices, Page } from "@/react/components/page";
import { Badge } from "@/react/components/ui/badge";
import { Button } from "@/react/components/ui/button";
import { Input } from "@/react/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/react/components/ui/table";
import { confirmDialog } from "@/react/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/react/components/ui/dialog";
import { useFlashMessage } from "@/react/lib/use-flash-message";
import { useSession } from "@/react/state/session";
import { formatErr } from "@/utils/format";
import { HostCreateForm, HostEditForm } from "./host-form";

type Modal =
  | { kind: "create-host" }
  | { kind: "create-group" }
  | { kind: "edit-host"; host: sshconfig.HostConfig }
  | { kind: "rename-group"; group: groups.Group }
  | null;

export function HostsPage() {
  const session = useSession();
  const flash = useFlashMessage();
  const [modal, setModal] = useState<Modal>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const hosts = session.orderedHosts;

  async function reload(okMessage?: string) {
    try {
      await session.refresh();
      if (okMessage) flash.showToast(okMessage);
    } catch (err) {
      flash.showError(formatErr(err));
    }
  }

  async function deleteHost(host: sshconfig.HostConfig) {
    const ok = await confirmDialog({
      theme: "danger",
      title: `删除主机 ${host.name}？`,
      body: `将移除 ${host.hostName || host.name} 的 SSH 配置，并从所属分组中移出。`,
      confirmText: "删除",
    });
    if (!ok) return;
    try {
      await api.deleteHost(host.name);
      await reload(`已删除主机 ${host.name}`);
    } catch (err) {
      flash.showError(formatErr(err));
    }
  }

  async function deleteGroup(group: groups.Group) {
    let detail = "";
    try {
      const stats = await api.previewDeleteGroup(group.id);
      detail = `将删除 ${stats.groupCount} 个分组，${stats.hostCount} 台主机将回到未分组。`;
    } catch (err) {
      flash.showError(formatErr(err));
      return;
    }
    const ok = await confirmDialog({
      theme: "danger",
      title: `删除分组 ${group.name}？`,
      body: detail,
      confirmText: "删除",
    });
    if (!ok) return;
    try {
      await api.deleteGroup(group.id);
      await reload(`已删除分组 ${group.name}`);
    } catch (err) {
      flash.showError(formatErr(err));
    }
  }

  async function submitRenameGroup() {
    if (!modal || modal.kind !== "rename-group") return;
    const next = renameDraft.trim();
    if (!next) {
      flash.showError("分组名不能为空");
      return;
    }
    setBusy(true);
    try {
      await api.renameGroup(modal.group.id, next);
      setModal(null);
      await reload("分组已重命名");
    } catch (err) {
      flash.showError(formatErr(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      title="主机与分组"
      actions={
        <>
          <Button variant="ghost" size="sm" disabled={session.loading} onClick={() => void reload()}>
            <RefreshCw className="size-4" />
            刷新
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setModal({ kind: "create-group" })}>
            <Plus className="size-4" />
            新建分组
          </Button>
          <Button variant="primary" size="sm" onClick={() => setModal({ kind: "create-host" })}>
            <Plus className="size-4" />
            添加主机
          </Button>
        </>
      }
    >
      <FlashNotices flash={flash} />
      <div className="flex flex-col gap-section">
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-ink">分组</h3>
          {session.groups.length === 0 ? (
            <p className="text-sm text-muted">还没有分组。分组可用于分组测速，也可在添加主机时选择所属分组。</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {session.groups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center gap-2 rounded-panel border border-line bg-surface px-3 py-2"
                >
                  <span className="text-sm text-ink">{group.name}</span>
                  <Badge variant="neutral">{session.hostsOf(group.id).length}</Badge>
                  <Button
                    variant="icon"
                    size="icon-sm"
                    aria-label={`重命名分组 ${group.name}`}
                    data-tip="重命名"
                    onClick={() => {
                      setRenameDraft(group.name);
                      setModal({ kind: "rename-group", group });
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="icon"
                    size="icon-sm"
                    aria-label={`删除分组 ${group.name}`}
                    data-tip="删除分组"
                    onClick={() => void deleteGroup(group)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-ink">主机</h3>
          {hosts.length === 0 ? (
            <p className="text-sm text-muted">还没有主机。点击右上角「添加主机」，填写 SSH 地址与登录凭据即可。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>别名</TableHead>
                  <TableHead>地址</TableHead>
                  <TableHead>用户</TableHead>
                  <TableHead>端口</TableHead>
                  <TableHead>分组</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hosts.map((host) => {
                  const gid = session.groupIdOf(host.name);
                  return (
                    <TableRow key={host.name}>
                      <TableCell className="font-medium text-ink">{host.name}</TableCell>
                      <TableCell className="font-mono text-xs">{host.hostName || host.name}</TableCell>
                      <TableCell>{host.user || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{host.port || "22"}</TableCell>
                      <TableCell>
                        {gid ? <Badge variant="neutral">{session.groupName(gid)}</Badge> : <span className="text-muted">未分组</span>}
                      </TableCell>
                      <TableCell className="max-w-56 truncate text-muted">{host.note || "—"}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setModal({ kind: "edit-host", host })}
                          >
                            编辑
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-danger"
                            onClick={() => void deleteHost(host)}
                          >
                            删除
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </section>
      </div>

      <Dialog open={modal !== null} onOpenChange={(open) => { if (!open) setModal(null); }}>
        {modal ? (
          <DialogContent className="w-[min(440px,calc(100vw-32px))] p-0">
            <DialogHeader>
              <DialogTitle className="sr-only">
                {modal.kind === "create-host"
                  ? "添加主机"
                  : modal.kind === "create-group"
                    ? "新建分组"
                    : modal.kind === "edit-host"
                      ? "编辑主机"
                      : "重命名分组"}
              </DialogTitle>
            </DialogHeader>
            {modal.kind === "create-host" || modal.kind === "create-group" ? (
              <HostCreateForm
                kind={modal.kind === "create-host" ? "host" : "group"}
                onClose={() => setModal(null)}
                onDone={() => {
                  setModal(null);
                  void reload();
                }}
              />
            ) : null}
            {modal.kind === "edit-host" ? (
              <HostEditForm
                host={modal.host}
                onClose={() => setModal(null)}
                onDone={async () => {
                  setModal(null);
                  await reload();
                }}
              />
            ) : null}
            {modal.kind === "rename-group" ? (
              <div className="flex flex-col p-5">
                <div className="mb-4 text-lg font-semibold text-ink">重命名分组</div>
                <Input
                  className="h-9 w-full rounded-control px-3 text-sm text-ink"
                  value={renameDraft}
                  disabled={busy}
                  onChange={(event) => setRenameDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void submitRenameGroup();
                  }}
                  autoFocus
                />
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setModal(null)}>
                    取消
                  </Button>
                  <Button variant="primary" size="sm" disabled={busy} onClick={() => void submitRenameGroup()}>
                    保存
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogContent>
        ) : null}
      </Dialog>
    </Page>
  );
}
