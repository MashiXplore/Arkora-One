package main

import (
	"fmt"
	"os"
	"path/filepath"
	"arkora.diaconia/agente-arkora/internal/config"
)

func main() {
	p := filepath.Join(os.Getenv("LOCALAPPDATA"), "ArkoraAgent", "agent.config.json")
	cfg := config.LoadAgentConfig(p)
	fmt.Printf("PuertoPanelLocal: %d, PinTecnico: %s\n", cfg.PuertoPanelLocal, cfg.PinTecnico)
}
