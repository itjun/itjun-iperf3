# itjun-iperf3

基于 [iperf3](https://iperf.fr/) 的桌面网络测速工具（Wails v3 + Go + React），从 [andrew](../andrew) 拆分而来，只保留与网络测速相关的功能。

## 功能

- **两机测速**：在「本机」与 SSH 主机、或两台 SSH 主机之间识别局域网 / 广域网路径，支持 TCP / UDP、正向 / 反向 / 双向，实时曲线与结果评价。
- **分组测速**：对同一分组内的主机做星型（指定中心机）或全互测矩阵，逐对展示结果。
- **历史记录**：保存两机与分组测速结果，可回看采样曲线、再次测试。
- **主机与分组**：管理 `~/.ssh/config` 主机与分组（关联 Panel JSON，自动生成 OpenSSH 配置）。
- **内置 iperf3**：按 `internal/iperfres/SHA256SUMS` 下载并校验 Linux / macOS / Windows 静态二进制，测速时自动上传到远端 `~/.cache/itjun-iperf3`。
- **外观设置**：主题、明暗模式、界面字号。

## 开发

依赖：Go 1.27+、bun、Wails v3 CLI、Task。

```bash
task iperf:fetch        # 下载并校验内置 iperf3（已就绪会跳过）
task dev                # 开发模式（Vite + Wails）
task build              # 构建当前平台
task package            # 打包当前平台
```

前端单独检查：

```bash
cd frontend
bun install
bun run type-check
bun run build
```

## 目录结构

```
main.go              应用入口（Wails v3）
assets.go            前端与图标嵌入
internal/app         应用核心与 Hosts / Groups / SpeedTest / System 服务
internal/speedtest   测速核心：路径识别、两机测速、分组测速、历史
internal/iperfres    内置 iperf3 资源与校验
internal/sshd        SSH 连接池与命令执行
internal/sshconfig   ~/.ssh/config 解析与写入
internal/panelstore  主机 / 分组 JSON 模型
internal/panelsync   Panel JSON 与 OpenSSH 配置同步
frontend/src/react   React 界面（测速 / 主机与分组 / 设置）
```

## 数据目录

应用数据保存在系统用户配置目录下的 `itjun-iperf3/`（macOS 为 `~/Library/Application Support/itjun-iperf3`），历史测速记录在其中的 `speedtest/` 下。
