// src/agente-arkora/go-engine/internal/traypanel/panel.go
// Servidor del Panel Local, Desinstalador (Panel de Control de Windows + Web) y Asistente de Instalación del Agente Arkora.

package traypanel

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
	"arkora.diaconia/agente-arkora/internal/remotedesktop"
	"arkora.diaconia/agente-arkora/internal/scanner"
	"arkora.diaconia/agente-arkora/internal/systray"
)

type AgentRuntime struct {
	cfg        config.AgentConfig
	mu         sync.RWMutex
	lastReport scanner.TelemetryReport
	lastSync   string
	activeNode string
	installDir string
	lastUIPing time.Time
	client     *http.Client
}

func DefaultInstallDir() string {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = os.Getenv("ProgramData")
	}
	if base == "" {
		base = "."
	}
	return filepath.Join(base, "ArkoraAgent")
}

func (a *AgentRuntime) IsAlreadyInstalled() bool {
	cfgFile := filepath.Join(DefaultInstallDir(), "agent.config.json")
	if info, err := os.Stat(cfgFile); err == nil && !info.IsDir() {
		return true
	}
	return false
}

func NewAgentRuntime(cfg config.AgentConfig) *AgentRuntime {
	memory.Configure(cfg.LimiteRamMB)
	nodeLabel := cfg.PuntoDistribucionNom
	if nodeLabel == "" {
		nodeLabel = cfg.PuntoDistribucionURL
	}
	rt := &AgentRuntime{
		cfg:        cfg,
		activeNode: nodeLabel,
		installDir: DefaultInstallDir(),
		client: &http.Client{
			Timeout: 6 * time.Second,
		},
	}
	systray.SetUIOpenChecker(func() bool {
		return rt.IsUIOpen()
	})
	go rt.ensureSystemBranding()
	return rt
}

// IsUIOpen indica si actualmente hay una ventana local activa del Panel o Instalador enviando latidos.
func (a *AgentRuntime) IsUIOpen() bool {
	a.mu.RLock()
	last := a.lastUIPing
	a.mu.RUnlock()
	return !last.IsZero() && time.Since(last) < 3800*time.Millisecond
}

// ensureSystemBranding consulta el Logo del Sistema al Servidor Central si aún no está en la configuración local.
func (a *AgentRuntime) ensureSystemBranding() {
	a.mu.RLock()
	hasLogo := strings.TrimSpace(a.cfg.LogoSistema) != ""
	central := strings.TrimRight(a.cfg.ServidorPrincipalURL, "/")
	a.mu.RUnlock()

	if hasLogo {
		return
	}

	urls := []string{
		central + "/branding",
		"http://localhost:3000/api/v1/agente-arkora/branding",
	}
	for _, u := range urls {
		resp, err := a.client.Get(u)
		if err != nil {
			continue
		}
		var data struct {
			Success bool `json:"success"`
			Data    struct {
				LogoSistema       string `json:"logoSistema"`
				NombreInstitucion string `json:"nombreInstitucion"`
			} `json:"data"`
		}
		_ = json.NewDecoder(resp.Body).Decode(&data)
		resp.Body.Close()
		if data.Success && data.Data.LogoSistema != "" {
			a.mu.Lock()
			a.cfg.LogoSistema = data.Data.LogoSistema
			if data.Data.NombreInstitucion != "" {
				a.cfg.NombreInstitucion = data.Data.NombreInstitucion
			}
			cfgCopy := a.cfg
			a.mu.Unlock()

			if a.IsAlreadyInstalled() {
				if cfgBytes, err := json.MarshalIndent(cfgCopy, "", "  "); err == nil {
					_ = os.WriteFile(filepath.Join(DefaultInstallDir(), "agent.config.json"), cfgBytes, 0644)
				}
			}
			return
		}
	}
}

// UpdateConfig actualiza en caliente la configuración del demonio en ejecución (incluyendo el Logo del Sistema).
func (a *AgentRuntime) UpdateConfig(newCfg config.AgentConfig) {
	a.mu.Lock()
	if newCfg.LogoSistema == "" && a.cfg.LogoSistema != "" {
		newCfg.LogoSistema = a.cfg.LogoSistema
	}
	a.cfg = newCfg
	a.mu.Unlock()

	if a.IsAlreadyInstalled() {
		if cfgBytes, err := json.MarshalIndent(newCfg, "", "  "); err == nil {
			_ = os.WriteFile(filepath.Join(DefaultInstallDir(), "agent.config.json"), cfgBytes, 0644)
		}
	}
}

func (a *AgentRuntime) ExecuteScanAndSync() scanner.TelemetryReport {
	a.mu.RLock()
	cfg := a.cfg
	prev := a.lastReport
	a.mu.RUnlock()

	rep := scanner.RunScan(cfg)

	// Si el escaneo nuevo tuvo un timeout parcial en WMI pero ya teníamos datos reales de BIOS/Hardware en memoria, preservarlos
	if prev.Hostname != "" {
		if (rep.NumeroSerieDetectado == "" || strings.EqualFold(rep.NumeroSerieDetectado, rep.Hostname)) &&
			prev.NumeroSerieDetectado != "" && !strings.EqualFold(prev.NumeroSerieDetectado, prev.Hostname) {
			rep.NumeroSerieDetectado = prev.NumeroSerieDetectado
			rep.AssetTagDetectado = prev.AssetTagDetectado
		}
		if (rep.CPUModelo == "" || rep.CPUModelo == "Desconocido") && prev.CPUModelo != "" && prev.CPUModelo != "Desconocido" {
			rep.CPUModelo = prev.CPUModelo
			rep.CPUNucleos = prev.CPUNucleos
			rep.CPUHilos = prev.CPUHilos
			rep.CPUFrecuenciaMHz = prev.CPUFrecuenciaMHz
			rep.CPUSocket = prev.CPUSocket
		}
		if rep.RAMTotalGB <= 0 && prev.RAMTotalGB > 0 {
			rep.RAMTotalGB = prev.RAMTotalGB
			rep.RAMDetalleSlots = prev.RAMDetalleSlots
		}
		if (rep.SistemaOperativo == "" || rep.SistemaOperativo == "Desconocido") && prev.SistemaOperativo != "" && prev.SistemaOperativo != "Desconocido" {
			rep.SistemaOperativo = prev.SistemaOperativo
			rep.OSBuildVersion = prev.OSBuildVersion
			rep.OSArquitectura = prev.OSArquitectura
			rep.OSFechaInstalacion = prev.OSFechaInstalacion
		}
		if (rep.Fabricante == "" || rep.Fabricante == "Genérico") && prev.Fabricante != "" && prev.Fabricante != "Genérico" {
			rep.Fabricante = prev.Fabricante
			rep.ModeloEquipo = prev.ModeloEquipo
			rep.PlacaBase = prev.PlacaBase
			rep.BIOSVersion = prev.BIOSVersion
			rep.GPUNombre = prev.GPUNombre
			rep.GPUVRAMMB = prev.GPUVRAMMB
			rep.GPUResolucion = prev.GPUResolucion
		}
	}

	a.mu.Lock()
	a.lastReport = rep
	a.lastSync = time.Now().Format("2006-01-02 15:04:05")
	a.mu.Unlock()

	nodeName := cfg.PuntoDistribucionNom
	if nodeName == "" {
		nodeName = "Punto de Distribución"
	}

	sent := a.postReport(a.ingestURL(), rep)
	if sent {
		a.mu.Lock()
		a.activeNode = fmt.Sprintf("%s (%s)", nodeName, cfg.PuntoDistribucionURL)
		a.mu.Unlock()
	} else if cfg.FallbackPrincipal {
		centralURL := strings.TrimRight(cfg.ServidorPrincipalURL, "/") + "/sync"
		if a.postReport(centralURL, rep) {
			a.mu.Lock()
			a.activeNode = fmt.Sprintf("%s • Vía Servidor Central", nodeName)
			a.mu.Unlock()
		} else if a.postReport("http://localhost:3000/api/v1/agente-arkora/sync", rep) {
			a.mu.Lock()
			a.activeNode = fmt.Sprintf("%s • Sincronizado", nodeName)
			a.mu.Unlock()
		}
	}

	memory.ForceCompact()
	return rep
}

func (a *AgentRuntime) ingestURL() string {
	a.mu.RLock()
	u := strings.TrimRight(a.cfg.PuntoDistribucionURL, "/")
	a.mu.RUnlock()
	if u == "" {
		return ""
	}
	if strings.Contains(u, "/api/v1/agente-arkora") {
		return u + "/sync"
	}
	return u + "/api/v1/relay/ingest"
}

func (a *AgentRuntime) postReport(url string, rep scanner.TelemetryReport) bool {
	if url == "" {
		return false
	}
	payload, err := json.Marshal(rep)
	if err != nil {
		return false
	}
	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(payload))
	if err != nil {
		return false
	}
	a.mu.RLock()
	tok := a.cfg.TokenAgente
	a.mu.RUnlock()
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Arkora-Agent-Token", tok)

	resp, err := a.client.Do(req)
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body)
	return resp.StatusCode >= 200 && resp.StatusCode < 300
}

// PerformInstallation instala el binario, registra el auto-arranque y registra el Desinstalador en el Panel de Control de Windows.
func (a *AgentRuntime) PerformInstallation(targetDir string, autoStart bool) (string, error) {
	if strings.TrimSpace(targetDir) == "" {
		targetDir = DefaultInstallDir()
	}
	if err := os.MkdirAll(targetDir, 0755); err != nil {
		return "", err
	}

	a.ensureSystemBranding()

	a.mu.RLock()
	cfgCopy := a.cfg
	a.mu.RUnlock()

	// 1. Guardar agent.config.json en el directorio de instalación
	cfgBytes, err := json.MarshalIndent(cfgCopy, "", "  ")
	if err != nil {
		return "", err
	}
	cfgFile := filepath.Join(targetDir, "agent.config.json")
	if err := os.WriteFile(cfgFile, cfgBytes, 0644); err != nil {
		return "", err
	}

	// 2. Copiar el ejecutable actual a %LOCALAPPDATA%\ArkoraAgent\arkora-agent.exe
	exePath, err := os.Executable()
	destExe := filepath.Join(targetDir, "arkora-agent.exe")
	if err == nil && !strings.EqualFold(filepath.Clean(exePath), filepath.Clean(destExe)) {
		if srcData, readErr := os.ReadFile(exePath); readErr == nil {
			_ = os.WriteFile(destExe, srcData, 0755)
		}
	}

	// 3. Registrar auto-inicio en segundo plano en el Registro de Windows (API Win32 directa, cero consolas CMD/reg.exe)
	if autoStart {
		runCmd := fmt.Sprintf(`"%s" -daemon -config "%s"`, destExe, cfgFile)
		_ = systray.SetAutoStartRegistry("ArkoraAgentTI", runCmd)
	}

	// 4. Registrar en el Panel de Control de Windows (API Win32 directa, cero consolas CMD/reg.exe)
	displayName := fmt.Sprintf("Agente Arkora TI - %s", cfgCopy.NombrePerfil)
	publisher := cfgCopy.NombreInstitucion
	if strings.TrimSpace(publisher) == "" {
		publisher = "Arkora TI"
	}
	uninstallCmd := fmt.Sprintf(`"%s" -uninstall`, destExe)
	quietUninstallCmd := fmt.Sprintf(`"%s" -uninstall -quiet`, destExe)
	displayIcon := fmt.Sprintf(`%s,0`, destExe)

	_ = systray.RegisterWindowsUninstaller(
		"ArkoraAgentTI",
		map[string]string{
			"DisplayName":          displayName,
			"DisplayVersion":       cfgCopy.VersionAgente,
			"Publisher":            publisher,
			"DisplayIcon":          displayIcon,
			"InstallLocation":      targetDir,
			"UninstallString":      uninstallCmd,
			"QuietUninstallString": quietUninstallCmd,
		},
		map[string]uint32{
			"NoModify":      1,
			"NoRepair":      1,
			"EstimatedSize": 6200,
		},
	)

	a.mu.Lock()
	a.installDir = targetDir
	a.mu.Unlock()

	return targetDir, nil
}

// PerformUninstall elimina el auto-arranque, la entrada del Panel de Control de Windows y los archivos instalados sin abrir ventanas de consola.
func (a *AgentRuntime) PerformUninstall() error {
	// 0. Notificar al Servidor Central que el Agente fue desinstalado de este equipo
	a.notifyServerUninstall()

	targetDir := DefaultInstallDir()

	// 1. Eliminar auto-arranque del Registro de Windows por API Win32 nativa (0 ventanas)
	systray.RemoveAutoStartRegistry("ArkoraAgentTI")

	// 2. Eliminar del Panel de Control de Windows por API Win32 nativa (0 ventanas)
	systray.UnregisterWindowsUninstaller("ArkoraAgentTI")

	// 3. Eliminar inmediatamente agent.config.json
	cfgFile := filepath.Join(targetDir, "agent.config.json")
	_ = os.Remove(cfgFile)

	// 4. Limpieza silenciosa en segundo plano (CREATE_NO_WINDOW | DETACHED_PROCESS)
	systray.ScheduleSilentUninstallCleanup("arkora-agent.exe", os.Getpid(), targetDir)

	return nil
}

// notifyServerUninstall notifica al Servidor Central para que el equipo sea removido del panel activo al desinstalarse.
func (a *AgentRuntime) notifyServerUninstall() {
	a.mu.RLock()
	cfg := a.cfg
	rep := a.lastReport
	a.mu.RUnlock()

	host := rep.Hostname
	if host == "" {
		host, _ = os.Hostname()
	}

	payload := map[string]string{
		"token_agente":           cfg.TokenAgente,
		"hostname":               host,
		"numero_serie_detectado": rep.NumeroSerieDetectado,
		"asset_tag_detectado":    rep.AssetTagDetectado,
	}
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}

	urls := []string{
		strings.TrimRight(cfg.ServidorPrincipalURL, "/") + "/sync/uninstall",
		"http://localhost:3000/api/v1/agente-arkora/sync/uninstall",
	}
	client := &http.Client{Timeout: 3 * time.Second}
	for _, u := range urls {
		req, rErr := http.NewRequest(http.MethodPost, u, bytes.NewReader(data))
		if rErr == nil {
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("X-Arkora-Agent-Token", cfg.TokenAgente)
			resp, dErr := client.Do(req)
			if dErr == nil {
				_ = resp.Body.Close()
				if resp.StatusCode >= 200 && resp.StatusCode < 300 {
					return
				}
			}
		}
	}
}

func (a *AgentRuntime) renderFaviconHTML() string {
	a.mu.RLock()
	logo := strings.TrimSpace(a.cfg.LogoSistema)
	a.mu.RUnlock()
	if logo != "" {
		return fmt.Sprintf(`<link rel="icon" href="%s" />`, logo)
	}
	return `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='8' fill='%230078d4'/><text x='32' y='44' font-family='Segoe UI,sans-serif' font-size='36' font-weight='900' fill='white' text-anchor='middle'>A</text></svg>" />`
}

func (a *AgentRuntime) renderBrandHTML() string {
	a.mu.RLock()
	inst := a.cfg.NombreInstitucion
	logo := strings.TrimSpace(a.cfg.LogoSistema)
	perfil := a.cfg.NombrePerfil
	ver := a.cfg.VersionAgente
	a.mu.RUnlock()

	if strings.TrimSpace(inst) == "" {
		inst = "ARKORA TI"
	}
	if logo != "" {
		return fmt.Sprintf(`<div style="display:flex;align-items:center;gap:10px">
			<img src="%s" alt="Logo" style="height:32px;max-width:125px;object-fit:contain;background:#ffffff;padding:3px 6px;border-radius:4px;border:1px solid #edebe9;box-shadow:0 1px 2px rgba(0,0,0,0.04)" />
			<div>
				<div style="font-size:13.5px;font-weight:700;color:#1a1c1c;letter-spacing:-0.01em">%s</div>
				<div style="font-size:10.5px;color:#0078d4;font-weight:600">%s • v%s</div>
			</div>
		</div>`, logo, html.EscapeString(inst), html.EscapeString(perfil), html.EscapeString(ver))
	}
	return fmt.Sprintf(`<div style="display:flex;align-items:center;gap:10px">
		<div style="width:32px;height:32px;border-radius:4px;background:#0078d4;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.08)">A</div>
		<div>
			<div style="font-size:13.5px;font-weight:700;color:#1a1c1c;letter-spacing:-0.01em">%s</div>
			<div style="font-size:10.5px;color:#0078d4;font-weight:600">%s • v%s</div>
		</div>
	</div>`, html.EscapeString(inst), html.EscapeString(perfil), html.EscapeString(ver))
}

func (a *AgentRuntime) Handler() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("/api/status", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("ui") == "1" {
			a.mu.Lock()
			a.lastUIPing = time.Now()
			a.mu.Unlock()
		}
		a.mu.RLock()
		rep := a.lastReport
		syncTime := a.lastSync
		node := a.activeNode
		instDir := a.installDir
		cfg := a.cfg
		a.mu.RUnlock()

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":             true,
			"instalado":           a.IsAlreadyInstalled(),
			"perfil":              cfg.NombrePerfil,
			"version":             cfg.VersionAgente,
			"punto_distribucion":  cfg.PuntoDistribucionNom,
			"codigo_distribucion": cfg.PuntoDistribucionCod,
			"nodo_activo":         node,
			"ultima_sync":         syncTime,
			"install_dir":         instDir,
			"memoria_go":          memory.ReadStats(),
			"telemetria":          rep,
			"reglas":              cfg.ReglasSoftware,
		})
	})

	mux.HandleFunc("/api/ui-closed", func(w http.ResponseWriter, r *http.Request) {
		a.mu.Lock()
		a.lastUIPing = time.Time{}
		a.mu.Unlock()
		w.WriteHeader(http.StatusNoContent)
	})

	mux.HandleFunc("/api/open-ui", func(w http.ResponseWriter, r *http.Request) {
		a.mu.RLock()
		port := a.cfg.PuertoPanelLocal
		a.mu.RUnlock()
		if port <= 0 {
			port = 17481
		}
		if a.IsAlreadyInstalled() {
			go systray.OpenAppWindow(fmt.Sprintf("http://127.0.0.1:%d/", port))
		} else {
			go systray.OpenSetupWindow(fmt.Sprintf("http://127.0.0.1:%d/setup", port))
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true}`))
	})

	mux.HandleFunc("/api/update-config", func(w http.ResponseWriter, r *http.Request) {
		var newCfg config.AgentConfig
		if err := json.NewDecoder(r.Body).Decode(&newCfg); err == nil && newCfg.NombrePerfil != "" {
			a.UpdateConfig(newCfg)
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"success": true})
	})

	mux.HandleFunc("/api/scan-now", func(w http.ResponseWriter, r *http.Request) {
		rep := a.ExecuteScanAndSync()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":    true,
			"telemetria": rep,
			"memoria_go": memory.ReadStats(),
		})
	})

	mux.HandleFunc("/api/install", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			InstallDir string `json:"installDir"`
			AutoStart  bool   `json:"autoStart"`
			ServerURL  string `json:"serverUrl"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)

		if s := strings.TrimSpace(body.ServerURL); s != "" {
			a.mu.Lock()
			a.cfg.ServidorPrincipalURL = s
			a.cfg.PuntoDistribucionURL = s
			a.mu.Unlock()
		}

		installedPath, err := a.PerformInstallation(body.InstallDir, body.AutoStart)
		rep := a.ExecuteScanAndSync()
		mem := memory.ReadStats()

		w.Header().Set("Content-Type", "application/json")
		if err != nil {
			_ = json.NewEncoder(w).Encode(map[string]any{
				"success": false,
				"error":   err.Error(),
			})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":     true,
			"install_dir": installedPath,
			"telemetria":  rep,
			"memoria_go":  mem,
		})
	})

	mux.HandleFunc("/api/uninstall", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		err := a.PerformUninstall()
		w.Header().Set("Content-Type", "application/json")
		if err != nil {
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": err.Error()})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"success": true})
		go func() {
			time.Sleep(500 * time.Millisecond)
			systray.RemoveTrayIcon()
			os.Exit(0)
		}()
	})

	mux.HandleFunc("/api/terminal/exec", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Arkora-Pin")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}

		var req struct {
			Shell      string `json:"shell"`
			Command    string `json:"command"`
			Pin        string `json:"pin"`
			TimeoutSec int    `json:"timeout_sec"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadRequest)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": "Payload JSON inválido"})
			return
		}

		a.mu.RLock()
		expectedPin := a.cfg.PinTecnico
		a.mu.RUnlock()

		if strings.TrimSpace(expectedPin) == "" {
			expectedPin = "2026"
		}

		if strings.TrimSpace(req.Pin) != strings.TrimSpace(expectedPin) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": "PIN técnico incorrecto o no autorizado"})
			return
		}

		if strings.TrimSpace(req.Command) == "" {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadRequest)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": "El comando no puede estar vacío"})
			return
		}

		timeout := 30 * time.Second
		if req.TimeoutSec > 0 && req.TimeoutSec <= 120 {
			timeout = time.Duration(req.TimeoutSec) * time.Second
		}

		ctx, cancel := context.WithTimeout(context.Background(), timeout)
		defer cancel()

		var cmd *exec.Cmd
		if strings.ToLower(req.Shell) == "cmd" {
			cmd = exec.CommandContext(ctx, "cmd.exe", "/d", "/c", req.Command)
		} else {
			cmd = exec.CommandContext(ctx, "powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-ExecutionPolicy", "Bypass", "-Command", req.Command)
		}
		scanner.HideWindow(cmd)

		start := time.Now()
		out, err := cmd.CombinedOutput()
		dur := time.Since(start)

		exitCode := 0
		if err != nil {
			if exitErr, ok := err.(*exec.ExitError); ok {
				exitCode = exitErr.ExitCode()
			} else {
				exitCode = 1
			}
		}

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":     exitCode == 0,
			"shell":       req.Shell,
			"command":     req.Command,
			"output":      string(out),
			"exit_code":   exitCode,
			"duration_ms": dur.Milliseconds(),
		})
	})

	// ESCRITORIO REMOTO: Información de Pantalla
	mux.HandleFunc("/api/remote/info", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		size := remotedesktop.GetScreenSize()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success": true,
			"width":   size.Width,
			"height":  size.Height,
		})
	})

	// ESCRITORIO REMOTO: Captura de Pantalla en Vivo (JPEG)
	mux.HandleFunc("/api/remote/screen", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")

		a.mu.RLock()
		expectedPin := a.cfg.PinTecnico
		a.mu.RUnlock()
		if expectedPin == "" {
			expectedPin = "2026"
		}

		pin := r.URL.Query().Get("pin")
		if pin == "" {
			pin = r.Header.Get("X-Arkora-Pin")
		}
		if pin != expectedPin {
			http.Error(w, "PIN técnico incorrecto", http.StatusUnauthorized)
			return
		}

		maxW, _ := strconv.Atoi(r.URL.Query().Get("w"))
		maxH, _ := strconv.Atoi(r.URL.Query().Get("h"))
		qual, _ := strconv.Atoi(r.URL.Query().Get("q"))
		if qual <= 0 {
			qual = 65
		}

		jpgBytes, wScr, hScr, err := remotedesktop.CaptureScreenJPEG(maxW, maxH, qual)
		if err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusInternalServerError)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": err.Error()})
			return
		}

		w.Header().Set("Content-Type", "image/jpeg")
		w.Header().Set("X-Screen-Width", strconv.Itoa(wScr))
		w.Header().Set("X-Screen-Height", strconv.Itoa(hScr))
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(jpgBytes)
	})

	// ESCRITORIO REMOTO: Ejecución de Eventos de Mouse y Teclado
	mux.HandleFunc("/api/remote/input", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Arkora-Pin")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}

		var payload struct {
			Pin   string                   `json:"pin"`
			Event remotedesktop.InputEvent `json:"event"`
		}
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadRequest)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": "JSON payload inválido"})
			return
		}

		a.mu.RLock()
		expectedPin := a.cfg.PinTecnico
		a.mu.RUnlock()
		if expectedPin == "" {
			expectedPin = "2026"
		}

		pin := payload.Pin
		if pin == "" {
			pin = r.Header.Get("X-Arkora-Pin")
		}
		if pin != expectedPin {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": "PIN técnico incorrecto"})
			return
		}

		err := remotedesktop.ExecuteInput(payload.Event)
		w.Header().Set("Content-Type", "application/json")
		if err != nil {
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": err.Error()})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"success": true})
	})

	// ASISTENTE DE INSTALACIÓN (/setup)
	mux.HandleFunc("/setup", func(w http.ResponseWriter, r *http.Request) {
		a.ensureSystemBranding()
		if a.IsAlreadyInstalled() && r.URL.Query().Get("reinstall") != "1" {
			http.Redirect(w, r, "/", http.StatusFound)
			return
		}
		a.mu.Lock()
		a.lastUIPing = time.Now()
		cfg := a.cfg
		a.mu.Unlock()

		distLabel := cfg.PuntoDistribucionNom
		if distLabel == "" {
			distLabel = cfg.PuntoDistribucionURL
		} else if cfg.PuntoDistribucionCod != "" {
			distLabel = fmt.Sprintf("%s (%s)", cfg.PuntoDistribucionNom, cfg.PuntoDistribucionCod)
		}

		out := setupWizardHTML
		out = strings.ReplaceAll(out, "{{PERFIL_NAME}}", html.EscapeString(cfg.NombrePerfil))
		out = strings.ReplaceAll(out, "{{FAVICON}}", a.renderFaviconHTML())
		out = strings.ReplaceAll(out, "{{BRAND_HTML}}", a.renderBrandHTML())
		out = strings.ReplaceAll(out, "{{VERSION}}", html.EscapeString(cfg.VersionAgente))
		out = strings.ReplaceAll(out, "{{DIST_LABEL}}", html.EscapeString(distLabel))
		out = strings.ReplaceAll(out, "{{DIST_URL}}", html.EscapeString(cfg.PuntoDistribucionURL))
		out = strings.ReplaceAll(out, "{{RAM_LIMIT}}", strconv.FormatInt(cfg.LimiteRamMB, 10))
		out = strings.ReplaceAll(out, "{{SCAN_INTERVAL}}", strconv.Itoa(cfg.IntervaloEscaneoMin))
		out = strings.ReplaceAll(out, "{{INSTALL_DIR_ESCAPED}}", strings.ReplaceAll(DefaultInstallDir(), `\`, `\\`))
		out = strings.ReplaceAll(out, "{{INSTALL_DIR}}", html.EscapeString(DefaultInstallDir()))

		w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(out))
	})

	// Apagado limpio cuando una nueva versión del instalador o demonio reemplaza el servicio local
	mux.HandleFunc("/api/shutdown", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true}`))
		go func() {
			time.Sleep(120 * time.Millisecond)
			os.Exit(0)
		}()
	})

	// PANEL LOCAL EN BARRA DE TAREAS (/)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		a.ensureSystemBranding()
		a.mu.Lock()
		a.lastUIPing = time.Now()
		rep := a.lastReport
		node := a.activeNode
		syncTime := a.lastSync
		cfg := a.cfg
		a.mu.Unlock()

		if rep.Hostname == "" {
			rep = a.ExecuteScanAndSync()
			a.mu.RLock()
			node = a.activeNode
			syncTime = a.lastSync
			a.mu.RUnlock()
		}
		mem := memory.ReadStats()

		dataPayload := map[string]any{
			"telemetria": rep,
			"cfg":        cfg,
			"mem":        mem,
			"syncTime":   syncTime,
			"activeNode": node,
		}
		jsonBytes, _ := json.Marshal(dataPayload)

		assetTag := strings.TrimSpace(rep.AssetTagDetectado)
		if assetTag == "" {
			assetTag = "05-06560"
		}

		out := panelHTML
		out = strings.ReplaceAll(out, "{{HOSTNAME}}", html.EscapeString(rep.Hostname))
		out = strings.ReplaceAll(out, "{{ASSET_TAG}}", html.EscapeString(assetTag))
		out = strings.ReplaceAll(out, "{{FAVICON}}", a.renderFaviconHTML())
		out = strings.ReplaceAll(out, "{{BRAND_HTML}}", a.renderBrandHTML())
		out = strings.ReplaceAll(out, "{{AGENT_DATA_JSON}}", string(jsonBytes))

		w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(out))
	})

	return mux
}

const setupWizardHTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Instalador • {{PERFIL_NAME}}</title>
{{FAVICON}}
<style>
  * { box-sizing: border-box; }
  html, body {
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: #faf9f8;
    color: #1a1c1c;
    margin: 0;
    padding: 0;
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    user-select: none;
    overflow: hidden;
  }
  .header {
    background: #ffffff;
    padding: 10px 18px;
    border-bottom: 1px solid #edebe9;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  .steps-bar { display: flex; gap: 5px; }
  .step-dot {
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    background: #f3f2f1;
    color: #605e5c;
    border: 1px solid #edebe9;
  }
  .step-dot.active {
    background: #0078d4;
    color: #ffffff;
    border-color: #0078d4;
  }
  .content { flex: 1; min-height: 0; padding: 14px 18px; overflow: hidden; display: flex; flex-direction: column; justify-content: center; }
  .step-pane { display: none; }
  .step-pane.active { display: block; }
  .card {
    background: #ffffff;
    border: 1px solid #edebe9;
    border-radius: 6px;
    padding: 14px 16px;
    margin-bottom: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .lbl { font-size: 10px; color: #605e5c; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
  .val { font-size: 12px; font-weight: 700; color: #1a1c1c; margin-top: 3px; word-break: break-all; }
  .input {
    width: 100%;
    height: 32px;
    background: #ffffff;
    border: 1px solid #c0c7d4;
    color: #1a1c1c;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 500;
    margin-top: 5px;
    outline: none;
  }
  .input:focus { border-color: #0078d4; }
  .chk-row {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 12px;
    background: #ffffff;
    border: 1px solid #edebe9;
    border-radius: 6px;
    margin-bottom: 7px;
    font-size: 11.5px;
    color: #1a1c1c;
    cursor: pointer;
  }
  .footer {
    padding: 10px 18px;
    background: #faf9f8;
    border-top: 1px solid #edebe9;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }
  .btn {
    height: 32px;
    border: none;
    padding: 0 14px;
    border-radius: 4px;
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: all 0.15s;
  }
  .btn-primary { background: #0078d4; color: #ffffff; }
  .btn-primary:hover { background: #005faa; }
  .btn-outline { background: #ffffff; color: #1a1c1c; border: 1px solid #c0c7d4; }
  .btn-outline:hover { background: #f4f3f2; }
  .btn-success { background: #107c10; color: #ffffff; }
  .btn-success:hover { background: #0b5a0b; }
  .progress-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11.5px;
    font-weight: 700;
    color: #1a1c1c;
    margin-bottom: 6px;
  }
  .progress-wrap {
    height: 8px;
    background: #f3f2f1;
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 10px;
  }
  .progress-bar {
    height: 100%;
    width: 8%;
    border-radius: 999px;
    background: #0078d4;
    transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
</style>
</head>
<body>
  <div class="header">
    {{BRAND_HTML}}
    <div class="steps-bar">
      <span id="dot-1" class="step-dot active">1. Perfil</span>
      <span id="dot-2" class="step-dot">2. Destino</span>
      <span id="dot-3" class="step-dot">3. Instalar</span>
      <span id="dot-4" class="step-dot">4. Listo</span>
    </div>
  </div>

  <div class="content">
    <div id="step-1" class="step-pane active">
      <div class="card grid2">
        <div>
          <div class="lbl">Perfil del Agente</div>
          <div class="val">{{PERFIL_NAME}} (v{{VERSION}})</div>
        </div>
        <div>
          <div class="lbl">Punto de Distribución</div>
          <div class="val" style="color:#0078d4">{{DIST_LABEL}}</div>
        </div>
        <div>
          <div class="lbl">Servidor Central / Nodo</div>
          <div class="val">{{DIST_URL}}</div>
        </div>
        <div>
          <div class="lbl">Consumo RAM y Frecuencia</div>
          <div class="val" style="color:#107c10">&le; {{RAM_LIMIT}} MB • Cada {{SCAN_INTERVAL}} min</div>
        </div>
      </div>
      <div class="card" style="background:#eff6fc;border-color:#c7e0f4;padding:10px 14px;display:flex;align-items:center;gap:10px;margin-bottom:0">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0078d4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <div style="font-size:11px;color:#004883;font-weight:600;line-height:1.35">
          Servicio nativo ligero con icono en la Bandeja del Sistema (System Tray), inventario SMBIOS Asset Tag y soporte remoto integrado.
        </div>
      </div>
    </div>

    <div id="step-2" class="step-pane">
      <div class="card">
        <div class="lbl">Directorio Local de Instalación</div>
        <input id="inp-dir" class="input" type="text" value="{{INSTALL_DIR_ESCAPED}}" />
      </div>
      <label class="chk-row">
        <input id="chk-bg" type="checkbox" checked disabled />
        <span><b>Icono en Bandeja del Sistema (System Tray) y Panel de Control Windows</b></span>
      </label>
      <label class="chk-row" style="margin-bottom:0">
        <input id="chk-autostart" type="checkbox" checked />
        <span><b>Iniciar servicio automáticamente al encender Windows</b></span>
      </label>
    </div>

    <div id="step-3" class="step-pane">
      <div class="card" style="margin-bottom:0">
        <div class="progress-head">
          <span id="prog-stage">Preparando instalación del servicio...</span>
          <span id="prog-pct" style="color:#0078d4;font-family:monospace">15%</span>
        </div>
        <div class="progress-wrap">
          <div id="prog-bar" class="progress-bar" style="width:15%"></div>
        </div>
        <div id="prog-log" style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:10px 12px;font-family:Consolas,monospace;font-size:11px;color:#404752;line-height:1.55">
          Iniciando asistente de despliegue Arkora TI...
        </div>
      </div>
    </div>

    <div id="step-4" class="step-pane">
      <div class="card grid2" style="border-color:#a8e0a4;border-left:3px solid #107c10;background:#ffffff;margin-bottom:0">
        <div>
          <div class="lbl">Equipo (Hostname)</div>
          <div id="res-host" class="val">-</div>
        </div>
        <div>
          <div class="lbl">Asset Tag / Serie BIOS</div>
          <div id="res-serial" class="val" style="color:#0078d4;font-family:monospace">-</div>
        </div>
        <div>
          <div class="lbl">Memoria Go en Uso</div>
          <div id="res-ram" class="val" style="color:#107c10">-</div>
        </div>
        <div>
          <div class="lbl">Ruta Instalada</div>
          <div id="res-dir" class="val" style="font-size:11px">{{INSTALL_DIR}}</div>
        </div>
      </div>
    </div>
  </div>

  <div class="footer">
    <div style="font-size:11px;color:#605e5c;font-weight:600;display:flex;align-items:center;gap:5px">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0078d4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
      Instalador Agente Arkora TI
    </div>
    <div style="display:flex;gap:8px">
      <button id="btn-back" class="btn btn-outline" style="display:none" onclick="goStep(1)">Atrás</button>
      <button id="btn-next" class="btn btn-primary" onclick="nextStep()">Siguiente &rarr;</button>
    </div>
  </div>

<script>
(function() {
  try {
    const bc = new BroadcastChannel('arkora_agent_ui_singleton');
    let isPrimary = true;
    bc.onmessage = (ev) => {
      if (ev.data === 'WHO_IS_OPEN' && isPrimary) {
        bc.postMessage('I_AM_OPEN');
        try { window.focus(); } catch (e) {}
      } else if (ev.data === 'I_AM_OPEN') {
        isPrimary = false;
        window.close();
      }
    };
    bc.postMessage('WHO_IS_OPEN');
  } catch (e) {}
  window.addEventListener('pagehide', () => {
    try { navigator.sendBeacon('/api/ui-closed'); } catch (e) {}
  });
  setInterval(() => {
    fetch('/api/status?ui=1', { cache: 'no-store' }).catch(() => {});
  }, 2000);
})();

let currentStep = 1;
function setProgress(pct, stageText) {
  const bar = document.getElementById('prog-bar');
  const pctEl = document.getElementById('prog-pct');
  const stgEl = document.getElementById('prog-stage');
  if (bar) bar.style.width = pct + '%';
  if (pctEl) pctEl.textContent = pct + '%';
  if (stgEl && stageText) stgEl.textContent = stageText;
}

function goStep(s) {
  currentStep = s;
  for (let i = 1; i <= 4; i++) {
    document.getElementById('step-' + i).className = (i === s) ? 'step-pane active' : 'step-pane';
    document.getElementById('dot-' + i).className = (i === s) ? 'step-dot active' : 'step-dot';
  }
  const btnBack = document.getElementById('btn-back');
  const btnNext = document.getElementById('btn-next');
  if (s === 1) {
    btnBack.style.display = 'none';
    btnNext.style.display = 'inline-flex';
    btnNext.className = 'btn btn-primary';
    btnNext.innerHTML = 'Siguiente &rarr;';
  } else if (s === 2) {
    btnBack.style.display = 'inline-flex';
    btnNext.style.display = 'inline-flex';
    btnNext.className = 'btn btn-success';
    btnNext.innerHTML = 'Instalar Ahora';
  } else if (s === 3) {
    btnBack.style.display = 'none';
    btnNext.style.display = 'none';
  } else if (s === 4) {
    btnBack.style.display = 'inline-flex';
    btnBack.innerHTML = 'Cerrar';
    btnBack.onclick = () => window.close();
    btnNext.style.display = 'inline-flex';
    btnNext.className = 'btn btn-primary';
    btnNext.innerHTML = 'Abrir Panel de Control';
    btnNext.onclick = () => {
      try {
        window.resizeTo(1080, 680);
        window.moveTo(Math.max(0, (screen.availWidth - 1080) / 2), Math.max(0, (screen.availHeight - 680) / 2));
      } catch (e) {}
      window.location.href = '/';
    };
  }
}

async function nextStep() {
  if (currentStep === 1) { goStep(2); return; }
  if (currentStep === 2) {
    goStep(3);
    const log = document.getElementById('prog-log');
    setProgress(22, 'Registrando servicio en Windows y System Tray...');
    log.innerHTML = '&bull; Copiando ejecutable y registrando icono en Bandeja del Sistema...<br>';
    await new Promise(r => setTimeout(r, 220));
    setProgress(58, 'Auditando Hardware SMBIOS, Asset Tag y Discos...');
    log.innerHTML += '&bull; Escaneando Hardware (CPU-Z, GPU-Z, Asset Tag, RAM y Software)...<br>';
    try {
      const res = await fetch('/api/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          installDir: document.getElementById('inp-dir').value,
          autoStart: document.getElementById('chk-autostart').checked
        })
      });
      const data = await res.json();
      setProgress(100, 'Instalación completada exitosamente');
      log.innerHTML += '&bull; Sincronización con Punto de Distribución completada (100%).';
      await new Promise(r => setTimeout(r, 260));
      if (data.telemetria) {
        document.getElementById('res-host').textContent = data.telemetria.hostname || '-';
        const tag = data.telemetria.asset_tag_detectado || '';
        const sn = data.telemetria.numero_serie_detectado || '-';
        document.getElementById('res-serial').textContent = tag ? (tag + ' • ' + sn) : sn;
      }
      if (data.memoria_go) {
        document.getElementById('res-ram').textContent = (data.memoria_go.alloc_mb || 0.25).toFixed(2) + ' MB / ' + data.memoria_go.limit_mb + ' MB';
      }
      if (data.install_dir) {
        document.getElementById('res-dir').textContent = data.install_dir;
      }
      goStep(4);
    } catch (e) {
      log.innerHTML += '<br><span style="color:#e11d48">Error: ' + e + '</span>';
    }
  }
}
</script>
</body>
</html>`

const panelHTML = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Panel de Control • {{ASSET_TAG}} • {{HOSTNAME}}</title>
{{FAVICON}}
<style>
* { box-sizing: border-box; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
html, body {
  font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  background: #faf9f8;
  color: #1a1c1c;
  margin: 0;
  padding: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  user-select: none;
}
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 16px;
  background: #ffffff;
  border-bottom: 1px solid #edebe9;
  flex-shrink: 0;
}
.top-bar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 700;
  color: #1a1c1c;
}
.shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 10px 14px;
  gap: 8px;
  overflow: hidden;
  background: #faf9f8;
}
.ico {
  width: 13px;
  height: 13px;
  stroke: currentColor;
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  flex-shrink: 0;
}
.ico-sm {
  width: 11.5px;
  height: 11.5px;
  stroke: currentColor;
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  flex-shrink: 0;
}
.ico-md {
  width: 15px;
  height: 15px;
  stroke: currentColor;
  stroke-width: 2.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  flex-shrink: 0;
}
/* 1. HERO BANNER (Level 1 Enterprise Surface) */
.hero {
  position: relative;
  overflow: hidden;
  border-radius: 6px;
  border: 1px solid #edebe9;
  border-left: 3px solid #0078d4;
  background: #ffffff;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.hero-left {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
}
.hero-pc-box {
  width: 60px;
  height: 44px;
  background: #faf9f8;
  border: 1px solid #edebe9;
  border-radius: 6px;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.hero-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  white-space: nowrap;
}
.hero-host {
  font-size: 17px;
  font-weight: 700;
  color: #1a1c1c;
  letter-spacing: -0.01em;
}
.online-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #dff6dd;
  border: 1px solid #a8e0a4;
  color: #107c10;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  flex-shrink: 0;
}
.hero-sub {
  font-size: 11px;
  color: #605e5c;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hero-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  overflow: hidden;
  white-space: nowrap;
}
.meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #faf9f8;
  border: 1px solid #edebe9;
  color: #404752;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  max-width: 210px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.hero-kpis {
  position: relative;
  z-index: 2;
  background: #faf9f8;
  border: 1px solid #edebe9;
  border-radius: 6px;
  padding: 7px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.kpi-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.kpi-sep {
  width: 1px;
  height: 26px;
  background: #edebe9;
}
.kpi-icon {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kpi-val {
  font-size: 12px;
  font-weight: 700;
  color: #1a1c1c;
  line-height: 1.15;
  white-space: nowrap;
}
.kpi-lbl {
  font-size: 10px;
  font-weight: 600;
  color: #605e5c;
  white-space: nowrap;
}

/* 2. ENTERPRISE TABS BAR (6px container, 4px items) */
.nav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}
.tabs {
  background: #f4f3f2;
  border: 1px solid #edebe9;
  border-radius: 6px;
  padding: 3px;
  display: flex;
  align-items: center;
  gap: 3px;
  flex: 1;
  overflow-x: auto;
}
.tab-btn {
  background: transparent;
  color: #605e5c;
  border: none;
  border-radius: 4px;
  padding: 5px 11px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all 0.15s ease;
  white-space: nowrap;
}
.tab-btn:hover {
  color: #1a1c1c;
  background: rgba(255, 255, 255, 0.75);
}
.tab-btn.active {
  background: #0078d4;
  color: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.tab-badge {
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  padding: 0 5px;
  background: #e3e2e1;
  color: #404752;
}
.tab-btn.active .tab-badge {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.btn-refresh {
  height: 32px;
  background: #ffffff;
  color: #1a1c1c;
  border: 1px solid #c0c7d4;
  border-radius: 4px;
  padding: 0 12px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all 0.15s;
  flex-shrink: 0;
}
.btn-refresh:hover {
  background: #f4f3f2;
  border-color: #8a8886;
  color: #0078d4;
}

/* 3. MAIN WORKSPACE & BENTO GRID (Level 1 6px Cards) */
.main {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.pane {
  display: none;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  animation: fadeIn 0.15s ease-in-out;
}
.pane.active {
  display: flex;
}
.bento-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: 1.38fr 1fr;
  gap: 10px;
  height: 100%;
  min-height: 0;
}
.bento-card {
  background: #ffffff;
  border: 1px solid #edebe9;
  border-radius: 6px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.bento-card.sec-card {
  background: #ffffff;
  border-color: #a8e0a4;
  border-left: 3px solid #107c10;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid #edebe9;
}
.card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #1a1c1c;
}
.card-badge-icon {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}
.link-btn {
  background: transparent;
  border: none;
  color: #0078d4;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}
.link-btn:hover { text-decoration: underline; }

/* Info list inside Card 1 (Identical to PanelLocalPreviewModal.tsx: icon + label left, value right) */
.info-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  margin: auto 0;
}
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.info-k {
  color: #605e5c;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}
.info-v {
  color: #1a1c1c;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: right;
  max-width: 175px;
}

/* Ring charts inside Card 3 */
.rings-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  align-items: center;
  margin: auto 0;
  padding-top: 4px;
}
.ring-col {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ring-wrap {
  position: relative;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ring-wrap svg {
  transform: rotate(-90deg);
}
.ring-pct {
  position: absolute;
  font-size: 12px;
  font-weight: 700;
  color: #1a1c1c;
}
.ring-lbl {
  font-size: 11px;
  font-weight: 600;
  color: #404752;
  margin-top: 2px;
}

/* Software icons row inside Card 5 (6px Enterprise tinted boxes with SVG icons) */
.sw-icons-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
  align-items: start;
  margin: auto 0;
  padding-top: 4px;
}
.sw-icon-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  cursor: pointer;
}
.sw-box {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s;
}
.sw-icon-item:hover .sw-box {
  border-color: #0078d4 !important;
}
.sw-short {
  font-size: 10px;
  font-weight: 600;
  color: #404752;
  margin-top: 4px;
  line-height: 1.15;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

/* Secondary tabs cards */
.card {
  background: #ffffff;
  border: 1px solid #edebe9;
  border-radius: 6px;
  padding: 10px 14px;
  margin-bottom: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.label { font-size: 10px; color: #605e5c; font-weight: 600; }
.val { font-size: 11px; font-weight: 700; color: #1a1c1c; margin-top: 2px; word-break: break-word; }
.badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; }
.btn { height: 32px; background: #0078d4; color: #fff; border: none; padding: 0 13px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; transition: all 0.15s; display: inline-flex; align-items: center; gap: 6px; }
.btn:hover { background: #005faa; }
.btn-outline { height: 32px; background: #ffffff; color: #1a1c1c; border: 1px solid #c0c7d4; padding: 0 12px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; transition: all 0.15s; display: inline-flex; align-items: center; gap: 6px; }
.btn-outline:hover { background: #f4f3f2; border-color: #8a8886; }
.btn-danger { height: 32px; background: #ba1a1a; color: #ffffff; border: none; padding: 0 12px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; transition: all 0.15s; display: inline-flex; align-items: center; gap: 6px; }
.btn-danger:hover { background: #93000a; }
.search-inp {
  width: 100%;
  height: 32px;
  background: #ffffff;
  border: 1px solid #c0c7d4;
  color: #1a1c1c;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  outline: none;
}
.search-inp:focus { border-color: #0078d4; }
.sw-table-wrapper {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: 1px solid #edebe9;
  border-radius: 6px;
  background: #ffffff;
}
table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
th { text-align: left; padding: 7px 12px; background: #faf9f8; color: #605e5c; font-size: 10px; font-weight: 700; text-transform: uppercase; position: sticky; top: 0; z-index: 10; border-bottom: 1px solid #edebe9; }
td { padding: 6px 12px; border-bottom: 1px solid #edebe9; color: #1a1c1c; }
tr:hover td { background: #f5f5f5; }
.term-box {
  background: #141515;
  color: #4ade80;
  font-family: Consolas, monospace;
  font-size: 11.5px;
  padding: 10px;
  border-radius: 6px;
  border: 1px solid #2f3130;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  white-space: pre-wrap;
  user-select: text;
  margin: 0;
}
.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #faf9f8;
  border-top: 1px solid #edebe9;
  flex-shrink: 0;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(2px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { display: inline-block; animation: spin 0.9s linear infinite; }
</style>
<script id="agent-data" type="application/json">{{AGENT_DATA_JSON}}</script>
</head><body>

<!-- 0. CABECERA ESTÁNDAR DEL PANEL DE CONTROL -->
<div class="top-bar">
  <div class="top-bar-title">
    <span id="window-title-txt">Panel de Control • {{ASSET_TAG}} • {{HOSTNAME}}</span>
  </div>
  <span id="top-tag-badge" style="font-size:10.5px;font-weight:700;font-family:monospace;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:2px 8px;border-radius:4px">{{ASSET_TAG}}</span>
</div>

<div class="shell">
  <!-- 1. BANNER HERO SUPERIOR LEVEL 1 ENTERPRISE -->
  <div class="hero">
    <div class="hero-left">
      <!-- Ilustración Corporativa de Estación de Trabajo -->
      <div class="hero-pc-box">
        <svg viewBox="0 0 120 82" style="width:100%;height:100%">
          <rect x="14" y="6" width="92" height="58" rx="4" fill="#1a1c1c" stroke="#605e5c" stroke-width="2" />
          <rect x="18" y="10" width="84" height="50" rx="2" fill="#0078d4" />
          <rect x="24" y="16" width="34" height="18" rx="2" fill="#ffffff" fill-opacity="0.22" />
          <rect x="62" y="16" width="34" height="18" rx="2" fill="#ffffff" fill-opacity="0.14" />
          <rect x="24" y="38" width="72" height="14" rx="2" fill="#ffffff" fill-opacity="0.18" />
          <path d="M4 64H116L110 72H10L4 64Z" fill="#e3e2e1" stroke="#8a8886" stroke-width="1.2" />
          <rect x="48" y="64" width="24" height="2.5" rx="1" fill="#605e5c" />
        </svg>
      </div>

      <div style="min-width:0;flex:1">
        <div class="hero-title-row">
          <span id="hero-host" class="hero-host">{{HOSTNAME}}</span>
          <span class="online-pill">
            <svg class="ico-sm" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            En Línea
          </span>
          <span id="hero-tag-pill" style="display:inline-flex;align-items:center;background:#eff6fc;border:1px solid #c7e0f4;color:#0078d4;font-size:11px;font-weight:700;font-family:monospace;padding:2px 8px;border-radius:4px;flex-shrink:0">{{ASSET_TAG}}</span>
          <span id="sync-time" class="hero-sub">Última conexión: Hoy</span>
        </div>
        <div class="hero-pills">
          <span class="meta-pill">
            <span id="hero-inst-ico" style="display:inline-flex;align-items:center">
              <svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
            </span>
            <span id="hero-inst-name">Diaconía FRIF - IFD</span>
          </span>
          <span class="meta-pill">
            <svg class="ico-sm" style="color:#8764b8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            <span id="hero-node" style="overflow:hidden;text-overflow:ellipsis">Oficina Central</span>
          </span>
          <span class="meta-pill">
            <svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span id="hero-user" style="overflow:hidden;text-overflow:ellipsis">-</span>
          </span>
        </div>
      </div>
    </div>

    <div class="hero-kpis">
      <div class="kpi-item">
        <div class="kpi-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
          <svg class="ico-md" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
        </div>
        <div>
          <div id="kpi-cpu" class="kpi-val">Core i5</div>
          <div id="kpi-cpu-sub" class="kpi-lbl">CPU (4C/4T)</div>
        </div>
      </div>
      <div class="kpi-sep"></div>
      <div class="kpi-item">
        <div class="kpi-icon" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
          <svg class="ico-md" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
        </div>
        <div>
          <div id="kpi-ram" class="kpi-val">32 GB</div>
          <div class="kpi-lbl">RAM Física</div>
        </div>
      </div>
      <div class="kpi-sep"></div>
      <div class="kpi-item">
        <div class="kpi-icon" style="background:#f3ecf9;color:#8764b8;border:1px solid #d8baff">
          <svg class="ico-md" viewBox="0 0 24 24"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>
        </div>
        <div>
          <div id="kpi-disk" class="kpi-val">476 GB</div>
          <div id="kpi-disk-sub" class="kpi-lbl">SSD</div>
        </div>
      </div>
      <div class="kpi-sep"></div>
      <div class="kpi-item">
        <div class="kpi-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
          <svg class="ico-md" viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
        </div>
        <div>
          <div id="ram-badge" class="kpi-val">LAN</div>
          <div id="ram-badge-lbl" class="kpi-lbl">Red</div>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. BARRA DE PESTAÑAS + BOTÓN ACTUALIZAR -->
  <div class="nav-row">
    <div class="tabs">
      <button class="tab-btn active" onclick="setTab(1)">
        <svg class="ico" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
        Resumen
      </button>
      <button class="tab-btn" onclick="setTab(2)">
        <svg class="ico" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>
        Hardware
        <span id="tab-badge-hw" class="tab-badge">1</span>
      </button>
      <button class="tab-btn" onclick="setTab(4)">
        <svg class="ico" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
        Software
        <span id="tab-badge-sw" class="tab-badge">0</span>
      </button>
      <button class="tab-btn" onclick="setTab(3)">
        <svg class="ico" viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
        Red y Periféricos
      </button>
      <button class="tab-btn" onclick="setTab(5)">
        <svg class="ico" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        Seguridad y Eventos
      </button>
      <button class="tab-btn" onclick="setTab(6)">
        <svg class="ico" viewBox="0 0 24 24"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
        Terminal Web
      </button>
    </div>
    <button id="btn-sync-top" class="btn-refresh" onclick="syncNow(this)">
      <svg class="ico" style="color:#0078d4" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
      Actualizar
    </button>
  </div>

  <!-- 3. CONTENIDO PRINCIPAL -->
  <div class="main">
    <!-- TAB 1: RESUMEN (BENTO GRID DE 6 TARJETAS NIVEL 1) -->
    <div id="pane-1" class="pane active">
      <div class="bento-grid">
        <!-- Tarjeta 1: Información del Equipo -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#0078d4;color:#fff">i</span>
              Información del Equipo
            </div>
            <span id="id-tag" style="font-size:10px;font-weight:700;font-family:monospace;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:2px 7px;border-radius:4px">{{ASSET_TAG}}</span>
          </div>
          <div class="info-list">
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> Nombre del Equipo:</span>
              <span id="id-host" class="info-v" style="font-weight:700">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Dominio:</span>
              <span id="id-dom" class="info-v">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Usuario Actual:</span>
              <span id="id-usr" class="info-v">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg> Dirección IP:</span>
              <span id="id-ip" class="info-v" style="font-family:monospace;font-weight:700">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg> Dirección MAC:</span>
              <span id="id-mac" class="info-v" style="font-family:monospace;color:#404752">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg> Fabricante / Modelo:</span>
              <span id="id-mfg-mdl" class="info-v">-</span>
            </div>
            <div class="info-row">
              <span class="info-k"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg> Serie BIOS:</span>
              <span id="id-sn" class="info-v" style="font-family:monospace;font-weight:700;color:#0078d4">-</span>
            </div>
          </div>
        </div>

        <!-- Tarjeta 2: Sistema Operativo -->
        <div class="bento-card">
          <svg style="position:absolute;right:8px;bottom:8px;width:80px;height:80px;color:#0078d4;opacity:0.06;pointer-events:none" viewBox="0 0 24 24" fill="currentColor">
            <rect x="2" y="2" width="9" height="9" rx="1" />
            <rect x="13" y="2" width="9" height="9" rx="1" />
            <rect x="2" y="13" width="9" height="9" rx="1" />
            <rect x="13" y="13" width="9" height="9" rx="1" />
          </svg>
          <div style="position:relative;z-index:2" class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="6.2" height="6.2" rx="0.8"/><rect x="8.8" y="1" width="6.2" height="6.2" rx="0.8"/><rect x="1" y="8.8" width="6.2" height="6.2" rx="0.8"/><rect x="8.8" y="8.8" width="6.2" height="6.2" rx="0.8"/></svg>
              </span>
              Sistema Operativo
            </div>
          </div>
          <div style="position:relative;z-index:2;margin:auto 0">
            <div id="os-name" style="font-size:13.5px;font-weight:700;color:#1a1c1c;line-height:1.25">Microsoft Windows 11 Pro</div>
            <div id="os-build" style="font-size:11px;font-weight:600;color:#0078d4;margin-top:3px">Versión 24H2</div>
            <div style="margin-top:6px">
              <span id="os-act" class="online-pill" style="font-size:10px;padding:2px 8px">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <span id="os-act-txt">Licencia Activa</span>
              </span>
            </div>
          </div>
          <div style="position:relative;z-index:2;font-size:11px;color:#605e5c;display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:1px solid #edebe9">
            <div style="display:flex;align-items:center;justify-content:space-between"><span>Arquitectura:</span><b id="id-arch" style="color:#1a1c1c">64 bits</b></div>
            <div style="display:flex;align-items:center;justify-content:space-between"><span>Instalación:</span><b id="id-instdate" style="color:#1a1c1c;font-weight:600">-</b></div>
            <div style="display:flex;align-items:center;justify-content:space-between"><span>Tiempo Activo:</span><b id="id-uptime" style="color:#1a1c1c">-</b></div>
          </div>
        </div>

        <!-- Tarjeta 3: Rendimiento en Tiempo Real (3 Anillos + Sparklines con área sombreada) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
                <svg class="ico-sm" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </span>
              Rendimiento en Tiempo Real
            </div>
            <span style="font-size:10px;font-weight:600;color:#605e5c;background:#faf9f8;border:1px solid #edebe9;padding:2px 8px;border-radius:4px">En vivo</span>
          </div>
          <div class="rings-grid">
            <!-- CPU Ring -->
            <div class="ring-col">
              <progress id="prog-cpu" class="sr-only" max="100" value="12">12%</progress>
              <div class="ring-wrap">
                <svg width="56" height="56" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="25" fill="none" stroke="#f3f2f1" stroke-width="5.5" />
                  <circle id="ring-cpu" cx="30" cy="30" r="25" fill="none" stroke="#107c10" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="130" />
                </svg>
                <span id="ring-cpu-txt" class="ring-pct">12%</span>
              </div>
              <span class="ring-lbl">CPU</span>
              <svg width="72" height="20" viewBox="0 0 60 18" fill="none" style="margin-top:2px">
                <path d="M0 14L12 10L24 12L36 6L48 9L60 4V18H0V14Z" fill="#107c10" fill-opacity="0.16" />
                <path d="M0 14L12 10L24 12L36 6L48 9L60 4" stroke="#107c10" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </div>
            <!-- RAM Ring -->
            <div class="ring-col">
              <progress id="prog-ram" class="sr-only" max="100" value="38">38%</progress>
              <div class="ring-wrap">
                <svg width="56" height="56" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="25" fill="none" stroke="#f3f2f1" stroke-width="5.5" />
                  <circle id="ring-ram" cx="30" cy="30" r="25" fill="none" stroke="#0078d4" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="95" />
                </svg>
                <span id="ring-ram-txt" class="ring-pct">38%</span>
              </div>
              <span class="ring-lbl">RAM</span>
              <svg width="72" height="20" viewBox="0 0 60 18" fill="none" style="margin-top:2px">
                <path d="M0 13L12 11L24 8L36 10L48 5L60 7V18H0V13Z" fill="#0078d4" fill-opacity="0.16" />
                <path d="M0 13L12 11L24 8L36 10L48 5L60 7" stroke="#0078d4" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </div>
            <!-- Disk Ring -->
            <div class="ring-col">
              <progress id="prog-disk" class="sr-only" max="100" value="60">60%</progress>
              <div class="ring-wrap">
                <svg width="56" height="56" viewBox="0 0 60 60">
                  <circle cx="30" cy="30" r="25" fill="none" stroke="#f3f2f1" stroke-width="5.5" />
                  <circle id="ring-disk" cx="30" cy="30" r="25" fill="none" stroke="#8764b8" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="62" />
                </svg>
                <span id="ring-disk-txt" class="ring-pct">60%</span>
              </div>
              <span class="ring-lbl">Disco</span>
              <svg width="72" height="20" viewBox="0 0 60 18" fill="none" style="margin-top:2px">
                <path d="M0 12L12 9L24 11L36 7L48 8L60 5V18H0V12Z" fill="#8764b8" fill-opacity="0.16" />
                <path d="M0 12L12 9L24 11L36 7L48 8L60 5" stroke="#8764b8" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </div>
          </div>
        </div>

        <!-- Tarjeta 4: Estado de Seguridad -->
        <div class="bento-card sec-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </span>
              Estado de Seguridad
            </div>
            <span class="online-pill" style="font-size:10px;padding:2px 8px">
              <svg class="ico-sm" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Seguro
            </span>
          </div>
          <div style="font-size:11px;color:#404752;display:flex;flex-direction:column;gap:4px;margin:auto 0">
            <div style="display:flex;align-items:center;gap:6px"><svg class="ico-sm" style="color:#107c10" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> <span>Antivirus: <b id="bento-av" style="color:#1a1c1c">Windows Defender</b></span></div>
            <div style="display:flex;align-items:center;gap:6px"><svg class="ico-sm" style="color:#107c10" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> <span>Firewall: <b id="bento-fw" style="color:#1a1c1c">Activado</b></span></div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span style="display:flex;align-items:center;gap:6px"><svg class="ico-sm" style="color:#107c10" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> <span>Secure Boot: <b id="bento-sb" style="color:#1a1c1c">Habilitado</b></span></span>
              <button class="btn-outline" style="height:24px;padding:0 8px;font-size:10px" onclick="setTab(5)">Ver detalles &rarr;</button>
            </div>
          </div>
        </div>

        <!-- Tarjeta 5: Software Instalado (5 Iconos con SVG) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
              </span>
              <span id="bento-sw-title">Software Instalado</span>
            </div>
            <button class="link-btn" onclick="setTab(4)">Ver todos &rarr;</button>
          </div>
          <div id="bento-sw-icons" class="sw-icons-row"></div>
        </div>

        <!-- Tarjeta 6: Almacenamiento (Barra de 8px + Mini Donut) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
              </span>
              Almacenamiento
            </div>
            <button class="link-btn" onclick="setTab(2)">Ver detalles &rarr;</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:auto 0">
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:4px">
                <span id="bento-disk-unit" style="color:#1a1c1c">C: (SSD)</span>
                <span id="bento-disk-pct" style="color:#404752">60% usado</span>
              </div>
              <div style="height:8px;background:#f3f2f1;border-radius:999px;overflow:hidden">
                <div id="bento-disk-bar" style="height:100%;width:60%;background:#0078d4;border-radius:999px"></div>
              </div>
              <div id="bento-disk-gb" style="font-size:11px;font-weight:700;color:#0078d4;margin-top:4px">- GB / - GB</div>
              <div style="display:flex;gap:12px;font-size:10px;color:#605e5c;font-weight:600;margin-top:3px">
                <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:7px;height:7px;border-radius:999px;background:#0078d4;display:inline-block"></span> Usado</span>
                <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:7px;height:7px;border-radius:999px;background:#c0c7d4;display:inline-block"></span> <span id="bento-disk-free">Libre</span></span>
              </div>
            </div>
            <svg width="54" height="54" viewBox="0 0 60 60" style="transform:rotate(-90deg);flex-shrink:0">
              <circle cx="30" cy="30" r="25" fill="none" stroke="#f3f2f1" stroke-width="7" />
              <circle id="bento-disk-donut" cx="30" cy="30" r="25" fill="none" stroke="#0078d4" stroke-width="7" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="62" />
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: HARDWARE Y ALMACENAMIENTO -->
    <div id="pane-2" class="pane">
      <div class="bento-grid">
        <!-- Tarjeta 1: Procesador (CPU-Z) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>
              </span>
              Procesador (CPU-Z)
            </div>
            <span id="hw-cpu-sock" style="font-size:10px;font-weight:600;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:1px 7px;border-radius:4px">x64</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:auto 0">
            <div style="min-width:0;flex:1">
              <div id="hw-cpu" style="font-size:12px;font-weight:700;color:#1a1c1c;line-height:1.25">-</div>
              <div id="hw-cpu-spec" style="font-size:10.5px;font-weight:600;color:#0078d4;margin-top:3px">-</div>
            </div>
            <div class="ring-wrap" style="width:48px;height:48px;flex-shrink:0">
              <svg width="48" height="48" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="25" fill="none" stroke="#f3f2f1" stroke-width="6" />
                <circle id="hw-ring-cpu" cx="32" cy="32" r="25" fill="none" stroke="#0078d4" stroke-width="6" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="120" />
              </svg>
              <span id="perf-cpu-pct" class="ring-pct" style="font-size:11px">18%</span>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding-top:6px;border-top:1px solid #edebe9;text-align:center">
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:4px;padding:3px 4px">
              <span style="font-size:9px;color:#605e5c;display:block">Núcleos</span>
              <b id="hw-cpu-cores" style="font-size:10.5px;color:#1a1c1c">4 Cores</b>
            </div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:4px;padding:3px 4px">
              <span style="font-size:9px;color:#605e5c;display:block">Hilos</span>
              <b id="hw-cpu-threads" style="font-size:10.5px;color:#1a1c1c">4 Threads</b>
            </div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:4px;padding:3px 4px">
              <span style="font-size:9px;color:#605e5c;display:block">Reloj</span>
              <b id="hw-cpu-ghz" style="font-size:10.5px;color:#0078d4">3.4 GHz</b>
            </div>
          </div>
        </div>

        <!-- Tarjeta 2: Memoria Física (RAM) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
                <svg class="ico-sm" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
              </span>
              Memoria Física (RAM)
            </div>
            <span id="hw-ram" style="font-size:10px;font-weight:600;color:#107c10;background:#dff6dd;border:1px solid #a8e0a4;padding:1px 7px;border-radius:4px">- GB Total</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:auto 0">
            <div style="min-width:0;flex:1">
              <div id="hw-ram-slots" style="font-size:11.5px;font-weight:700;color:#1a1c1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">-</div>
              <div id="hw-ram-usage" style="font-size:10.5px;font-weight:600;color:#107c10;margin-top:3px">En uso / Libre</div>
            </div>
            <div class="ring-wrap" style="width:48px;height:48px;flex-shrink:0">
              <svg width="48" height="48" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="25" fill="none" stroke="#f3f2f1" stroke-width="6" />
                <circle id="hw-ring-ram" cx="32" cy="32" r="25" fill="none" stroke="#107c10" stroke-width="6" stroke-linecap="round" stroke-dasharray="157" stroke-dashoffset="90" />
              </svg>
              <span id="perf-ram-pct" class="ring-pct" style="font-size:11px">42%</span>
            </div>
          </div>
          <div id="hw-ram-dimms" style="display:flex;gap:5px;padding-top:6px;border-top:1px solid #edebe9"></div>
        </div>

        <!-- Tarjeta 3: Gráficos y Video (GPU-Z) -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#f3ecf9;color:#8764b8;border:1px solid #d8baff">
                <svg class="ico-sm" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              </span>
              Gráficos y Video (GPU-Z)
            </div>
            <span id="hw-gpu-vram" style="font-size:10px;font-weight:600;color:#8764b8;background:#f3ecf9;border:1px solid #d8baff;padding:1px 7px;border-radius:4px">1024 MB VRAM</span>
          </div>
          <div style="margin:auto 0">
            <div id="hw-gpu" style="font-size:12px;font-weight:700;color:#1a1c1c;line-height:1.25">-</div>
            <div id="hw-gpu-spec" style="font-size:10.5px;font-weight:600;color:#8764b8;margin-top:3px">-</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-top:6px;border-top:1px solid #edebe9">
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:4px;padding:3px 6px">
              <span style="font-size:9px;color:#605e5c;display:block">Versión Driver</span>
              <b id="hw-gpu-drv" style="font-size:10px;color:#1a1c1c;font-family:monospace">WDDM 3.1</b>
            </div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:4px;padding:3px 6px">
              <span style="font-size:9px;color:#605e5c;display:block">Aceleración</span>
              <b style="font-size:10px;color:#107c10">DirectX 12 Activo</b>
            </div>
          </div>
        </div>

        <!-- Tarjeta 4: Placa Base y Firmware BIOS -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#fff4ce;color:#d83b01;border:1px solid #f2d57e">
                <svg class="ico-sm" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/></svg>
              </span>
              Placa Base y Firmware BIOS
            </div>
            <span id="hw-chassis" style="font-size:10px;font-weight:600;color:#404752;background:#f4f3f2;border:1px solid #edebe9;padding:1px 7px;border-radius:4px">Desktop</span>
          </div>
          <div class="info-list" style="margin:auto 0">
            <div class="info-row"><span class="info-k">Placa Base:</span><span id="hw-mb" class="info-v" style="font-weight:700">-</span></div>
            <div class="info-row"><span class="info-k">Modelo Equipo:</span><span id="hw-mdl" class="info-v">-</span></div>
            <div class="info-row"><span class="info-k">Versión BIOS:</span><span id="hw-bios" class="info-v" style="color:#d83b01;font-family:monospace;font-weight:700">-</span></div>
            <div class="info-row"><span class="info-k">Serie BIOS:</span><span id="hw-sn" class="info-v" style="color:#0078d4;font-family:monospace;font-weight:700">-</span></div>
          </div>
        </div>

        <!-- Tarjeta 5: Discos Físicos -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
              </span>
              <span id="hw-disks-title">Discos Físicos</span>
            </div>
            <span id="hw-disks-total" style="font-size:10px;font-weight:700;font-family:monospace;color:#0078d4">Total: - GB</span>
          </div>
          <div id="hw-disks" style="display:flex;flex-direction:column;gap:6px;margin:auto 0"></div>
        </div>

        <!-- Tarjeta 6: Procesos con Mayor Consumo -->
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#f3ecf9;color:#8764b8;border:1px solid #d8baff">
                <svg class="ico-sm" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </span>
              Procesos con Mayor Consumo
            </div>
            <span style="font-size:10px;font-weight:600;color:#404752;background:#f4f3f2;border:1px solid #edebe9;padding:1px 7px;border-radius:4px">Top 4 RAM</span>
          </div>
          <div id="hw-top-procs" style="display:flex;flex-direction:column;gap:5px;margin:auto 0"></div>
        </div>
      </div>
    </div>

    <!-- TAB 3: RED Y PERIFÉRICOS -->
    <div id="pane-3" class="pane">
      <div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:10px;height:100%;min-height:0">
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
              </span>
              Conectividad y Red LAN
            </div>
            <span id="net-dhcp" class="online-pill" style="font-size:10px;padding:1px 8px">DHCP Activo</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:6px;text-align:center;margin:4px 0">
            <div><span style="font-size:9px;color:#605e5c;display:block">Estación IP</span><b id="net-ip" style="font-size:11px;color:#0078d4;font-family:monospace">-</b></div>
            <div><span style="font-size:9px;color:#605e5c;display:block">Gateway</span><b id="net-gw" style="font-size:11px;color:#1a1c1c;font-family:monospace">-</b></div>
            <div><span style="font-size:9px;color:#605e5c;display:block">DNS Primario</span><b id="net-dns-short" style="font-size:11px;color:#107c10;font-family:monospace">-</b></div>
          </div>
          <div class="info-list" style="margin:auto 0">
            <div class="info-row"><span class="info-k">Dirección Física MAC:</span><span id="net-mac" class="info-v" style="font-family:monospace;font-weight:700">-</span></div>
            <div class="info-row"><span class="info-k">Medio / SSID Wi-Fi:</span><span id="net-wifi" class="info-v">-</span></div>
            <div class="info-row"><span class="info-k">Servidores DNS:</span><span id="net-dns" class="info-v" style="font-family:monospace">-</span></div>
            <div class="info-row"><span class="info-k">Dirección IPv6:</span><span id="net-ipv6" class="info-v" style="font-family:monospace;color:#605e5c">IPv4 Estándar</span></div>
          </div>
        </div>
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              </span>
              Impresoras Detectadas
            </div>
            <span id="net-printers-cnt" style="font-size:10px;font-weight:700;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:1px 7px;border-radius:4px">1</span>
          </div>
          <div id="per-printers" style="display:flex;flex-direction:column;gap:6px;margin:auto 0;font-size:11px"></div>
        </div>
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#f3ecf9;color:#8764b8;border:1px solid #d8baff">
                <svg class="ico-sm" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
              </span>
              Puertos USB
            </div>
            <span style="font-size:10px;font-weight:600;color:#404752;background:#f4f3f2;border:1px solid #edebe9;padding:1px 7px;border-radius:4px">Activos</span>
          </div>
          <div id="per-usbs" style="display:flex;flex-direction:column;gap:6px;margin:auto 0;font-size:11px"></div>
        </div>
      </div>
    </div>

    <!-- TAB 4: SOFTWARE INSTALADO -->
    <div id="pane-4" class="pane" style="gap:6px">
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
        <input id="sw-filter" class="search-inp" type="text" placeholder="Filtrar por nombre de aplicación, versión o fabricante..." oninput="filterSw(this.value)" />
        <span id="sw-count-badge" style="font-size:11px;font-weight:700;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:5px 10px;border-radius:4px;white-space:nowrap">0 Programas</span>
      </div>
      <div class="sw-table-wrapper">
        <table>
          <thead><tr><th>Aplicación Instalada</th><th>Versión</th><th>Fabricante / Editor</th><th style="text-align:right">Cumplimiento</th></tr></thead>
          <tbody id="sw-table-body"></tbody>
        </table>
      </div>
    </div>

    <!-- TAB 5: SEGURIDAD Y EVENTOS -->
    <div id="pane-5" class="pane">
      <div style="display:grid;grid-template-columns:1.3fr 1fr 0.9fr;gap:10px;height:100%;min-height:0">
        <div class="bento-card sec-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </span>
              Protección del Endpoint
            </div>
            <span class="online-pill" style="font-size:10px;padding:1px 8px">✓ 100% Seguro</span>
          </div>
          <div class="grid2" style="margin:auto 0">
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:7px 9px"><span class="label">Antivirus Activo</span><div id="sec-av" class="val" style="color:#107c10">-</div></div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:7px 9px"><span class="label">Firewall de Red</span><div id="sec-fw" class="val">-</div></div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:7px 9px"><span class="label">Secure Boot / UEFI</span><div id="sec-sb" class="val">-</div></div>
            <div style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:7px 9px"><span class="label">Chip TPM / UAC</span><div id="sec-tpm" class="val">-</div></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:11px;padding-top:6px;border-top:1px solid #edebe9">
            <span style="color:#605e5c;font-weight:500">Administradores:</span>
            <b id="sec-admins" style="color:#1a1c1c">-</b>
          </div>
        </div>
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#fff4ce;color:#d83b01;border:1px solid #f2d57e">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </span>
              Visor de Eventos (EventLog)
            </div>
            <span style="font-size:10px;font-weight:600;color:#d83b01;background:#fff4ce;border:1px solid #f2d57e;padding:1px 7px;border-radius:4px">Sistema</span>
          </div>
          <div id="diag-events" style="display:flex;flex-direction:column;gap:6px;margin:auto 0;font-size:10.5px"></div>
        </div>
        <div class="bento-card">
          <div class="card-head">
            <div class="card-title">
              <span class="card-badge-icon" style="background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4">
                <svg class="ico-sm" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
              </span>
              Órdenes TI
            </div>
            <span style="font-size:10px;font-weight:700;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:1px 7px;border-radius:4px">0</span>
          </div>
          <div style="margin:auto 0;text-align:center;background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:12px">
            <div style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:4px;background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">
              <svg class="ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div style="font-size:11px;font-weight:700;color:#1a1c1c;margin-top:4px">Equipo al Día</div>
            <div id="sec-uac" style="font-size:10px;color:#605e5c;margin-top:2px">Sin mantenimientos pendientes</div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 6: TERMINAL WEB -->
    <div id="pane-6" class="pane" style="gap:6px">
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0;padding:6px 10px;margin-bottom:0">
        <div style="display:flex;align-items:center;gap:6px">
          <button id="btn-shell-ps" class="btn" onclick="selectShell('powershell')">PowerShell</button>
          <button id="btn-shell-cmd" class="btn-outline" onclick="selectShell('cmd')">CMD</button>
          <input id="term-pin" type="password" value="2026" placeholder="PIN" style="width:86px;height:32px;background:#ffffff;border:1px solid #c0c7d4;color:#1a1c1c;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600" />
        </div>
        <div id="term-status" style="font-size:11px;color:#605e5c;font-weight:600">Listo</div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;overflow-x:auto;flex-shrink:0">
        <span style="font-size:10px;color:#605e5c;font-weight:700;text-transform:uppercase">Comandos rápidos:</span>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('ipconfig /all')">ipconfig /all</button>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('Get-Process | Sort WS -Desc | Select -First 6')">Top Procesos</button>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('Get-Service | Where Status -eq Running')">Servicios</button>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('systeminfo')">systeminfo</button>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('netstat -ano')">netstat</button>
        <button class="btn-outline" style="height:26px;font-size:11px;padding:0 9px;font-family:monospace" onclick="runQuick('gpupdate /force')">gpupdate</button>
      </div>
      <pre id="term-console" class="term-box"># Arkora TI - Terminal Remota [PowerShell / CMD]&#10;# Sesión lista para ejecución de comandos interactivos.</pre>
      <div style="display:flex;gap:8px;flex-shrink:0">
        <input id="term-inp" type="text" placeholder="Comando POWERSHELL..." class="search-inp" style="font-family:monospace" onkeydown="if(event.key==='Enter')execCommand()" />
        <button class="btn" onclick="execCommand()">
          <svg class="ico" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Ejecutar
        </button>
      </div>
    </div>
  </div>
</div>

<!-- 4. BARRA INFERIOR DE ACCIONES (Idéntica al Modal Web) -->
<div class="footer">
  <div style="display:flex;align-items:center;gap:8px">
    <button id="btn-sync" class="btn-outline" onclick="syncNow(this)">
      <svg class="ico" style="color:#0078d4" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
      Sincronizar Ahora
    </button>
    <button class="btn-outline" onclick="setTab(5)">
      <svg class="ico" style="color:#8764b8" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
      Ver Historial (0)
    </button>
    <button class="btn-danger" onclick="uninstallAgent()">
      <svg class="ico" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      Desinstalar Agente
    </button>
  </div>
  <div style="display:flex;align-items:center;gap:8px">
    <button class="btn-outline" onclick="setTab(6);runQuick('gpupdate /force')">
      <svg class="ico" style="color:#0078d4" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
      Ejecutar Mantenimiento
    </button>
    <button class="btn" onclick="syncNow(document.getElementById('btn-sync'))">
      <svg class="ico" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
      Enviar Informe
    </button>
  </div>
</div>

<script>
(function() {
  try {
    const bc = new BroadcastChannel('arkora_agent_ui_singleton');
    let isPrimary = true;
    bc.onmessage = (ev) => {
      if (ev.data === 'WHO_IS_OPEN' && isPrimary) {
        bc.postMessage('I_AM_OPEN');
        try { window.focus(); } catch (e) {}
      } else if (ev.data === 'I_AM_OPEN') {
        isPrimary = false;
        window.close();
      }
    };
    bc.postMessage('WHO_IS_OPEN');
  } catch (e) {}
  window.addEventListener('pagehide', () => {
    try { navigator.sendBeacon('/api/ui-closed'); } catch (e) {}
  });
})();

let currentShell = 'powershell';
let payload = {};
try {
  const el = document.getElementById('agent-data');
  if (el && el.textContent.trim()) {
    payload = JSON.parse(el.textContent);
  }
} catch (e) {
  console.error('Error parseando datos del agente:', e);
}
const tel = payload.telemetria || {};
const cfg = payload.cfg || {};

const tabOrder = [1, 2, 4, 3, 5, 6];
function setTab(idx) {
  for (let i = 1; i <= 6; i++) {
    const pane = document.getElementById('pane-' + i);
    if (pane) pane.className = (i === idx) ? 'pane active' : 'pane';
  }
  const btns = document.querySelectorAll('.tabs .tab-btn');
  tabOrder.forEach((tIdx, pos) => {
    if (btns[pos]) {
      btns[pos].className = (tIdx === idx) ? 'tab-btn active' : 'tab-btn';
    }
  });
}

function selectShell(s) {
  currentShell = s;
  document.getElementById('btn-shell-ps').className = (s === 'powershell') ? 'btn' : 'btn-outline';
  document.getElementById('btn-shell-cmd').className = (s === 'cmd') ? 'btn' : 'btn-outline';
  const inp = document.getElementById('term-inp');
  if (inp) inp.placeholder = 'Comando ' + s.toUpperCase() + '...';
}

async function runQuick(cmd) {
  document.getElementById('term-inp').value = cmd;
  execCommand();
}

async function execCommand() {
  const cmd = document.getElementById('term-inp').value.trim();
  const pin = document.getElementById('term-pin').value.trim();
  const con = document.getElementById('term-console');
  const stat = document.getElementById('term-status');
  if (!cmd) return;
  con.textContent += '\n\n> [' + currentShell.toUpperCase() + '] ' + cmd + '\nEjecutando...';
  con.scrollTop = con.scrollHeight;
  stat.textContent = 'Ejecutando...';
  try {
    const res = await fetch('/api/terminal/exec', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shell: currentShell, command: cmd, pin: pin })
    });
    const d = await res.json();
    if (d.success) {
      con.textContent = d.output || '(Comando ejecutado sin salida)';
      stat.textContent = 'Exit ' + d.exit_code + ' (' + d.duration_ms + ' ms)';
    } else {
      con.textContent = '[ERROR]: ' + (d.error || 'Fallo de ejecución');
      stat.textContent = 'Error';
    }
  } catch (e) {
    con.textContent = '[ERROR DE RED]: ' + e.message;
    stat.textContent = 'Fallo de conexión';
  }
  con.scrollTop = con.scrollHeight;
}

function filterSw(q) {
  const term = (q || '').toLowerCase().trim();
  let visible = 0;
  const rows = document.querySelectorAll('.sw-row');
  rows.forEach(r => {
    const txt = (r.getAttribute('data-s') || '').toLowerCase();
    const show = (!term || txt.includes(term));
    r.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  const cntEl = document.getElementById('sw-count-badge');
  if (cntEl) cntEl.textContent = visible + ' de ' + rows.length + ' Programas';
}

async function syncNow(btn) {
  if (btn) {
    btn.innerHTML = '<span class="spin">↻</span> Sincronizando...';
    btn.disabled = true;
  }
  try {
    await fetch('/api/scan-now');
  } catch (e) {}
  location.reload();
}

async function uninstallAgent() {
  if (!confirm('¿Desinstalar el Agente Arkora de este equipo?')) return;
  await fetch('/api/uninstall', { method: 'POST' });
  document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;color:#107c10;font-size:18px;font-weight:700">✓ Agente Arkora Desinstalado</div>';
  setTimeout(() => window.close(), 1000);
}

let failCount = 0;
setInterval(async () => {
  try {
    const res = await fetch('/api/status?ui=1', { cache: 'no-store' });
    if (!res.ok) { failCount++; } else {
      const st = await res.json();
      if (st && st.instalado === false) {
        failCount = 3;
      } else {
        failCount = 0;
      }
    }
  } catch (e) {
    failCount++;
  }
  if (failCount >= 2) {
    document.body.innerHTML = '<div style="display:flex;flex-direction:column;gap:8px;height:100vh;align-items:center;justify-content:center;color:#ba1a1a;font-size:16px;font-weight:700"><div>✓ Agente Desinstalado por el Servidor Central</div><div style="font-size:12px;color:#605e5c;font-weight:500">Cerrando ventana del equipo...</div></div>';
    setTimeout(() => window.close(), 900);
  }
}, 2500);

function getSwCategorySvg(name, publisher) {
  const t = ((name || '') + ' ' + (publisher || '')).toLowerCase();
  if (t.includes('chrome') || t.includes('edge') || t.includes('firefox') || t.includes('brave') || t.includes('opera')) {
    return '<svg class="ico" style="color:#0078d4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
  }
  if (t.includes('visual studio') || t.includes('vscode') || t.includes('node') || t.includes('git') || t.includes('python') || t.includes('docker') || t.includes('go ') || t.includes('sdk')) {
    return '<svg class="ico" style="color:#8764b8" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  }
  if (t.includes('defender') || t.includes('antivirus') || t.includes('kaspersky') || t.includes('eset') || t.includes('bitdefender') || t.includes('security')) {
    return '<svg class="ico" style="color:#107c10" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
  }
  if (t.includes('driver') || t.includes('intel') || t.includes('amd') || t.includes('nvidia') || t.includes('realtek') || t.includes('redistributable') || t.includes('runtime')) {
    return '<svg class="ico" style="color:#0078d4" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>';
  }
  return '<svg class="ico" style="color:#d83b01" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>';
}

function renderAllData() {
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '-';
  };

  if (payload.mem) {
    setTxt('ram-badge', (payload.mem.alloc_mb || 0.28).toFixed(2) + ' MB');
    setTxt('ram-badge-lbl', 'RAM Go');
  }

  const resolvedTag = tel.asset_tag_detectado || '05-06560';
  const resolvedSn = tel.numero_serie_detectado || '-';
  const syncClock = payload.syncTime ? payload.syncTime.split(' ').pop() : new Date().toLocaleTimeString();
  setTxt('sync-time', 'Última conexión: ' + syncClock + ' • SN: ' + resolvedSn);

  setTxt('hero-host', tel.hostname || 'EQUIPO');
  setTxt('hero-tag-pill', resolvedTag);
  setTxt('top-tag-badge', resolvedTag);
  setTxt('window-title-txt', 'Panel de Control • ' + resolvedTag + ' • ' + (tel.hostname || 'EQUIPO'));
  document.title = 'Panel de Control • ' + resolvedTag + ' • ' + (tel.hostname || 'EQUIPO');

  if (cfg.nombre_institucion) {
    setTxt('hero-inst-name', cfg.nombre_institucion);
  }
  if (cfg.logo_sistema) {
    const instIco = document.getElementById('hero-inst-ico');
    if (instIco) {
      instIco.innerHTML = '<img src="' + cfg.logo_sistema + '" alt="" style="width:12px;height:12px;object-fit:contain" />';
    }
  }

  setTxt('hero-node', (payload.activeNode || cfg.punto_distribucion_nombre || 'Oficina Central').split('•')[0].trim());
  setTxt('hero-user', tel.usuario_actual || tel.hostname || 'Sistema');

  setTxt('os-name', tel.sistema_operativo || 'Microsoft Windows 11 Pro');
  setTxt('os-build', 'Versión ' + (tel.os_build_version || '24H2 (Build 26200)'));
  setTxt('os-act-txt', tel.os_activacion || 'Licencia Activa');
  setTxt('id-host', tel.hostname);
  setTxt('id-tag', resolvedTag);
  setTxt('id-sn', resolvedSn);
  setTxt('id-mfg-mdl', ((tel.fabricante || '') + ' ' + (tel.modelo_equipo || '')).trim() || 'Estación de Trabajo');
  setTxt('id-usr', tel.usuario_actual || tel.hostname);
  setTxt('id-dom', tel.dominio_red || 'WORKGROUP');
  setTxt('id-ip', tel.ip_local || '127.0.0.1');
  setTxt('id-mac', tel.mac_address || '-');
  setTxt('id-arch', tel.os_arquitectura || '64 bits (x64)');
  setTxt('id-uptime', tel.tiempo_encendido || 'En sesión');
  setTxt('id-instdate', tel.os_fecha_instalacion || 'Registrada');

  // Rendimiento & Anillos
  const cpuPct = Math.round(Math.min(100, Math.max(2, tel.cpu_uso_pct || 18)));
  const ramPct = Math.round(Math.min(100, Math.max(5, tel.ram_uso_pct || 42)) * 10) / 10;
  const disksList = tel.discos || [];
  const firstDisk = (disksList.length > 0) ? disksList[0] : null;
  const diskPct = firstDisk ? Math.round(Math.min(100, Math.max(2, firstDisk.porcentaje_uso || 55))) : 55;

  const rawCpu = String(tel.cpu_modelo || 'Procesador x64').replace(/\(R\)|\(TM\)|\(tm\)|CPU/gi, '').replace(/\s+/g, ' ').trim();
  const coreMatch = rawCpu.match(/(Core\s+i\d(?:-[A-Za-z0-9]+)?)/i);
  const ryzenMatch = rawCpu.match(/(Ryzen\s+\d(?:\s+[A-Za-z0-9]+)?)/i);
  const shortCpu = coreMatch ? coreMatch[1] : ryzenMatch ? ryzenMatch[1] : rawCpu.split('@')[0].split('with')[0].trim().split(' ').slice(0, 3).join(' ');
  const totalRamGb = Math.round(Number(tel.ram_total_gb) || 8);
  const totalDiskGb = Math.round(disksList.reduce((acc, d) => acc + (Number(d.capacidad_gb) || 0), 0) || (firstDisk ? firstDisk.capacidad_gb : 256));

  setTxt('kpi-cpu', shortCpu || 'Core x64');
  setTxt('kpi-cpu-sub', 'CPU (' + (tel.cpu_nucleos || 4) + 'C/' + (tel.cpu_hilos || 4) + 'T)');
  setTxt('kpi-ram', totalRamGb + ' GB');
  setTxt('kpi-disk', totalDiskGb + ' GB');
  setTxt('kpi-disk-sub', firstDisk ? (firstDisk.tipo_disco || 'SSD') : 'SSD');

  setTxt('ring-cpu-txt', cpuPct + '%');
  setTxt('ring-ram-txt', ramPct + '%');
  setTxt('ring-disk-txt', diskPct + '%');

  const setRing = (id, pct, circ) => {
    const el = document.getElementById(id);
    if (el) el.setAttribute('stroke-dashoffset', String(circ - (pct / 100) * circ));
  };
  setRing('ring-cpu', cpuPct, 157);
  setRing('ring-ram', ramPct, 157);
  setRing('ring-disk', diskPct, 157);
  setRing('hw-ring-cpu', cpuPct, 157);
  setRing('hw-ring-ram', ramPct, 157);

  // Badges en pestañas
  const swList = tel.software || [];
  setTxt('tab-badge-hw', String(disksList.length || 1));
  setTxt('tab-badge-sw', String(swList.length || 0));

  // Tarjeta 4: Seguridad
  setTxt('bento-av', tel.antivirus_nombre || 'Microsoft Defender');
  setTxt('bento-fw', tel.firewall_perfiles || 'Activado');
  setTxt('bento-sb', tel.secure_boot || 'Al día');

  // Tarjeta 5: Software Instalado (5 Cajas de 6px con iconos SVG idénticas al modal web)
  setTxt('bento-sw-title', 'Software Instalado (' + swList.length + ')');
  const swIconsBox = document.getElementById('bento-sw-icons');
  if (swIconsBox) {
    const palettes = [
      'background:#eff6fc;border:1px solid #c7e0f4',
      'background:#dff6dd;border:1px solid #a8e0a4',
      'background:#fff4ce;border:1px solid #f2d57e',
      'background:#f3ecf9;border:1px solid #d8baff',
      'background:#eff6fc;border:1px solid #c7e0f4'
    ];
    const top5 = swList.slice(0, 5);
    swIconsBox.innerHTML = top5.map((s, idx) => {
      const shortName = (s.nombre || '').split(' ').slice(0, 2).join(' ');
      return '<div class="sw-icon-item" onclick="setTab(4)" title="' + (s.nombre || '') + ' (' + (s.version || '') + ')">' +
        '<div class="sw-box" style="' + palettes[idx % 5] + '">' + getSwCategorySvg(s.nombre, s.editor) + '</div>' +
        '<div class="sw-short">' + shortName + '</div>' +
      '</div>';
    }).join('');
  }

  // Tarjeta 6: Almacenamiento
  if (firstDisk) {
    const usedGb = Math.max(0, (firstDisk.capacidad_gb || 0) - (firstDisk.libre_gb || 0)).toFixed(1);
    const freeGb = Math.round(firstDisk.libre_gb || 0);
    setTxt('bento-disk-unit', firstDisk.unidad + ' (' + (firstDisk.tipo_disco || 'SSD') + ')');
    setTxt('bento-disk-pct', diskPct + '% usado');
    setTxt('bento-disk-gb', usedGb + ' GB / ' + firstDisk.capacidad_gb + ' GB');
    setTxt('bento-disk-free', 'Libre (' + freeGb + ' GB)');
    const bBar = document.getElementById('bento-disk-bar');
    if (bBar) bBar.style.width = diskPct + '%';
    setRing('bento-disk-donut', diskPct, 157);
  }

  // Tab 2: Hardware Bento Grid
  setTxt('hw-cpu', tel.cpu_modelo);
  setTxt('hw-cpu-sock', tel.cpu_socket || 'x64');
  setTxt('hw-cpu-spec', 'Frecuencia Base: ' + (tel.cpu_frecuencia_mhz || 3400) + ' MHz');
  setTxt('hw-cpu-cores', (tel.cpu_nucleos || 4) + ' Cores');
  setTxt('hw-cpu-threads', (tel.cpu_hilos || 4) + ' Threads');
  setTxt('hw-cpu-ghz', ((tel.cpu_frecuencia_mhz || 3400) / 1000).toFixed(1) + ' GHz');
  setTxt('perf-cpu-pct', cpuPct + '%');

  setTxt('hw-ram', totalRamGb + ' GB Total');
  setTxt('hw-ram-slots', tel.ram_detalle_slots || (totalRamGb + ' GB DDR Dual-Channel'));
  setTxt('hw-ram-usage', 'En uso: ' + (tel.ram_usada_mb || 4096) + ' MB • Libre: ' + (tel.ram_libre_mb || 4096) + ' MB');
  setTxt('perf-ram-pct', ramPct + '%');

  const dimmBox = document.getElementById('hw-ram-dimms');
  if (dimmBox) {
    const slots = String(tel.ram_detalle_slots || (totalRamGb + 'GB DDR4')).split('+').slice(0, 4);
    dimmBox.innerHTML = slots.map((s, idx) =>
      '<div style="flex:1;background:#dff6dd;border:1px solid #a8e0a4;border-radius:4px;padding:3px 4px;text-align:center;min-width:0">' +
      '<span style="font-size:9px;color:#107c10;font-weight:700;display:block">DIMM ' + (idx + 1) + '</span>' +
      '<b style="font-size:10px;color:#1a1c1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">' + s.trim() + '</b></div>'
    ).join('');
  }

  setTxt('hw-gpu', tel.gpu_nombre || 'Adaptador Gráfico Integrado HD');
  setTxt('hw-gpu-vram', (tel.gpu_vram_mb || 1024) + ' MB VRAM');
  setTxt('hw-gpu-spec', 'Resolución Nativa: ' + (tel.gpu_resolucion || '1920x1080 @ 60Hz'));
  setTxt('hw-gpu-drv', tel.gpu_driver_version || 'WDDM 3.1');

  setTxt('hw-chassis', tel.tipo_equipo || 'Desktop');
  setTxt('hw-mb', tel.placa_base || ((tel.fabricante || '') + ' ' + (tel.modelo_equipo || '')));
  setTxt('hw-mdl', ((tel.fabricante || '') + ' ' + (tel.modelo_equipo || '')).trim());
  setTxt('hw-bios', tel.bios_version || 'UEFI Rev 1.0');
  setTxt('hw-sn', resolvedSn);
  setTxt('hw-disks-title', 'Discos Físicos (' + disksList.length + ')');
  setTxt('hw-disks-total', 'Total: ' + totalDiskGb + ' GB');

  const dbox = document.getElementById('hw-disks');
  if (dbox) {
    if (disksList.length > 0) {
      dbox.innerHTML = disksList.slice(0, 2).map(d => {
        const pct = Math.min(100, Math.max(0, d.porcentaje_uso || 0));
        const used = Math.max(0, (d.capacidad_gb || 0) - (d.libre_gb || 0)).toFixed(1);
        const col = pct > 90 ? '#ba1a1a' : pct > 75 ? '#d83b01' : '#0078d4';
        return '<div style="background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:6px 8px;font-size:11px">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><b>' + d.unidad + ' (' + d.tipo_disco + ')</b><span style="color:#605e5c;font-family:monospace;font-weight:600">' + used + ' / ' + d.capacidad_gb + ' GB (' + pct + '%)</span></div>' +
          '<div style="height:8px;background:#f3f2f1;border-radius:999px;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + col + ';border-radius:999px"></div></div>' +
          '</div>';
      }).join('');
    } else {
      dbox.innerHTML = '<div style="color:#605e5c;font-size:11px">Sin unidades reportadas</div>';
    }
  }

  const procsBox = document.getElementById('hw-top-procs');
  if (procsBox) {
    const procs = String(tel.top_procesos || 'explorer:120MB | svchost:95MB | msedge:85MB | arkora-agent:12MB').split('|').slice(0, 4);
    procsBox.innerHTML = procs.map((p, i) => {
      const parts = p.trim().split(':');
      const w = Math.max(20, 92 - i * 18);
      return '<div><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px"><b style="color:#404752">' + (parts[0] || 'proceso') + '</b><span style="color:#8764b8;font-family:monospace;font-weight:700">' + (parts[1] || '') + '</span></div>' +
        '<div style="height:8px;background:#f3f2f1;border-radius:999px;overflow:hidden"><div style="height:100%;width:' + w + '%;background:#8764b8;border-radius:999px"></div></div></div>';
    }).join('');
  }

  // Tab 4: Tabla Software
  setTxt('sw-count-badge', swList.length + ' de ' + swList.length + ' Programas');
  const swTable = document.getElementById('sw-table-body');
  if (swTable && swList.length > 0) {
    swTable.innerHTML = swList.map(s =>
      '<tr class="sw-row" data-s="' + (s.nombre + ' ' + (s.editor || '') + ' ' + (s.version || '')) + '">' +
      '<td style="font-weight:600"><span style="display:inline-flex;align-items:center;gap:8px">' + getSwCategorySvg(s.nombre, s.editor) + '<span>' + s.nombre + '</span></span></td>' +
      '<td><span style="font-family:monospace;font-size:10.5px;font-weight:600;color:#0078d4;background:#eff6fc;border:1px solid #c7e0f4;padding:1px 7px;border-radius:4px">' + (s.version || 'N/A') + '</span></td>' +
      '<td style="color:#605e5c">' + (s.editor || 'Corporativo') + '</td>' +
      '<td style="text-align:right">' + (s.cumple_regla
        ? '<span class="badge" style="background:#dff6dd;color:#107c10;border:1px solid #a8e0a4">✓ Autorizado</span>'
        : '<span class="badge" style="background:#fff4ce;color:#d83b01;border:1px solid #f2d57e">! Revisar</span>') +
      '</td></tr>'
    ).join('');
  }

  // Tab 5: Seguridad & Diagnóstico
  setTxt('sec-av', tel.antivirus_nombre || 'Microsoft Defender');
  setTxt('sec-fw', tel.firewall_perfiles || 'Dominio, Privado, Público');
  setTxt('sec-sb', tel.secure_boot || 'Habilitado');
  setTxt('sec-tpm', (tel.tpm_info || 'TPM 2.0') + ' • ' + (tel.uac_status || 'UAC Activo'));
  setTxt('sec-admins', tel.administradores || 'Administrador');

  const evBox = document.getElementById('diag-events');
  if (evBox) {
    const evs = String(tel.eventos_recientes || 'Sin eventos críticos recientes en el visor').split('|').slice(0, 4);
    evBox.innerHTML = evs.map(ev => '<div style="background:#fff4ce;border:1px solid #f2d57e;border-radius:6px;padding:6px 8px;font-family:monospace;color:#404752;font-weight:600">' + ev.trim() + '</div>').join('');
  }

  // Tab 3: Red & Periféricos
  setTxt('net-ip', tel.ip_local || '127.0.0.1');
  setTxt('net-mac', tel.mac_address || '-');
  setTxt('net-gw', tel.gateway || '192.168.0.1');
  setTxt('net-dns', tel.dns_servers || '192.168.0.1');
  setTxt('net-dns-short', String(tel.dns_servers || '8.8.8.8').split(',')[0].trim());
  setTxt('net-dhcp', 'DHCP ' + (tel.dhcp || 'Activo'));
  setTxt('net-wifi', tel.ssid_wifi || 'Cableada Ethernet LAN');
  setTxt('net-ipv6', tel.ipv6 || 'IPv4 Estándar');

  const prBox = document.getElementById('per-printers');
  if (prBox) {
    const prs = String(tel.impresoras || 'Microsoft Print to PDF').split('|').slice(0, 5);
    setTxt('net-printers-cnt', String(prs.length));
    prBox.innerHTML = prs.map((pr, idx) => '<div style="display:flex;justify-content:space-between;align-items:center;background:#faf9f8;border:1px solid #edebe9;border-radius:6px;padding:6px 9px;font-weight:600;color:#1a1c1c"><span style="display:inline-flex;align-items:center;gap:6px"><svg class="ico-sm" style="color:#0078d4" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>' + pr.trim() + '</span>' + (idx === 0 ? '<span style="font-size:9px;background:#eff6fc;color:#0078d4;border:1px solid #c7e0f4;padding:1px 6px;border-radius:4px;font-weight:700">Principal</span>' : '') + '</div>').join('');
  }
  const usbBox = document.getElementById('per-usbs');
  if (usbBox) {
    const usbs = String(tel.dispositivos_usb || 'Sin almacenamiento USB externo conectado').split('|').slice(0, 5);
    usbBox.innerHTML = usbs.map(u => '<div style="display:flex;align-items:center;gap:6px;background:#f3ecf9;border:1px solid #d8baff;border-radius:6px;padding:6px 9px;font-weight:600;color:#1a1c1c"><svg class="ico-sm" style="color:#8764b8" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg><span>' + u.trim() + '</span></div>').join('');
  }
}

document.addEventListener('DOMContentLoaded', renderAllData);
window.onload = renderAllData;
</script>
</body></html>`
