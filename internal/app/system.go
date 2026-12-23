package app

import (
	"itjun-iperf3/internal/macui"
	"itjun-iperf3/internal/windowmaterial"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// System 系统服务：窗口外观与聚焦控制。
type System App

// SetThemeAppearance 同步窗口原生外观：light / dark / auto（跟随系统）。
func (s *System) SetThemeAppearance(mode string) {
	next := macui.AppearanceLight
	switch mode {
	case string(macui.AppearanceDark):
		next = macui.AppearanceDark
	case string(macui.AppearanceAuto):
		next = macui.AppearanceAuto
	}
	s.themeMu.Lock()
	s.themeAppearance = next
	s.themeMu.Unlock()
	(*App)(s).startNativeAppearanceWatch()
	s.applyAppearanceOnWindow(s.mainWindow)
	s.applyNativeAppearance(next)
}

func (s *System) applyAppearanceOnWindow(win *application.WebviewWindow) {
	if win == nil {
		return
	}
	mode := s.themeAppearance
	if mode == "" {
		mode = macui.AppearanceLight
	}
	macui.SetWindowAppearance(win, mode)
	windowmaterial.SetAppearance(win, string(mode))
}

// FocusMainWindow 显示并聚焦主窗口。
func (s *System) FocusMainWindow() {
	w := s.mainWindow
	if w == nil {
		return
	}
	if !w.IsVisible() {
		(*App)(s).fitReturningWindow()
	}
	macui.SetDockIconVisible(true)
	w.Show()
	w.Focus()
}
