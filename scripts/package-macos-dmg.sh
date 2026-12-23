#!/bin/bash
# 本地与 CI 共用：保留应用签名打包为 DMG，并复核最终映像。
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "用法：bash scripts/package-macos-dmg.sh <itjun-iperf3.app> <输出.dmg>" >&2
  exit 1
fi

app_path="$1"
dmg_path="$2"

if [[ "$(uname -s)" != Darwin ]]; then
  echo "DMG 打包与签名验证必须在 macOS 上运行" >&2
  exit 1
fi
if [[ ! -d "$app_path" || "$dmg_path" != *.dmg ]]; then
  echo "请检查应用目录与 .dmg 输出路径" >&2
  exit 1
fi

app_name="$(basename "$app_path")"
plist_path="$app_path/Contents/Info.plist"
executable="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$plist_path")"
if [[ "$executable" == */* || ! -x "$app_path/Contents/MacOS/$executable" ]]; then
  echo "应用主程序不存在或缺少执行权限" >&2
  exit 1
fi
/usr/bin/codesign --verify --deep --strict "$app_path"

work_dir="$(mktemp -d "${TMPDIR:-/tmp}/iperf3-package.XXXXXX")"
stage_dir="$work_dir/stage"
mount_dir="$work_dir/mount"
is_mounted=false
cleanup() {
  if [[ "$is_mounted" == true ]]; then
    if ! /usr/bin/hdiutil detach "$mount_dir" -quiet; then
      echo "无法卸载验证卷，保留临时目录：$work_dir" >&2
      return 1
    fi
  fi
  rm -rf "$work_dir"
}
trap cleanup EXIT

mkdir -p "$stage_dir" "$mount_dir" "$(dirname "$dmg_path")"
/usr/bin/ditto "$app_path" "$stage_dir/$app_name"
ln -s /Applications "$stage_dir/Applications"
/usr/bin/codesign --verify --deep --strict "$stage_dir/$app_name"

/usr/bin/hdiutil create -volname "itjun-iperf3" -srcfolder "$stage_dir" -ov -format UDZO "$work_dir/package.dmg"
/usr/bin/hdiutil verify "$work_dir/package.dmg"
/usr/bin/hdiutil attach -readonly -nobrowse -noautoopen -mountpoint "$mount_dir" "$work_dir/package.dmg"
is_mounted=true

/usr/bin/codesign --verify --deep --strict "$mount_dir/$app_name"
test -x "$mount_dir/$app_name/Contents/MacOS/$executable"
test "$(readlink "$mount_dir/Applications")" = /Applications
cmp "$plist_path" "$mount_dir/$app_name/Contents/Info.plist"
cmp "$app_path/Contents/MacOS/$executable" "$mount_dir/$app_name/Contents/MacOS/$executable"
/usr/bin/lipo -archs "$mount_dir/$app_name/Contents/MacOS/$executable"

/usr/bin/hdiutil detach "$mount_dir" -quiet
is_mounted=false
mv -f "$work_dir/package.dmg" "$dmg_path"
echo "DMG 验证通过：$dmg_path"
