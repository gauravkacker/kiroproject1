# Quick Start Guide - 5 Minutes

## For Each Computer

### 1. Open Command Prompt/Terminal in Project Folder

**Windows**: Right-click folder → "Open PowerShell here"
**Linux/Mac**: Right-click folder → "Open Terminal here"

### 2. Run These Commands (Copy & Paste)

```bash
npm install
npm run build
```

Wait for completion (5-10 minutes).

### 3. Setup Auto-Start

**Windows** (Run as Administrator):
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\scripts\setup-autostart-windows.ps1
```

**Linux/Mac**:
```bash
chmod +x scripts/setup-autostart-linux.sh
./scripts/setup-autostart-linux.sh
```

### 4. Restart Computer

Reboot the computer.

## After Reboot

### On First Computer
- Application starts automatically
- Desktop shortcut appears
- Browser opens to `http://localhost:3000`
- This becomes **Main Server**

### On Other Computers
- Application starts automatically
- Desktop shortcut appears
- Browser opens to `http://localhost:3000`
- Automatically connects to Main Server

## Access from Any Computer

Open browser and go to:
```
http://<main-server-ip>:3000
```

Example: `http://192.168.1.100:3000`

## That's It!

✅ Installation complete
✅ Auto-start configured
✅ LAN network ready
✅ Data syncing active

## Troubleshooting

| Problem | Solution |
|---------|----------|
| npm not found | Install Node.js from nodejs.org |
| npm install fails | Run `npm install --legacy-peer-deps` |
| Port 3000 in use | Close other applications using port 3000 |
| Can't connect from other PC | Check firewall allows port 3000 |
| Desktop shortcut missing | Run setup script again |

## Commands Cheat Sheet

```bash
# Start manually
npm run pm2:start

# Stop
npm run pm2:stop

# Restart
npm run pm2:restart

# View logs
npm run pm2:logs

# Check status
npm run pm2:status
```

## Need Help?

See detailed guides:
- `INSTALLATION_STEPS.md` - Full installation guide
- `LAN_SETUP_GUIDE.md` - LAN network setup
- `DATA_SYNC_SUMMARY.md` - How data syncing works
