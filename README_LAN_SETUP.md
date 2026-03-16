# HomeoPMS LAN Network Setup - Complete Guide

## What You Need to Know

### Installation Process

**Yes, you need to run commands in the project folder on each computer.**

The process is simple:
1. Copy project folder to each computer
2. Open Command Prompt/Terminal in project folder
3. Run `npm install` (downloads packages)
4. Run `npm run build` (prepares application)
5. Run setup script (configures auto-start)
6. Restart computer

**Total time per computer: ~20-30 minutes**

### How It Works

```
Computer 1 (First to Start)     Computer 2              Computer 3
├─ Becomes Main Server          ├─ Becomes Client       ├─ Becomes Client
├─ Stores data                  ├─ Reads from Main      ├─ Reads from Main
└─ Broadcasts updates           └─ Syncs automatically  └─ Syncs automatically
```

### Data Saving

- **All writes go through Main Server** (ensures consistency)
- **Each computer has complete copy** (fast local reads)
- **Automatic sync every 5 seconds** (keeps data in sync)
- **No data loss** (even if main server crashes)

## Quick Installation

### Step 1: On Each Computer

```bash
# Open Command Prompt/Terminal in project folder
npm install
npm run build
```

### Step 2: Setup Auto-Start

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

### Step 3: Restart Computer

Reboot each computer.

## After Installation

### First Computer Starts
- Becomes Main Server
- Application opens automatically
- Desktop shortcut appears

### Other Computers Start
- Automatically connect to Main Server
- Application opens automatically
- Desktop shortcuts appear

### Access from Any Computer
```
http://<main-server-ip>:3000
```

Example: `http://192.168.1.100:3000`

## Documentation Files

| File | Purpose |
|------|---------|
| `QUICK_START.md` | 5-minute setup guide |
| `INSTALLATION_STEPS.md` | Detailed installation with troubleshooting |
| `LAN_SETUP_GUIDE.md` | Complete LAN network setup guide |
| `DATA_SYNC_SUMMARY.md` | How data syncing works |
| `DATA_SYNC_ARCHITECTURE.md` | Technical details of sync system |

## Key Features

✅ **Automatic Server Election**
- First computer to start becomes main server
- Others automatically become clients
- No manual configuration needed

✅ **Automatic Failover**
- If main server crashes, new main server elected
- All pending operations sent to new main server
- No data loss

✅ **Auto-Start on Reboot**
- Application starts automatically when computer reboots
- No manual action needed
- Desktop shortcut for manual start

✅ **Data Synchronization**
- All writes go through main server
- Broadcast to all other computers
- Sync every 5 seconds
- Pending operations queued if main server unavailable

✅ **LAN Network Access**
- Access from any computer on network
- No internet required
- Works on local network only

## Commands Reference

```bash
# Start application
npm run pm2:start

# Stop application
npm run pm2:stop

# Restart application
npm run pm2:restart

# View logs
npm run pm2:logs

# Check status
npm run pm2:status

# Setup auto-start (Windows)
.\scripts\setup-autostart-windows.ps1

# Setup auto-start (Linux/Mac)
./scripts/setup-autostart-linux.sh
```

## Troubleshooting

### npm not found
- Install Node.js from https://nodejs.org/
- Restart Command Prompt/Terminal

### npm install fails
```bash
npm install --legacy-peer-deps
```

### Port 3000 already in use
- Close other applications using port 3000
- Or change port in `ecosystem.config.js`

### Can't connect from other computer
1. Check firewall allows port 3000
2. Check main server is running: `pm2 status`
3. Check network connectivity: `ping <main-server-ip>`

### Desktop shortcut not working
- Run setup script again
- Check PM2 is installed: `pm2 --version`

## Important Notes

1. **Install on all computers** before starting any
2. **First computer to start** becomes main server
3. **All computers need same project files**
4. **Network must be connected** for sync to work
5. **Firewall must allow port 3000** for LAN access
6. **Each computer has complete database copy** (no data loss)

## System Requirements

- **Node.js 18+** on each computer
- **Windows 10+, Linux, or Mac**
- **Administrator/sudo access** for setup
- **LAN network connection** between computers
- **Port 3000 available** on each computer

## Support

For detailed information, see:
- `QUICK_START.md` - Quick setup
- `INSTALLATION_STEPS.md` - Full installation guide
- `LAN_SETUP_GUIDE.md` - LAN network details
- `DATA_SYNC_SUMMARY.md` - Data syncing explanation

## Summary

**Installation is simple:**
1. Copy project to each computer
2. Run `npm install` and `npm run build`
3. Run setup script
4. Restart computer
5. Done!

**Everything else is automatic:**
- Server election
- Data syncing
- Failover
- Auto-start on reboot

**No manual configuration needed after setup!**
