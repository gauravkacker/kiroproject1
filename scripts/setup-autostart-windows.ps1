# PowerShell script to setup PM2 auto-start on Windows
# Run as Administrator

# Check if running as Administrator
if (-NOT ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")) {
    Write-Host "This script must be run as Administrator!" -ForegroundColor Red
    exit 1
}

# Get the project directory
$projectDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Write-Host "Project directory: $projectDir" -ForegroundColor Green

# Install PM2 globally if not already installed
Write-Host "Checking PM2 installation..." -ForegroundColor Yellow
npm list -g pm2 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing PM2 globally..." -ForegroundColor Yellow
    npm install -g pm2
}

# Setup PM2 to start on Windows boot
Write-Host "Setting up PM2 auto-start..." -ForegroundColor Yellow
pm2 startup windows-startup --service-name "HomeopmsPM2" --user $env:USERNAME

# Create desktop shortcut
$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcutPath = "$desktopPath\HomeoPMS.lnk"

Write-Host "Creating desktop shortcut..." -ForegroundColor Yellow

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($shortcutPath)
$Shortcut.TargetPath = "cmd.exe"
$Shortcut.Arguments = "/c cd /d `"$projectDir`" && pm2 start ecosystem.config.js && start http://localhost:3000"
$Shortcut.WorkingDirectory = $projectDir
$Shortcut.Description = "Start HomeoPMS Application"
$Shortcut.IconLocation = "C:\Windows\System32\cmd.exe,0"
$Shortcut.Save()

Write-Host "Desktop shortcut created at: $shortcutPath" -ForegroundColor Green

# Save PM2 process list
Write-Host "Saving PM2 process list..." -ForegroundColor Yellow
cd $projectDir
pm2 save

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host "PM2 will auto-start on system reboot" -ForegroundColor Green
Write-Host "Click the HomeoPMS shortcut on desktop to start the application" -ForegroundColor Green
