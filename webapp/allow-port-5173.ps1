# Run this script as Administrator to allow your phone to reach the dev server.
# Right-click PowerShell -> Run as administrator, then:
#   cd "C:\Users\ndhuyvetter\Documents\AI Slop Projects\LACOMIDA\webapp"
#   .\allow-port-5173.ps1

$ruleName = "Vite Dev 5173"
$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "Firewall rule '$ruleName' already exists. Enabling it..."
    Set-NetFirewallRule -DisplayName $ruleName -Enabled True
} else {
    Write-Host "Adding firewall rule to allow inbound TCP on port 5173..."
    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -LocalPort 5173 -Protocol TCP -Action Allow
}
Write-Host "Done. On your iPhone, open Safari and go to: http://192.168.1.9:5173"
Write-Host "(If your PC IP is different, use the Network URL from the terminal where npm run dev is running.)"
