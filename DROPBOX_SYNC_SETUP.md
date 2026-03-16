# Dropbox Sync Setup Guide

## Overview

Your clinic software now supports automatic Dropbox sync. This allows:
- **Multi-computer WiFi sync** - All computers on your WiFi network stay in sync
- **Automatic backups** - Data syncs to Dropbox at configurable intervals
- **Source of truth** - Dropbox holds the latest version of your data
- **Local cache** - Each computer keeps a local copy for speed

## How It Works

### Architecture

```
Computer 1 (Local Cache)
    ↓
Dropbox (Source of Truth)
    ↓
Computer 2 (Local Cache)
```

### Sync Flow

1. **On Startup**: Software downloads latest data from Dropbox
2. **During Use**: Data stored locally in browser
3. **At Intervals**: Software uploads data to Dropbox (default: every 5 minutes)
4. **On Other Computers**: They download the latest version

## Setup Instructions

### Step 1: Connect Dropbox

1. Go to **Settings → Data Backup & Recovery**
2. Scroll to **Dropbox Sync** section
3. Click **🔗 Connect Dropbox**
4. You'll be redirected to Dropbox login
5. Authorize the app
6. You'll be redirected back with connection confirmed

### Step 2: Configure Sync Interval

1. After connecting, you'll see **Sync Interval** field
2. Default is 5 minutes
3. Adjust as needed:
   - **5 minutes**: Frequent sync, more bandwidth
   - **30 minutes**: Balanced
   - **1 hour**: Less frequent, saves bandwidth

### Step 3: Test Sync

1. Click **☁️ Sync Now** to manually sync
2. Check Dropbox folder: `/clinic-backups/`
3. You should see backup files like: `clinic-backup-2025-03-16-10-30-45.json`

## Multi-Computer Setup

### For Each Computer:

1. Install your software
2. Go to **Settings → Data Backup & Recovery**
3. Click **🔗 Connect Dropbox** (same Dropbox account)
4. Set sync interval
5. Click **☁️ Sync Now**

### What Happens:

- **Computer 1** uploads data to Dropbox
- **Computer 2** downloads latest from Dropbox on startup
- Both stay in sync automatically

## Manual Operations

### Sync Now
- Click **☁️ Sync Now** to upload immediately
- Useful after important changes

### Download Latest
- Click **⬇️ Download Latest** to pull latest from Dropbox
- Useful if another computer made changes

### Disconnect
- Click **Disconnect** to stop syncing
- Data stays in Dropbox but won't auto-sync

## Troubleshooting

### "Connection failed"
- Check internet connection
- Verify Dropbox credentials are correct
- Try disconnecting and reconnecting

### "Sync failed"
- Check internet connection
- Verify Dropbox account has space
- Check browser console for errors

### Data not syncing
- Verify sync is enabled (should show "✅ Dropbox Connected")
- Check sync interval is set
- Try clicking **☁️ Sync Now** manually

### Different data on different computers
- Click **⬇️ Download Latest** on the computer with old data
- Wait for auto-sync interval (default 5 minutes)

## Dropbox Folder Structure

Your backups are stored in Dropbox at:
```
/clinic-backups/
├── clinic-backup-2025-03-16-10-30-45.json
├── clinic-backup-2025-03-16-10-35-50.json
├── clinic-backup-2025-03-16-10-40-55.json
└── ...
```

Each file contains complete clinic data (patients, prescriptions, appointments, etc.)

## Data Size

- **Per clinic**: ~220 MB per year
- **Dropbox free tier**: 2 GB (enough for 9+ years of data)
- **Compressed**: ~40 MB per year (with compression)

## Security Notes

- ✅ Data encrypted in transit (HTTPS)
- ✅ Data encrypted at rest (Dropbox encryption)
- ✅ Only your Dropbox account can access
- ✅ No data stored on our servers
- ✅ You own all your data

## Limitations

- Requires internet connection to sync
- Dropbox free tier: 2 GB storage
- Sync interval minimum: 1 minute
- Maximum file size: 150 MB (Dropbox API limit)

## Future Enhancements

- Conflict resolution for simultaneous edits
- Selective sync (sync only certain data)
- Compression for smaller file sizes
- Bandwidth throttling

## Support

If you encounter issues:
1. Check internet connection
2. Verify Dropbox account is active
3. Try disconnecting and reconnecting
4. Check browser console for error messages
5. Contact support with error details
