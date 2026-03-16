# Installation Steps for HomeoPMS on LAN Network

## Prerequisites

Before starting, make sure each computer has:
- **Node.js 18+** installed ([Download here](https://nodejs.org/))
- **Git** installed (optional, for cloning repository)
- **Administrator/sudo access** (for setup)

## Step-by-Step Installation

### Step 1: Get the Project Files

**Option A: Using Git (Recommended)**
```bash
git clone <your-repository-url>
cd newsoftware1
```

**Option B: Copy Folder**
- Copy the entire project folder to each computer
- Navigate to the folder in Command Prompt/Terminal

### Step 2: Install Dependencies (On Each Computer)

Open Command Prompt/Terminal in the project folder and run:

```bash
npm install
```

This downloads all required packages (~500MB). Takes 5-10 minutes.

### Step 3: Build the Project (On Each Computer)

```bash
npm run build
```

This prepares the application for production. Takes 2-5 minutes.

### Step 4: Setup Auto-Start (On Each Computer)

#### Windows

1. Open **PowerShell as Administrator**
2. Navigate to project folder:
   ```powershell
   cd C:\path\to\newsoftware1
   ```
3. Run setup script:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   .\scripts\setup-autostart-windows.ps1
   ```

#### Linux/Mac

1. Open **Terminal**
2. Navigate to project folder:
   ```bash
   cd /path/to/newsoftware1
   ```
3. Run setup script:
   ```bash
   chmod +x scripts/setup-autostart-linux.sh
   ./scripts/setup-autostart-linux.sh
   ```

### Step 5: Verify Installation

After setup, check if PM2 is configured:

```bash
pm2 status
```

You should see `homeopms` in the list.

## Starting the Application

### Option 1: Click Desktop Shortcut (Easiest)
- Look for "HomeoPMS" icon on desktop
- Double-click to start
- Application opens in browser automatically

### Option 2: Manual Start
```bash
npm run pm2:start
```

### Option 3: Auto-Start on Reboot
- Application automatically starts when computer reboots
- No manual action needed

## Accessing from Other Computers

### Find Main Server IP

1. On main server computer, open Command Prompt/Terminal
2. Run:
   ```bash
   ipconfig          # Windows
   ifconfig          # Linux/Mac
   ```
3. Look for IPv4 address (e.g., `192.168.1.100`)

### Connect from Other Computer

1. Open web browser on any computer
2. Enter: `http://<main-server-ip>:3000`
3. Example: `http://192.168.1.100:3000`

## Troubleshooting

### Node.js Not Installed

**Error**: `npm: command not found`

**Solution**:
1. Download Node.js from https://nodejs.org/
2. Install it
3. Restart Command Prompt/Terminal
4. Try again

### npm install Fails

**Error**: `npm ERR! code ERESOLVE`

**Solution**:
```bash
npm install --legacy-peer-deps
```

### Port 3000 Already in Use

**Error**: `Error: listen EADDRINUSE :::3000`

**Solution**:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :3000
kill -9 <PID>
```

### Can't Connect from Other Computer

1. Check firewall allows port 3000
2. Check main server is running: `pm2 status`
3. Check network connectivity: `ping <main-server-ip>`
4. Check IP address is correct

### Desktop Shortcut Not Working

**Windows**:
```powershell
.\scripts\setup-autostart-windows.ps1
```

**Linux/Mac**:
```bash
./scripts/setup-autostart-linux.sh
```

## Quick Reference Commands

```bash
# Install dependencies
npm install

# Build project
npm run build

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

## Installation Summary

| Step | Command | Time | Computer |
|------|---------|------|----------|
| 1 | Clone/Copy project | 5 min | All |
| 2 | `npm install` | 5-10 min | All |
| 3 | `npm run build` | 2-5 min | All |
| 4 | Run setup script | 2 min | All |
| 5 | Restart computer | - | All |

**Total time per computer: ~20-30 minutes**

## After Installation

1. **First Computer Starts**: Becomes main server
2. **Other Computers Start**: Automatically connect to main server
3. **Access Application**: Open browser and go to `http://<main-server-ip>:3000`
4. **All Data Syncs**: Changes on any computer sync to all others

## Important Notes

- **Install on all computers** before starting any
- **First computer to start** becomes main server
- **All computers need same project files**
- **Network must be connected** for sync to work
- **Firewall must allow port 3000** for LAN access

## Getting Help

If you encounter issues:

1. Check logs: `npm run pm2:logs`
2. Check status: `npm run pm2:status`
3. Check sync: `curl http://localhost:3000/api/db-sync/status`
4. Review `LAN_SETUP_GUIDE.md` for detailed troubleshooting
