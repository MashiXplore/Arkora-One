// src/agente-arkora/go-engine/internal/relay/relay_test.go
// Prueba de concurrencia y memoria simulando 30 Agentes de una Agencia reportando
// simultáneamente al Punto de Distribución (Nodo Local).

package relay

import (
	"fmt"
	"sync"
	"testing"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
	"arkora.diaconia/agente-arkora/internal/scanner"
)

func TestAgency30ConcurrentAgentsBatchAndMemory(t *testing.T) {
	cfg := config.DefaultNodeConfig()
	cfg.MaxLoteEquipos = 35
	cfg.LimiteRamMB = 15

	node := NewNodeServer(cfg)

	var wg sync.WaitGroup
	// Simular los 30 equipos de una agencia enviando su escaneo al mismo tiempo
	for i := 1; i <= 30; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			rep := scanner.TelemetryReport{
				TokenAgente:          "ark-token-agencia",
				NumeroSerieDetectado: fmt.Sprintf("SN-AGENCIA-%02d", idx),
				AssetTagDetectado:    fmt.Sprintf("DIAC-AG1-%03d", idx),
				Hostname:             fmt.Sprintf("PC-AGENCIA-%02d", idx),
				SistemaOperativo:     "Windows 11 Pro",
				CPUModelo:            "Intel Core i5-12500",
				RAMTotalGB:           16,
				Discos: []scanner.DiskInfo{
					{Unidad: "C:", CapacidadGB: 512, LibreGB: 310, PorcentajeUso: 39.5, EstadoSalud: "Óptimo"},
				},
				Software: []scanner.SoftwareItem{
					{Nombre: "Google Chrome", Version: "124.0", Editor: "Google", CumpleRegla: true},
					{Nombre: "ESET Endpoint Security", Version: "11.0", Editor: "ESET", CumpleRegla: true},
				},
				CumplimientoOK: true,
			}
			node.IngestReport(rep)
		}(i)
	}
	wg.Wait()

	batch := node.DrainBatch()
	if batch.TotalEquipos != 30 {
		t.Fatalf("se esperaban 30 equipos consolidados en el lote, se obtuvieron %d", batch.TotalEquipos)
	}

	stats := memory.ReadStats()
	if !stats.WithinBudget {
		t.Fatalf("el nodo superó el presupuesto de 15 MB: %.2f MB", stats.AllocMB)
	}
	if stats.AllocMB > 6.0 {
		t.Fatalf("el nodo con 30 equipos concurrentes usó demasiada RAM: %.2f MB", stats.AllocMB)
	}

	t.Logf("OK: 30 equipos de agencia consolidados en 1 lote | RAM del Nodo=%.2f MB (Límite=%d MB)",
		stats.AllocMB, stats.LimitMB)
}

