# Multi-PC Licensing API Reference

## Overview

This document describes the REST API endpoints for managing multi-PC licenses.

## Base URL

All endpoints are relative to your application's base URL:
```
https://your-domain.com/api
```

## Authentication

All admin endpoints require authentication. Include the admin session token in your requests.

---

## License Management

### Create License

Create a new single-PC or multi-PC license.

**Endpoint**: `POST /admin/licenses`

**Request Body**:
```json
{
  "customerId": "string (required)",
  "planId": "string (required)",
  "startDate": "string (ISO 8601 date, optional)",
  "maxConcurrentComputers": "number (optional, default: 5)",
  "licenseType": "single-pc | multi-pc (optional, default: single-pc)",
  "machineId": "string (required for single-pc)",
  "maxMachines": "number (required for multi-pc, 2-100)",
  "initialMachineIds": "string[] (required for multi-pc)"
}
```

**Response** (200 OK):
```json
{
  "license": {
    "id": "string",
    "licenseKey": "string",
    "licenseType": "single-pc | multi-pc",
    "maxMachines": "number",
    "authorizedMachines": "string[]",
    "activatedAt": "string (ISO 8601)",
    "expiresAt": "string (ISO 8601)",
    "licFileBase64": "string"
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid parameters
- `404 Not Found`: Customer or plan not found
- `500 Internal Server Error`: License generation failed

---

## Machine ID Management

### List Authorized Machines

Get all authorized Machine IDs for a license.

**Endpoint**: `GET /admin/licenses/{licenseId}/machines`

**Response** (200 OK):
```json
{
  "licenseId": "string",
  "licenseType": "single-pc | multi-pc",
  "maxMachines": "number",
  "authorizedMachines": [
    {
      "machineId": "string",
      "addedAt": "string (ISO 8601)",
      "addedBy": "string",
      "lastActivation": "string (ISO 8601, optional)",
      "status": "active | inactive"
    }
  ],
  "remainingSlots": "number"
}
```

**Error Responses**:
- `404 Not Found`: License not found

---

### Add Machine ID

Add a Machine ID to the authorized list.

**Endpoint**: `POST /admin/licenses/{licenseId}/machines`

**Request Body**:
```json
{
  "machineId": "string (required, format: MACHINE-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX)",
  "adminUserId": "string (required)"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "machineId": "string",
  "licFileBase64": "string",
  "message": "Machine ID added successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid Machine ID format, PC limit exceeded, or duplicate Machine ID
- `404 Not Found`: License not found
- `500 Internal Server Error`: Failed to regenerate .LIC file

**Error Codes**:
- `INVALID_MACHINE_ID`: Machine ID format is invalid
- `PC_LIMIT_EXCEEDED`: Cannot add more machines, PC limit reached
- `DUPLICATE_MACHINE_ID`: Machine ID already exists in authorized list
- `LICENSE_NOT_FOUND`: License does not exist

---

### Remove Machine ID

Remove a Machine ID from the authorized list.

**Endpoint**: `DELETE /admin/licenses/{licenseId}/machines?machineId={machineId}&adminUserId={adminUserId}`

**Query Parameters**:
- `machineId` (required): Machine ID to remove
- `adminUserId` (required): Admin user performing the action

**Response** (200 OK):
```json
{
  "success": true,
  "machineId": "string",
  "licFileBase64": "string",
  "message": "Machine ID removed successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Cannot remove last Machine ID or Machine ID not found
- `404 Not Found`: License not found
- `500 Internal Server Error`: Failed to regenerate .LIC file

**Error Codes**:
- `CANNOT_REMOVE_LAST_MACHINE`: Multi-PC license must have at least one Machine ID
- `MACHINE_ID_NOT_FOUND`: Machine ID not in authorized list
- `LICENSE_NOT_FOUND`: License does not exist

---

## License Upgrade

### Upgrade to Multi-PC

Upgrade a single-PC license to multi-PC.

**Endpoint**: `POST /admin/licenses/{licenseId}/upgrade`

**Request Body**:
```json
{
  "newMaxMachines": "number (required, 2-100)",
  "adminUserId": "string (required)"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "oldType": "single-pc",
  "newType": "multi-pc",
  "newMaxMachines": "number",
  "licFileBase64": "string",
  "message": "License upgraded successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid PC limit or license already multi-PC
- `404 Not Found`: License not found
- `500 Internal Server Error`: Failed to regenerate .LIC file

**Error Codes**:
- `INVALID_PC_LIMIT`: newMaxMachines must be between 2 and 100
- `ALREADY_MULTI_PC`: License is already a multi-PC license
- `LICENSE_NOT_FOUND`: License does not exist

---

## Audit Trail

### Get License Audit Log

Retrieve audit history for a specific license.

**Endpoint**: `GET /admin/licenses/{licenseId}/audit-log?eventType={eventType}`

**Query Parameters**:
- `eventType` (optional): Filter by event type
  - `LICENSE_CREATED`
  - `MACHINE_ID_ADDED`
  - `MACHINE_ID_REMOVED`
  - `LICENSE_UPGRADED`
  - `LIC_FILE_REGENERATED`

**Response** (200 OK):
```json
{
  "licenseId": "string",
  "entries": [
    {
      "id": "string",
      "timestamp": "string (ISO 8601)",
      "userId": "string",
      "action": "string",
      "itemType": "license",
      "itemId": "string",
      "details": {
        "machineId": "string (optional)",
        "oldMaxMachines": "number (optional)",
        "newMaxMachines": "number (optional)",
        "remainingSlots": "number (optional)"
      },
      "immutable": true
    }
  ],
  "total": "number"
}
```

**Error Responses**:
- `500 Internal Server Error`: Failed to retrieve audit log

---

## Client Endpoints

### Get Machine ID

Generate Machine ID for the current computer.

**Endpoint**: `GET /license/machine-id`

**Response** (200 OK):
```json
{
  "machineId": "string"
}
```

---

### Activate License

Activate a license with a .LIC file.

**Endpoint**: `POST /license/activate-machine-binding`

**Request Body**:
```json
{
  "machineId": "string (required)",
  "licFileBase64": "string (required)"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "licenseType": "single-pc | multi-pc",
  "maxMachines": "number (for multi-pc)",
  "authorizedCount": "number (for multi-pc)",
  "message": "License activated successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Invalid .LIC file or Machine ID
- `403 Forbidden`: Machine not authorized (MACHINE_NOT_AUTHORIZED)
- `500 Internal Server Error`: Activation failed

**Error Codes**:
- `INVALID_LIC_FILE`: .LIC file is corrupted or invalid
- `MACHINE_NOT_AUTHORIZED`: Machine ID not in authorized list
- `LICENSE_EXPIRED`: License has expired
- `INVALID_SIGNATURE`: .LIC file signature verification failed

---

## Data Models

### License Type
```typescript
type LicenseType = 'single-pc' | 'multi-pc';
```

### Authorized Machine
```typescript
interface AuthorizedMachine {
  machineId: string;
  machineIdHash: string;
  addedAt: string; // ISO 8601
  addedBy: string;
  lastActivation?: string; // ISO 8601
}
```

### Machine History Entry
```typescript
interface MachineHistoryEntry {
  eventType: 'added' | 'removed' | 'upgraded';
  machineId: string;
  timestamp: string; // ISO 8601
  performedBy: string;
  details: string;
}
```

---

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- Admin endpoints: 100 requests per minute
- Client endpoints: 10 requests per minute

Exceeding rate limits returns `429 Too Many Requests`.

---

## Versioning

Current API version: `v1`

The API version is included in the response headers:
```
X-API-Version: v1
```

---

## Error Handling

All error responses follow this format:
```json
{
  "error": "string (human-readable message)",
  "errorCode": "string (machine-readable code, optional)",
  "details": "string (additional information, optional)"
}
```

Common HTTP status codes:
- `200 OK`: Request successful
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

---

## Examples

### Example 1: Create Multi-PC License

```bash
curl -X POST https://your-domain.com/api/admin/licenses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "customerId": "cust-123",
    "planId": "plan-456",
    "licenseType": "multi-pc",
    "maxMachines": 5,
    "initialMachineIds": [
      "MACHINE-12345678-12345678-12345678-12345678",
      "MACHINE-87654321-87654321-87654321-87654321"
    ]
  }'
```

### Example 2: Add Machine ID

```bash
curl -X POST https://your-domain.com/api/admin/licenses/lic-789/machines \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "machineId": "MACHINE-AAAAAAAA-AAAAAAAA-AAAAAAAA-AAAAAAAA",
    "adminUserId": "admin-123"
  }'
```

### Example 3: Upgrade License

```bash
curl -X POST https://your-domain.com/api/admin/licenses/lic-789/upgrade \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "newMaxMachines": 10,
    "adminUserId": "admin-123"
  }'
```

---

## Support

For API support, contact: support@your-domain.com
