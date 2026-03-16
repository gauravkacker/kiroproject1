# Data Synchronization Architecture

## Overview

This document explains how data is synchronized across multiple computers in the LAN network when the main server changes.

## Current Architecture

### Single Database Per Server

**Important**: Currently, each server has its own **independent local database** stored in localStorage/IndexedDB.

```
Computer 1 (Main Server)     Computer 2 (Client)      Computer 3 (Client)
┌─────────────────────┐      ┌──────────────────┐     ┌──────────────────┐
│  Local Database     │      │ Local Database   │     │ Local Database   │
│  (Authoritative)    │      │ (Cache/Backup)   │     │ (Cache/Backup)   │
└─────────────────────┘      └──────────────────┘     └──────────────────┘
         ▲                            ▲                        ▲
         │                            │                        │
         └────────────────────────────┴────────────────────────┘
                    All writes go through Main Server
```

## Data Flow

### When User Saves Data (e.g., Patient, Bill, Fee)

1. **On Client Computer**:
   - User enters data and clicks Save
   - Data is queued in sync queue (localStorage)
   - Request sent to Main Server API

2. **On Main Server**:
   - Receives write request
   - Validates data
   - Saves to Main Server's local database
   - Broadcasts update to all other servers

3. **On Other Client Computers**:
   - Receives broadcast notification
   - Updates their local database cache
   - UI refreshes to show new data

### Example: Adding a Patient

```
Computer 2 (Client)
├─ User enters patient data
├─ Clicks "Save Patient"
├─ Data queued locally
└─ POST /api/db-sync/apply
   │
   ▼
Computer 1 (Main Server)
├─ Receives POST request
├─ Validates patient data
├─ Saves to Main Server database
├─ Broadcasts to all peers
└─ Returns success
   │
   ├─────────────────────────────────────┐
   ▼                                     ▼
Computer 2 (Client)              Computer 3 (Client)
├─ Receives broadcast             ├─ Receives broadcast
├─ Updates local database         ├─ Updates local database
├─ Refreshes UI                   └─ Refreshes UI
└─ Shows new patient
```

## Server Election & Data Consistency

### When Main Server Changes

**Scenario**: Main server (Computer 1) crashes, Computer 2 becomes new main server

```
BEFORE (Computer 1 is Main):
Computer 1 ──────────────────► Computer 2, Computer 3
(Main)                         (Clients)

AFTER (Computer 1 crashes):
Computer 2 ──────────────────► Computer 1, Computer 3
(New Main)                     (New Clients)
```

### Data Consistency During Failover

1. **Pending Operations Queue**:
   - Each client maintains a queue of unsent operations
   - If main server is down, operations stay in queue
   - When new main server is elected, queued operations are sent

2. **Data Integrity**:
   - Each server has complete copy of data
   - New main server has all data from previous main
   - No data loss during failover

3. **Sync Process**:
   ```
   Computer 2 (New Main Server)
   ├─ Elected as new main
   ├─ Existing data already in local database
   ├─ Receives pending operations from Computer 3
   ├─ Applies all pending operations
   └─ Broadcasts to all peers
   ```

## Data Saving Behavior

### Where Data is Saved

| Computer Type | Storage Location | Purpose |
|---|---|---|
| Main Server | Local Database (localStorage/IndexedDB) | Authoritative copy |
| Client Server | Local Database (localStorage/IndexedDB) | Cache/Backup copy |
| All Servers | Sync Queue (localStorage) | Pending operations |

### Write Operations

**All writes go through the Main Server**:

1. Client saves data → Sends to Main Server
2. Main Server validates and saves
3. Main Server broadcasts to all clients
4. Clients update their local copy

### Read Operations

**Clients can read from local database**:

1. User opens application on Client
2. Reads data from local database (fast)
3. Syncs with Main Server in background
4. Updates local copy if changes detected

## Sync Timing

### Automatic Sync

- **Heartbeat**: Every 5 seconds
- **Sync Check**: Every 5 seconds
- **Timeout**: 15 seconds (server considered dead)
- **Operation Retry**: Automatic retry if main server unavailable

### Manual Sync

```bash
# Check sync status
curl http://localhost:3000/api/db-sync/status

# Response:
{
  "enabled": true,
  "isMainServer": true,
  "mainServerURL": null,
  "pendingOperations": 0,
  "lastSyncTime": 1234567890,
  "operations": []
}
```

## Conflict Resolution

### Current Approach: Last-Write-Wins

If two clients try to update same record simultaneously:

1. Both send updates to Main Server
2. Main Server processes in order received
3. Last update overwrites previous
4. All clients receive final state

### Example:

```
Time 1: Computer 2 updates Patient Age to 30
        ├─ Sent to Main Server
        └─ Main Server saves

Time 2: Computer 3 updates Patient Age to 35
        ├─ Sent to Main Server
        └─ Main Server saves (overwrites)

Result: All computers show Age = 35
```

## Limitations & Future Improvements

### Current Limitations

1. **No Real-Time Sync**: Updates broadcast every 5 seconds (not instant)
2. **No Conflict Resolution**: Last-write-wins (can lose data)
3. **No Encryption**: Data sent unencrypted over LAN
4. **No Rollback**: No undo for sync operations
5. **Single Database**: Each server has independent database

### Future Improvements

1. **Real-Time Sync**: WebSocket for instant updates
2. **Conflict Resolution**: Merge strategies for concurrent edits
3. **Encryption**: TLS/SSL for data in transit
4. **Audit Trail**: Track all changes with timestamps
5. **Shared Database**: PostgreSQL/MySQL for true multi-server setup
6. **Backup Strategy**: Automatic backup to secondary server
7. **Data Versioning**: Keep history of all changes

## Implementation Details

### API Endpoints

**Apply Operation** (Main Server receives write):
```
POST /api/db-sync/apply
Body: {
  id: "operation-id",
  timestamp: 1234567890,
  type: "create|update|delete",
  collection: "patients|appointments|billing|...",
  data: { ... },
  serverId: "server-id"
}
```

**Broadcast Operation** (Clients receive update):
```
POST /api/db-sync/broadcast
Body: { same as above }
```

**Get Status**:
```
GET /api/db-sync/status
Response: {
  enabled: true,
  isMainServer: true,
  mainServerURL: "http://192.168.1.100:3000",
  pendingOperations: 0,
  lastSyncTime: 1234567890
}
```

## Best Practices

1. **Always Use Main Server for Writes**: Don't modify local database directly
2. **Check Sync Status**: Monitor pending operations
3. **Handle Network Failures**: Implement retry logic
4. **Backup Data**: Regular backups of main server database
5. **Monitor Logs**: Check for sync errors
6. **Test Failover**: Regularly test main server failure scenarios

## Troubleshooting

### Data Not Syncing

1. Check if main server is running:
   ```bash
   pm2 status
   ```

2. Check sync status:
   ```bash
   curl http://localhost:3000/api/db-sync/status
   ```

3. Check logs:
   ```bash
   pm2 logs homeopms
   ```

### Pending Operations Not Clearing

1. Check network connectivity between servers
2. Check firewall allows port 3000
3. Check main server is accepting connections
4. Manually trigger sync:
   ```bash
   curl -X POST http://main-server:3000/api/db-sync/apply
   ```

### Data Inconsistency

1. Check all servers have same data:
   ```bash
   # On each server
   curl http://localhost:3000/api/db-sync/status
   ```

2. If inconsistent, restart client servers to resync
3. Check main server logs for errors

## Summary

- **Data is saved on each server's local database**
- **Main server is authoritative copy**
- **All writes go through main server**
- **Clients cache data locally for performance**
- **Automatic sync every 5 seconds**
- **Automatic failover if main server goes down**
- **No data loss during server changes**
