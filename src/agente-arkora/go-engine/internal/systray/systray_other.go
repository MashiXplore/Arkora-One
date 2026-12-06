//go:build !windows

package systray

import (
	"os/exec"
)

type Actions struct {
	Tooltip     string
	BalloonText string
	OnOpenPanel func()
	OnOpenSetup func()
	OnScanNow   func()
	OnUninstall func()
	OnExit      func()
}

func HideConsoleIfAny() {}

func SetUIOpenChecker(_ func() bool) {}

func RemoveTrayIcon() {}

func ShowMessageBox(_, _ string) {}

func OpenAppWindow(url string) {
	_ = exec.Command("xdg-open", url).Start()
}

func OpenSetupWindow(url string) {
	_ = exec.Command("xdg-open", url).Start()
}

func SetAutoStartRegistry(_, _ string) error { return nil }

func RemoveAutoStartRegistry(_ string) {}

func RegisterWindowsUninstaller(_ string, _ map[string]string, _ map[string]uint32) error {
	return nil
}

func UnregisterWindowsUninstaller(_ string) {}

func TerminateOtherInstances(_ string, _ int) {}

func ScheduleSilentUninstallCleanup(_ string, _ int, _ string) {}

func Run(_ Actions) {
	select {}
}
