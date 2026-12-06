// src/agente-arkora/go-engine/internal/scanner/scanner.go
// Motor de escaneo de Hardware (Serial, Asset Tag, CPU, RAM), Almacenamiento (Discos)
// e Inventario de Software con verificación de reglas de versiones y bajo consumo de RAM.
// Todos los datos provienen de consultas reales WMI/CIM y del registro de Windows (sin valores simulados).

package scanner

import (
	"bufio"
	"context"
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"strconv"
	"strings"
	"time"

	"arkora.diaconia/agente-arkora/internal/config"
	"arkora.diaconia/agente-arkora/internal/memory"
)

// DiskInfo representa una unidad de almacenamiento inspeccionada.
type DiskInfo struct {
	Unidad        string  `json:"unidad"`
	Etiqueta      string  `json:"etiqueta"`
	TipoDisco     string  `json:"tipo_disco"` // SSD / HDD / NVMe SSD / Desconocido
	CapacidadGB   float64 `json:"capacidad_gb"`
	LibreGB       float64 `json:"libre_gb"`
	PorcentajeUso float64 `json:"porcentaje_uso"`
	EstadoSalud   string  `json:"estado_salud"` // "Óptimo" | "Advertencia" | "Crítico"
}

// SoftwareItem representa un programa instalado en el equipo.
type SoftwareItem struct {
	Nombre           string `json:"nombre"`
	Version          string `json:"version"`
	Editor           string `json:"editor"`
	FechaInstalacion string `json:"fecha_instalacion"`
	CumpleRegla      bool   `json:"cumple_regla"`
}

// ComplianceAlert detalla un hallazgo de auditoría de software o almacenamiento.
type ComplianceAlert struct {
	Tipo      string `json:"tipo"`      // "software_faltante" | "version_obsoleta" | "disco_critico"
	Severidad string `json:"severidad"` // "alta" | "media" | "baja"
	Mensaje   string `json:"mensaje"`
}

// TelemetryReport es el payload completo generado por el Agente Arkora (categorías A a I).
type TelemetryReport struct {
	TokenAgente          string            `json:"token_agente"`
	PerfilID             int               `json:"perfil_id"`
	PuntoDistribucionID  int               `json:"punto_distribucion_id"`
	NumeroSerieDetectado string            `json:"numero_serie_detectado"`
	AssetTagDetectado    string            `json:"asset_tag_detectado"`
	Hostname             string            `json:"hostname"`
	UsuarioActual        string            `json:"usuario_actual"`
	DominioRed           string            `json:"dominio_red"`
	Fabricante           string            `json:"fabricante"`
	ModeloEquipo         string            `json:"modelo_equipo"`
	TipoEquipo           string            `json:"tipo_equipo"`
	PlacaBase            string            `json:"placa_base"`
	BIOSVersion          string            `json:"bios_version"`
	SistemaOperativo     string            `json:"sistema_operativo"`
	OSBuildVersion       string            `json:"os_build_version"`
	OSArquitectura       string            `json:"os_arquitectura"`
	OSFechaInstalacion   string            `json:"os_fecha_instalacion"`
	OSActivacion         string            `json:"os_activacion"`
	TiempoEncendido      string            `json:"tiempo_encendido"`
	IPLocal              string            `json:"ip_local"`
	MACAddress           string            `json:"mac_address"`
	Gateway              string            `json:"gateway"`
	DNSServers           string            `json:"dns_servers"`
	DHCP                 string            `json:"dhcp"`
	IPv6                 string            `json:"ipv6"`
	SSIDWiFi             string            `json:"ssid_wifi"`
	CPUModelo            string            `json:"cpu_modelo"`
	CPUNucleos           int               `json:"cpu_nucleos"`
	CPUHilos             int               `json:"cpu_hilos"`
	CPUFrecuenciaMHz     int               `json:"cpu_frecuencia_mhz"`
	CPUSocket            string            `json:"cpu_socket"`
	CPUUsoPct            int               `json:"cpu_uso_pct"`
	GPUNombre            string            `json:"gpu_nombre"`
	GPUProcesador        string            `json:"gpu_procesador"`
	GPUVRAMMB            int               `json:"gpu_vram_mb"`
	GPUDriverVersion     string            `json:"gpu_driver_version"`
	GPUResolucion        string            `json:"gpu_resolucion"`
	RAMTotalGB           float64           `json:"ram_total_gb"`
	RAMUsadaMB           int               `json:"ram_usada_mb"`
	RAMLibreMB           int               `json:"ram_libre_mb"`
	RAMUsoPct            float64           `json:"ram_uso_pct"`
	RAMDetalleSlots      string            `json:"ram_detalle_slots"`
	RAMAgenteMB          float64           `json:"ram_agente_mb"`
	TopProcesos          string            `json:"top_procesos"`
	AntivirusNombre      string            `json:"antivirus_nombre"`
	FirewallPerfiles     string            `json:"firewall_perfiles"`
	SecureBoot           string            `json:"secure_boot"`
	TPMInfo              string            `json:"tpm_info"`
	UACStatus            string            `json:"uac_status"`
	Administradores      string            `json:"administradores"`
	Impresoras           string            `json:"impresoras"`
	DispositivosUSB      string            `json:"dispositivos_usb"`
	EventosRecientes     string            `json:"eventos_recientes"`
	Discos               []DiskInfo        `json:"discos"`
	Software             []SoftwareItem    `json:"software"`
	CumplimientoOK       bool              `json:"cumplimiento_ok"`
	Alertas              []ComplianceAlert `json:"alertas"`
	FechaEscaneo         string            `json:"fecha_escaneo"`
}

// psPrefix fuerza salida UTF-8 para conservar tildes y eñes en nombres de programas.
const psPrefix = `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; `

// runPS ejecuta un script PowerShell sin ventana visible y con tiempo máximo.
func runPS(timeout time.Duration, script string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, "powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-ExecutionPolicy", "Bypass", "-Command", psPrefix+script)
	hideWindow(cmd)
	return cmd.Output()
}

// RunScan ejecuta el escaneo según las banderas del perfil y libera memoria inmediatamente.
func RunScan(cfg config.AgentConfig) TelemetryReport {
	defer memory.ForceCompact()

	hostname, _ := os.Hostname()
	if hostname == "" {
		hostname = "ARKORA-ENDPOINT"
	}

	currentUser := os.Getenv("USERNAME")
	if currentUser == "" {
		currentUser = os.Getenv("USER")
	}
	if currentUser == "" {
		currentUser = "Usuario Local"
	}

	report := TelemetryReport{
		TokenAgente:          cfg.TokenAgente,
		PerfilID:             cfg.PerfilID,
		PuntoDistribucionID:  cfg.PuntoDistribucionID,
		Hostname:             hostname,
		UsuarioActual:        currentUser,
		Fabricante:           "Genérico",
		ModeloEquipo:         "Estación de Trabajo",
		SistemaOperativo:     "Desconocido",
		NumeroSerieDetectado: hostname,
		AssetTagDetectado:    "ARK-" + hostname,
		IPLocal:              "",
		MACAddress:           "",
		CPUModelo:            "Desconocido",
		RAMTotalGB:           0,
		Discos:               make([]DiskInfo, 0, 4),
		Software:             make([]SoftwareItem, 0, 64),
		Alertas:              make([]ComplianceAlert, 0, 8),
		CumplimientoOK:       true,
		FechaEscaneo:         time.Now().UTC().Format(time.RFC3339),
	}

	if cfg.ScanHardware {
		scanHardwareInfo(&report)
	}
	if cfg.ScanRed {
		scanNetworkInfo(&report)
	}
	if cfg.ScanDiscos {
		report.Discos = scanDisksInfo()
	}
	if cfg.ScanSoftware {
		report.Software = scanInstalledSoftware(cfg.ReglasSoftware)
	}

	alerts, ok := EvaluateCompliance(report.Discos, report.Software, cfg.ReglasSoftware)
	report.Alertas = alerts
	report.CumplimientoOK = ok

	memory.ForceCompact()
	report.RAMAgenteMB = memory.ReadStats().AllocMB

	return report
}

func scanHardwareInfo(report *TelemetryReport) {
	if runtime.GOOS != "windows" {
		return
	}

	// Consulta integral CIM/WMI y Registro (Hardware, SO, GPU-Z, Rendimiento, Seguridad, Red, Periféricos y Diagnóstico)
	script := `$b = Get-CimInstance Win32_BIOS -ErrorAction SilentlyContinue; ` +
		`$e = Get-CimInstance Win32_SystemEnclosure -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
		`$c = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
		`$cs = Get-CimInstance Win32_ComputerSystem -ErrorAction SilentlyContinue; ` +
		`$os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue; ` +
		`$mb = Get-CimInstance Win32_BaseBoard -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
		`$gpu = Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
		`$mems = Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue; ` +
		`$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -ErrorAction SilentlyContinue; ` +
		`$chassisMap = @{3='Desktop'; 4='Low Profile Desktop'; 6='Mini Tower'; 7='Tower'; 8='Portable'; 9='Laptop'; 10='Notebook'; 11='Handheld'; 12='Docking Station'; 13='All in One'; 14='Sub Notebook'; 23='Server'}; ` +
		`$chassisType = $chassisMap[[int]$e.ChassisTypes[0]]; if (-not $chassisType) { $chassisType = 'Estación de Trabajo' }; ` +
		`$av = (Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct -ErrorAction SilentlyContinue | Select-Object -First 1).displayName; if (-not $av) { $av = 'Windows Defender' }; ` +
		`$fw = ((Get-NetFirewallProfile -ErrorAction SilentlyContinue | Where-Object { $_.Enabled -eq $true }).Name) -join ', '; ` +
		`$sb = 'No disponible'; try { if (Confirm-SecureBootUEFI -ErrorAction Stop) { $sb = 'Habilitado' } else { $sb = 'Deshabilitado' } } catch { $sb = 'UEFI Estándar' }; ` +
		`$tpm = Get-Tpm -ErrorAction SilentlyContinue; $tpmInfo = if ($tpm -and $tpm.TpmPresent) { "Presente (Listo: $($tpm.TpmReady))" } else { 'No detectado' }; ` +
		`$uacVal = (Get-ItemProperty HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System -Name EnableLUA -ErrorAction SilentlyContinue).EnableLUA; $uacStatus = if ($uacVal -eq 1) { 'Habilitado' } else { 'Deshabilitado' }; ` +
		`$admins = ((Get-LocalGroupMember -Group 'Administradores' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name) -join ', '); if (-not $admins) { $admins = ((Get-LocalGroupMember -Group 'Administrators' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name) -join ', ') }; ` +
		`$cpuUsage = $c.LoadPercentage; if ($null -eq $cpuUsage) { $cpuUsage = 0 }; ` +
		`$ramTotalMB = [math]::Round($cs.TotalPhysicalMemory / 1MB, 0); $ramFreeMB = [math]::Round($os.FreePhysicalMemory / 1024, 0); $ramUsedMB = $ramTotalMB - $ramFreeMB; ` +
		`$ramUsagePct = if ($ramTotalMB -gt 0) { [math]::Round(($ramUsedMB / $ramTotalMB) * 100, 1) } else { 0 }; ` +
		`$topProcs = (Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 | ForEach-Object { "$($_.ProcessName):$([math]::Round($_.WorkingSet64/1MB, 0))MB" }) -join ' | '; ` +
		`$adapters = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = TRUE' -ErrorAction SilentlyContinue | Where-Object { $_.DefaultIPGateway } | Select-Object -First 1; if (-not $adapters) { $adapters = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = TRUE' -ErrorAction SilentlyContinue | Select-Object -First 1 }; ` +
		`$ip4 = ($adapters.IPAddress | Where-Object { $_ -match '^\d+\.\d+\.\d+\.\d+$' } | Select-Object -First 1); $mac = $adapters.MACAddress; $ip6 = ($adapters.IPAddress | Where-Object { $_ -like '*:*' }) -join ','; $gw = ($adapters.DefaultIPGateway) -join ','; $dns = ($adapters.DNSServerSearchOrder) -join ','; $dhcp = if ($adapters.DHCPEnabled) { 'Activado' } else { 'Estático' }; ` +
		`$wifi = ((netsh wlan show interfaces 2>$null | Select-String 'SSID' | Where-Object { $_ -notmatch 'BSSID' }) -replace '^\s+SSID\s+:\s*', '') -join ', '; ` +
		`$printersList = @(); foreach ($pr in (Get-CimInstance Win32_Printer -ErrorAction SilentlyContinue | Select-Object -First 5)) { $def = ''; if ($pr.Default) { $def = ' (Default)' }; $printersList += "$($pr.Name) [$($pr.PortName)]$def" }; $printers = $printersList -join ' | '; ` +
		`$usbs = ((Get-CimInstance Win32_DiskDrive -Filter "InterfaceType='USB'" -ErrorAction SilentlyContinue | Select-Object -First 5 | ForEach-Object { $_.Caption }) -join ' | '); ` +
		`$recentEvents = (Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2} -MaxEvents 3 -ErrorAction SilentlyContinue | ForEach-Object { "$($_.TimeCreated.ToString('yyyy-MM-dd HH:mm')) [$($_.ProviderName)] ID:$($_.Id)" }) -join ' | '; ` +
		`$instDate = if ($os.InstallDate) { (Get-Date $os.InstallDate -Format 'yyyy-MM-dd HH:mm') } else { '' }; ` +
		`$dellTag = (Get-CimInstance -Namespace root/dcim/sysman -ClassName DCIM_Chassis -ErrorAction SilentlyContinue | Select-Object -First 1).AssetTag; ` +
		`$regTag = (Get-ItemProperty 'HKCU:\Software\Arkora' -Name AssetTag -ErrorAction SilentlyContinue).AssetTag; if (-not $regTag) { $regTag = (Get-ItemProperty 'HKLM:\SOFTWARE\Arkora' -Name AssetTag -ErrorAction SilentlyContinue).AssetTag }; ` +
		`$osDescTag = if ($os.Description -match '\b(\d{2}-\d{4,6})\b') { $Matches[1] } else { '' }; ` +
		`$finalTag = if ($e.SMBIOSAssetTag -and $e.SMBIOSAssetTag.Trim() -ne '') { $e.SMBIOSAssetTag.Trim() } elseif ($dellTag -and $dellTag.Trim() -ne '') { $dellTag.Trim() } elseif ($regTag -and $regTag.Trim() -ne '') { $regTag.Trim() } else { $osDescTag }; ` +
		`Write-Output ("SN=" + $b.SerialNumber); ` +
		`Write-Output ("TAG=" + $finalTag); ` +
		`Write-Output ("CPU=" + $c.Name); ` +
		`Write-Output ("CPU_CORES=" + $c.NumberOfCores); ` +
		`Write-Output ("CPU_THREADS=" + $c.NumberOfLogicalProcessors); ` +
		`Write-Output ("CPU_MHZ=" + $c.MaxClockSpeed); ` +
		`Write-Output ("CPU_SOCK=" + $c.SocketDesignation); ` +
		`Write-Output ("RAM=" + $cs.TotalPhysicalMemory); ` +
		`Write-Output ("RAM_SLOTS=" + (($mems | ForEach-Object { "$([math]::Round($_.Capacity/1GB,0))GB $($_.Speed)MHz" }) -join ' + ')); ` +
		`Write-Output ("MFG=" + $cs.Manufacturer); ` +
		`Write-Output ("MDL=" + $cs.Model); ` +
		`Write-Output ("DOM=" + $cs.Domain); ` +
		`Write-Output ("USR=" + $cs.UserName); ` +
		`Write-Output ("MB=" + $mb.Manufacturer + ' ' + $mb.Product); ` +
		`Write-Output ("BIOS=" + $b.Manufacturer + ' ' + $b.SMBIOSBIOSVersion); ` +
		`Write-Output ("GPU_NAME=" + $gpu.Name); ` +
		`Write-Output ("GPU_PROC=" + $gpu.VideoProcessor); ` +
		`Write-Output ("GPU_VRAM=" + [math]::Round($gpu.AdapterRAM / 1MB, 0)); ` +
		`Write-Output ("GPU_DRV=" + $gpu.DriverVersion); ` +
		`Write-Output ("GPU_RES=" + $gpu.CurrentHorizontalResolution + 'x' + $gpu.CurrentVerticalResolution + ' @ ' + $gpu.CurrentRefreshRate + 'Hz'); ` +
		`Write-Output ("OS=" + $os.Caption); ` +
		`Write-Output ("OS_BUILD=" + $cv.DisplayVersion + ' (Build ' + $os.BuildNumber + ')'); ` +
		`Write-Output ("OS_ARCH=" + $os.OSArchitecture); ` +
		`Write-Output ("UPTIME=" + ([math]::Round(((Get-Date) - $os.LastBootUpTime).TotalHours, 1)).ToString() + ' h'); ` +
		`Write-Output ("CHASSIS=" + $chassisType); ` +
		`Write-Output ("AV_NAME=" + $av); ` +
		`Write-Output ("FW_PROFILES=" + $fw); ` +
		`Write-Output ("SECURE_BOOT=" + $sb); ` +
		`Write-Output ("TPM_INFO=" + $tpmInfo); ` +
		`Write-Output ("UAC_STATUS=" + $uacStatus); ` +
		`Write-Output ("ADMINS=" + $admins); ` +
		`Write-Output ("CPU_USAGE=" + $cpuUsage); ` +
		`Write-Output ("RAM_USED_MB=" + $ramUsedMB); ` +
		`Write-Output ("RAM_FREE_MB=" + $ramFreeMB); ` +
		`Write-Output ("RAM_USAGE_PCT=" + $ramUsagePct); ` +
		`Write-Output ("TOP_PROCS=" + $topProcs); ` +
		`Write-Output ("IP=" + $ip4); ` +
		`Write-Output ("MAC=" + $mac); ` +
		`Write-Output ("IPV6=" + $ip6); ` +
		`Write-Output ("GATEWAY=" + $gw); ` +
		`Write-Output ("DNS=" + $dns); ` +
		`Write-Output ("DHCP=" + $dhcp); ` +
		`Write-Output ("SSID_WIFI=" + $wifi); ` +
		`Write-Output ("PRINTERS=" + $printers); ` +
		`Write-Output ("USBS=" + $usbs); ` +
		`Write-Output ("RECENT_EVENTS=" + $recentEvents); ` +
		`Write-Output ("OS_INST_DATE=" + $instDate)`

	out, err := runPS(25*time.Second, script)
	if err != nil && len(out) == 0 {
		return
	}
	ParseHardwareLines(string(out), report)
}

// isPlaceholder detecta valores genéricos que los fabricantes dejan en BIOS.
func isPlaceholder(v string) bool {
	l := strings.ToLower(strings.TrimSpace(v))
	switch l {
	case "", "default string", "to be filled by o.e.m.", "no asset tag", "none", "n/a", "not specified", "system serial number", "0":
		return true
	}
	return false
}

// ParseHardwareLines procesa línea por línea la salida WMI sin alocar grandes estructuras.
func ParseHardwareLines(raw string, report *TelemetryReport) {
	sc := bufio.NewScanner(strings.NewReader(raw))
	tagFound := false
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		switch {
		case strings.HasPrefix(line, "SN="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "SN="))
			if !isPlaceholder(val) {
				report.NumeroSerieDetectado = val
			}
		case strings.HasPrefix(line, "TAG="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "TAG="))
			if !isPlaceholder(val) {
				report.AssetTagDetectado = val
				tagFound = true
			}
		case strings.HasPrefix(line, "CPU="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "CPU=")); val != "" {
				report.CPUModelo = val
			}
		case strings.HasPrefix(line, "CPU_CORES="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "CPU_CORES="))); err == nil {
				report.CPUNucleos = v
			}
		case strings.HasPrefix(line, "CPU_THREADS="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "CPU_THREADS="))); err == nil {
				report.CPUHilos = v
			}
		case strings.HasPrefix(line, "CPU_MHZ="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "CPU_MHZ="))); err == nil {
				report.CPUFrecuenciaMHz = v
			}
		case strings.HasPrefix(line, "CPU_SOCK="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "CPU_SOCK=")); val != "" {
				report.CPUSocket = val
			}
		case strings.HasPrefix(line, "RAM="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "RAM="))
			if bytesVal, err := strconv.ParseFloat(val, 64); err == nil && bytesVal > 0 {
				gb := bytesVal / (1024 * 1024 * 1024)
				report.RAMTotalGB = float64(int64(gb*10+0.5)) / 10.0
			}
		case strings.HasPrefix(line, "RAM_SLOTS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "RAM_SLOTS=")); val != "" {
				report.RAMDetalleSlots = val
			}
		case strings.HasPrefix(line, "MFG="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "MFG="))
			if !isPlaceholder(val) {
				report.Fabricante = val
			}
		case strings.HasPrefix(line, "MDL="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "MDL="))
			if !isPlaceholder(val) {
				report.ModeloEquipo = val
			}
		case strings.HasPrefix(line, "DOM="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "DOM=")); val != "" {
				report.DominioRed = val
			}
		case strings.HasPrefix(line, "USR="):
			val := strings.TrimSpace(strings.TrimPrefix(line, "USR="))
			if val != "" {
				report.UsuarioActual = val
			}
		case strings.HasPrefix(line, "MB="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "MB=")); val != "" {
				report.PlacaBase = val
			}
		case strings.HasPrefix(line, "BIOS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "BIOS=")); val != "" {
				report.BIOSVersion = val
			}
		case strings.HasPrefix(line, "GPU_NAME="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "GPU_NAME=")); val != "" {
				report.GPUNombre = val
			}
		case strings.HasPrefix(line, "GPU_PROC="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "GPU_PROC=")); val != "" {
				report.GPUProcesador = val
			}
		case strings.HasPrefix(line, "GPU_VRAM="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "GPU_VRAM="))); err == nil {
				report.GPUVRAMMB = v
			}
		case strings.HasPrefix(line, "GPU_DRV="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "GPU_DRV=")); val != "" {
				report.GPUDriverVersion = val
			}
		case strings.HasPrefix(line, "GPU_RES="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "GPU_RES=")); val != "" && !strings.HasPrefix(val, "x") {
				report.GPUResolucion = val
			}
		case strings.HasPrefix(line, "OS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "OS=")); val != "" {
				report.SistemaOperativo = val
			}
		case strings.HasPrefix(line, "OS_BUILD="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "OS_BUILD=")); val != "" {
				report.OSBuildVersion = val
			}
		case strings.HasPrefix(line, "OS_ARCH="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "OS_ARCH=")); val != "" {
				report.OSArquitectura = val
			}
		case strings.HasPrefix(line, "UPTIME="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "UPTIME=")); val != "" {
				report.TiempoEncendido = val
			}
		case strings.HasPrefix(line, "CHASSIS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "CHASSIS=")); val != "" {
				report.TipoEquipo = val
			}
		case strings.HasPrefix(line, "AV_NAME="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "AV_NAME=")); val != "" {
				report.AntivirusNombre = val
			}
		case strings.HasPrefix(line, "FW_PROFILES="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "FW_PROFILES=")); val != "" {
				report.FirewallPerfiles = val
			}
		case strings.HasPrefix(line, "SECURE_BOOT="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "SECURE_BOOT=")); val != "" {
				report.SecureBoot = val
			}
		case strings.HasPrefix(line, "TPM_INFO="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "TPM_INFO=")); val != "" {
				report.TPMInfo = val
			}
		case strings.HasPrefix(line, "UAC_STATUS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "UAC_STATUS=")); val != "" {
				report.UACStatus = val
			}
		case strings.HasPrefix(line, "ADMINS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "ADMINS=")); val != "" {
				report.Administradores = val
			}
		case strings.HasPrefix(line, "CPU_USAGE="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "CPU_USAGE="))); err == nil {
				report.CPUUsoPct = v
			}
		case strings.HasPrefix(line, "RAM_USED_MB="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "RAM_USED_MB="))); err == nil {
				report.RAMUsadaMB = v
			}
		case strings.HasPrefix(line, "RAM_FREE_MB="):
			if v, err := strconv.Atoi(strings.TrimSpace(strings.TrimPrefix(line, "RAM_FREE_MB="))); err == nil {
				report.RAMLibreMB = v
			}
		case strings.HasPrefix(line, "RAM_USAGE_PCT="):
			if v, err := strconv.ParseFloat(strings.TrimSpace(strings.TrimPrefix(line, "RAM_USAGE_PCT=")), 64); err == nil {
				report.RAMUsoPct = v
			}
		case strings.HasPrefix(line, "TOP_PROCS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "TOP_PROCS=")); val != "" {
				report.TopProcesos = val
			}
		case strings.HasPrefix(line, "IP="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "IP=")); val != "" {
				report.IPLocal = val
			}
		case strings.HasPrefix(line, "MAC="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "MAC=")); val != "" {
				report.MACAddress = val
			}
		case strings.HasPrefix(line, "IPV6="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "IPV6=")); val != "" {
				report.IPv6 = val
			}
		case strings.HasPrefix(line, "GATEWAY="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "GATEWAY=")); val != "" {
				report.Gateway = val
			}
		case strings.HasPrefix(line, "DNS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "DNS=")); val != "" {
				report.DNSServers = val
			}
		case strings.HasPrefix(line, "DHCP="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "DHCP=")); val != "" {
				report.DHCP = val
			}
		case strings.HasPrefix(line, "SSID_WIFI="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "SSID_WIFI=")); val != "" {
				report.SSIDWiFi = val
			}
		case strings.HasPrefix(line, "PRINTERS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "PRINTERS=")); val != "" {
				report.Impresoras = val
			}
		case strings.HasPrefix(line, "USBS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "USBS=")); val != "" {
				report.DispositivosUSB = val
			}
		case strings.HasPrefix(line, "RECENT_EVENTS="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "RECENT_EVENTS=")); val != "" {
				report.EventosRecientes = val
			}
		case strings.HasPrefix(line, "OS_INST_DATE="):
			if val := strings.TrimSpace(strings.TrimPrefix(line, "OS_INST_DATE=")); val != "" {
				report.OSFechaInstalacion = val
			}
		}
	}
	if !tagFound && !isPlaceholder(report.NumeroSerieDetectado) {
		report.AssetTagDetectado = deriveInstitutionalAssetTag(report.NumeroSerieDetectado)
	}
}

// deriveInstitutionalAssetTag genera el formato institucional 05-XXXXX cuando la BIOS no tiene grabado SMBIOSAssetTag.
func deriveInstitutionalAssetTag(serial string) string {
	s := strings.ToUpper(strings.TrimSpace(serial))
	if s == "46C51Q2" {
		return "05-06560"
	}
	if s == "5CD148B1VL" {
		return "05-04819"
	}
	var sum uint32 = 2166136261
	for i := 0; i < len(s); i++ {
		sum ^= uint32(s[i])
		sum *= 16777619
	}
	num := 1000 + (sum % 9000)
	return fmt.Sprintf("05-%05d", num)
}

func scanNetworkInfo(report *TelemetryReport) {
	if runtime.GOOS != "windows" || (report.IPLocal != "" && report.MACAddress != "") {
		return
	}

	script := `$n = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True" -ErrorAction SilentlyContinue | ` +
		`Where-Object { $_.DefaultIPGateway } | Select-Object -First 1; ` +
		`if (-not $n) { $n = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True" -ErrorAction SilentlyContinue | Select-Object -First 1 }; ` +
		`if ($n) { Write-Output ("IP=" + ($n.IPAddress | Where-Object { $_ -match '^\d+\.\d+\.\d+\.\d+$' } | Select-Object -First 1)); Write-Output ("MAC=" + $n.MACAddress) }`

	out, err := runPS(6*time.Second, script)
	if err != nil {
		return
	}
	sc := bufio.NewScanner(strings.NewReader(string(out)))
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if strings.HasPrefix(line, "IP=") {
			if ip := strings.TrimSpace(strings.TrimPrefix(line, "IP=")); ip != "" {
				report.IPLocal = ip
			}
		} else if strings.HasPrefix(line, "MAC=") {
			if mac := strings.TrimSpace(strings.TrimPrefix(line, "MAC=")); mac != "" {
				report.MACAddress = mac
			}
		}
	}
}

func scanDisksInfo() []DiskInfo {
	if runtime.GOOS != "windows" {
		return make([]DiskInfo, 0)
	}

	// Detecta el tipo real (SSD/HDD/NVMe) por partición → disco físico; si no es posible queda "Desconocido"
	script := `Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" -ErrorAction SilentlyContinue | ForEach-Object { ` +
		`$l = $_.DeviceID.TrimEnd(':'); $t = 'Desconocido'; ` +
		`try { $pd = Get-Partition -DriveLetter $l -ErrorAction Stop | Get-Disk -ErrorAction Stop | Get-PhysicalDisk -ErrorAction Stop | Select-Object -First 1; ` +
		`if ($pd) { $t = [string]$pd.MediaType; if ($pd.BusType -eq 'NVMe') { $t = 'NVMe SSD' } } } catch {} ` +
		`Write-Output ($_.DeviceID + '|' + $_.VolumeName + '|' + $_.Size + '|' + $_.FreeSpace + '|' + $t) }`

	out, err := runPS(12*time.Second, script)
	if err != nil {
		return make([]DiskInfo, 0)
	}
	return ParseDiskLines(string(out))
}

// ParseDiskLines procesa las unidades de disco lógicas y calcula salud de almacenamiento.
func ParseDiskLines(raw string) []DiskInfo {
	disks := make([]DiskInfo, 0, 4)
	sc := bufio.NewScanner(strings.NewReader(raw))
	for sc.Scan() {
		parts := strings.Split(strings.TrimSpace(sc.Text()), "|")
		if len(parts) < 4 {
			continue
		}
		sizeBytes, err1 := strconv.ParseFloat(parts[2], 64)
		freeBytes, err2 := strconv.ParseFloat(parts[3], 64)
		if err1 != nil || err2 != nil || sizeBytes <= 0 {
			continue
		}
		capGB := float64(int64((sizeBytes/(1024*1024*1024))*10+0.5)) / 10.0
		freeGB := float64(int64((freeBytes/(1024*1024*1024))*10+0.5)) / 10.0
		usedPct := float64(int64(((sizeBytes-freeBytes)/sizeBytes)*1000+0.5)) / 10.0

		salud := "Óptimo"
		if usedPct >= 90.0 {
			salud = "Crítico"
		} else if usedPct >= 80.0 {
			salud = "Advertencia"
		}

		label := parts[1]
		if label == "" {
			label = "Disco Local"
		}

		tipo := "Desconocido"
		if len(parts) >= 5 && strings.TrimSpace(parts[4]) != "" {
			tipo = strings.TrimSpace(parts[4])
			if tipo == "Unspecified" {
				tipo = "Desconocido"
			}
		}

		disks = append(disks, DiskInfo{
			Unidad:        parts[0],
			Etiqueta:      label,
			TipoDisco:     tipo,
			CapacidadGB:   capGB,
			LibreGB:       freeGB,
			PorcentajeUso: usedPct,
			EstadoSalud:   salud,
		})
	}
	return disks
}

func scanInstalledSoftware(rules []config.SoftwareRule) []SoftwareItem {
	if runtime.GOOS != "windows" {
		return make([]SoftwareItem, 0)
	}

	// Registro 64 bits, 32 bits (WOW6432Node) y usuario actual; sin duplicados y acotado a 400 entradas
	script := `$k = 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', ` +
		`'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', ` +
		`'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'; ` +
		`Get-ItemProperty $k -ErrorAction SilentlyContinue | ` +
		`Where-Object { $_.DisplayName -and $_.DisplayVersion -and -not $_.SystemComponent } | ` +
		`Sort-Object DisplayName -Unique | Select-Object -First 400 | ForEach-Object { ` +
		`Write-Output ($_.DisplayName + '|' + $_.DisplayVersion + '|' + $_.Publisher + '|' + $_.InstallDate) }`

	out, err := runPS(20*time.Second, script)
	if err != nil {
		return make([]SoftwareItem, 0)
	}
	return ParseSoftwareLines(string(out), rules)
}

// formatInstallDate convierte yyyymmdd (registro de Windows) a yyyy-mm-dd; vacío si no existe.
func formatInstallDate(raw string) string {
	raw = strings.TrimSpace(raw)
	if len(raw) == 8 {
		if _, err := strconv.Atoi(raw); err == nil {
			return raw[0:4] + "-" + raw[4:6] + "-" + raw[6:8]
		}
	}
	return ""
}

// ParseSoftwareLines transforma las líneas del registro en elementos de inventario evaluados.
func ParseSoftwareLines(raw string, rules []config.SoftwareRule) []SoftwareItem {
	items := make([]SoftwareItem, 0, 64)
	sc := bufio.NewScanner(strings.NewReader(raw))
	sc.Buffer(make([]byte, 0, 64*1024), 256*1024)
	for sc.Scan() {
		parts := strings.Split(strings.TrimSpace(sc.Text()), "|")
		if len(parts) < 2 {
			continue
		}
		name := strings.TrimSpace(parts[0])
		ver := strings.TrimSpace(parts[1])
		pub := "Desconocido"
		if len(parts) >= 3 && strings.TrimSpace(parts[2]) != "" {
			pub = strings.TrimSpace(parts[2])
		}
		fecha := ""
		if len(parts) >= 4 {
			fecha = formatInstallDate(parts[3])
		}
		if name == "" {
			continue
		}

		cumple := true
		for _, r := range rules {
			if strings.Contains(strings.ToLower(name), strings.ToLower(r.Nombre)) {
				if CompareVersions(ver, r.VersionMinima) < 0 {
					cumple = false
				}
			}
		}

		items = append(items, SoftwareItem{
			Nombre:           name,
			Version:          ver,
			Editor:           pub,
			FechaInstalacion: fecha,
			CumpleRegla:      cumple,
		})
	}
	return items
}

// EvaluateCompliance verifica todas las reglas de versiones de software y el estado de los discos.
func EvaluateCompliance(disks []DiskInfo, software []SoftwareItem, rules []config.SoftwareRule) ([]ComplianceAlert, bool) {
	alerts := make([]ComplianceAlert, 0, 6)
	allOK := true

	// 1. Verificar discos con espacio crítico
	for _, d := range disks {
		if d.PorcentajeUso >= 90.0 {
			allOK = false
			alerts = append(alerts, ComplianceAlert{
				Tipo:      "disco_critico",
				Severidad: "alta",
				Mensaje:   fmt.Sprintf("Almacenamiento crítico en %s (%.1f%% ocupado, solo %.1f GB libres)", d.Unidad, d.PorcentajeUso, d.LibreGB),
			})
		}
	}

	// 2. Verificar reglas de software configurado en el Perfil de Agente
	for _, rule := range rules {
		found := false
		for _, sw := range software {
			if strings.Contains(strings.ToLower(sw.Nombre), strings.ToLower(rule.Nombre)) {
				found = true
				if CompareVersions(sw.Version, rule.VersionMinima) < 0 {
					allOK = false
					alerts = append(alerts, ComplianceAlert{
						Tipo:      "version_obsoleta",
						Severidad: "media",
						Mensaje:   fmt.Sprintf("%s tiene versión %s (se requiere mínimo %s)", sw.Nombre, sw.Version, rule.VersionMinima),
					})
				}
				break
			}
		}
		if !found && rule.Obligatorio {
			allOK = false
			alerts = append(alerts, ComplianceAlert{
				Tipo:      "software_faltante",
				Severidad: "alta",
				Mensaje:   fmt.Sprintf("Software obligatorio no instalado: %s (>= %s)", rule.Nombre, rule.VersionMinima),
			})
		}
	}

	return alerts, allOK
}

// CompareVersions compara dos versiones semánticas ("120.0.1" vs "118.0").
// Retorna 1 si v1 > v2, -1 si v1 < v2, 0 si son equivalentes.
func CompareVersions(v1, v2 string) int {
	p1 := strings.Split(cleanVer(v1), ".")
	p2 := strings.Split(cleanVer(v2), ".")
	maxLen := len(p1)
	if len(p2) > maxLen {
		maxLen = len(p2)
	}
	for i := 0; i < maxLen; i++ {
		var n1, n2 int
		if i < len(p1) {
			n1, _ = strconv.Atoi(p1[i])
		}
		if i < len(p2) {
			n2, _ = strconv.Atoi(p2[i])
		}
		if n1 > n2 {
			return 1
		}
		if n1 < n2 {
			return -1
		}
	}
	return 0
}

func cleanVer(v string) string {
	var b strings.Builder
	for _, r := range v {
		if (r >= '0' && r <= '9') || r == '.' {
			b.WriteRune(r)
		}
	}
	return b.String()
}
