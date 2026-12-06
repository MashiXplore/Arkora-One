// src/agente-arkora/go-engine/internal/relay/relay.go
// Motor del Punto de Distribución (Nodo de Agencia) de Arkora.

package relay

import (
	"bytes"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
	"arkora.diaconia/agente-arkora/internal/scanner"
	"arkora.diaconia/agente-arkora/internal/systray"
)

// BatchSyncPayload es el paquete único que el Nodo de Agencia envía al Servidor Central.
type BatchSyncPayload struct {
	CodigoNodo   string                    `json:"codigo_nodo"`
	TokenNodo    string                    `json:"token_nodo"`
	RAMNodoMB    float64                   `json:"ram_nodo_mb"`
	TotalEquipos int                       `json:"total_equipos"`
	Reportes     []scanner.TelemetryReport `json:"reportes"`
	FechaEnvio   string                    `json:"fecha_envio"`
}

// PackageCatalogItem representa un instalador disponible en el Punto de Distribución.
type PackageCatalogItem struct {
	ID                 int     `json:"id"`
	Nombre             string  `json:"nombre"`
	Version            string  `json:"version"`
	Editor             string  `json:"editor"`
	NombreArchivo      string  `json:"nombre_archivo"`
	TamanoMB           float64 `json:"tamano_mb"`
	ComandoInstalacion string  `json:"comando_instalacion"`
	TipoDespliegue     string  `json:"tipo_despliegue"`
}

// NodeServer gestiona la cola acotada de telemetría y el catálogo local de paquetes.
type NodeServer struct {
	cfg        config.NodeConfig
	mu         sync.Mutex
	bySerial   map[string]scanner.TelemetryReport
	seenPCs    map[string]scanner.TelemetryReport
	packages   []PackageCatalogItem
	installDir string
	lastSync   string
	client     *http.Client
}

// DefaultNodeInstallDir devuelve la ruta estándar de instalación del Nodo (%LOCALAPPDATA%\ArkoraNode).
func DefaultNodeInstallDir() string {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = os.Getenv("ProgramData")
	}
	if base == "" {
		base = "."
	}
	return filepath.Join(base, "ArkoraNode")
}

// IsAlreadyInstalled verifica si el Nodo ya está instalado en el equipo para no volver a pedir instalación.
func (n *NodeServer) IsAlreadyInstalled() bool {
	cfgFile := filepath.Join(DefaultNodeInstallDir(), "node.config.json")
	if info, err := os.Stat(cfgFile); err == nil && !info.IsDir() {
		return true
	}
	return false
}

// NewNodeServer inicializa el Punto de Distribución con mapas pre-dimensionados.
func NewNodeServer(cfg config.NodeConfig) *NodeServer {
	memory.Configure(cfg.LimiteRamMB)
	maxCap := cfg.MaxLoteEquipos
	if maxCap <= 0 {
		maxCap = 35
	}
	return &NodeServer{
		cfg:        cfg,
		bySerial:   make(map[string]scanner.TelemetryReport, maxCap),
		seenPCs:    make(map[string]scanner.TelemetryReport, maxCap),
		packages:   make([]PackageCatalogItem, 0, 16),
		installDir: DefaultNodeInstallDir(),
		lastSync:   time.Now().Format("2006-01-02 15:04:05"),
		client: &http.Client{
			Timeout: 8 * time.Second,
		},
	}
}

// IngestReport almacena o actualiza el reporte de un equipo de la agencia en el lote actual
// sin duplicar entradas en memoria.
func (n *NodeServer) IngestReport(rep scanner.TelemetryReport) (queued int, shouldFlush bool) {
	n.mu.Lock()
	defer n.mu.Unlock()

	key := rep.NumeroSerieDetectado
	if key == "" {
		key = rep.Hostname
	}

	n.seenPCs[key] = rep

	if len(n.bySerial) >= n.cfg.MaxLoteEquipos {
		if _, exists := n.bySerial[key]; !exists {
			return len(n.bySerial), true
		}
	}

	n.bySerial[key] = rep
	queued = len(n.bySerial)
	shouldFlush = queued >= n.cfg.MaxLoteEquipos
	return queued, shouldFlush
}

// DrainBatch extrae todos los reportes acumulados en un único payload y limpia la memoria del nodo.
func (n *NodeServer) DrainBatch() BatchSyncPayload {
	n.mu.Lock()
	reports := make([]scanner.TelemetryReport, 0, len(n.bySerial))
	for _, v := range n.bySerial {
		reports = append(reports, v)
	}
	n.bySerial = make(map[string]scanner.TelemetryReport, n.cfg.MaxLoteEquipos)
	n.mu.Unlock()

	memory.ForceCompact()
	stats := memory.ReadStats()

	return BatchSyncPayload{
		CodigoNodo:   n.cfg.CodigoNodo,
		TokenNodo:    n.cfg.TokenNodo,
		RAMNodoMB:    stats.AllocMB,
		TotalEquipos: len(reports),
		Reportes:     reports,
		FechaEnvio:   time.Now().UTC().Format(time.RFC3339),
	}
}

func (n *NodeServer) requeue(reports []scanner.TelemetryReport) {
	n.mu.Lock()
	defer n.mu.Unlock()
	for _, rep := range reports {
		key := rep.NumeroSerieDetectado
		if key == "" {
			key = rep.Hostname
		}
		if _, exists := n.bySerial[key]; !exists && len(n.bySerial) < n.cfg.MaxLoteEquipos*4 {
			n.bySerial[key] = rep
		}
	}
}

func (n *NodeServer) postBatchToURL(targetURL string, body []byte) bool {
	if targetURL == "" {
		return false
	}
	req, err := http.NewRequest(http.MethodPost, targetURL, bytes.NewReader(body))
	if err != nil {
		return false
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Arkora-Node-Token", n.cfg.TokenNodo)

	resp, err := n.client.Do(req)
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body)
	return resp.StatusCode >= 200 && resp.StatusCode < 300
}

// FlushToCentral envía el lote consolidado al Servidor Principal en 1 sola petición (POST /sync).
func (n *NodeServer) FlushToCentral() error {
	batch := n.DrainBatch()
	defer memory.ForceCompact()

	body, err := json.Marshal(batch)
	if err != nil {
		n.requeue(batch.Reportes)
		return err
	}

	primaryURL := strings.TrimRight(n.cfg.ServidorPrincipalURL, "/") + "/sync"
	if !n.postBatchToURL(primaryURL, body) {
		if !n.postBatchToURL("http://localhost:3000/api/v1/agente-arkora/sync", body) {
			n.requeue(batch.Reportes)
			return fmt.Errorf("no se pudo conectar al servidor central")
		}
	}

	n.mu.Lock()
	n.lastSync = time.Now().Format("2006-01-02 15:04:05")
	n.mu.Unlock()
	return nil
}

// PerformNodeInstallation instala el ejecutable del Nodo en %LOCALAPPDATA%\ArkoraNode y registra auto-arranque.
func (n *NodeServer) PerformNodeInstallation(targetDir string, autoStart bool) (string, error) {
	if strings.TrimSpace(targetDir) == "" {
		targetDir = DefaultNodeInstallDir()
	}
	if err := os.MkdirAll(targetDir, 0755); err != nil {
		return "", err
	}
	_ = os.MkdirAll(filepath.Join(targetDir, "packages_cache"), 0755)

	cfgBytes, err := json.MarshalIndent(n.cfg, "", "  ")
	if err != nil {
		return "", err
	}
	cfgFile := filepath.Join(targetDir, "node.config.json")
	if err := os.WriteFile(cfgFile, cfgBytes, 0644); err != nil {
		return "", err
	}

	exePath, err := os.Executable()
	destExe := filepath.Join(targetDir, "arkora-node.exe")
	if err == nil && !strings.EqualFold(filepath.Clean(exePath), filepath.Clean(destExe)) {
		if srcData, readErr := os.ReadFile(exePath); readErr == nil {
			_ = os.WriteFile(destExe, srcData, 0755)
		}
	}

	if autoStart {
		runCmd := fmt.Sprintf(`"%s" -daemon -config "%s"`, destExe, cfgFile)
		_ = systray.SetAutoStartRegistry("ArkoraNodeTI", runCmd)
	}

	// Registrar en el Panel de Control de Windows por API Win32 nativa (cero consolas CMD / reg.exe)
	uninstCmd := fmt.Sprintf(`"%s" -uninstall`, destExe)
	quietUninstCmd := fmt.Sprintf(`"%s" -uninstall -quiet`, destExe)
	displayName := fmt.Sprintf("Punto de Distribución Arkora TI (%s)", n.cfg.NombreNodo)
	if strings.TrimSpace(n.cfg.NombreNodo) == "" {
		displayName = "Punto de Distribución Arkora TI"
	}
	publisher := n.cfg.NombreInstitucion
	if strings.TrimSpace(publisher) == "" {
		publisher = "Arkora TI - Diaconía"
	}
	_ = systray.RegisterWindowsUninstaller(
		"ArkoraNodeTI",
		map[string]string{
			"DisplayName":          displayName,
			"DisplayVersion":       "1.0.0",
			"Publisher":            publisher,
			"DisplayIcon":          destExe,
			"InstallLocation":      targetDir,
			"UninstallString":      uninstCmd,
			"QuietUninstallString": quietUninstCmd,
		},
		map[string]uint32{
			"NoModify":      1,
			"NoRepair":      1,
			"EstimatedSize": 4200,
		},
	)

	n.mu.Lock()
	n.installDir = targetDir
	n.mu.Unlock()

	return targetDir, nil
}

// PerformNodeUninstall desinstala el Punto de Distribución sin abrir consolas CMD ni reg.exe.
func (n *NodeServer) PerformNodeUninstall() error {
	targetDir := DefaultNodeInstallDir()
	systray.RemoveAutoStartRegistry("ArkoraNodeTI")
	systray.UnregisterWindowsUninstaller("ArkoraNodeTI")

	cfgFile := filepath.Join(targetDir, "node.config.json")
	_ = os.Remove(cfgFile)

	systray.ScheduleSilentUninstallCleanup("arkora-node.exe", os.Getpid(), targetDir)

	return nil
}

func (n *NodeServer) ensureNodeBranding() {
	n.mu.Lock()
	hasLogo := strings.TrimSpace(n.cfg.LogoSistema) != ""
	srvURL := strings.TrimRight(n.cfg.ServidorPrincipalURL, "/")
	n.mu.Unlock()
	if hasLogo {
		return
	}
	urls := []string{}
	if srvURL != "" {
		urls = append(urls, srvURL+"/branding")
	}
	urls = append(urls, "http://localhost:3000/api/v1/agente-arkora/branding")
	for _, u := range urls {
		req, err := http.NewRequest(http.MethodGet, u, nil)
		if err != nil {
			continue
		}
		resp, err := n.client.Do(req)
		if err != nil {
			continue
		}
		var payload struct {
			Success bool `json:"success"`
			Data    struct {
				LogoSistema       string `json:"logoSistema"`
				NombreInstitucion string `json:"nombreInstitucion"`
			} `json:"data"`
		}
		_ = json.NewDecoder(resp.Body).Decode(&payload)
		_ = resp.Body.Close()
		if payload.Success && strings.TrimSpace(payload.Data.LogoSistema) != "" {
			n.mu.Lock()
			n.cfg.LogoSistema = payload.Data.LogoSistema
			if strings.TrimSpace(payload.Data.NombreInstitucion) != "" {
				n.cfg.NombreInstitucion = payload.Data.NombreInstitucion
			}
			n.mu.Unlock()
			return
		}
	}
}

func (n *NodeServer) renderFaviconHTML() string {
	n.mu.Lock()
	logo := strings.TrimSpace(n.cfg.LogoSistema)
	n.mu.Unlock()
	if logo != "" {
		return fmt.Sprintf(`<link rel="icon" href="%s" />`, logo)
	}
	return `<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='8' fill='%238764b8'/><text x='32' y='44' font-family='Segoe UI,Arial' font-size='36' font-weight='900' fill='white' text-anchor='middle'>N</text></svg>" />`
}

func (n *NodeServer) renderBrandHTML() string {
	n.ensureNodeBranding()
	n.mu.Lock()
	inst := n.cfg.NombreInstitucion
	logo := n.cfg.LogoSistema
	nombreNodo := n.cfg.NombreNodo
	codigoNodo := n.cfg.CodigoNodo
	n.mu.Unlock()
	if strings.TrimSpace(inst) == "" {
		inst = "ARKORA TI"
	}
	if strings.TrimSpace(logo) != "" {
		return fmt.Sprintf(`<div style="display:flex;align-items:center;gap:10px">
			<img src="%s" alt="Logo" style="height:32px;max-width:120px;object-fit:contain;background:#ffffff;padding:3px 6px;border-radius:4px;border:1px solid #edebe9" />
			<div>
				<div style="font-size:13.5px;font-weight:700;color:#1a1c1c">%s</div>
				<div style="font-size:10.5px;color:#8764b8;font-weight:600">%s (%s)</div>
			</div>
		</div>`, logo, html.EscapeString(inst), html.EscapeString(nombreNodo), html.EscapeString(codigoNodo))
	}
	return fmt.Sprintf(`<div style="display:flex;align-items:center;gap:10px">
		<div style="width:32px;height:32px;border-radius:4px;background:#8764b8;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#fff">N</div>
		<div>
			<div style="font-size:13.5px;font-weight:700;color:#1a1c1c">%s</div>
			<div style="font-size:10.5px;color:#8764b8;font-weight:600">%s (%s)</div>
		</div>
	</div>`, html.EscapeString(inst), html.EscapeString(nombreNodo), html.EscapeString(codigoNodo))
}

// Handler construye el enrutador HTTP ligero del Punto de Distribución.
func (n *NodeServer) Handler() http.Handler {
	mux := http.NewServeMux()

	// 1. Recepción de telemetría de los Agentes en red local (LAN)
	mux.HandleFunc("/api/v1/relay/ingest", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, 512*1024)
		defer r.Body.Close()

		var rep scanner.TelemetryReport
		if err := json.NewDecoder(r.Body).Decode(&rep); err != nil {
			http.Error(w, `{"success":false,"error":"payload inválido"}`, http.StatusBadRequest)
			return
		}

		queued, _ := n.IngestReport(rep)
		// Sincronizar inmediatamente hacia el Servidor Central para reflejar el equipo y su distribuidor en tiempo real
		go func() {
			time.Sleep(150 * time.Millisecond)
			_ = n.FlushToCentral()
		}()

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":      true,
			"nodo":         n.cfg.CodigoNodo,
			"en_cola_lote": queued,
			"ram_nodo_mb":  memory.ReadStats().AllocMB,
		})
	})

	// 2. Estado de salud y consumo de RAM del Nodo Distribuidor
	mux.HandleFunc("/api/v1/relay/health", func(w http.ResponseWriter, r *http.Request) {
		n.mu.Lock()
		queued := len(n.bySerial)
		seen := len(n.seenPCs)
		n.mu.Unlock()

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":          true,
			"instalado":        n.IsAlreadyInstalled(),
			"codigo_nodo":      n.cfg.CodigoNodo,
			"nombre_nodo":      n.cfg.NombreNodo,
			"tipo_nodo":        n.cfg.TipoNodo,
			"en_cola":          queued,
			"equipos_atendidos": seen,
			"memoria":          memory.ReadStats(),
		})
	})

	// 3. Catálogo de paquetes e instaladores en caché LAN del distribuidor
	mux.HandleFunc("/api/v1/relay/packages", func(w http.ResponseWriter, r *http.Request) {
		n.mu.Lock()
		pkgs := n.packages
		n.mu.Unlock()

		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success": true,
			"nodo":    n.cfg.CodigoNodo,
			"data":    pkgs,
		})
	})

	// 4. Forzar sincronización de lote al Servidor Central
	mux.HandleFunc("/api/flush-now", func(w http.ResponseWriter, r *http.Request) {
		err := n.FlushToCentral()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success": err == nil,
			"memoria": memory.ReadStats(),
		})
	})

	// 5. Instalar Nodo en Segundo Plano desde el Asistente (/setup)
	mux.HandleFunc("/api/install", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			InstallDir string `json:"installDir"`
			AutoStart  bool   `json:"autoStart"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		installedPath, err := n.PerformNodeInstallation(body.InstallDir, body.AutoStart)
		_ = n.FlushToCentral()
		w.Header().Set("Content-Type", "application/json")
		if err != nil {
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": err.Error()})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"success":     true,
			"install_dir": installedPath,
			"codigo_nodo": n.cfg.CodigoNodo,
			"puerto":      n.cfg.PuertoEscucha,
			"memoria_go":  memory.ReadStats(),
		})
	})

	// 6. Desinstalar Nodo (/api/uninstall)
	mux.HandleFunc("/api/uninstall", func(w http.ResponseWriter, r *http.Request) {
		err := n.PerformNodeUninstall()
		w.Header().Set("Content-Type", "application/json")
		if err != nil {
			_ = json.NewEncoder(w).Encode(map[string]any{"success": false, "error": err.Error()})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"success": true})
		go func() {
			time.Sleep(600 * time.Millisecond)
			systray.RemoveTrayIcon()
			os.Exit(0)
		}()
	})

	// 6.5. Actualizar configuración/logo desde un instalador recién ejecutado (/api/update-config)
	mux.HandleFunc("/api/update-config", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		var incoming config.NodeConfig
		if err := json.NewDecoder(r.Body).Decode(&incoming); err == nil {
			n.mu.Lock()
			if strings.TrimSpace(incoming.LogoSistema) != "" {
				n.cfg.LogoSistema = incoming.LogoSistema
			}
			if strings.TrimSpace(incoming.NombreInstitucion) != "" {
				n.cfg.NombreInstitucion = incoming.NombreInstitucion
			}
			if strings.TrimSpace(incoming.NombreNodo) != "" {
				n.cfg.NombreNodo = incoming.NombreNodo
			}
			n.mu.Unlock()
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"success": true})
	})

	// 7. Asistente de Instalación del Punto de Distribución (/setup)
	mux.HandleFunc("/setup", func(w http.ResponseWriter, r *http.Request) {
		if n.IsAlreadyInstalled() && r.URL.Query().Get("reinstall") != "1" {
			http.Redirect(w, r, "/", http.StatusFound)
			return
		}
		brandHTML := n.renderBrandHTML()
		favHTML := n.renderFaviconHTML()
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = fmt.Fprintf(w, nodeSetupWizardHTML,
			html.EscapeString(n.cfg.NombreNodo),
			favHTML,
			brandHTML,
			html.EscapeString(n.cfg.NombreNodo),
			html.EscapeString(n.cfg.CodigoNodo),
			n.cfg.PuertoEscucha,
			html.EscapeString(n.cfg.ServidorPrincipalURL),
			n.cfg.MaxLoteEquipos,
			n.cfg.LimiteRamMB,
			strings.ReplaceAll(DefaultNodeInstallDir(), `\`, `\\`),
			html.EscapeString(DefaultNodeInstallDir()),
		)
	})

	// 8. Panel de Control Local del Punto de Distribución (/)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		brandHTML := n.renderBrandHTML()
		favHTML := n.renderFaviconHTML()
		n.mu.Lock()
		seenCount := len(n.seenPCs)
		syncTime := n.lastSync
		var pcsRows strings.Builder
		if seenCount == 0 {
			pcsRows.WriteString(`<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:14px">Esperando reportes de Agentes en la red...</td></tr>`)
		} else {
			for _, pc := range n.seenPCs {
				fmt.Fprintf(&pcsRows, `<tr>
					<td style="font-weight:700;color:#38bdf8">%s</td>
					<td>%s</td>
					<td style="font-family:monospace;color:#10b981">%s</td>
					<td>%d programas</td>
				</tr>`,
					html.EscapeString(pc.Hostname),
					html.EscapeString(pc.IPLocal),
					html.EscapeString(pc.NumeroSerieDetectado),
					len(pc.Software),
				)
			}
		}
		n.mu.Unlock()
		mem := memory.ReadStats()

		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = fmt.Fprintf(w, nodePanelHTML,
			html.EscapeString(n.cfg.NombreNodo),
			favHTML,
			brandHTML,
			mem.AllocMB,
			mem.LimitMB,
			html.EscapeString(syncTime),
			html.EscapeString(n.cfg.NombreNodo),
			html.EscapeString(n.cfg.CodigoNodo),
			n.cfg.PuertoEscucha,
			seenCount,
			n.cfg.MaxLoteEquipos,
			html.EscapeString(n.cfg.ServidorPrincipalURL),
			pcsRows.String(),
		)
	})

	return mux
}

const nodeSetupWizardHTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Instalador Nodo • %s</title>
%s
<style>
  * { box-sizing: border-box; }
  body {
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: #faf9f8;
    color: #1a1c1c;
    margin: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    user-select: none;
  }
  .header {
    background: #ffffff;
    padding: 12px 20px;
    border-bottom: 1px solid #edebe9;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .steps-bar { display: flex; gap: 6px; }
  .step-dot {
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    background: #f3f2f1;
    color: #605e5c;
    border: 1px solid #edebe9;
  }
  .step-dot.active { background: #0078d4; color: #fff; border-color: #0078d4; }
  .content { flex: 1; padding: 18px 20px; overflow-y: auto; }
  .step-pane { display: none; }
  .step-pane.active { display: block; }
  .card {
    background: #ffffff;
    border: 1px solid #edebe9;
    border-radius: 6px;
    padding: 14px 16px;
    margin-bottom: 10px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .lbl { font-size: 10px; color: #605e5c; font-weight: 600; text-transform: uppercase; }
  .val { font-size: 12.5px; font-weight: 700; color: #1a1c1c; margin-top: 2px; word-break: break-all; }
  .input {
    width: 100%%;
    height: 32px;
    background: #ffffff;
    border: 1px solid #c0c7d4;
    color: #1a1c1c;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 12px;
    margin-top: 4px;
  }
  .chk-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    background: #ffffff;
    border: 1px solid #edebe9;
    border-radius: 6px;
    margin-bottom: 8px;
    font-size: 12px;
  }
  .footer {
    padding: 10px 20px;
    background: #faf9f8;
    border-top: 1px solid #edebe9;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .btn { height: 32px; border: none; padding: 0 14px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; display: inline-flex; align-items: center; }
  .btn-primary { background: #0078d4; color: #fff; }
  .btn-primary:hover { background: #005faa; }
  .btn-outline { background: #ffffff; color: #1a1c1c; border: 1px solid #c0c7d4; }
  .btn-success { background: #107c10; color: #fff; }
  .progress-wrap { height: 8px; background: #f3f2f1; border-radius: 99px; overflow: hidden; margin: 12px 0; }
  .progress-bar { height: 100%%; width: 0%%; background: #0078d4; transition: width 0.3s ease; border-radius: 99px; }
</style>
</head>
<body>
  <div class="header">
    %s
    <div class="steps-bar">
      <span id="dot-1" class="step-dot active">1. Nodo</span>
      <span id="dot-2" class="step-dot">2. Destino</span>
      <span id="dot-3" class="step-dot">3. Instalar</span>
      <span id="dot-4" class="step-dot">4. Listo</span>
    </div>
  </div>
  <div class="content">
    <div id="step-1" class="step-pane active">
      <div class="card grid2">
        <div><div class="lbl">Punto de Distribución</div><div class="val">%s</div></div>
        <div><div class="lbl">Código</div><div class="val" style="color:#8764b8">%s</div></div>
        <div><div class="lbl">Puerto TCP</div><div class="val">%d</div></div>
        <div><div class="lbl">Servidor Central</div><div class="val">%s</div></div>
        <div><div class="lbl">Capacidad de Lote</div><div class="val">%d equipos</div></div>
        <div><div class="lbl">Límite RAM Go</div><div class="val" style="color:#107c10">&le; %d MB</div></div>
      </div>
    </div>
    <div id="step-2" class="step-pane">
      <div class="card">
        <div class="lbl">Directorio de Instalación</div>
        <input id="inp-dir" class="input" type="text" value="%s" />
      </div>
      <label class="chk-row"><input type="checkbox" checked disabled /><span><b>Ejecución en Segundo Plano</b> (Icono en Barra de Tareas)</span></label>
      <label class="chk-row"><input id="chk-autostart" type="checkbox" checked /><span><b>Iniciar automáticamente con Windows</b></span></label>
    </div>
    <div id="step-3" class="step-pane">
      <div class="progress-wrap"><div id="prog-bar" class="progress-bar"></div></div>
      <div id="prog-log" class="card" style="font-family:monospace;font-size:11px;color:#404752;line-height:1.6">Instalando Punto de Distribución...</div>
    </div>
    <div id="step-4" class="step-pane">
      <div class="card grid2" style="border-color:#a8e0a4;border-left:3px solid #107c10">
        <div><div class="lbl">Código Nodo</div><div id="res-code" class="val" style="color:#8764b8">-</div></div>
        <div><div class="lbl">Puerto Activo</div><div id="res-port" class="val">-</div></div>
        <div><div class="lbl">RAM en Uso</div><div id="res-ram" class="val" style="color:#107c10">-</div></div>
        <div><div class="lbl">Ruta Instalada</div><div id="res-dir" class="val">%s</div></div>
      </div>
    </div>
  </div>
  <div class="footer">
    <div style="font-size:11px;color:#605e5c;font-weight:600">Instalador Nativo Arkora</div>
    <div style="display:flex;gap:8px">
      <button id="btn-back" class="btn btn-outline" style="display:none" onclick="goStep(1)">Atrás</button>
      <button id="btn-next" class="btn btn-primary" onclick="nextStep()">Siguiente &rarr;</button>
    </div>
  </div>
<script>
let currentStep = 1;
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
    btnNext.innerHTML = 'Abrir Panel del Nodo';
    btnNext.onclick = () => { window.location.href = '/'; };
  }
}
async function nextStep() {
  if (currentStep === 1) { goStep(2); return; }
  if (currentStep === 2) {
    goStep(3);
    const bar = document.getElementById('prog-bar');
    const log = document.getElementById('prog-log');
    bar.style.width = '30%%';
    log.innerHTML = '• Creando carpeta del nodo y caché local...<br>';
    await new Promise(r => setTimeout(r, 250));
    bar.style.width = '65%%';
    log.innerHTML += '• Registrando servicio en segundo plano...<br>';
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
      bar.style.width = '100%%';
      document.getElementById('res-code').textContent = data.codigo_nodo || 'Activo';
      document.getElementById('res-port').textContent = '127.0.0.1:' + (data.puerto || 17480);
      if (data.memoria_go) {
        document.getElementById('res-ram').textContent = (data.memoria_go.alloc_mb || 0.18).toFixed(2) + ' MB / ' + data.memoria_go.limit_mb + ' MB';
      }
      if (data.install_dir) {
        document.getElementById('res-dir').textContent = data.install_dir;
      }
      goStep(4);
    } catch (e) {
      log.innerHTML += 'Error: ' + e;
    }
  }
}
</script>
</body>
</html>`

const nodePanelHTML = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Nodo Arkora • %s</title>%s
<style>
* { box-sizing: border-box; }
body{font-family:'Inter','Segoe UI',system-ui,-apple-system,sans-serif;background:#faf9f8;color:#1a1c1c;margin:0;height:100vh;display:flex;flex-direction:column}
.topbar{background:#ffffff;border-bottom:1px solid #edebe9;padding:10px 18px;display:flex;justify-content:space-between;align-items:center}
.main{flex:1;padding:14px 18px;overflow-y:auto}
.card{background:#ffffff;border:1px solid #edebe9;border-radius:6px;padding:12px 14px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.04)}
.badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;background:#f3ecf9;color:#8764b8;border:1px solid #d8baff}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.label{font-size:10px;color:#605e5c;font-weight:600;text-transform:uppercase}
.val{font-size:12px;font-weight:700;color:#1a1c1c;margin-top:2px;word-break:break-all}
.btn{height:32px;background:#0078d4;color:#fff;border:none;padding:0 14px;border-radius:4px;font-weight:600;font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center}
.btn:hover{background:#005faa}
.btn-danger{height:32px;background:#fde7e9;color:#ba1a1a;border:1px solid #f1bbbc;padding:0 12px;border-radius:4px;font-weight:600;font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center}
table{width:100%%;border-collapse:collapse;font-size:11.5px}
th{text-align:left;padding:8px 10px;background:#faf9f8;color:#605e5c;font-size:10.5px;font-weight:600;text-transform:uppercase;border-bottom:1px solid #edebe9}
td{padding:7px 10px;border-bottom:1px solid #edebe9;color:#1a1c1c}
.footer{background:#faf9f8;border-top:1px solid #edebe9;padding:10px 18px;display:flex;justify-content:space-between;align-items:center}
</style></head><body>
<div class="topbar">
  %s
  <div style="text-align:right">
    <span class="badge">RAM Nodo: %.2f MB / %d MB</span>
    <div style="font-size:10px;color:#605e5c;margin-top:3px">Sync: %s</div>
  </div>
</div>
<div class="main">
  <div class="card grid3">
    <div><div class="label">Punto de Distribución</div><div class="val">%s (%s)</div></div>
    <div><div class="label">Endpoint LAN</div><div class="val" style="color:#0078d4">http://127.0.0.1:%d/api/v1/relay/ingest</div></div>
    <div><div class="label">Equipos Recolectados</div><div class="val" style="color:#107c10">%d equipos (Lote máx: %d)</div></div>
  </div>
  <div class="card">
    <div class="label">Servidor Central Conectado</div>
    <div class="val">%s</div>
  </div>
  <div class="card" style="padding:0;overflow:hidden">
    <table>
      <thead>
        <tr>
          <th>Equipo (Hostname)</th>
          <th>IP Local</th>
          <th>Serie BIOS</th>
          <th>Software</th>
        </tr>
      </thead>
      <tbody>%s</tbody>
    </table>
  </div>
</div>
<div class="footer">
  <button class="btn-danger" onclick="uninstallNode()">Desinstalar Nodo</button>
  <button class="btn" onclick="this.textContent='Sincronizando...';fetch('/api/flush-now').then(()=>location.reload())">Sincronizar con Servidor Central</button>
</div>
<script>
(function() {
  try {
    const bc = new BroadcastChannel('arkora_node_ui_singleton');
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
})();
async function uninstallNode() {
  if (!confirm('¿Desinstalar este Punto de Distribución del equipo?')) return;
  await fetch('/api/uninstall', { method: 'POST' });
  document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;flex-direction:column;gap:8px"><div style="font-size:16px;font-weight:700;color:#107c10">✓ Punto de Distribución Desinstalado</div></div>';
  setTimeout(() => window.close(), 1200);
}
</script>
</body></html>`
