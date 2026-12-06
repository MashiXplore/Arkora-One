//go:build windows

package scanner

import (
	"os/exec"
	"syscall"
)

// HideWindow evita el parpadeo de consola cuando el agente corre procesos en segundo plano.
func HideWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

func hideWindow(cmd *exec.Cmd) {
	HideWindow(cmd)
}

