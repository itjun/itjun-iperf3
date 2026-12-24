package sshconfig

import (
	"os"
	"testing"
)

func TestIsGitHost(t *testing.T) {
	cases := []struct {
		name string
		h    HostConfig
		want bool
	}{
		{"github by user", HostConfig{Name: "github.com", User: "git", HostName: "ssh.github.com"}, true},
		{"gitee by hostname", HostConfig{Name: "gitee", User: "root", HostName: "gitee.com"}, true},
		{"normal server", HostConfig{Name: "cdcp-beta", User: "root", HostName: "198.51.100.10"}, false},
		{"empty", HostConfig{Name: "x"}, false},
		{"gitlab subdomain", HostConfig{Name: "gl", HostName: "git.mygitlab.com"}, false},
		{"aliyun codeup", HostConfig{Name: "ali", User: "git", HostName: "codeup.aliyun.com"}, true},
	}
	for _, c := range cases {
		got := IsGitHost(c.h)
		if got != c.want {
			t.Errorf("%s: want %v got %v (host=%+v)", c.name, c.want, got, c.h)
		}
	}
}

func TestParseFileInclude(t *testing.T) {
	dir := t.TempDir()
	confDir := dir + "/config.d"
	if err := os.MkdirAll(confDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(confDir+"/a.conf", []byte("Host included\n  HostName 10.0.0.9\n  User root\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	main := dir + "/config"
	content := "Host direct\n  HostName 10.0.0.1\nInclude " + confDir + "/*.conf\nHost github.com\n  User git\n  HostName github.com\n"
	if err := os.WriteFile(main, []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
	hosts, err := ParseFile(main)
	if err != nil {
		t.Fatal(err)
	}
	if len(hosts) != 3 || hosts[0].Name != "direct" || hosts[1].Name != "included" || hosts[1].HostName != "10.0.0.9" || hosts[2].Name != "github.com" {
		t.Fatalf("unexpected hosts: %+v", hosts)
	}
}
