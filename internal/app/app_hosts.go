package app

import (
	"itjun-iperf3/internal/sshconfig"
)

// Hosts 只读主机服务：主机列表完全来自 ~/.ssh/config，不提供增删改。
type Hosts App

// listNonGitHosts 解析 ~/.ssh/config，过滤 Git 托管服务（github.com / gitee.com 等）
func listNonGitHosts() ([]sshconfig.HostConfig, error) {
	all, err := sshconfig.Parse()
	if err != nil {
		return nil, err
	}
	out := make([]sshconfig.HostConfig, 0, len(all))
	for _, h := range all {
		if sshconfig.IsGitHost(h) {
			continue
		}
		out = append(out, h)
	}
	return out, nil
}

// ListHosts 直接读取 ~/.ssh/config 返回所有可直接测速的主机条目。
func (s *Hosts) ListHosts() ([]sshconfig.HostConfig, error) {
	return listNonGitHosts()
}

// ListHostsAll 直接读取 ~/.ssh/config 返回所有 Host 条目（包括 Git 服务）。
func (s *Hosts) ListHostsAll() ([]sshconfig.HostConfig, error) {
	return sshconfig.Parse()
}
