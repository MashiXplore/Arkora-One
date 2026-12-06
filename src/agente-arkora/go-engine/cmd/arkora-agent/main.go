// src/agente-arkora/go-engine/cmd/arkora-agent/main.go
// Ejecutable Todo-en-Uno del Agente Arkora en Go (Instalador + Servicio en Segundo Plano + Panel + Desinstalador).

package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
	"arkora.diaconia/agente-arkora/internal/scanner"
	"arkora.diaconia/agente-arkora/internal/systray"
	"arkora.diaconia/agente-arkora/internal/traypanel"
)

func logTrace(msg string) {
	logPath := filepath.Join(traypanel.DefaultInstallDir(), "debug_trace.log")
	_ = os.MkdirAll(traypanel.DefaultInstallDir(), 0755)
	f, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0644)
	if err == nil {
		_, _ = fmt.Fprintf(f, "[%s] PID %d: %s\n", time.Now().Format("15:04:05.000"), os.Getpid(), msg)
		_ = f.Close()
	}
}

func main() {
	defer func() {
		if r := recover(); r != nil {
			logTrace(fmt.Sprintf("PANIC: %v", r))
		}
	}()
	logTrace(fmt.Sprintf("Inicio con args: %v", os.Args))
	configPath := flag.String("config", "agent.config.json", "Ruta al archivo de configuración del Agente Arkora")
	once := flag.Bool("once", false, "Ejecutar un solo escaneo y terminar")
	dry := flag.Bool("dry", false, "Escanear sin enviar el reporte a ningún Punto de Distribución")
	jsonOut := flag.Bool("json", false, "Imprimir solo el reporte JSON por la salida estándar")
	daemon := flag.Bool("daemon", false, "Ejecutar silenciosamente en segundo plano")
	uninstall := flag.Bool("uninstall", false, "Desinstalar el Agente Arkora desde el Panel de Control de Windows")
	quiet := flag.Bool("quiet", false, "Modo silencioso sin diálogos")
	flag.Parse()

	cfg := config.LoadAgentConfig(*configPath)
	memory.Configure(cfg.LimiteRamMB)

	agent := traypanel.NewAgentRuntime(cfg)

	if *uninstall {
		systray.HideConsoleIfAny()
		addr := fmt.Sprintf("127.0.0.1:%d", cfg.PuertoPanelLocal)
		client := &http.Client{Timeout: 1200 * time.Millisecond}
		_, _ = client.Post(fmt.Sprintf("http://%s/api/uninstall", addr), "application/json", nil)
		_ = agent.PerformUninstall()
		if !*quiet {
			systray.ShowMessageBox("Agente Arkora TI", "El Agente Arkora TI ha sido desinstalado correctamente de este equipo.")
		}
		os.Exit(0)
	}

	if *once || *dry {
		var rep scanner.TelemetryReport
		if *dry {
			rep = scanner.RunScan(cfg)
		} else {
			rep = agent.ExecuteScanAndSync()
		}
		if *jsonOut {
			_ = json.NewEncoder(os.Stdout).Encode(rep)
		}
		os.Exit(0)
	}

	systray.HideConsoleIfAny()

	addr := fmt.Sprintf("127.0.0.1:%d", cfg.PuertoPanelLocal)
	panelURL := fmt.Sprintf("http://%s/", addr)
	setupURL := fmt.Sprintf("http://%s/setup", addr)

	targetURL := setupURL
	isInstalled := agent.IsAlreadyInstalled()
	if isInstalled {
		targetURL = panelURL
	}

	openAdaptiveWindow := func(u string) {
		if u == setupURL {
			systray.OpenSetupWindow(u)
		} else {
			systray.OpenAppWindow(u)
		}
	}

	// Si ya hay una instancia del agente corriendo en ese puerto:
	// - Si se ejecuta desde un instalador nuevo (fuera de %LOCALAPPDATA%\ArkoraAgent), apagar la instancia vieja y reemplazarla.
	// - Si es el mismo ejecutable instalado, actualizar su configuración y abrir el Panel.
	if conn, err := net.DialTimeout("tcp", addr, 400*time.Millisecond); err == nil {
		_ = conn.Close()
		exePath, _ := os.Executable()
		destExe := filepath.Join(traypanel.DefaultInstallDir(), "arkora-agent.exe")
		isExternalInstaller := exePath != "" && !strings.EqualFold(filepath.Clean(exePath), filepath.Clean(destExe))

		if isExternalInstaller {
			logTrace(fmt.Sprintf("Instalador externo detectado (%s), deteniendo instancia anterior en %s...", exePath, addr))
			client := &http.Client{Timeout: 800 * time.Millisecond}
			_, _ = client.Post(fmt.Sprintf("http://%s/api/shutdown", addr), "application/json", nil)
			time.Sleep(350 * time.Millisecond)
			if isInstalled {
				if srcData, readErr := os.ReadFile(exePath); readErr == nil {
					_ = os.WriteFile(destExe, srcData, 0755)
				}
			}
		} else {
			logTrace(fmt.Sprintf("Detectada instancia previa en %s, solicitando foco de ventana única...", addr))
			client := &http.Client{Timeout: 800 * time.Millisecond}
			if cfgBytes, mErr := json.Marshal(cfg); mErr == nil {
				_, _ = client.Post(fmt.Sprintf("http://%s/api/update-config", addr), "application/json", bytes.NewReader(cfgBytes))
			}
			if !*daemon {
				if resp, oErr := client.Post(fmt.Sprintf("http://%s/api/open-ui", addr), "application/json", nil); oErr == nil {
					_ = resp.Body.Close()
				} else {
					openAdaptiveWindow(targetURL)
				}
			}
			os.Exit(0)
		}
	}

	logTrace(fmt.Sprintf("Iniciando servicio principal en puerto %d (daemon=%v)", cfg.PuertoPanelLocal, *daemon))

	// Escaneo inicial en segundo plano
	go func() {
		agent.ExecuteScanAndSync()
	}()

	// Ciclo periódico en segundo plano sin fugas de memoria
	interval := time.Duration(cfg.IntervaloEscaneoMin) * time.Minute
	if interval < time.Minute {
		interval = 15 * time.Minute
	}
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for range ticker.C {
			agent.ExecuteScanAndSync()
		}
	}()

	if cfg.PuertoPanelLocal <= 0 {
		cfg.PuertoPanelLocal = 17481
	}

	listener, err := net.Listen("tcp4", fmt.Sprintf("0.0.0.0:%d", cfg.PuertoPanelLocal))
	if err != nil {
		listener, err = net.Listen("tcp4", fmt.Sprintf("127.0.0.1:%d", cfg.PuertoPanelLocal))
	}
	if err != nil {
		logTrace(fmt.Sprintf("ERROR net.Listen: %v", err))
	} else {
		logTrace(fmt.Sprintf("Servidor HTTP escuchando exitosamente en %s", listener.Addr()))
		srv := &http.Server{
			Handler:           agent.Handler(),
			ReadHeaderTimeout: 5 * time.Second,
		}
		go func() {
			if sErr := srv.Serve(listener); sErr != nil {
				logTrace(fmt.Sprintf("srv.Serve error: %v", sErr))
			}
		}()
	}

	// Si no es modo demonio silencioso, abrir el Panel Local (grande si tiene datos completos) o el Instalador (compacto)
	if !*daemon {
		go func() {
			time.Sleep(350 * time.Millisecond)
			openAdaptiveWindow(targetURL)
		}()
	}

	// Mostrar siempre el icono en la bandeja del sistema (System Tray / Iconos pequeños) salvo que esté explícitamente deshabilitado
	if !cfg.HabilitarSystray {
		logTrace("Systray deshabilitado por configuración. Servidor HTTP y escáner permanente.")
		select {}
	}

	balloonMsg := ""
	if !*daemon {
		balloonMsg = fmt.Sprintf("%s activo en segundo plano.", cfg.NombrePerfil)
	}

	systray.Run(systray.Actions{
		Tooltip:     fmt.Sprintf("Agente Arkora • %s (RAM <= %d MB)", cfg.NombrePerfil, cfg.LimiteRamMB),
		BalloonText: balloonMsg,
		OnOpenPanel: func() { systray.OpenAppWindow(panelURL) },
		OnOpenSetup: func() { systray.OpenSetupWindow(setupURL) },
		OnScanNow: func() {
			agent.ExecuteScanAndSync()
			systray.OpenAppWindow(panelURL)
		},
		OnUninstall: func() {
			_ = agent.PerformUninstall()
			systray.RemoveTrayIcon()
			os.Exit(0)
		},
		OnExit: func() { os.Exit(0) },
	})

	select {}
}
