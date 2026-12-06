// src/agente-arkora/go-engine/cmd/arkora-node/main.go
// Ejecutable Todo-en-Uno del Punto de Distribución (Nodo de Agencia) en Go.

package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"time"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
	"arkora.diaconia/agente-arkora/internal/relay"
	"arkora.diaconia/agente-arkora/internal/systray"
)

func main() {
	configPath := flag.String("config", "node.config.json", "Ruta al archivo de configuración del Nodo Distribuidor")
	healthCheck := flag.Bool("self-test", false, "Ejecutar autodiagnóstico de memoria y salir")
	daemon := flag.Bool("daemon", false, "Ejecutar silenciosamente en segundo plano")
	uninstall := flag.Bool("uninstall", false, "Desinstalar el Punto de Distribución desde el Panel de Control de Windows")
	quiet := flag.Bool("quiet", false, "Modo silencioso sin diálogos")
	flag.Parse()

	cfg := config.LoadNodeConfig(*configPath)
	node := relay.NewNodeServer(cfg)
	mem := memory.ReadStats()

	if *uninstall {
		systray.HideConsoleIfAny()
		localAddr := fmt.Sprintf("127.0.0.1:%d", cfg.PuertoEscucha)
		client := &http.Client{Timeout: 1200 * time.Millisecond}
		_, _ = client.Post(fmt.Sprintf("http://%s/api/uninstall", localAddr), "application/json", nil)
		_ = node.PerformNodeUninstall()
		if !*quiet {
			systray.ShowMessageBox("Punto de Distribución Arkora TI", "El Punto de Distribución Arkora TI ha sido desinstalado correctamente de este equipo.")
		}
		os.Exit(0)
	}

	if *healthCheck {
		fmt.Printf("[Punto de Distribución Arkora] Nodo: %s (%s) | Puerto LAN: %d | Max Lote: %d equipos | RAM Nodo: %.2f MB / %d MB\n",
			cfg.NombreNodo, cfg.CodigoNodo, cfg.PuertoEscucha, cfg.MaxLoteEquipos, mem.AllocMB, mem.LimitMB)
		os.Exit(0)
	}

	systray.HideConsoleIfAny()

	localAddr := fmt.Sprintf("127.0.0.1:%d", cfg.PuertoEscucha)
	panelURL := fmt.Sprintf("http://%s/", localAddr)
	setupURL := fmt.Sprintf("http://%s/setup", localAddr)

	targetURL := setupURL
	if node.IsAlreadyInstalled() {
		targetURL = panelURL
	}

	// Si ya está corriendo en ese puerto, actualizar su logo/configuración y abrir la ventana correspondiente
	if conn, err := net.DialTimeout("tcp", localAddr, 400*time.Millisecond); err == nil {
		_ = conn.Close()
		if cfgBytes, mErr := json.Marshal(cfg); mErr == nil {
			client := &http.Client{Timeout: 800 * time.Millisecond}
			_, _ = client.Post(fmt.Sprintf("http://%s/api/update-config", localAddr), "application/json", bytes.NewReader(cfgBytes))
		}
		if !*daemon {
			systray.OpenAppWindow(targetURL)
		}
		os.Exit(0)
	}

	syncInterval := time.Duration(cfg.IntervaloSyncMin) * time.Minute
	if syncInterval < time.Minute {
		syncInterval = 5 * time.Minute
	}
	go func() {
		time.Sleep(1500 * time.Millisecond)
		_ = node.FlushToCentral()
		ticker := time.NewTicker(syncInterval)
		defer ticker.Stop()
		for range ticker.C {
			_ = node.FlushToCentral()
		}
	}()

	listenAddr := fmt.Sprintf("0.0.0.0:%d", cfg.PuertoEscucha)
	srv := &http.Server{
		Addr:              listenAddr,
		Handler:           node.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
	}
	go func() {
		_ = srv.ListenAndServe()
	}()

	if !*daemon {
		go func() {
			time.Sleep(350 * time.Millisecond)
			systray.OpenAppWindow(targetURL)
		}()
	}

	systray.Run(systray.Actions{
		Tooltip:     fmt.Sprintf("Nodo Arkora • %s (Puerto %d)", cfg.CodigoNodo, cfg.PuertoEscucha),
		BalloonText: fmt.Sprintf("Punto de Distribución %s activo en segundo plano.", cfg.NombreNodo),
		OnOpenPanel: func() { systray.OpenAppWindow(panelURL) },
		OnOpenSetup: func() { systray.OpenAppWindow(panelURL) },
		OnScanNow: func() {
			_ = node.FlushToCentral()
			systray.OpenAppWindow(panelURL)
		},
		OnUninstall: func() {
			_ = node.PerformNodeUninstall()
			systray.RemoveTrayIcon()
			os.Exit(0)
		},
		OnExit: func() { os.Exit(0) },
	})
}
