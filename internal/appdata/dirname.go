// Package appdata 定义应用在 UserConfigDir 下的数据目录名。
package appdata

import (
	"os"
	"path/filepath"
)

// DirName 是 ~/Library/Application Support（及各平台等价路径）下的应用数据目录。
const DirName = "itjun-iperf3"

// Path 返回 UserConfigDir 下本应用数据目录的绝对路径。
func Path() (string, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(base, DirName), nil
}
