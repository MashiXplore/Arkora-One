// src/agente-arkora/go-engine/internal/scanner/scanner_test.go
// Pruebas de escaneo de hardware, discos, comparación de versiones y huella de memoria.

package scanner

import (
	"testing"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
)

func TestParseHardwareAndCompliance(t *testing.T) {
	memory.Configure(12)

	rep := TelemetryReport{}
	rawHW := "SN=PF3X9912\nTAG=DIAC-LPZ-0042\nCPU=Intel(R) Core(TM) i7-13700\nRAM=17179869184\nOS=Microsoft Windows 11 Pro"
	ParseHardwareLines(rawHW, &rep)

	if rep.NumeroSerieDetectado != "PF3X9912" {
		t.Fatalf("serial incorrecto: %s", rep.NumeroSerieDetectado)
	}
	if rep.AssetTagDetectado != "DIAC-LPZ-0042" {
		t.Fatalf("asset tag incorrecto: %s", rep.AssetTagDetectado)
	}
	if rep.RAMTotalGB != 16.0 {
		t.Fatalf("RAM esperada 16.0 GB, obtenida %.1f", rep.RAMTotalGB)
	}

	rawDisks := "C:|Sistema|512110190592|32212254720\nD:|Datos|1000204886016|800163908812"
	disks := ParseDiskLines(rawDisks)
	if len(disks) != 2 {
		t.Fatalf("se esperaban 2 discos, se obtuvieron %d", len(disks))
	}
	if disks[0].EstadoSalud != "Crítico" {
		t.Fatalf("el disco C: con >93%% ocupado debería marcarse Crítico, se obtuvo %s", disks[0].EstadoSalud)
	}

	rules := []config.SoftwareRule{
		{Nombre: "Google Chrome", VersionMinima: "122.0", Obligatorio: true},
		{Nombre: "ESET Endpoint", VersionMinima: "11.0", Obligatorio: true},
	}

	rawSW := "Google Chrome|120.0.6099.110|Google LLC\n7-Zip 24.08 (x64)|24.08|Igor Pavlov"
	sw := ParseSoftwareLines(rawSW, rules)

	alerts, ok := EvaluateCompliance(disks, sw, rules)
	if ok {
		t.Fatalf("se esperaba incumplimiento por Chrome desactualizado, ESET faltante y Disco C crítico")
	}
	if len(alerts) != 3 {
		t.Fatalf("se esperaban 3 alertas exactas, se obtuvieron %d", len(alerts))
	}

	stats := memory.ReadStats()
	if stats.AllocMB > 4.0 {
		t.Fatalf("el escáner consumió demasiada memoria: %.2f MB", stats.AllocMB)
	}
	t.Logf("OK: Serial=%s | Tag=%s | Alertas=%d | RAM del Escáner=%.2f MB",
		rep.NumeroSerieDetectado, rep.AssetTagDetectado, len(alerts), stats.AllocMB)
}

