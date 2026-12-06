$sw = [Diagnostics.Stopwatch]::StartNew()
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$cs = Get-CimInstance Win32_ComputerSystem
$os = Get-CimInstance Win32_OperatingSystem
$b = Get-CimInstance Win32_BIOS
$se = Get-CimInstance Win32_SystemEnclosure | Select-Object -First 1
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$mems = Get-CimInstance Win32_PhysicalMemory
$gpu = Get-CimInstance Win32_VideoController | Select-Object -First 1
$mb = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'

# Chasis / Tipo
$chassisMap = @{3='Desktop'; 4='Low Profile Desktop'; 6='Mini Tower'; 7='Tower'; 8='Portable'; 9='Laptop'; 10='Notebook'; 11='Handheld'; 12='Docking Station'; 13='All in One'; 14='Sub Notebook'; 23='Server'}
$chassisType = $chassisMap[[int]$se.ChassisTypes[0]]
if (-not $chassisType) { $chassisType = 'Estación de Trabajo' }

# Seguridad: Antivirus, Firewall, BitLocker, SecureBoot, TPM, UAC
$av = (Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct -ErrorAction SilentlyContinue | Select-Object -First 1).displayName
if (-not $av) { $av = 'Windows Defender' }
$fw = ((Get-NetFirewallProfile -ErrorAction SilentlyContinue | Where-Object { $_.Enabled -eq $true }).Name) -join ', '
$sb = 'No disponible'
try {
  $sbVal = Confirm-SecureBootUEFI -ErrorAction Stop
  if ($sbVal) { $sb = 'Habilitado' } else { $sb = 'Deshabilitado' }
} catch {
  $sb = 'No compatible / Requiere Admin'
}

$tpm = (Get-Tpm -ErrorAction SilentlyContinue)
$tpmInfo = if ($tpm -and $tpm.TpmPresent) { "Presente (Listo: $($tpm.TpmReady))" } else { 'No detectado' }

$uacVal = (Get-ItemProperty HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System -Name EnableLUA -ErrorAction SilentlyContinue).EnableLUA
$uacStatus = if ($uacVal -eq 1) { 'Habilitado' } else { 'Deshabilitado' }

$admins = ((Get-LocalGroupMember -Group 'Administradores' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name) -join ', ')
if (-not $admins) {
  $admins = ((Get-LocalGroupMember -Group 'Administrators' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name) -join ', ')
}

# Rendimiento: CPU %, RAM Usada / Libre, Top 5 Procesos
$cpuUsage = $cpu.LoadPercentage
if ($null -eq $cpuUsage) { $cpuUsage = 0 }
$ramTotalMB = [math]::Round($cs.TotalPhysicalMemory / 1MB, 0)
$ramFreeMB = [math]::Round($os.FreePhysicalMemory / 1024, 0)
$ramUsedMB = $ramTotalMB - $ramFreeMB
$ramUsagePct = if ($ramTotalMB -gt 0) { [math]::Round(($ramUsedMB / $ramTotalMB) * 100, 1) } else { 0 }
$topProcs = (Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 | ForEach-Object { "$($_.ProcessName):$([math]::Round($_.WorkingSet64/1MB, 0))MB" }) -join ' | '

# Red extendida
$adapters = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter 'IPEnabled = TRUE' -ErrorAction SilentlyContinue | Select-Object -First 1
$ip6 = ($adapters.IPAddress | Where-Object { $_ -like '*:*' }) -join ','
$gw = ($adapters.DefaultIPGateway) -join ','
$dns = ($adapters.DNSServerSearchOrder) -join ','
$dhcp = if ($adapters.DHCPEnabled) { 'Activado' } else { 'Estático' }

# Impresoras
$printersList = @()
foreach ($pr in (Get-CimInstance Win32_Printer -ErrorAction SilentlyContinue | Select-Object -First 5)) {
    $def = ''
    if ($pr.Default) { $def = ' (Default)' }
    $printersList += "$($pr.Name) [$($pr.PortName)]$def"
}
$printers = $printersList -join ' | '

# Eventos recientes (últimos 3 críticos/error)
$recentEvents = (Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2} -MaxEvents 3 -ErrorAction SilentlyContinue | ForEach-Object { "$($_.TimeCreated.ToString('yyyy-MM-dd HH:mm')) [$($_.ProviderName)] ID:$($_.Id)" }) -join ' | '

Write-Output ("CHASSIS=" + $chassisType)
Write-Output ("AV_NAME=" + $av)
Write-Output ("FW_PROFILES=" + $fw)
Write-Output ("SECURE_BOOT=" + $sb)
Write-Output ("TPM_INFO=" + $tpmInfo)
Write-Output ("UAC_STATUS=" + $uacStatus)
Write-Output ("ADMINS=" + $admins)
Write-Output ("CPU_USAGE=" + $cpuUsage)
Write-Output ("RAM_USED_MB=" + $ramUsedMB)
Write-Output ("RAM_USAGE_PCT=" + $ramUsagePct)
Write-Output ("TOP_PROCS=" + $topProcs)
Write-Output ("IPV6=" + $ip6)
Write-Output ("GATEWAY=" + $gw)
Write-Output ("DNS=" + $dns)
Write-Output ("DHCP=" + $dhcp)
Write-Output ("PRINTERS=" + $printers)
Write-Output ("RECENT_EVENTS=" + $recentEvents)

$sw.Stop()
Write-Output ("TIME_MS=" + $sw.ElapsedMilliseconds)
