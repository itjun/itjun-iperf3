package app

import (
	"fmt"
	goruntime "runtime"
	"sync"
	"time"

	"itjun-iperf3/internal/appdata"
	"itjun-iperf3/internal/groups"
	"itjun-iperf3/internal/macui"
	"itjun-iperf3/internal/panelstore"
	"itjun-iperf3/internal/speedtest"
	"itjun-iperf3/internal/sshd"
	"itjun-iperf3/internal/windowmaterial"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
)

// macTrafficLightBand 红绿灯垂直居中带高度，对齐前端整窗通栏 .shell-app-toolbar（40px）。
const macTrafficLightBand = 40

// macInvisibleTitleBarHeight 置 0：原生顶栏拖拽带会吞导航按钮的首次点击。
const macInvisibleTitleBarHeight = 0

// App 是应用核心对象：持有全部共享依赖。
// 对外暴露的前端方法按域拆分为多个 v3 Service（Hosts / Groups / SpeedTest / System）。
type App struct {
	resources   Resources
	sshMgr      *sshd.Manager
	groups      *groups.Store
	panelStore  *panelstore.Store
	speedTest   *speedtest.Service
	panelConfigMu sync.Mutex

	app        *application.App
	mainWindow *application.WebviewWindow

	themeAppearance        macui.AppearanceMode // light / dark / auto，由前端设置同步
	themeMu                sync.Mutex
	windowTheme            *windowThemeManager
	themeStartupReady      bool
	themeStartupTimer      *time.Timer
	themeObserverMu        sync.Mutex
	stopThemeObserver      func()
	themeStopped           bool
	appearanceWatchMu      sync.Mutex
	stopAppearanceWatch    func()
	stopAppearanceFocus    func()
	appearanceWatchStopped bool
	appearanceLastDark     *bool

	showMu       sync.Mutex
	sized        bool
	shown        bool
	ready        bool
	resizeSave   *time.Timer
	mainBounds   windowBounds
	mainBoundsOK bool
}

func mainWindowBackgroundColour() application.RGBA {
	return application.NewRGB(238, 238, 238)
}

// NewApp 构造并配置 Wails v3 应用：窗口 / 服务 / 生命周期。
func NewApp(resources Resources) *application.App {
	sshMgr := sshd.NewManager()
	core := &App{
		resources: resources,
		sshMgr:    sshMgr,
	}
	app := application.New(application.Options{
		Name:        "itjun-iperf3",
		Description: "基于 iperf3 的网络测速",
		Services: []application.Service{
			application.NewService((*Hosts)(core)),
			application.NewService((*Groups)(core)),
			application.NewService((*SpeedTest)(core)),
			application.NewService((*System)(core)),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(resources.Frontend),
		},
		SingleInstance: &application.SingleInstanceOptions{
			UniqueID: "itjun-iperf3",
			OnSecondInstanceLaunch: func(application.SecondInstanceData) {
				core.focusFromSecondInstance()
			},
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
		Windows: application.WindowsOptions{
			DisableQuitOnLastWindowClosed: false,
		},
		Linux: application.LinuxOptions{
			DisableQuitOnLastWindowClosed: false,
			ApplicationID:                 "com.itjun.iperf3",
			ProgramName:                   "com.itjun.iperf3",
		},
		ShouldQuit: core.shouldQuit,
		OnShutdown: core.shutdown,
		Icon:       appIcon(resources.AppIcon),
	})
	core.app = app
	core.windowTheme = newWindowThemeManager(windowmaterial.Candidates(), windowmaterial.Capability, func(material string) error {
		return windowmaterial.Apply(core.mainWindow, material)
	})
	core.speedTest = core.newSpeedTest()

	if bounds, ok := loadMainWindowBounds(); ok {
		core.mainBounds = bounds
		core.mainBoundsOK = bounds.PositionSet
	}
	winOpts := application.WebviewWindowOptions{
		Name:                       "main",
		Title:                      "itjun-iperf3",
		Width:                      1200,
		Height:                     780,
		MinWidth:                   windowMinW,
		MinHeight:                  windowMinH,
		BackgroundColour:           mainWindowBackgroundColour(),
		Hidden:                     true,
		InitialPosition:            application.WindowCentered,
		DefaultContextMenuDisabled: true,
		Mac: application.MacWindow{
			TitleBar:                application.MacTitleBarHidden,
			InvisibleTitleBarHeight: macInvisibleTitleBarHeight,
			Backdrop:                application.MacBackdropNormal,
		},
		URL: fmt.Sprintf("/?launch=%d", time.Now().UnixNano()),
	}
	if goruntime.GOOS != "darwin" {
		winOpts.Frameless = true
		winOpts.Windows.DisableMenu = true
		winOpts.Windows.NonClientRegionSupport = true
	}
	windowmaterial.ConfigureWindow(&winOpts)
	win := app.Window.NewWithOptions(winOpts)
	core.mainWindow = win
	if goruntime.GOOS == "darwin" {
		app.Event.RegisterApplicationEventHook(events.Mac.ApplicationShouldHandleReopen, func(e *application.ApplicationEvent) {
			core.showMu.Lock()
			ready := core.ready
			core.showMu.Unlock()
			if ready && !e.Context().HasVisibleWindows() {
				e.Cancel()
				(*System)(core).FocusMainWindow()
			}
		})
	}

	// 启动默认浅色；前端加载设置后会再调 SetThemeAppearance
	core.themeAppearance = macui.AppearanceLight
	macui.SetWindowAppearance(win, core.themeAppearance)

	// 屏幕尺寸计算与主题初始化独立，前端确认后才显示窗口。
	app.Event.OnApplicationEvent(events.Common.ApplicationStarted, func(*application.ApplicationEvent) {
		core.markReady()
		core.startWindowTheme()
		macui.InstallDisplayRecovery(win)
		core.fitStartupWindow()
		core.maybeShowMainWindow()
	})
	win.OnWindowEvent(events.Common.WindowDidResize, func(*application.WindowEvent) {
		if goruntime.GOOS != "linux" {
			core.enforceMinSize()
		}
		core.scheduleSaveGeom()
		macui.ApplyCenteredTrafficLights(win)
	})
	win.OnWindowEvent(events.Common.WindowDidMove, func(*application.WindowEvent) {
		core.scheduleSaveGeom()
	})
	go func() {
		delay := 50 * time.Millisecond
		for i := 0; i < 20; i++ {
			time.Sleep(delay)
			core.fitStartupWindow()
			core.forceShowMainWindow()
			core.showMu.Lock()
			done := core.sized && core.shown
			core.showMu.Unlock()
			if done && win.IsVisible() {
				return
			}
			if delay < 200*time.Millisecond {
				delay *= 2
			}
		}
	}()

	if store, err := groups.NewStore(appdata.DirName); err != nil {
		app.Logger.Error("初始化分组存储失败", "error", err)
	} else {
		core.groups = store
	}
	if store, err := panelstore.NewStore(appdata.DirName); err != nil {
		app.Logger.Error("初始化 Panel 主机存储失败", "error", err)
	} else {
		core.panelStore = store
		if err := core.bootstrapPanelState(); err != nil {
			app.Logger.Error("初始化 Panel 主机模型失败", "error", err)
		}
	}

	core.installMinimalMenu(app)

	go func() {
		sshd.TriggerLocalNetworkPrivacy()
	}()

	return app
}

func (a *App) shutdown() {
	a.showMu.Lock()
	if a.themeStartupTimer != nil {
		a.themeStartupTimer.Stop()
	}
	a.showMu.Unlock()
	a.themeObserverMu.Lock()
	a.themeStopped = true
	stop := a.stopThemeObserver
	a.stopThemeObserver = nil
	a.themeObserverMu.Unlock()
	if stop != nil {
		stop()
	}
	a.stopNativeAppearanceWatch()
	if a.mainWindow != nil {
		a.saveMainWindowGeom()
	}
	if a.speedTest != nil {
		a.speedTest.Stop("")
	}
	a.sshMgr.CloseAll()
}

func (a *App) scheduleSaveGeom() {
	a.showMu.Lock()
	if !a.shown {
		a.showMu.Unlock()
		return
	}
	if a.resizeSave != nil {
		a.resizeSave.Stop()
	}
	win := a.mainWindow
	a.resizeSave = time.AfterFunc(200*time.Millisecond, func() {
		if win == nil {
			return
		}
		w, h := win.Size()
		x, y := win.Position()
		saveMainWindowBounds(windowBounds{Width: w, Height: h, X: x, Y: y, PositionSet: true})
	})
	a.showMu.Unlock()
}

func (a *App) saveMainWindowGeom() {
	if a.mainWindow == nil {
		return
	}
	w, h := a.mainWindow.Size()
	x, y := a.mainWindow.Position()
	saveMainWindowBounds(windowBounds{Width: w, Height: h, X: x, Y: y, PositionSet: true})
}

// maybeShowMainWindow 等尺寸、运行态和主题初始化完成后显示。
func (a *App) maybeShowMainWindow() {
	a.showMu.Lock()
	if a.shown || a.mainWindow == nil || !a.sized || !a.ready || !a.themeStartupReady {
		a.showMu.Unlock()
		return
	}
	win := a.mainWindow
	a.shown = true
	a.showMu.Unlock()
	win.Show()
	win.Focus()
	a.syncTrafficLights()
}

func (a *App) forceShowMainWindow() bool {
	a.showMu.Lock()
	if a.mainWindow == nil || !a.ready || !a.themeStartupReady {
		a.showMu.Unlock()
		return false
	}
	win := a.mainWindow
	already := a.shown
	a.shown = true
	a.showMu.Unlock()
	if already && win.IsVisible() {
		return true
	}
	win.Show()
	win.Focus()
	a.syncTrafficLights()
	return win.IsVisible()
}

// focusFromSecondInstance 第二个实例启动时把主窗带到前台。
func (a *App) focusFromSecondInstance() {
	a.showMu.Lock()
	ready := a.ready
	a.showMu.Unlock()
	if !ready {
		return
	}
	(*System)(a).FocusMainWindow()
}

func (a *App) syncTrafficLights() {
	if a.mainWindow == nil {
		return
	}
	macui.InstallCenteredTrafficLights(a.mainWindow, macTrafficLightBand)
}

func (a *App) markReady() {
	a.showMu.Lock()
	a.ready = true
	a.showMu.Unlock()
}

func (a *App) enforceMinSize() {
	a.showMu.Lock()
	shown := a.shown
	a.showMu.Unlock()
	if a.mainWindow == nil || !shown {
		return
	}
	w, h := a.mainWindow.Size()
	nw, nh := w, h
	if nw < windowMinW {
		nw = windowMinW
	}
	if nh < windowMinH {
		nh = windowMinH
	}
	if nw != w || nh != h {
		a.mainWindow.SetMinSize(windowMinW, windowMinH)
		a.mainWindow.SetSize(nw, nh)
	}
}

func (a *App) fitStartupWindow() {
	a.showMu.Lock()
	if a.sized || a.mainWindow == nil || a.app == nil || !a.ready {
		a.showMu.Unlock()
		return
	}
	screen := screenForSavedBounds(a.app.Screen.GetAll(), a.app.Screen.GetPrimary(), a.mainBounds, a.mainBoundsOK)
	if !validScreen(screen) {
		a.showMu.Unlock()
		return
	}
	a.sized = true
	a.showMu.Unlock()
	a.fitWindowToScreen(screen)
}

// installMinimalMenu 避免 Wails 默认菜单（View→Reload 会抢走 ⌘R）。
// 必须带 Edit：macOS 无 Edit 菜单时 WebView 收不到 ⌘C/⌘V/⌘A。
func (a *App) installMinimalMenu(app *application.App) {
	if goruntime.GOOS == "linux" {
		return
	}
	m := app.Menu.New()
	if goruntime.GOOS == "darwin" {
		m.AddRole(application.AppMenu)
	}
	m.AddRole(application.EditMenu)
	app.Menu.SetApplicationMenu(m)
}

func (a *App) shouldQuit() bool { return true }
