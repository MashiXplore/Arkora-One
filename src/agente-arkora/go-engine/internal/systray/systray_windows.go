//go:build windows

// src/agente-arkora/go-engine/internal/systray/systray_windows.go
// Implementación nativa Win32 (syscall puro, cero CGO, < 0.05 MB RAM) para:
// 1. Icono real en la Barra de Tareas de Windows (System Tray / Notification Area)
// 2. Menú contextual con Abrir Panel, Sincronizar Ahora, Desinstalar y Salir
// 3. Apertura de ventana estilo aplicación de escritorio (--app) sin consola negra CMD.

package systray

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32   = syscall.NewLazyDLL("user32.dll")
	shell32  = syscall.NewLazyDLL("shell32.dll")
	kernel32 = syscall.NewLazyDLL("kernel32.dll")
	advapi32 = syscall.NewLazyDLL("advapi32.dll")

	procRegisterClassExW         = user32.NewProc("RegisterClassExW")
	procCreateWindowExW          = user32.NewProc("CreateWindowExW")
	procDefWindowProcW           = user32.NewProc("DefWindowProcW")
	procGetMessageW              = user32.NewProc("GetMessageW")
	procTranslateMessage         = user32.NewProc("TranslateMessage")
	procDispatchMessageW         = user32.NewProc("DispatchMessageW")
	procPostQuitMessage          = user32.NewProc("PostQuitMessage")
	procLoadIconW                = user32.NewProc("LoadIconW")
	procCreatePopupMenu          = user32.NewProc("CreatePopupMenu")
	procAppendMenuW              = user32.NewProc("AppendMenuW")
	procTrackPopupMenu           = user32.NewProc("TrackPopupMenu")
	procDestroyMenu              = user32.NewProc("DestroyMenu")
	procGetCursorPos             = user32.NewProc("GetCursorPos")
	procSetForegroundWindow      = user32.NewProc("SetForegroundWindow")
	procGetForegroundWindow      = user32.NewProc("GetForegroundWindow")
	procBringWindowToTop         = user32.NewProc("BringWindowToTop")
	procShowWindow               = user32.NewProc("ShowWindow")
	procIsWindowVisible          = user32.NewProc("IsWindowVisible")
	procIsIconic                 = user32.NewProc("IsIconic")
	procEnumWindows              = user32.NewProc("EnumWindows")
	procGetWindowTextW           = user32.NewProc("GetWindowTextW")
	procGetWindowThreadProcessId = user32.NewProc("GetWindowThreadProcessId")
	procAttachThreadInput        = user32.NewProc("AttachThreadInput")
	procMessageBoxW              = user32.NewProc("MessageBoxW")

	procShellNotifyIconW = shell32.NewProc("Shell_NotifyIconW")
	procShellExecuteW    = shell32.NewProc("ShellExecuteW")

	procGetModuleHandleW         = kernel32.NewProc("GetModuleHandleW")
	procGetConsoleWindow         = kernel32.NewProc("GetConsoleWindow")
	procGetCurrentThreadId       = kernel32.NewProc("GetCurrentThreadId")
	procCreateToolhelp32Snapshot = kernel32.NewProc("CreateToolhelp32Snapshot")
	procProcess32FirstW          = kernel32.NewProc("Process32FirstW")
	procProcess32NextW           = kernel32.NewProc("Process32NextW")
	procOpenProcess              = kernel32.NewProc("OpenProcess")
	procTerminateProcess         = kernel32.NewProc("TerminateProcess")
	procCloseHandle              = kernel32.NewProc("CloseHandle")

	procRegCreateKeyExW = advapi32.NewProc("RegCreateKeyExW")
	procRegOpenKeyExW   = advapi32.NewProc("RegOpenKeyExW")
	procRegSetValueExW  = advapi32.NewProc("RegSetValueExW")
	procRegDeleteValueW = advapi32.NewProc("RegDeleteValueW")
	procRegDeleteTreeW  = advapi32.NewProc("RegDeleteTreeW")
	procRegDeleteKeyW   = advapi32.NewProc("RegDeleteKeyW")
	procRegCloseKey     = advapi32.NewProc("RegCloseKey")
)

const (
	wmDestroy      = 0x0002
	wmCommand      = 0x0111
	wmUser         = 0x0400
	wmTrayCallback = wmUser + 1
	wmLButtonUp    = 0x0202
	wmRButtonUp    = 0x0205

	nimAdd    = 0x00000000
	nimDelete = 0x00000002

	nifMessage = 0x00000001
	nifIcon    = 0x00000002
	nifTip     = 0x00000004
	nifInfo    = 0x00000010

	idiApplication = 32512
	idiShield      = 32518

	mfString    = 0x00000000
	mfSeparator = 0x00000800

	tpmBottomAlign = 0x0020
	tpmLeftAlign   = 0x0000
	tpmRightButton = 0x0002

	swHide       = 0
	swShowNormal = 1
	swRestore    = 9

	createNoWindow  = 0x08000000
	detachedProcess = 0x00000008

	hkeyCurrentUser = uintptr(0x80000001)
	keyAllAccess    = 0xF003F
	keyWrite        = 0x20006
	regSz           = 1
	regDword        = 4

	th32csSnapProcess = 0x00000002
	processTerminate  = 0x0001

	menuOpenPanel = 1001
	menuScanNow   = 1002
	menuUninstall = 1003
	menuExit      = 1004
)

type wndClassExW struct {
	Size       uint32
	Style      uint32
	WndProc    uintptr
	ClsExtra   int32
	WndExtra   int32
	Instance   syscall.Handle
	Icon       syscall.Handle
	Cursor     syscall.Handle
	Background syscall.Handle
	MenuName   *uint16
	ClassName  *uint16
	IconSm     syscall.Handle
}

type notifyIconDataW struct {
	Size            uint32
	Wnd             syscall.Handle
	ID              uint32
	Flags           uint32
	CallbackMessage uint32
	Icon            syscall.Handle
	Tip             [128]uint16
	State           uint32
	StateMask       uint32
	Info            [256]uint16
	TimeoutOrVer    uint32
	InfoTitle       [64]uint16
	InfoFlags       uint32
	GuidItem        [16]byte
	BalloonIcon     syscall.Handle
}

type point struct {
	X, Y int32
}

type msg struct {
	Hwnd    syscall.Handle
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      point
}

type processEntry32W struct {
	Size            uint32
	Usage           uint32
	ProcessID       uint32
	DefaultHeapID   uintptr
	ModuleID        uint32
	Threads         uint32
	ParentProcessID uint32
	PriClassBase    int32
	Flags           uint32
	ExeFile         [260]uint16
}

var (
	globalActions   Actions
	nid             notifyIconDataW
	windowMu        sync.Mutex
	lastLaunchAt    time.Time
	uiOpenChecker   func() bool
	enumTargetURL   string
	enumMatchedHwnd uintptr
	enumWinCallback = syscall.NewCallback(enumWindowsProc)
)

// Actions define los callbacks del icono de la Barra de Tareas.
type Actions struct {
	Tooltip     string
	BalloonText string
	OnOpenPanel func()
	OnOpenSetup func()
	OnScanNow   func()
	OnUninstall func()
	OnExit      func()
}

// SetUIOpenChecker registra una función que indica si el panel web local ya tiene una pestaña/ventana activa.
func SetUIOpenChecker(fn func() bool) {
	windowMu.Lock()
	uiOpenChecker = fn
	windowMu.Unlock()
}

func HideConsoleIfAny() {
	hwnd, _, _ := procGetConsoleWindow.Call()
	if hwnd != 0 {
		procShowWindow.Call(hwnd, swHide)
	}
}

func enumWindowsProc(hwnd uintptr, _ uintptr) uintptr {
	vis, _, _ := procIsWindowVisible.Call(hwnd)
	if vis == 0 {
		return 1
	}
	var buf [256]uint16
	n, _, _ := procGetWindowTextW.Call(hwnd, uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf)))
	if n == 0 {
		return 1
	}
	title := syscall.UTF16ToString(buf[:n])
	isAgent := strings.Contains(enumTargetURL, ":17481")
	if isAgent {
		if strings.HasPrefix(title, "Panel de Control •") ||
			strings.HasPrefix(title, "Instalador •") ||
			strings.HasPrefix(title, "Agente Arkora •") ||
			strings.Contains(title, "127.0.0.1:17481") {
			enumMatchedHwnd = hwnd
			return 0
		}
	} else {
		if strings.HasPrefix(title, "Nodo Arkora •") ||
			strings.HasPrefix(title, "Instalador Nodo •") {
			enumMatchedHwnd = hwnd
			return 0
		}
	}
	return 1
}

func bringWindowToFront(hwnd uintptr) {
	iconic, _, _ := procIsIconic.Call(hwnd)
	if iconic != 0 {
		procShowWindow.Call(hwnd, swRestore)
	}
	fgHwnd, _, _ := procGetForegroundWindow.Call()
	curTid, _, _ := procGetCurrentThreadId.Call()
	var fgTid uintptr
	if fgHwnd != 0 {
		fgTid, _, _ = procGetWindowThreadProcessId.Call(fgHwnd, 0)
	}
	if fgTid != 0 && curTid != 0 && fgTid != curTid {
		procAttachThreadInput.Call(curTid, fgTid, 1)
		procBringWindowToTop.Call(hwnd)
		procSetForegroundWindow.Call(hwnd)
		procAttachThreadInput.Call(curTid, fgTid, 0)
	} else {
		procBringWindowToTop.Call(hwnd)
		procSetForegroundWindow.Call(hwnd)
	}
}

func focusExistingWindowLocked(url string) bool {
	enumTargetURL = url
	enumMatchedHwnd = 0
	procEnumWindows.Call(enumWinCallback, 0)
	if enumMatchedHwnd != 0 {
		bringWindowToFront(enumMatchedHwnd)
		return true
	}
	return false
}

func findAppBrowserExe() string {
	candidates := []string{
		filepath.Join(os.Getenv("ProgramFiles(x86)"), "Microsoft", "Edge", "Application", "msedge.exe"),
		filepath.Join(os.Getenv("ProgramFiles"), "Microsoft", "Edge", "Application", "msedge.exe"),
		filepath.Join(os.Getenv("LOCALAPPDATA"), "Microsoft", "Edge", "Application", "msedge.exe"),
		filepath.Join(os.Getenv("ProgramFiles"), "Google", "Chrome", "Application", "chrome.exe"),
		filepath.Join(os.Getenv("ProgramFiles(x86)"), "Google", "Chrome", "Application", "chrome.exe"),
		filepath.Join(os.Getenv("LOCALAPPDATA"), "Google", "Chrome", "Application", "chrome.exe"),
	}
	for _, p := range candidates {
		if p != "" {
			if info, err := os.Stat(p); err == nil && !info.IsDir() {
				return p
			}
		}
	}
	if p, err := exec.LookPath("msedge.exe"); err == nil {
		return p
	}
	if p, err := exec.LookPath("chrome.exe"); err == nil {
		return p
	}
	return ""
}

func openSingleInstanceWindow(url string, width, height int) {
	windowMu.Lock()
	// 1. Si la ventana ya está abierta en Windows, restaurarla y traerla al frente sin abrir duplicados
	if focusExistingWindowLocked(url) {
		windowMu.Unlock()
		return
	}
	// 2. Si ya hay una pestaña activa reportando latido al servidor local, no abrir otra
	if uiOpenChecker != nil && uiOpenChecker() {
		windowMu.Unlock()
		return
	}
	// 3. Evitar aperturas múltiples si el usuario hace varios clics seguidos mientras carga el navegador
	if time.Since(lastLaunchAt) < 2800*time.Millisecond {
		windowMu.Unlock()
		return
	}
	lastLaunchAt = time.Now()
	windowMu.Unlock()

	if browserExe := findAppBrowserExe(); browserExe != "" {
		cmd := exec.Command(
			browserExe,
			"--app="+url,
			fmt.Sprintf("--window-size=%d,%d", width, height),
			"--no-first-run",
			"--no-default-browser-check",
		)
		cmd.SysProcAttr = &syscall.SysProcAttr{
			HideWindow:    true,
			CreationFlags: createNoWindow,
		}
		if err := cmd.Start(); err == nil {
			return
		}
	}

	// Fallback nativo Win32 ShellExecuteW (sin invocar cmd.exe ni rundll32.exe)
	verbPtr, _ := syscall.UTF16PtrFromString("open")
	urlPtr, _ := syscall.UTF16PtrFromString(url)
	procShellExecuteW.Call(
		0,
		uintptr(unsafe.Pointer(verbPtr)),
		uintptr(unsafe.Pointer(urlPtr)),
		0,
		0,
		swShowNormal,
	)
}

func OpenAppWindow(url string) {
	openSingleInstanceWindow(url, 1080, 680)
}

func OpenSetupWindow(url string) {
	openSingleInstanceWindow(url, 560, 440)
}

// --- API NATIVA WIN32 PARA REGISTRO E INSTALACIÓN SILENCIOSA (CERO CONSOLAS CMD / REG.EXE) ---

func regSetString(hKey uintptr, name, value string) error {
	namePtr, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return err
	}
	valUTF16, err := syscall.UTF16FromString(value)
	if err != nil {
		return err
	}
	ret, _, _ := procRegSetValueExW.Call(
		hKey,
		uintptr(unsafe.Pointer(namePtr)),
		0,
		regSz,
		uintptr(unsafe.Pointer(&valUTF16[0])),
		uintptr(len(valUTF16)*2),
	)
	if ret != 0 {
		return syscall.Errno(ret)
	}
	return nil
}

func regSetDword(hKey uintptr, name string, value uint32) error {
	namePtr, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return err
	}
	v := value
	ret, _, _ := procRegSetValueExW.Call(
		hKey,
		uintptr(unsafe.Pointer(namePtr)),
		0,
		regDword,
		uintptr(unsafe.Pointer(&v)),
		4,
	)
	if ret != 0 {
		return syscall.Errno(ret)
	}
	return nil
}

// SetAutoStartRegistry registra el inicio automático en HKCU\...\Run usando Win32 directo (sin reg.exe).
func SetAutoStartRegistry(valueName, command string) error {
	subKeyPtr, err := syscall.UTF16PtrFromString(`Software\Microsoft\Windows\CurrentVersion\Run`)
	if err != nil {
		return err
	}
	var hKey uintptr
	ret, _, _ := procRegCreateKeyExW.Call(
		hkeyCurrentUser,
		uintptr(unsafe.Pointer(subKeyPtr)),
		0, 0, 0,
		keyWrite,
		0,
		uintptr(unsafe.Pointer(&hKey)),
		0,
	)
	if ret != 0 {
		return syscall.Errno(ret)
	}
	defer procRegCloseKey.Call(hKey)
	return regSetString(hKey, valueName, command)
}

// RemoveAutoStartRegistry elimina la clave de auto-arranque en HKCU\...\Run sin abrir consolas.
func RemoveAutoStartRegistry(valueName string) {
	subKeyPtr, err := syscall.UTF16PtrFromString(`Software\Microsoft\Windows\CurrentVersion\Run`)
	if err != nil {
		return
	}
	var hKey uintptr
	ret, _, _ := procRegOpenKeyExW.Call(
		hkeyCurrentUser,
		uintptr(unsafe.Pointer(subKeyPtr)),
		0,
		keyWrite,
		uintptr(unsafe.Pointer(&hKey)),
	)
	if ret != 0 {
		return
	}
	defer procRegCloseKey.Call(hKey)
	if valPtr, vErr := syscall.UTF16PtrFromString(valueName); vErr == nil {
		procRegDeleteValueW.Call(hKey, uintptr(unsafe.Pointer(valPtr)))
	}
}

// RegisterWindowsUninstaller registra el programa en Aplicaciones Instaladas / Panel de Control sin reg.exe.
func RegisterWindowsUninstaller(appKeyName string, strValues map[string]string, dwordValues map[string]uint32) error {
	subKeyPtr, err := syscall.UTF16PtrFromString(`Software\Microsoft\Windows\CurrentVersion\Uninstall\` + appKeyName)
	if err != nil {
		return err
	}
	var hKey uintptr
	ret, _, _ := procRegCreateKeyExW.Call(
		hkeyCurrentUser,
		uintptr(unsafe.Pointer(subKeyPtr)),
		0, 0, 0,
		keyAllAccess,
		0,
		uintptr(unsafe.Pointer(&hKey)),
		0,
	)
	if ret != 0 {
		return syscall.Errno(ret)
	}
	defer procRegCloseKey.Call(hKey)

	for k, v := range strValues {
		_ = regSetString(hKey, k, v)
	}
	for k, v := range dwordValues {
		_ = regSetDword(hKey, k, v)
	}
	return nil
}

// UnregisterWindowsUninstaller elimina la entrada de desinstalación de Windows sin reg.exe.
func UnregisterWindowsUninstaller(appKeyName string) {
	parentPtr, err := syscall.UTF16PtrFromString(`Software\Microsoft\Windows\CurrentVersion\Uninstall`)
	if err != nil {
		return
	}
	var hKey uintptr
	ret, _, _ := procRegOpenKeyExW.Call(
		hkeyCurrentUser,
		uintptr(unsafe.Pointer(parentPtr)),
		0,
		keyAllAccess,
		uintptr(unsafe.Pointer(&hKey)),
	)
	if ret != 0 {
		return
	}
	defer procRegCloseKey.Call(hKey)

	if subPtr, sErr := syscall.UTF16PtrFromString(appKeyName); sErr == nil {
		r, _, _ := procRegDeleteTreeW.Call(hKey, uintptr(unsafe.Pointer(subPtr)))
		if r != 0 {
			procRegDeleteKeyW.Call(hKey, uintptr(unsafe.Pointer(subPtr)))
		}
	}
}

// TerminateOtherInstances finaliza otras instancias del ejecutable por Win32 nativo (sin taskkill.exe).
func TerminateOtherInstances(exeName string, excludePID int) {
	snap, _, _ := procCreateToolhelp32Snapshot.Call(th32csSnapProcess, 0)
	if snap == 0 || snap == ^uintptr(0) {
		return
	}
	defer procCloseHandle.Call(snap)

	var pe processEntry32W
	pe.Size = uint32(unsafe.Sizeof(pe))
	ret, _, _ := procProcess32FirstW.Call(snap, uintptr(unsafe.Pointer(&pe)))
	for ret != 0 {
		name := syscall.UTF16ToString(pe.ExeFile[:])
		if strings.EqualFold(name, exeName) && int(pe.ProcessID) != excludePID {
			hProc, _, _ := procOpenProcess.Call(processTerminate, 0, uintptr(pe.ProcessID))
			if hProc != 0 {
				procTerminateProcess.Call(hProc, 0)
				procCloseHandle.Call(hProc)
			}
		}
		pe.Size = uint32(unsafe.Sizeof(pe))
		ret, _, _ = procProcess32NextW.Call(snap, uintptr(unsafe.Pointer(&pe)))
	}
}

// ScheduleSilentUninstallCleanup elimina silenciosamente la carpeta de instalación tras salir del proceso (0 ventanas).
func ScheduleSilentUninstallCleanup(exeName string, excludePID int, targetDir string) {
	TerminateOtherInstances(exeName, excludePID)

	if entries, err := os.ReadDir(targetDir); err == nil {
		for _, e := range entries {
			if !strings.EqualFold(e.Name(), exeName) {
				_ = os.RemoveAll(filepath.Join(targetDir, e.Name()))
			}
		}
	}

	cleanScript := fmt.Sprintf(
		`for /L %%i in (1,1,6) do @(ping 127.0.0.1 -n 2 >nul 2>&1 & rmdir /S /Q "%s" >nul 2>&1 & if not exist "%s" exit /b 0)`,
		targetDir, targetDir,
	)
	cmd := exec.Command("cmd.exe", "/d", "/c", cleanScript)
	cmd.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: createNoWindow | detachedProcess,
	}
	_ = cmd.Start()
}

func RemoveTrayIcon() {
	procShellNotifyIconW.Call(nimDelete, uintptr(unsafe.Pointer(&nid)))
}

func ShowMessageBox(title, message string) {
	tPtr, _ := syscall.UTF16PtrFromString(title)
	mPtr, _ := syscall.UTF16PtrFromString(message)
	procMessageBoxW.Call(0, uintptr(unsafe.Pointer(mPtr)), uintptr(unsafe.Pointer(tPtr)), 0x00000040)
}

func Run(act Actions) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	globalActions = act

	hInstance, _, _ := procGetModuleHandleW.Call(0)
	className, _ := syscall.UTF16PtrFromString("ArkoraTrayWindowClass")

	// Cargar prioritariamente el icono incrustado en el .exe (recurso ID 1 = Logo del Sistema / Arkora)
	hIcon, _, _ := procLoadIconW.Call(hInstance, uintptr(1))
	if hIcon == 0 {
		hIcon, _, _ = procLoadIconW.Call(0, idiShield)
	}
	if hIcon == 0 {
		hIcon, _, _ = procLoadIconW.Call(0, idiApplication)
	}

	wndClass := wndClassExW{
		Size:      uint32(unsafe.Sizeof(wndClassExW{})),
		WndProc:   syscall.NewCallback(wndProc),
		Instance:  syscall.Handle(hInstance),
		Icon:      syscall.Handle(hIcon),
		IconSm:    syscall.Handle(hIcon),
		ClassName: className,
	}
	procRegisterClassExW.Call(uintptr(unsafe.Pointer(&wndClass)))

	hwnd, _, _ := procCreateWindowExW.Call(
		0,
		uintptr(unsafe.Pointer(className)),
		uintptr(unsafe.Pointer(className)),
		0,
		0, 0, 0, 0,
		0, 0, hInstance, 0,
	)

	nid = notifyIconDataW{
		Size:            uint32(unsafe.Sizeof(notifyIconDataW{})),
		Wnd:             syscall.Handle(hwnd),
		ID:              1,
		Flags:           nifMessage | nifIcon | nifTip,
		CallbackMessage: wmTrayCallback,
		Icon:            syscall.Handle(hIcon),
	}

	tipUTF16, _ := syscall.UTF16FromString(act.Tooltip)
	copy(nid.Tip[:], tipUTF16)

	if act.BalloonText != "" {
		nid.Flags |= nifInfo
		titleUTF16, _ := syscall.UTF16FromString("Arkora TI")
		infoUTF16, _ := syscall.UTF16FromString(act.BalloonText)
		copy(nid.InfoTitle[:], titleUTF16)
		copy(nid.Info[:], infoUTF16)
		nid.InfoFlags = 0x00000001
	}

	procShellNotifyIconW.Call(nimAdd, uintptr(unsafe.Pointer(&nid)))
	defer procShellNotifyIconW.Call(nimDelete, uintptr(unsafe.Pointer(&nid)))

	var m msg
	for {
		ret, _, _ := procGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(ret) <= 0 {
			break
		}
		procTranslateMessage.Call(uintptr(unsafe.Pointer(&m)))
		procDispatchMessageW.Call(uintptr(unsafe.Pointer(&m)))
	}
}

func showContextMenu(hwnd syscall.Handle) {
	hMenu, _, _ := procCreatePopupMenu.Call()
	if hMenu == 0 {
		return
	}
	defer procDestroyMenu.Call(hMenu)

	lblPanel, _ := syscall.UTF16PtrFromString("Abrir Panel Arkora")
	lblScan, _ := syscall.UTF16PtrFromString("Sincronizar Ahora")
	lblUninstall, _ := syscall.UTF16PtrFromString("Desinstalar Agente")
	lblExit, _ := syscall.UTF16PtrFromString("Salir")

	procAppendMenuW.Call(hMenu, mfString, menuOpenPanel, uintptr(unsafe.Pointer(lblPanel)))
	procAppendMenuW.Call(hMenu, mfString, menuScanNow, uintptr(unsafe.Pointer(lblScan)))
	procAppendMenuW.Call(hMenu, mfSeparator, 0, 0)
	procAppendMenuW.Call(hMenu, mfString, menuUninstall, uintptr(unsafe.Pointer(lblUninstall)))
	procAppendMenuW.Call(hMenu, mfString, menuExit, uintptr(unsafe.Pointer(lblExit)))

	var pt point
	procGetCursorPos.Call(uintptr(unsafe.Pointer(&pt)))
	procSetForegroundWindow.Call(uintptr(hwnd))
	procTrackPopupMenu.Call(
		hMenu,
		tpmBottomAlign|tpmLeftAlign|tpmRightButton,
		uintptr(pt.X),
		uintptr(pt.Y),
		0,
		uintptr(hwnd),
		0,
	)
}

func wndProc(hwnd syscall.Handle, message uint32, wParam, lParam uintptr) uintptr {
	switch message {
	case wmTrayCallback:
		switch uint32(lParam) {
		case wmLButtonUp:
			if globalActions.OnOpenPanel != nil {
				go globalActions.OnOpenPanel()
			}
		case wmRButtonUp:
			showContextMenu(hwnd)
		}
		return 0

	case wmCommand:
		switch uint16(wParam & 0xffff) {
		case menuOpenPanel:
			if globalActions.OnOpenPanel != nil {
				go globalActions.OnOpenPanel()
			}
		case menuScanNow:
			if globalActions.OnScanNow != nil {
				go globalActions.OnScanNow()
			}
		case menuUninstall:
			if globalActions.OnUninstall != nil {
				go globalActions.OnUninstall()
			}
		case menuExit:
			procShellNotifyIconW.Call(nimDelete, uintptr(unsafe.Pointer(&nid)))
			if globalActions.OnExit != nil {
				globalActions.OnExit()
			}
			procPostQuitMessage.Call(0)
		}
		return 0

	case wmDestroy:
		procShellNotifyIconW.Call(nimDelete, uintptr(unsafe.Pointer(&nid)))
		procPostQuitMessage.Call(0)
		return 0
	}

	ret, _, _ := procDefWindowProcW.Call(uintptr(hwnd), uintptr(message), wParam, lParam)
	return ret
}
