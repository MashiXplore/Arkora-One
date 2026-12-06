//go:build !windows

package scanner

import "os/exec"

func HideWindow(cmd *exec.Cmd) {}

func hideWindow(cmd *exec.Cmd) {}

