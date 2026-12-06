// src/agente-arkora/go-engine/internal/config/config.go
// Configuración tipada para el Agente de Endpoint y para el Punto de Distribución (Nodo).

package config

import (
	"bytes"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
)

const (
	EmbeddedConfigStartMarker = "\n---ARKORA_EMBEDDED_CONFIG_START---\n"
	EmbeddedConfigEndMarker   = "\n---ARKORA_EMBEDDED_CONFIG_END---\n"
)

// SoftwareRule define una regla de versión mínima de software que el agente debe auditar.
type SoftwareRule struct {
	Nombre         string `json:"nombre"`
	VersionMinima  string `json:"version_minima"`
	Obligatorio    bool   `json:"obligatorio"`
	AccionIncumple string `json:"accion_incumple"` // "alerta" | "instalar_distribuidor"
}

// AgentConfig representa la configuración incrustada en cada instalador personalizado del Agente Arkora.
type AgentConfig struct {
	PerfilID                int            `json:"perfil_id"`
	NombrePerfil            string         `json:"nombre_perfil"`
	VersionAgente           string         `json:"version_agente"`
	TokenAgente             string         `json:"token_agente"`
	PuntoDistribucionID     int            `json:"punto_distribucion_id"`
	PuntoDistribucionNom    string         `json:"punto_distribucion_nombre"`
	PuntoDistribucionCod    string         `json:"punto_distribucion_codigo"`
	PuntoDistribucionURL    string         `json:"punto_distribucion_url"`
	ServidorPrincipalURL    string         `json:"servidor_principal_url"`
	FallbackPrincipal       bool           `json:"fallback_principal"`
	IntervaloEscaneoMin     int            `json:"intervalo_escaneo_min"`
	LimiteRamMB             int64          `json:"limite_ram_mb"`
	ScanHardware            bool           `json:"scan_hardware"`
	ScanDiscos              bool           `json:"scan_discos"`
	ScanSoftware            bool           `json:"scan_software"`
	ScanRed                 bool           `json:"scan_red"`
	HabilitarSystray        bool           `json:"habilitar_systray"`
	HabilitarPanelTecnico   bool           `json:"habilitar_panel_tecnico"`
	PinTecnico              string         `json:"pin_tecnico"`
	PuertoPanelLocal        int            `json:"puerto_panel_local"`
	LogoSistema             string         `json:"logo_sistema"`
	NombreInstitucion       string         `json:"nombre_institucion"`
	ReglasSoftware          []SoftwareRule `json:"reglas_software"`
}

// NodeConfig representa la configuración de un Punto de Distribución (Nodo de Agencia).
type NodeConfig struct {
	NodoID               int    `json:"nodo_id"`
	NombreNodo           string `json:"nombre_nodo"`
	CodigoNodo           string `json:"codigo_nodo"`
	TipoNodo             string `json:"tipo_nodo"` // "principal" | "pruebas" | "agencia"
	PuertoEscucha        int    `json:"puerto_escucha"`
	TokenNodo            string `json:"token_nodo"`
	ServidorPrincipalURL string `json:"servidor_principal_url"`
	IntervaloSyncMin     int    `json:"intervalo_sync_min"`
	MaxLoteEquipos       int    `json:"max_lote_equipos"`
	LimiteRamMB          int64  `json:"limite_ram_mb"`
	DirectorioPaquetes   string `json:"directorio_paquetes"`
	LogoSistema          string `json:"logo_sistema"`
	NombreInstitucion    string `json:"nombre_institucion"`
}

// DefaultAgentConfig devuelve la configuración base segura del Agente.
func DefaultAgentConfig() AgentConfig {
	return AgentConfig{
		PerfilID:                1,
		NombrePerfil:            "Agente de Prueba",
		VersionAgente:           "1.0.0",
		TokenAgente:             "ARK-AGENT-DEFAULT-TOKEN",
		PuntoDistribucionID:     2,
		PuntoDistribucionNom:    "Punto de Distribución de Prueba",
		PuntoDistribucionCod:    "DP-PRUEBA-LOCAL",
		PuntoDistribucionURL:    "http://127.0.0.1:7480",
		ServidorPrincipalURL:    "http://localhost:3000/api/v1/agente-arkora",
		FallbackPrincipal:       true,
		IntervaloEscaneoMin:     15,
		LimiteRamMB:             12,
		ScanHardware:            true,
		ScanDiscos:              true,
		ScanSoftware:            true,
		ScanRed:                 true,
		HabilitarSystray:        true,
		HabilitarPanelTecnico:   true,
		PinTecnico:              "2026",
		PuertoPanelLocal:        17481,
		NombreInstitucion:       "ARKORA TI",
		ReglasSoftware:          []SoftwareRule{},
	}
}

// DefaultNodeConfig devuelve la configuración base para un Punto de Distribución.
func DefaultNodeConfig() NodeConfig {
	return NodeConfig{
		NodoID:               1,
		NombreNodo:           "Punto de Distribución de Prueba",
		CodigoNodo:           "DP-PRUEBA-LOCAL",
		TipoNodo:             "pruebas",
		PuertoEscucha:        7480,
		TokenNodo:            "ARK-NODE-LOCAL",
		ServidorPrincipalURL: "http://localhost:3000/api/v1/agente-arkora",
		IntervaloSyncMin:     5,
		MaxLoteEquipos:       35,
		LimiteRamMB:          15,
		DirectorioPaquetes:   "./packages_cache",
		NombreInstitucion:    "ARKORA TI",
	}
}

// readEmbeddedConfigPayload inspecciona los últimos 1024 KB del propio ejecutable (.exe)
// buscando un bloque JSON incrustado al descargar desde Arkora.
func readEmbeddedConfigPayload() ([]byte, bool) {
	exePath, err := os.Executable()
	if err != nil {
		return nil, false
	}
	f, err := os.Open(exePath)
	if err != nil {
		return nil, false
	}
	defer f.Close()

	info, err := f.Stat()
	if err != nil || info.Size() < int64(len(EmbeddedConfigStartMarker)+len(EmbeddedConfigEndMarker)) {
		return nil, false
	}

	const maxTail = 1024 * 1024
	readSize := info.Size()
	if readSize > maxTail {
		readSize = maxTail
	}

	buf := make([]byte, readSize)
	if _, err := f.ReadAt(buf, info.Size()-readSize); err != nil && err != io.EOF {
		return nil, false
	}

	startIdx := bytes.LastIndex(buf, []byte(EmbeddedConfigStartMarker))
	if startIdx == -1 {
		return nil, false
	}
	payloadStart := startIdx + len(EmbeddedConfigStartMarker)
	endIdx := bytes.Index(buf[payloadStart:], []byte(EmbeddedConfigEndMarker))
	if endIdx == -1 {
		return nil, false
	}

	return buf[payloadStart : payloadStart+endIdx], true
}

// LoadAgentConfig combina la configuración instalada con cualquier trailer incrustado en el .exe.
func LoadAgentConfig(path string) AgentConfig {
	cfg := DefaultAgentConfig()

	// 1. Leer archivo explícito si se pasó por flag y existe
	if path != "" {
		if data, err := os.ReadFile(path); err == nil {
			_ = json.Unmarshal(data, &cfg)
		}
	}

	// 2. Leer configuración instalada en %LOCALAPPDATA%\ArkoraAgent\agent.config.json
	if localAppData := os.Getenv("LOCALAPPDATA"); localAppData != "" {
		installedCfg := filepath.Join(localAppData, "ArkoraAgent", "agent.config.json")
		if data, err := os.ReadFile(installedCfg); err == nil {
			_ = json.Unmarshal(data, &cfg)
		}
	}

	// 3. Si este ejecutable trae configuración incrustada (ej. recién descargado con nuevo Logo o Perfil),
	// aplicar sus valores sobre la configuración en memoria.
	if embedded, ok := readEmbeddedConfigPayload(); ok {
		var embCfg AgentConfig
		if err := json.Unmarshal(embedded, &embCfg); err == nil && embCfg.NombrePerfil != "" {
			prevLogo := cfg.LogoSistema
			cfg = embCfg
			if cfg.LogoSistema == "" && prevLogo != "" {
				cfg.LogoSistema = prevLogo
			}
		}
	}

	return cfg
}

// LoadNodeConfig carga la configuración del Punto de Distribución.
func LoadNodeConfig(path string) NodeConfig {
	cfg := DefaultNodeConfig()
	if path != "" {
		if data, err := os.ReadFile(path); err == nil {
			_ = json.Unmarshal(data, &cfg)
		}
	}
	if localAppData := os.Getenv("LOCALAPPDATA"); localAppData != "" {
		installedCfg := filepath.Join(localAppData, "ArkoraNode", "node.config.json")
		if data, err := os.ReadFile(installedCfg); err == nil {
			_ = json.Unmarshal(data, &cfg)
		}
	}
	if embedded, ok := readEmbeddedConfigPayload(); ok {
		var embCfg NodeConfig
		if err := json.Unmarshal(embedded, &embCfg); err == nil && embCfg.NombreNodo != "" {
			prevLogo := cfg.LogoSistema
			cfg = embCfg
			if cfg.LogoSistema == "" && prevLogo != "" {
				cfg.LogoSistema = prevLogo
			}
		}
	}
	return cfg
}
