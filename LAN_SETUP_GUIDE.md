# HomeoPMS LAN Network Setup Guide

This guide explains how to set up HomeoPMS on a LAN network with automatic server election and failover.

## Overview

- **Multi-Computer Setup**: Install HomeoPMS on multiple computers on the same LAN
- **Automatic Server Election**: First computer to start becomes the main server
- **Automatic Failover**: If main server goes down, another computer automatically becomes main
- **Auto-Start**: PM2 automatically starts the application on system reboot
- **Desktop Shortcut**: Click desktop icon to start the application

## Prerequisites

- Node.js 18+ installed on all computers
- All computers on the same LAN network
- Administrator/sudo access for setup

## Installation Steps

### Step 1: Install Dependencies

On each computer, run:

```bash
npm install
npm run build
```

### Step 2: Setup Auto-Start

#### Windows

1. Open PowerShell as Administrator
2. Navigate to project directory
3. Run:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   .\scripts\setup-autostart-windows.ps1
   ```

#### Linux/Mac

1. Open Terminal
2. Navigate to project directory
3. Run:
   ```bash
   chmod +x scripts/setup-autostart-linux.sh
   ./scripts/setup-autostart-linux.sh
   ```

### Step 3: Verify Setup

After setup, you should see:
- Desktop shortcut named "HomeoPMS"
- PM2 configured for auto-start

## Usage

### Starting the Application

**Option 1: Click Desktop Shortcut**
- Double-click the "HomeoPMS" icon on desktop
- Application will start and open in browser

**Option 2: Manual Start**
```bash
pm2 start ecosystem.config.js
```

**Option 3: Auto-Start on Reboot**
- Application automatically starts when system reboots
- PM2 will manage the process

### Accessing from Other Computers

1. **Find Main Server IP**:
   - Open browser on any computer
   - Go to: `http://<main-server-ip>:3000`
   - Or check the LAN status API: `http://<main-server-ip>:3000/api/lan/status`

2. **Connect to Application**:
   - From any computer on LAN, open browser
   - Enter: `http://<main-server-ip>:3000`
   - Application will load

3. **Automatic Redirection** (Optional):
   - If you connect to a non-main server, it will redirect to main server
   - This ensures all users access the same data

## Server Election

### How It Works

1. **First Start**: First computer to start becomes main server
2. **Subsequent Starts**: Other computers detect main server and become clients
3. **Main Server Down**: If main server stops, remaining computers elect new main
4. **Restart**: When main server restarts, it rejoins as main (if still first)

### Server Priority

Servers are elected based on:
1. **Start Time**: First server to start wins (lowest timestamp)
2. **Heartbeat**: Servers broadcast heartbeat every 5 seconds
3. **Timeout**: Server considered dead after 15 seconds without heartbeat

## Monitoring

### Check Server Status

```bash
# View PM2 logs
pm2 logs homeopms

# Check PM2 status
pm2 status

# View all PM2 processes
pm2 list
```

### API Endpoints

**LAN Status**:
```
GET http://localhost:3000/api/lan/status
```

Response:
```json
{
  "enabled": true,
  "isMainServer": true,
  "mainServer": {
    "id": "computer-name-1234567890",
    "hostname": "computer-name",
    "ip": "192.168.1.100",
    "port": 3000,
    "timestamp": 1234567890
  },
  "peers": [
    {
      "id": "computer-name-2-1234567891",
      "hostname": "computer-name-2",
      "ip": "192.168.1.101",
      "port": 3000,
      "timestamp": 1234567891,
      "isMain": false
    }
  ],
  "serverURL": "http://192.168.1.100:3000",
  "timestamp": 1234567890
}
```

## Troubleshooting

### Application Won't Start

1. Check Node.js is installed:
   ```bash
   node --version
   ```

2. Check PM2 is installed:
   ```bash
   pm2 --version
   ```

3. Check logs:
   ```bash
   pm2 logs homeopms
   ```

### Can't Connect from Other Computer

1. Check firewall allows port 3000:
   - Windows: Check Windows Defender Firewall
   - Linux: Check iptables/ufw
   - Mac: Check System Preferences > Security & Privacy

2. Check main server is running:
   ```bash
   pm2 status
   ```

3. Check network connectivity:
   ```bash
   ping <main-server-ip>
   ```

### Server Election Issues

1. Check all computers are on same network
2. Check UDP port 5555 is not blocked (used for discovery)
3. Check system clocks are synchronized

### PM2 Auto-Start Not Working

**Windows**:
```powershell
pm2 startup windows-startup --service-name "HomeopmsPM2"
pm2 save
```

**Linux**:
```bash
pm2 startup
pm2 save
```

## Advanced Configuration

### Change Port

Edit `ecosystem.config.js`:
```javascript
env: {
  PORT: 3001  // Change to desired port
}
```

### Change Discovery Port

Edit `src/lib/lan-server.ts`:
```typescript
private discoveryPort: number = 5556;  // Change to desired port
```

### Disable LAN Mode

Set environment variable:
```bash
ENABLE_LAN_MODE=false pm2 start ecosystem.config.js
```

## Security Notes

- LAN mode assumes trusted network (same office/clinic)
- No authentication between servers (add if needed)
- All computers share same database (single point of failure)
- Consider backup strategy for database

## Future Enhancements

- [ ] Database replication across servers
- [ ] Load balancing between servers
- [ ] Automatic backup to secondary server
- [ ] Web UI for server management
- [ ] Real-time data sync between servers

## Support

For issues or questions:
1. Check logs: `pm2 logs homeopms`
2. Check LAN status: `http://localhost:3000/api/lan/status`
3. Review this guide
4. Check PM2 documentation: `pm2 help`
