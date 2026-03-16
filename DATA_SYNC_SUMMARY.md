# Data Sync Summary - Quick Reference

## How Data Saving Works in LAN Network

### Simple Answer

**Each computer has its own copy of the database. When you save data:**

1. **On Client Computer**: Data is sent to Main Server
2. **On Main Server**: Data is saved and broadcast to all other computers
3. **On Other Computers**: Data is automatically updated

### Visual Flow

```
User saves Patient on Computer 2
         │
         ▼
Computer 2 sends to Main Server (Computer 1)
         │
         ▼
Main Server saves to its database
         │
         ▼
Main Server broadcasts to Computer 2 & 3
         │
    ┌────┴────┐
    ▼         ▼
Computer 2  Computer 3
Updates     Updates
local DB    local DB
```

## What Happens When Main Server Changes?

### Scenario: Computer 1 (Main) Crashes

**Before**:
```
Computer 1 (Main) ──► Computer 2 (Client)
                  ──► Computer 3 (Client)
```

**After Computer 1 Crashes**:
```
Computer 2 (New Main) ──► Computer 1 (New Client)
                      ──► Computer 3 (New Client)
```

### Data Safety

✅ **No data loss** - Each computer already has complete copy
✅ **Automatic failover** - New main server elected in 2 seconds
✅ **Pending operations** - Queued operations sent to new main server
✅ **Consistency** - All computers sync with new main server

## Data Storage Locations

| Location | What's Stored | Purpose |
|----------|---------------|---------|
| Main Server Database | All patient, bill, fee data | Authoritative copy |
| Client Database | All patient, bill, fee data | Backup/Cache copy |
| Sync Queue | Pending write operations | Retry if main server down |

## Sync Timing

- **Automatic Sync**: Every 5 seconds
- **Server Heartbeat**: Every 5 seconds
- **Server Timeout**: 15 seconds (considered dead)
- **Operation Timeout**: 10 seconds

## Example Scenarios

### Scenario 1: Normal Operation

```
Time 1: User on Computer 2 adds new patient
        ├─ Sent to Computer 1 (Main)
        └─ Computer 1 saves and broadcasts

Time 2: User on Computer 3 opens patient list
        ├─ Reads from local database (fast)
        └─ Sees new patient immediately
```

### Scenario 2: Main Server Crashes

```
Time 1: Computer 1 (Main) crashes
        ├─ Computer 2 & 3 detect no heartbeat
        └─ Election triggered

Time 2: Computer 2 elected as new main
        ├─ Takes over main server role
        └─ Receives pending operations from Computer 3

Time 3: Computer 1 restarts
        ├─ Joins as client
        ├─ Syncs with new main (Computer 2)
        └─ Gets all updates
```

### Scenario 3: Network Disconnection

```
Time 1: Computer 2 disconnected from network
        ├─ Tries to send data to main server
        └─ Operation queued locally

Time 2: Network reconnected
        ├─ Queued operations sent to main server
        └─ Main server broadcasts to all

Time 3: Computer 2 receives broadcast
        ├─ Updates local database
        └─ Shows latest data
```

## Key Points

1. **All writes go through Main Server**
   - Ensures consistency
   - Prevents conflicts
   - Single source of truth

2. **Each Computer Has Complete Copy**
   - Fast local reads
   - Works offline (reads only)
   - Automatic sync when online

3. **Automatic Failover**
   - No manual intervention needed
   - New main server elected automatically
   - All data preserved

4. **No Data Loss**
   - Pending operations queued
   - Retried automatically
   - Survives server restarts

## Checking Sync Status

### API Endpoint

```bash
curl http://localhost:3000/api/db-sync/status
```

### Response

```json
{
  "enabled": true,
  "isMainServer": true,
  "mainServerURL": null,
  "pendingOperations": 0,
  "lastSyncTime": 1234567890,
  "operations": []
}
```

### What It Means

- `isMainServer: true` = This computer is main server
- `isMainServer: false` = This computer is client
- `pendingOperations: 0` = All data synced
- `pendingOperations: > 0` = Waiting to sync

## Troubleshooting

### Data Not Appearing on Other Computer

1. Check if main server is running: `pm2 status`
2. Check sync status: `curl http://localhost:3000/api/db-sync/status`
3. Check network connectivity: `ping <main-server-ip>`
4. Check firewall allows port 3000

### Pending Operations Not Clearing

1. Check main server is running
2. Check network connectivity
3. Check firewall
4. Restart client computer

### Data Inconsistency

1. Check all computers have same data
2. Restart client computers to resync
3. Check main server logs: `pm2 logs homeopms`

## Summary

- **Data is saved on Main Server first**
- **Then broadcast to all other computers**
- **Each computer has complete copy**
- **Automatic sync every 5 seconds**
- **Automatic failover if main server down**
- **No data loss during server changes**
