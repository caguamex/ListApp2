# Script para iniciar el servidor en segundo plano en Windows
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = Get-Command node -ErrorAction SilentlyContinue

if (-not $nodePath) {
    Write-Host "❌ Node.js no encontrado. Por favor instala Node.js primero."
    exit 1
}

Write-Host "🚀 Iniciando servidor en segundo plano..."
Write-Host ""

# Iniciar el servidor en una nueva ventana oculta
$job = Start-Process -FilePath "node" -ArgumentList "$scriptPath\start-public.js" -WindowStyle Hidden -PassThru

Write-Host "✅ Servidor iniciado en segundo plano (PID: $($job.Id))"
Write-Host ""
Write-Host "📝 Para detener el servidor, ejecuta:"
Write-Host "   Stop-Process -Id $($job.Id) -Force"
Write-Host ""
Write-Host "   O busca el proceso con:"
Write-Host "   Get-Process -Name node | Where-Object { `$_.Path -like '*LISTA*' }"
Write-Host ""
Write-Host "⏳ Esperando a que el túnel se cree..."
Start-Sleep -Seconds 8

# Intentar obtener la URL del túnel (cloudflared la muestra en stdout)
Write-Host ""
Write-Host "🌍 Revisa la consola para ver la URL pública del túnel"
Write-Host "   O ejecuta: npm run public (en otra terminal) para ver los logs"
Write-Host ""


