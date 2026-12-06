// src/agente-arkora/go-engine/internal/memory/guard.go
// Guardián de Memoria del Agente Arkora y Nodo de Distribución en Go.
// Garantiza que el proceso en segundo plano NUNCA dispare el consumo de RAM.

package memory

import (
	"runtime"
	"runtime/debug"
	"sync/atomic"
)

// Stats contiene las métricas instantáneas de memoria del proceso Go.
type Stats struct {
	AllocMB      float64 `json:"alloc_mb"`
	TotalAllocMB float64 `json:"total_alloc_mb"`
	SysMB        float64 `json:"sys_mb"`
	LimitMB      int64   `json:"limit_mb"`
	HeapObjects  uint64  `json:"heap_objects"`
	NumGC        uint32  `json:"num_gc"`
	WithinBudget bool    `json:"within_budget"`
}

var configuredLimitMB atomic.Int64

// Configure aplica un límite estricto al recolector de basura (GC) de Go
// y ajusta la agresividad de recolección para mantener una huella de RAM mínima.
func Configure(limitMB int64) {
	if limitMB <= 0 {
		limitMB = 12 // 12 MB por defecto para el Agente en barra de tareas
	}
	configuredLimitMB.Store(limitMB)

	// Establecer límite suave/estricto en bytes en el runtime de Go (Go 1.19+)
	debug.SetMemoryLimit(limitMB * 1024 * 1024)

	// GC más frecuente (35% en vez de 100%) para evitar picos durante el escaneo WMI
	debug.SetGCPercent(35)
}

// ForceCompact libera inmediatamente las páginas de memoria no utilizadas
// devolviéndolas al sistema operativo (Windows) tras finalizar cada escaneo o lote.
func ForceCompact() {
	runtime.GC()
	debug.FreeOSMemory()
}

// ReadStats obtiene el consumo actual de RAM en Megabytes (MB).
func ReadStats() Stats {
	var m runtime.MemStats
	runtime.ReadMemStats(&m)

	limit := configuredLimitMB.Load()
	if limit <= 0 {
		limit = 12
	}

	allocMB := float64(m.Alloc) / (1024.0 * 1024.0)
	sysMB := float64(m.Sys) / (1024.0 * 1024.0)
	totalAllocMB := float64(m.TotalAlloc) / (1024.0 * 1024.0)

	return Stats{
		AllocMB:      round2(allocMB),
		TotalAllocMB: round2(totalAllocMB),
		SysMB:        round2(sysMB),
		LimitMB:      limit,
		HeapObjects:  m.HeapObjects,
		NumGC:        m.NumGC,
		WithinBudget: allocMB <= float64(limit),
	}
}

func round2(v float64) float64 {
	return float64(int64(v*100+0.5)) / 100.0
}

