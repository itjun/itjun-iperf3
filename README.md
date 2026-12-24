# itjun-iperf3

基于 [iperf3](https://iperf.fr/) 的桌面网络测速工具（Wails v3 + Go + React），从 [andrew](../andrew) 拆分而来，只保留与网络测速相关的功能。

## 功能

- **两机测速**：依次选择主机 A 和主机 B，支持本机与 SSH 主机互测，也可选择两台 SSH 主机。远程主机从 `~/.ssh/config`（支持 Include）读取。本机固定作为客户端。自动探测 5201 端口与内网 / 外网路径，再手动开始测速。
- **自动路径**：内网、外网都可用时自动依次测试两组；只有一种可用时只测该组；都不通则不能测速。
- **固定配置**：在每条路径上先测 A → B，再测 B → A（TCP、每方向 1 条流、各 10 秒，合计约 20 秒），不提供参数表单。
- **历史记录**：点击右上角历史图标进入历史页，显示测试时间与距今时长。一次测速保存为一条记录，包含内网 / 外网结果，可查看采样曲线与删除。
- 不提供分组、主机增删改、设置，也不依赖 OnePanel / panel.json。
- 外观固定跟随系统明暗模式。
- **内置 iperf3**：按 `internal/iperfres/SHA256SUMS` 下载并校验 Linux / macOS / Windows 静态二进制，测速时自动上传到远端 `~/.cache/itjun-iperf3`。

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
internal/app         应用核心与 Hosts / SpeedTest / System 服务
internal/speedtest   测速核心：路径识别、两机测速、历史
internal/iperfres    内置 iperf3 资源与校验
internal/sshd        SSH 连接池与命令执行
internal/sshconfig   ~/.ssh/config 解析（支持 Include）与写入
frontend/src/react   React 界面（测速 / 历史记录）
```

## 数据目录

应用数据保存在系统用户配置目录下的 `itjun-iperf3/`（macOS 为 `~/Library/Application Support/itjun-iperf3`），历史测速记录保存在其中的 `speedtest_history.json`。
