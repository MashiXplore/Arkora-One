$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$mobileRoot = Join-Path $repoRoot "mobile"
$androidBase = Join-Path $env:LOCALAPPDATA "Android"
$sdkDir = Join-Path $androidBase "Sdk"
$stageRoot = Join-Path $env:USERPROFILE "abld"
$javaExe = Get-ChildItem -Path (Join-Path $androidBase "jdk") -Recurse -Filter "java.exe" | Select-Object -First 1

if (-not $javaExe) {
  throw "No se encontró OpenJDK 17 en $androidBase\jdk"
}

$javaHome = Split-Path (Split-Path $javaExe.FullName -Parent) -Parent
$env:JAVA_HOME = $javaHome
$env:ANDROID_HOME = $sdkDir
$env:ANDROID_SDK_ROOT = $sdkDir
$env:Path = "$javaHome\bin;$sdkDir\platform-tools;$sdkDir\cmdline-tools\latest\bin;$env:Path"

# Sincronizar mobile/ en ruta corta fuera de OneDrive (sin subst, evitando MAX_PATH y bloqueos de OneDrive)
Write-Host "Sincronizando proyecto móvil a $stageRoot ..."
New-Item -ItemType Directory -Force -Path $stageRoot | Out-Null
$xdDirs = @(
  (Join-Path $mobileRoot "android\.gradle"),
  (Join-Path $mobileRoot "android\build"),
  (Join-Path $mobileRoot "android\app\build"),
  (Join-Path $mobileRoot "android\app\.cxx")
)
& robocopy $mobileRoot $stageRoot /MIR /MT:8 /NFL /NDL /NJH /NJS /NP /XD $xdDirs | Out-Null
if ($LASTEXITCODE -ge 8) {
  throw "robocopy falló con código $LASTEXITCODE"
}

Write-Host "Compilando Arkora Móvil Release APK desde $stageRoot\android ..."
Get-Process -Name java -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Get-ChildItem -Path "$stageRoot\node_modules\expo-modules-autolinking\android","$stageRoot\node_modules\@react-native\gradle-plugin","$stageRoot\node_modules\expo-modules-core\expo-module-gradle-plugin" -Recurse -Directory -Filter "build" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

Push-Location "$stageRoot\android"
try {
  & .\gradlew.bat assembleRelease --no-daemon --max-workers=2 "-ParkoraCxxDir=C:/ax"
  if ($LASTEXITCODE -ne 0) {
    throw "gradlew assembleRelease falló con código $LASTEXITCODE"
  }
} finally {
  Pop-Location
}

$builtApk = Join-Path $stageRoot "android\app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $builtApk)) {
  throw "No se generó el archivo $builtApk"
}

$targetDir = Join-Path $repoRoot "storage\app-movil"
New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
$targetApk = Join-Path $targetDir "Arkora_Movil.apk"
Copy-Item -Force $builtApk $targetApk

$sizeMb = [math]::Round((Get-Item $targetApk).Length / 1MB, 2)
Write-Host "APK compilado e integrado exitosamente: $targetApk ($sizeMb MB)"
