// src/agente-arkora/go-engine/internal/remotedesktop/desktop.go
// Motor de Captura de Pantalla y Control de Entrada Remoto (Mouse y Teclado) para Windows 10 y 11.

package remotedesktop

import (
	"bytes"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32 = syscall.NewLazyDLL("user32.dll")
	gdi32  = syscall.NewLazyDLL("gdi32.dll")

	procOpenInputDesktop   = user32.NewProc("OpenInputDesktop")
	procSetThreadDesktop   = user32.NewProc("SetThreadDesktop")
	procGetDC              = user32.NewProc("GetDC")
	procReleaseDC          = user32.NewProc("ReleaseDC")
	procGetSystemMetrics   = user32.NewProc("GetSystemMetrics")
	procSetProcessDPIAware = user32.NewProc("SetProcessDPIAware")
	procSetCursorPos       = user32.NewProc("SetCursorPos")
	procGetCursorPos       = user32.NewProc("GetCursorPos")
	procGetCursorInfo      = user32.NewProc("GetCursorInfo")
	procDrawIconEx         = user32.NewProc("DrawIconEx")
	procMouseEvent         = user32.NewProc("mouse_event")
	procKeybdEvent         = user32.NewProc("keybd_event")

	procCreateCompatibleDC     = gdi32.NewProc("CreateCompatibleDC")
	procCreateCompatibleBitmap = gdi32.NewProc("CreateCompatibleBitmap")
	procCreateDIBSection       = gdi32.NewProc("CreateDIBSection")
	procSelectObject           = gdi32.NewProc("SelectObject")
	procBitBlt                 = gdi32.NewProc("BitBlt")
	procStretchBlt             = gdi32.NewProc("StretchBlt")
	procSetStretchBltMode      = gdi32.NewProc("SetStretchBltMode")
	procSetBrushOrgEx          = gdi32.NewProc("SetBrushOrgEx")
	procGetDIBits              = gdi32.NewProc("GetDIBits")
	procDeleteObject           = gdi32.NewProc("DeleteObject")
	procDeleteDC               = gdi32.NewProc("DeleteDC")
)

type POINT struct {
	X int32
	Y int32
}

type CURSORINFO struct {
	CbSize      uint32
	Flags       uint32
	HCursor     uintptr
	PtScreenPos POINT
}

func drawRemoteCursorOnDC(memDC uintptr, srcW, srcH, dstW, dstH int) {
	var ci CURSORINFO
	ci.CbSize = uint32(unsafe.Sizeof(ci))
	ret, _, _ := procGetCursorInfo.Call(uintptr(unsafe.Pointer(&ci)))
	if ret != 0 && ci.HCursor != 0 && (ci.Flags&0x00000001) != 0 {
		cx := int(ci.PtScreenPos.X)
		cy := int(ci.PtScreenPos.Y)
		if srcW > 0 && srcH > 0 {
			cx = (cx * dstW) / srcW
			cy = (cy * dstH) / srcH
		}
		const DI_NORMAL = 0x0003
		procDrawIconEx.Call(memDC, uintptr(cx), uintptr(cy), ci.HCursor, 0, 0, 0, 0, DI_NORMAL)
	}
}

var jpegBufPool = sync.Pool{
	New: func() any {
		return bytes.NewBuffer(make([]byte, 0, 128*1024))
	},
}

type BITMAPINFOHEADER struct {
	BiSize          uint32
	BiWidth         int32
	BiHeight        int32
	BiPlanes        uint16
	BiBitCount      uint16
	BiCompression   uint32
	BiSizeImage     uint32
	BiXPelsPerMeter int32
	BiYPelsPerMeter int32
	BiClrUsed       uint32
	BiClrImportant  uint32
}

type BITMAPINFO struct {
	BmiHeader BITMAPINFOHEADER
	BmiColors [1]uint32
}

// InputEvent representa un evento remoto de interacción (mouse o teclado).
type InputEvent struct {
	Type     string  `json:"type"`               // "move" | "down" | "up" | "click" | "dblclick" | "wheel" | "key" | "text" | "shortcut"
	X        float64 `json:"x"`                  // 0.0 a 1.0 (coordenada horizontal normalizada)
	Y        float64 `json:"y"`                  // 0.0 a 1.0 (coordenada vertical normalizada)
	Button   string  `json:"button,omitempty"`   // "left" | "right" | "middle"
	WheelY   int     `json:"wheel_y,omitempty"`  // Desplazamiento vertical de la rueda
	Key      string  `json:"key,omitempty"`      // Nombre o código de tecla
	KeyCode  int     `json:"key_code,omitempty"` // Virtual Key Code
	Text     string  `json:"text,omitempty"`     // Texto Unicode a escribir directamente
	Shortcut string  `json:"shortcut,omitempty"` // "ctrl_alt_del" | "win_r" | "taskmgr" | "win_e" | "win_d"
}

type ScreenInfo struct {
	Width  int `json:"width"`
	Height int `json:"height"`
}

var (
	screenLock sync.Mutex
	dpiOnce    sync.Once
)

func initDPI() {
	dpiOnce.Do(func() {
		procSetProcessDPIAware.Call()
	})
}

// GetScreenSize devuelve la resolución actual de la pantalla principal.
func GetScreenSize() ScreenInfo {
	initDPI()
	w, _, _ := procGetSystemMetrics.Call(0)
	h, _, _ := procGetSystemMetrics.Call(1)
	width := int(w)
	height := int(h)
	if width <= 0 || height <= 0 {
		width = 1920
		height = 1080
	}
	return ScreenInfo{Width: width, Height: height}
}

// attachDesktop intenta enlazar el hilo actual al escritorio visible activo.
func attachDesktop() {
	const DESKTOP_ALL = 0x01FF
	hDesk, _, _ := procOpenInputDesktop.Call(0, 0, DESKTOP_ALL)
	if hDesk != 0 {
		procSetThreadDesktop.Call(hDesk)
		// Nota: No cerrar hDesk aquí para no invalidar el escritorio del hilo en curso
	}
}

// generateStandbyFrame genera un fotograma de reserva cuando la pantalla está en suspensión o bloqueada.
func generateStandbyFrame(width, height int, reason string) ([]byte, int, int) {
	if width <= 0 {
		width = 1280
	}
	if height <= 0 {
		height = 720
	}

	targetW := width
	targetH := height
	if targetW > 1280 {
		targetW = 1280
		targetH = (1280 * height) / width
	}

	img := image.NewRGBA(image.Rect(0, 0, targetW, targetH))
	bg := color.RGBA{R: 15, G: 23, B: 42, A: 255} // Slate-900
	draw.Draw(img, img.Bounds(), &image.Uniform{bg}, image.Point{}, draw.Src)

	// Dibujar un recuadro de estado central
	rectColor := color.RGBA{R: 30, G: 41, B: 59, A: 255}
	centerRect := image.Rect(targetW/4, targetH/3, (targetW*3)/4, (targetH*2)/3)
	draw.Draw(img, centerRect, &image.Uniform{rectColor}, image.Point{}, draw.Src)

	var buf bytes.Buffer
	_ = jpeg.Encode(&buf, img, &jpeg.Options{Quality: 60})
	return buf.Bytes(), width, height
}

// CaptureScreenJPEG captura la pantalla completa y la devuelve comprimida en JPEG en memoria.
func CaptureScreenJPEG(maxWidth, maxHeight, quality int) ([]byte, int, int, error) {
	screenLock.Lock()
	defer screenLock.Unlock()

	initDPI()
	attachDesktop()

	screenHDC, _, _ := procGetDC.Call(0)
	if screenHDC == 0 {
		frame, w, h := generateStandbyFrame(maxWidth, maxHeight, "GetDC fallo")
		return frame, w, h, nil
	}
	defer procReleaseDC.Call(0, screenHDC)

	w, _, _ := procGetSystemMetrics.Call(0)
	h, _, _ := procGetSystemMetrics.Call(1)
	width := int(w)
	height := int(h)
	if width <= 0 || height <= 0 {
		width = 1920
		height = 1080
	}

	memDC, _, _ := procCreateCompatibleDC.Call(screenHDC)
	if memDC == 0 {
		frame, w, h := generateStandbyFrame(width, height, "CreateCompatibleDC fallo")
		return frame, w, h, nil
	}
	defer procDeleteDC.Call(memDC)

	targetW := width
	targetH := height
	if maxWidth > 0 && maxHeight > 0 && (width > maxWidth || height > maxHeight) {
		scaleW := float64(maxWidth) / float64(width)
		scaleH := float64(maxHeight) / float64(height)
		scale := scaleW
		if scaleH < scale {
			scale = scaleH
		}
		targetW = int(float64(width) * scale)
		targetH = int(float64(height) * scale)
		if targetW < 320 {
			targetW = 320
		}
		if targetH < 180 {
			targetH = 180
		}
	}

	var bi BITMAPINFO
	bi.BmiHeader.BiSize = uint32(unsafe.Sizeof(bi.BmiHeader))
	bi.BmiHeader.BiWidth = int32(targetW)
	bi.BmiHeader.BiHeight = -int32(targetH) // Top-down
	bi.BmiHeader.BiPlanes = 1
	bi.BmiHeader.BiBitCount = 32
	bi.BmiHeader.BiCompression = 0

	var pBits unsafe.Pointer
	hDIB, _, _ := procCreateDIBSection.Call(
		memDC,
		uintptr(unsafe.Pointer(&bi)),
		0,
		uintptr(unsafe.Pointer(&pBits)),
		0,
		0,
	)

	var rawSlice []byte
	totalBytes := targetW * targetH * 4

	if hDIB != 0 && pBits != nil {
		defer procDeleteObject.Call(hDIB)
		oldObj, _, _ := procSelectObject.Call(memDC, hDIB)
		defer procSelectObject.Call(memDC, oldObj)

		const SRCCOPY = 0x00CC0020
		var res uintptr
		if targetW == width && targetH == height {
			res, _, _ = syscall.SyscallN(
				procBitBlt.Addr(),
				memDC,
				0,
				0,
				uintptr(width),
				uintptr(height),
				screenHDC,
				0,
				0,
				SRCCOPY,
			)
		} else {
			// HALFTONE (4): máxima nitidez de texto e iconos con aceleración GDI
			procSetStretchBltMode.Call(memDC, 4)
			procSetBrushOrgEx.Call(memDC, 0, 0, 0)
			res, _, _ = syscall.SyscallN(
				procStretchBlt.Addr(),
				memDC,
				0,
				0,
				uintptr(targetW),
				uintptr(targetH),
				screenHDC,
				0,
				0,
				uintptr(width),
				uintptr(height),
				SRCCOPY,
			)
		}
		if res != 0 {
			drawRemoteCursorOnDC(memDC, width, height, targetW, targetH)
			rawSlice = unsafe.Slice((*byte)(pBits), totalBytes)
		}
	}

	// Fallback si DIB section falló o pantalla en suspensión
	if len(rawSlice) == 0 {
		hBmp, _, _ := procCreateCompatibleBitmap.Call(screenHDC, uintptr(targetW), uintptr(targetH))
		if hBmp != 0 {
			defer procDeleteObject.Call(hBmp)
			oldBmp, _, _ := procSelectObject.Call(memDC, hBmp)
			defer procSelectObject.Call(memDC, oldBmp)

			const SRCCOPY = 0x00CC0020
			res, _, _ := syscall.SyscallN(
				procBitBlt.Addr(),
				memDC,
				0,
				0,
				uintptr(targetW),
				uintptr(targetH),
				screenHDC,
				0,
				0,
				SRCCOPY,
			)
			if res != 0 {
				buf := make([]byte, totalBytes)
				resDIB, _, _ := procGetDIBits.Call(memDC, hBmp, 0, uintptr(targetH), uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&bi)), 0)
				if resDIB != 0 {
					rawSlice = buf
				}
			}
		}
	}

	if len(rawSlice) == 0 {
		frame, sw, sh := generateStandbyFrame(width, height, "Pantalla en espera")
		return frame, sw, sh, nil
	}

	// Conversión rápida BGRA a RGBA directamente en resolución target
	img := image.NewRGBA(image.Rect(0, 0, targetW, targetH))
	for i := 0; i < totalBytes && i+3 < len(rawSlice); i += 4 {
		img.Pix[i+0] = rawSlice[i+2]
		img.Pix[i+1] = rawSlice[i+1]
		img.Pix[i+2] = rawSlice[i+0]
		img.Pix[i+3] = 255
	}

	if quality <= 10 || quality > 95 {
		quality = 55
	}

	bufAny := jpegBufPool.Get()
	outBuf := bufAny.(*bytes.Buffer)
	outBuf.Reset()
	defer jpegBufPool.Put(outBuf)

	if err := jpeg.Encode(outBuf, img, &jpeg.Options{Quality: quality}); err != nil {
		return nil, 0, 0, err
	}

	resultBytes := make([]byte, outBuf.Len())
	copy(resultBytes, outBuf.Bytes())
	return resultBytes, width, height, nil
}

// ExecuteInput ejecuta un evento de mouse o teclado en la sesión interactiva del equipo.
func ExecuteInput(evt InputEvent) error {
	initDPI()
	attachDesktop()

	size := GetScreenSize()
	actualX := int(evt.X * float64(size.Width))
	actualY := int(evt.Y * float64(size.Height))

	if actualX < 0 {
		actualX = 0
	}
	if actualX >= size.Width {
		actualX = size.Width - 1
	}
	if actualY < 0 {
		actualY = 0
	}
	if actualY >= size.Height {
		actualY = size.Height - 1
	}

	const (
		MOUSEEVENTF_MOVE       = 0x0001
		MOUSEEVENTF_LEFTDOWN   = 0x0002
		MOUSEEVENTF_LEFTUP     = 0x0004
		MOUSEEVENTF_RIGHTDOWN  = 0x0008
		MOUSEEVENTF_RIGHTUP    = 0x0010
		MOUSEEVENTF_MIDDLEDOWN = 0x0020
		MOUSEEVENTF_MIDDLEUP   = 0x0040
		MOUSEEVENTF_WHEEL      = 0x0800
		MOUSEEVENTF_ABSOLUTE   = 0x8000
		KEYEVENTF_KEYUP        = 0x0002
	)

	absX := int(evt.X * 65535.0)
	absY := int(evt.Y * 65535.0)
	if absX < 0 {
		absX = 0
	} else if absX > 65535 {
		absX = 65535
	}
	if absY < 0 {
		absY = 0
	} else if absY > 65535 {
		absY = 65535
	}

	moveHardwareCursor := func() {
		procSetCursorPos.Call(uintptr(actualX), uintptr(actualY))
		procMouseEvent.Call(MOUSEEVENTF_MOVE|MOUSEEVENTF_ABSOLUTE, uintptr(absX), uintptr(absY), 0, 0)
	}

	switch evt.Type {
	case "move":
		moveHardwareCursor()

	case "down":
		moveHardwareCursor()
		if evt.Button == "right" {
			procMouseEvent.Call(MOUSEEVENTF_RIGHTDOWN, 0, 0, 0, 0)
		} else if evt.Button == "middle" {
			procMouseEvent.Call(MOUSEEVENTF_MIDDLEDOWN, 0, 0, 0, 0)
		} else {
			procMouseEvent.Call(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
		}

	case "up":
		moveHardwareCursor()
		if evt.Button == "right" {
			procMouseEvent.Call(MOUSEEVENTF_RIGHTUP, 0, 0, 0, 0)
		} else if evt.Button == "middle" {
			procMouseEvent.Call(MOUSEEVENTF_MIDDLEUP, 0, 0, 0, 0)
		} else {
			procMouseEvent.Call(MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)
		}

	case "click":
		moveHardwareCursor()
		if evt.Button == "right" {
			procMouseEvent.Call(MOUSEEVENTF_RIGHTDOWN, 0, 0, 0, 0)
			time.Sleep(10 * time.Millisecond)
			procMouseEvent.Call(MOUSEEVENTF_RIGHTUP, 0, 0, 0, 0)
		} else {
			procMouseEvent.Call(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
			time.Sleep(10 * time.Millisecond)
			procMouseEvent.Call(MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)
		}

	case "dblclick":
		moveHardwareCursor()
		procMouseEvent.Call(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
		procMouseEvent.Call(MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)
		time.Sleep(50 * time.Millisecond)
		procMouseEvent.Call(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0)
		procMouseEvent.Call(MOUSEEVENTF_LEFTUP, 0, 0, 0, 0)

	case "wheel":
		moveHardwareCursor()
		delta := evt.WheelY
		if delta == 0 {
			delta = -120
		}
		procMouseEvent.Call(MOUSEEVENTF_WHEEL, 0, 0, uintptr(delta), 0)

	case "key":
		vk := evt.KeyCode
		if vk == 0 {
			vk = mapKeyToVK(evt.Key)
		}
		if vk > 0 {
			procKeybdEvent.Call(uintptr(vk), 0, 0, 0)
			time.Sleep(15 * time.Millisecond)
			procKeybdEvent.Call(uintptr(vk), 0, KEYEVENTF_KEYUP, 0)
		}

	case "text":
		for _, r := range evt.Text {
			sendChar(r)
		}

	case "shortcut":
		executeShortcut(evt.Shortcut)
	}

	return nil
}

func sendChar(r rune) {
	const KEYEVENTF_UNICODE = 0x0004
	const KEYEVENTF_KEYUP = 0x0002
	procKeybdEvent.Call(0, uintptr(r), KEYEVENTF_UNICODE, 0)
	time.Sleep(5 * time.Millisecond)
	procKeybdEvent.Call(0, uintptr(r), KEYEVENTF_UNICODE|KEYEVENTF_KEYUP, 0)
}

func mapKeyToVK(key string) int {
	switch key {
	case "Enter":
		return 0x0D
	case "Backspace":
		return 0x08
	case "Tab":
		return 0x09
	case "Escape":
		return 0x1B
	case "Space", " ":
		return 0x20
	case "ArrowLeft":
		return 0x25
	case "ArrowUp":
		return 0x26
	case "ArrowRight":
		return 0x27
	case "ArrowDown":
		return 0x28
	case "Delete":
		return 0x2E
	case "Home":
		return 0x24
	case "End":
		return 0x23
	case "PageUp":
		return 0x21
	case "PageDown":
		return 0x22
	case "Meta", "Win":
		return 0x5B
	}
	if len(key) == 1 {
		ch := key[0]
		if ch >= 'a' && ch <= 'z' {
			return int(ch - 'a' + 'A')
		}
		if ch >= 'A' && ch <= 'Z' {
			return int(ch)
		}
		if ch >= '0' && ch <= '9' {
			return int(ch)
		}
	}
	return 0
}

func executeShortcut(name string) {
	const KEYEVENTF_KEYUP = 0x0002
	const VK_CONTROL = 0x11
	const VK_MENU = 0x12 // ALT
	const VK_DELETE = 0x2E
	const VK_LWIN = 0x5B
	const VK_ESCAPE = 0x1B
	const VK_SHIFT = 0x10

	switch name {
	case "ctrl_alt_del":
		procKeybdEvent.Call(VK_CONTROL, 0, 0, 0)
		procKeybdEvent.Call(VK_MENU, 0, 0, 0)
		procKeybdEvent.Call(VK_DELETE, 0, 0, 0)
		time.Sleep(20 * time.Millisecond)
		procKeybdEvent.Call(VK_DELETE, 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_MENU, 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_CONTROL, 0, KEYEVENTF_KEYUP, 0)

	case "taskmgr":
		procKeybdEvent.Call(VK_CONTROL, 0, 0, 0)
		procKeybdEvent.Call(VK_SHIFT, 0, 0, 0)
		procKeybdEvent.Call(VK_ESCAPE, 0, 0, 0)
		time.Sleep(20 * time.Millisecond)
		procKeybdEvent.Call(VK_ESCAPE, 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_SHIFT, 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_CONTROL, 0, KEYEVENTF_KEYUP, 0)

	case "win_r":
		procKeybdEvent.Call(VK_LWIN, 0, 0, 0)
		procKeybdEvent.Call(uintptr('R'), 0, 0, 0)
		time.Sleep(20 * time.Millisecond)
		procKeybdEvent.Call(uintptr('R'), 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_LWIN, 0, KEYEVENTF_KEYUP, 0)

	case "win_e":
		procKeybdEvent.Call(VK_LWIN, 0, 0, 0)
		procKeybdEvent.Call(uintptr('E'), 0, 0, 0)
		time.Sleep(20 * time.Millisecond)
		procKeybdEvent.Call(uintptr('E'), 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_LWIN, 0, KEYEVENTF_KEYUP, 0)

	case "win_d":
		procKeybdEvent.Call(VK_LWIN, 0, 0, 0)
		procKeybdEvent.Call(uintptr('D'), 0, 0, 0)
		time.Sleep(20 * time.Millisecond)
		procKeybdEvent.Call(uintptr('D'), 0, KEYEVENTF_KEYUP, 0)
		procKeybdEvent.Call(VK_LWIN, 0, KEYEVENTF_KEYUP, 0)
	}
}
