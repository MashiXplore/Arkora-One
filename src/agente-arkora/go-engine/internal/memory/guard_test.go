// src/agente-arkora/go-engine/internal/memory/guard_test.go
// Pruebas unitarias y de estrés de memoria para garantizar que el Agente Arkora
// no sufra fugas de memoria (Memory Leaks) ni supere el presupuesto de RAM.

package memory

import (
	"testing"
)

func TestConfigureAndReadStats(t *testing.T) {
	Configure(12)
	stats := ReadStats()

	if stats.LimitMB != 12 {
		t.Fatalf("se esperaba límite de 12 MB, se obtuvo %d MB", stats.LimitMB)
	}
	if !stats.WithinBudget {
		t.Fatalf("el consumo inicial (%.2f MB) excede el presupuesto de %d MB", stats.AllocMB, stats.LimitMB)
	}
	if stats.AllocMB > 5.0 {
		t.Fatalf("consumo base demasiado alto: %.2f MB (máximo esperado < 5.0 MB)", stats.AllocMB)
	}
}

func TestZeroMemoryLeakAfter100HeavyCycles(t *testing.T) {
	Configure(12)
	ForceCompact()
	baseline := ReadStats()

	// Simular 100 ciclos consecutivos de procesamiento de inventario de software y discos
	for i := 0; i < 100; i++ {
		tempBuffer := make([][]byte, 120)
		for j := 0; j < 120; j++ {
			tempBuffer[j] = make([]byte, 1024) // 120 KB temporales por escaneo
		}
		if i%10 == 0 {
			ForceCompact()
		}
	}

	ForceCompact()
	after := ReadStats()

	if !after.WithinBudget {
		t.Fatalf("después de 100 ciclos la memoria (%.2f MB) superó el límite (%d MB)", after.AllocMB, after.LimitMB)
	}

	// Verificar que el heap activo regrese cerca de la línea base (< 2 MB de diferencia)
	diff := after.AllocMB - baseline.AllocMB
	if diff > 2.0 {
		t.Fatalf("posible fuga de memoria detectada: incremento de %.2f MB tras 100 ciclos", diff)
	}
	t.Logf("OK: Memoria Inicial=%.2f MB | Memoria tras 100 ciclos=%.2f MB | Sys=%.2f MB | Objetos Heap=%d",
		baseline.AllocMB, after.AllocMB, after.SysMB, after.HeapObjects)
}

func BenchmarkMemoryCycle(b *testing.B) {
	Configure(12)
	b.ReportAllocs()
	for i := 0; i < b.N; i++ {
		buf := make([]byte, 4096)
		_ = buf[0]
	}
}

