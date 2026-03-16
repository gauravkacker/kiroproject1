# Design Document: Multi-PC LAN Licensing

## Overview

This design extends the existing machine-binding licensing system to support multi-PC licenses for LAN network deployments. The current system binds each license to a single Machine ID (CPU + Disk + OS hash), which creates operational challenges in clinic environments where multiple PCs run the same software and any PC can become the main server.

The multi-PC licensing feature enables a single license to activate on multiple authorized PCs (up to a configurable limit), allowing seamless server transitions without license conflicts. This is achieved by:

1. Extending the .LIC file format to store an array of Machine IDs instead of a single ID
2. Adding license type management (single-PC vs multi-PC)
3. Providing admin interfaces for adding/removing Machine IDs from licenses
4. Maintaining backward compatibility with existing single-PC licenses
5. Preserving all existing security features (encryption, tampering detection, reuse detection)

The design maintains the offline-first architecture of the existing system while adding the flexibility needed for multi-PC deployments.

## Architecture

### System Components

The multi-PC licensing feature integrates with the existing machine-binding licensing system through the following components:

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Application                       │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────────────────────┐ │
│  │ License          │  │ Machine ID Display               │ │
│  │ Activation UI    │  │ & Collection                     │ │
│  └──────────────────┘  └──────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐│
│  │         Multi-PC License Validator                       ││
│  │  - Checks if current Machine ID is in authorized list    ││
│  │  - Validates .LIC file format version                    ││
│  │  - Applies standard validation checks                    ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │         .LIC File Manager (v2.0)                         ││
│  │  - Parses multi-Machine ID format                        ││
│  │  - Maintains backward compatibility with v1.0            ││
│  └──────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS API
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     Admin Panel (Server)                     │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐│
│  │         License Management UI                            ││
│  │  - Create single-PC / multi-PC licenses                 ││
│  │  - View authorized Machine IDs                          ││
│  │  - Add/Remove Machine IDs                               ││
│  │  - Upgrade single-PC to multi-PC                        ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │         Multi-PC License Service                         ││
│  │  - Validates PC limit constraints                        ││
│  │  - Manages authorized Machine ID list                    ││
│  │  - Regenerates .LIC files on changes                     ││
│  │  - Records audit trail                                   ││
│  └──────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────┐│
│  │         .LIC File Generator (v2.0)                       ││
│  │  - Creates multi-Machine ID .LIC files                   ││
│  │  - Encrypts authorized Machine ID array                  ││
│  │  - Includes format version in header                     ││
│  └──────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     Database Layer                           │
├─────────────────────────────────────────────────────────────┤
│  licenses table (extended):                                  │
│    - license_type: 'single-pc' | 'multi-pc'                 │
│    - max_machines: number (1-100)                           │
│    - authorized_machines: JSON array of Machine IDs         │
│    - machine_addition_history: JSON array                   │
│    - machine_removal_history: JSON array                    │
│                                                              │
│  license_reuse_attempts table (extended):                   │
│    - unauthorized_machine_id: string                        │
│    - authorized_machine_ids: JSON array                     │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

#### License Creation Flow
1. Admin selects license type (single-PC or multi-PC) and specifies PC limit
2. Admin provides initial Machine ID(s) collected from customer
3. System validates Machine IDs and PC limit constraints
4. System creates license record in database with authorized_machines array
5. System generates .LIC file v2.0 with encrypted Machine ID array
6. Admin downloads .LIC file and sends to customer

#### License Activation Flow
1. User uploads .LIC file to application
2. System parses .LIC file and extracts format version
3. System decrypts and validates .LIC file integrity
4. System extracts authorized Machine ID array
5. System generates current Machine ID
6. System checks if current Machine ID exists in authorized array
7. If authorized: activation succeeds, license is stored locally
8. If not authorized: activation fails with error code and guidance

#### Machine ID Addition Flow
1. Customer sends new Machine ID to admin
2. Admin navigates to license management UI
3. Admin adds Machine ID to authorized list
4. System validates PC limit not exceeded
5. System validates Machine ID not duplicate
6. System updates database with new Machine ID
7. System records addition in audit trail
8. System regenerates .LIC file with updated array
9. Admin downloads new .LIC file and sends to customer

#### Machine ID Removal Flow
1. Admin selects Machine ID to remove
2. System validates at least one Machine ID will remain (for multi-PC)
3. System removes Machine ID from authorized array
4. System records removal in audit trail
5. System regenerates .LIC file with updated array
6. Admin downloads new .LIC file and sends to customer

## Components and Interfaces

### 1. LIC File Format v2.0

The .LIC file format is extended to support multiple Machine IDs while maintaining backward compatibility.

#### File Structure

```
┌─────────────────────────────────────────────────────────────┐
│ Header (20 bytes)                                            │
│  - version: uint8 (value: 2 for v2.0)                       │
│  - timestamp: uint32                                         │
│  - algorithm: string (11 bytes, null-padded)                │
│  - format_version: string (4 bytes, e.g., "2.0\0")          │
├─────────────────────────────────────────────────────────────┤
│ IV (16 bytes)                                                │
│  - Initialization vector for AES-256-GCM                     │
├─────────────────────────────────────────────────────────────┤
│ Encrypted Payload (variable length)                         │
│  - JSON containing license data + Machine ID array          │
├─────────────────────────────────────────────────────────────┤
│ Auth Tag (16 bytes)                                          │
│  - GCM authentication tag                                    │
├─────────────────────────────────────────────────────────────┤
│ Checksum (32 bytes)                                          │
│  - SHA-256 hash of all above components                     │
└─────────────────────────────────────────────────────────────┘
```

#### Payload Structure (v2.0)

```typescript
interface LicenseDataV2 {
  licenseKey: string;
  customerId: string;
  
  // Multi-PC fields
  licenseType: 'single-pc' | 'multi-pc';
  maxMachines: number;
  authorizedMachines: string[]; // Array of Machine IDs
  
  // Legacy compatibility (deprecated in v2.0, kept for migration)
  machineId?: string;
  machineIdHash?: string;
  
  // Standard fields
  expiresAt: string; // ISO 8601
  modules: string[];
  maxPrescriptions?: number;
  createdAt: string; // ISO 8601
  formatVersion: string; // "2.0"
}
```

#### Backward Compatibility Strategy

The system supports both v1.0 (single Machine ID) and v2.0 (Machine ID array) formats:

1. **Reading v1.0 files**: When `formatVersion` is missing or "1.0", the system:
   - Reads `machineId` field as a single value
   - Internally converts to array: `authorizedMachines = [machineId]`
   - Sets `licenseType = 'single-pc'` and `maxMachines = 1`

2. **Reading v2.0 files**: When `formatVersion` is "2.0", the system:
   - Reads `authorizedMachines` array directly
   - Uses `licenseType` and `maxMachines` fields
   - Ignores legacy `machineId` field if present

3. **Writing files**: All new .LIC files are written in v2.0 format, even for single-PC licenses

### 2. Multi-PC License Validator

Extends the existing `LicenseValidator` to support multi-Machine ID validation.

```typescript
interface MultiPCValidationResult {
  valid: boolean;
  licenseType: 'single-pc' | 'multi-pc';
  isAuthorized: boolean;
  currentMachineId: string;
  authorizedMachines: string[];
  maxMachines: number;
  remainingSlots: number;
  error?: string;
  errorCode?: string;
}

class MultiPCLicenseValidator {
  /**
   * Validate license for current machine
   * Checks if current Machine ID is in authorized list
   */
  validateLicense(
    licFileBuffer: Buffer,
    encryptionKey: Buffer
  ): MultiPCValidationResult;
  
  /**
   * Check if Machine ID is authorized
   */
  isM
achineAuthorized(
    machineId: string,
    authorizedMachines: string[]
  ): boolean;
  
  /**
   * Validate PC limit constraints
   */
  validatePCLimit(
    authorizedMachines: string[],
    maxMachines: number
  ): { valid: boolean; error?: string };
  
  /**
   * Parse .LIC file and extract license data
   * Handles both v1.0 and v2.0 formats
   */
  parseLicFile(
    licFileBuffer: Buffer,
    encryptionKey: Buffer
  ): { data: LicenseDataV2 | null; error?: string };
}
```

### 3. Multi-PC License Service

Server-side service for managing multi-PC licenses.

```typescript
interface MachineAdditionRequest {
  licenseId: string;
  machineId: string;
  adminId: string;
}

interface MachineRemovalRequest {
  licenseId: string;
  machineId: string;
  adminId: string;
}

interface LicenseUpgradeRequest {
  licenseId: string;
  newMaxMachines: number;
  adminId: string;
}

class MultiPCLicenseService {
  /**
   * Add Machine ID to license
   * Validates PC limit and uniqueness
   */
  async addMachineId(
    request: MachineAdditionRequest
  ): Promise<{ success: boolean; licFile?: Buffer; error?: string }>;
  
  /**
   * Remove Machine ID from license
   * Validates at least one remains
   */
  async removeMachineId(
    request: MachineRemovalRequest
  ): Promise<{ success: boolean; licFile?: Buffer; error?: string }>;
  
  /**
   * Upgrade single-PC license to multi-PC
   * Preserves existing Machine ID
   */
  async upgradeLicense(
    request: LicenseUpgradeRequest
  ): Promise<{ success: boolean; licFile?: Buffer; error?: string }>;
  
  /**
   * Regenerate .LIC file with current authorized machines
   */
  async regenerateLicFile(
    licenseId: string
  ): Promise<{ success: boolean; licFile?: Buffer; error?: string }>;
  
  /**
   * Get license details with Machine ID list
   */
  async getLicenseDetails(
    licenseId: string
  ): Promise<MultiPCLicenseDetails | null>;
}

interface MultiPCLicenseDetails {
  licenseId: string;
  licenseKey: string;
  licenseType: 'single-pc' | 'multi-pc';
  maxMachines: number;
  authorizedMachines: AuthorizedMachine[];
  remainingSlots: number;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  expiresAt: Date;
  status: string;
}

interface AuthorizedMachine {
  machineId: string;
  addedAt: Date;
  addedBy: string;
  lastActivation?: Date;
  isActive: boolean;
}
```

### 4. Admin Panel UI Components

#### License Creation Form

```typescript
interface LicenseCreationFormData {
  customerId: string;
  licenseType: 'single-pc' | 'multi-pc';
  maxMachines: number; // 1 for single-PC, 2-100 for multi-PC
  initialMachineIds: string[]; // Collected from customer
  validityDays: number;
  modules: string[];
  maxPrescriptions?: number;
}
```

UI Features:
- Radio buttons for license type selection
- Conditional PC limit input (shown only for multi-PC)
- Multi-line text area for Machine IDs (one per line)
- Validation: PC limit matches number of initial Machine IDs
- Real-time Machine ID format validation

#### Machine ID Management Panel

```typescript
interface MachineManagementPanelProps {
  licenseId: string;
  licenseType: 'single-pc' | 'multi-pc';
  maxMachines: number;
  authorizedMachines: AuthorizedMachine[];
}
```

UI Features:
- Table displaying all authorized Machine IDs
- Columns: Machine ID, Added Date, Added By, Last Activation, Status, Actions
- "Add Machine ID" button (disabled if PC limit reached)
- "Remove" button for each Machine ID (disabled if only one remains)
- "Upgrade to Multi-PC" button (shown only for single-PC licenses)
- Real-time display of remaining slots
- Download .LIC file button

#### Unauthorized Attempt Dashboard

Extended to distinguish between single-PC reuse and multi-PC unauthorized attempts.

```typescript
interface UnauthorizedAttempt {
  id: string;
  licenseKey: string;
  licenseType: 'single-pc' | 'multi-pc';
  attemptedMachineId: string;
  authorizedMachineIds: string[];
  attemptedAt: Date;
  ipAddress?: string;
}
```

UI Features:
- Filter by license type
- Display authorized Machine IDs for context
- "Add to License" quick action (if PC limit allows)
- Highlight repeated unauthorized attempts from same Machine ID

### 5. Client-Side UI Components

#### Machine ID Collection Screen

Displayed when software runs on unlicensed PC.

```typescript
interface MachineIdDisplayProps {
  machineId: string;
  isMultiPCScenario: boolean;
}
```

UI Features:
- Large, readable display of Machine ID
- "Copy to Clipboard" button
- "Export to File" button (saves as machine-id.txt)
- Instructions text explaining multi-PC license process
- QR code containing Machine ID (for easy mobile capture)

#### License Activation Feedback

```typescript
interface ActivationFeedback {
  success: boolean;
  licenseType: 'single-pc' | 'multi-pc';
  authorizedMachineCount?: number;
  expiresAt?: Date;
  error?: {
    code: string;
    message: string;
    currentMachineId: string;
    guidance: string;
  };
}
```

UI Features:
- Success message with license details
- For multi-PC: display "X of Y PCs authorized"
- Error messages with actionable guidance
- Contact information for support

## Data Models

### Database Schema Extensions

#### licenses Table (Extended)

```sql
ALTER TABLE licenses ADD COLUMN license_type TEXT NOT NULL DEFAULT 'single-pc' 
  CHECK (license_type IN ('single-pc', 'multi-pc'));

ALTER TABLE licenses ADD COLUMN max_machines INTEGER NOT NULL DEFAULT 1 
  CHECK (max_machines >= 1 AND max_machines <= 100);

ALTER TABLE licenses ADD COLUMN authorized_machines TEXT NOT NULL DEFAULT '[]';
  -- JSON array of Machine IDs: ["MACHINE-...", "MACHINE-..."]

ALTER TABLE licenses ADD COLUMN machine_addition_history TEXT NOT NULL DEFAULT '[]';
  -- JSON array: [{ machineId, addedAt, addedBy }, ...]

ALTER TABLE licenses ADD COLUMN machine_removal_history TEXT NOT NULL DEFAULT '[]';
  -- JSON array: [{ machineId, removedAt, removedBy }, ...]

-- Indexes for performance
CREATE INDEX idx_licenses_license_type ON licenses(license_type);
CREATE INDEX idx_licenses_authorized_machines ON licenses(authorized_machines);
```

#### license_reuse_attempts Table (Extended)

```sql
ALTER TABLE license_reuse_attempts ADD COLUMN license_type TEXT;

ALTER TABLE license_reuse_attempts ADD COLUMN unauthorized_machine_id TEXT;

ALTER TABLE license_reuse_attempts ADD COLUMN authorized_machine_ids TEXT;
  -- JSON array of authorized Machine IDs for context

-- Index for filtering
CREATE INDEX idx_reuse_attempts_license_type ON license_reuse_attempts(license_type);
```

#### machine_bindings Table (Extended)

```sql
-- Track which Machine IDs are currently active
ALTER TABLE machine_bindings ADD COLUMN is_authorized BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE machine_bindings ADD COLUMN authorization_removed_at TIMESTAMP;

-- Index for active authorized machines
CREATE INDEX idx_machine_bindings_authorized ON machine_bindings(license_id, is_authorized);
```

### TypeScript Interfaces

```typescript
// Extended License interface
interface License {
  id: string;
  customerId: string;
  licenseKey: string;
  
  // Multi-PC fields
  licenseType: 'single-pc' | 'multi-pc';
  maxMachines: number;
  authorizedMachines: string[]; // Parsed from JSON
  machineAdditionHistory: MachineHistoryEntry[];
  machineRemovalHistory: MachineHistoryEntry[];
  
  // Legacy fields (maintained for backward compatibility)
  machineId?: string;
  machineIdHash?: string;
  
  // Standard fields
  validityType: 'time' | 'usage' | 'hybrid';
  validityDays?: number;
  maxPrescriptions?: number;
  modules: string[];
  activatedAt?: Date;
  expiresAt?: Date;
  status: 'active' | 'inactive' | 'expired';
  createdAt: Date;
  updatedAt: Date;
}

interface MachineHistoryEntry {
  machineId: string;
  timestamp: Date;
  performedBy: string; // Admin user ID
  reason?: string;
}

// Extended LicenseReuseAttempt interface
interface LicenseReuseAttempt {
  id: string;
  licenseId: string;
  licenseType: 'single-pc' | 'multi-pc';
  
  // For single-PC: same as existing
  machineId: string;
  machineIdHash: string;
  
  // For multi-PC: additional context
  unauthorizedMachineId: string;
  authorizedMachineIds: string[];
  
  attemptedAt: Date;
  ipAddress?: string;
  userAgent?: string;
  details?: string;
}
```

### Migration Strategy

To migrate existing licenses to the new schema:

```typescript
async function migrateLicensesToMultiPC() {
  // 1. Add new columns with defaults
  // 2. For each existing license:
  //    - Set license_type = 'single-pc'
  //    - Set max_machines = 1
  //    - If machineId exists: authorized_machines = [machineId]
  //    - If machineId is null: authorized_machines = []
  //    - Initialize empty history arrays
  // 3. Update .LIC files to v2.0 format (lazy migration on next download)
}
```

## Error Handling

### Error Codes

```typescript
enum MultiPCLicenseErrorCode {
  // Validation errors
  MACHINE_NOT_AUTHORIZED = 'MACHINE_NOT_AUTHORIZED',
  PC_LIMIT_EXCEEDED = 'PC_LIMIT_EXCEEDED',
  MACHINE_ID_ALREADY_EXISTS = 'MACHINE_ID_ALREADY_EXISTS',
  INVALID_MACHINE_ID_FORMAT = 'INVALID_MACHINE_ID_FORMAT',
  CANNOT_REMOVE_LAST_MACHINE = 'CANNOT_REMOVE_LAST_MACHINE',
  
  // Format errors
  UNSUPPORTED_FORMAT_VERSION = 'UNSUPPORTED_FORMAT_VERSION',
  INVALID_LICENSE_TYPE = 'INVALID_LICENSE_TYPE',
  INVALID_PC_LIMIT = 'INVALID_PC_LIMIT',
  
  // File errors
  LIC_FILE_CORRUPTED = 'LIC_FILE_CORRUPTED',
  LIC_FILE_TAMPERED = 'LIC_FILE_TAMPERED',
  DECRYPTION_FAILED = 'DECRYPTION_FAILED',
  
  // System errors
  DATABASE_ERROR = 'DATABASE_ERROR',
  FILE_GENERATION_FAILED = 'FILE_GENERATION_FAILED',
}
```

### Error Messages and Guidance

```typescript
const ERROR_MESSAGES: Record<MultiPCLicenseErrorCode, ErrorMessageConfig> = {
  MACHINE_NOT_AUTHORIZED: {
    title: 'Machine Not Authorized',
    message: 'This PC is not authorized to use this license.',
    guidance: 'Your Machine ID is: {machineId}\n\nPlease send this Machine ID to your administrator to add it to your license.',
    userAction: 'Contact administrator',
    adminAction: 'Add Machine ID to license',
  },
  PC_LIMIT_EXCEEDED: {
    title: 'PC Limit Reached',
    message: 'This license has reached its maximum number of authorized PCs ({maxMachines}).',
    guidance: 'To add this PC, you need to either:\n1. Remove an existing PC from the license\n2. Upgrade your license to support more PCs',
    userAction: 'Contact administrator for license upgrade',
    adminAction: 'Upgrade license or remove unused Machine IDs',
  },
  MACHINE_ID_ALREADY_EXISTS: {
    title: 'Duplicate Machine ID',
    message: 'This Machine ID is already authorized for this license.',
    guidance: 'The Machine ID you are trying to add already exists in the authorized list.',
    userAction: 'Use existing license file',
    adminAction: 'Verify Machine ID before adding',
  },
  // ... other error messages
};

interface ErrorMessageConfig {
  title: string;
  message: string;
  guidance: string;
  userAction: string;
  adminAction: string;
}
```

### Error Recovery Workflows

#### Scenario 1: User tries to activate on unauthorized PC

```
1. Activation fails with MACHINE_NOT_AUTHORIZED
2. System displays current Machine ID
3. System provides "Copy Machine ID" and "Export to File" buttons
4. System shows contact information for administrator
5. User sends Machine ID to administrator
6. Administrator adds Machine ID via admin panel
7. Administrator sends updated .LIC file to user
8. User uploads new .LIC file
9. Activation succeeds
```

#### Scenario 2: PC limit exceeded

```
1. Administrator attempts to add Machine ID
2. System checks: current count (5) + new (1) > max_machines (5)
3. System returns PC_LIMIT_EXCEEDED error
4. Admin panel displays:
   - Current authorized PCs: 5/5
   - Options: "Remove unused PC" or "Upgrade license"
5. Administrator chooses action:
   Option A: Remove decommissioned PC, then add new one
   Option B: Upgrade license to higher PC limit
```

#### Scenario 3: Corrupted .LIC file

```
1. User uploads .LIC file
2. Checksum verification fails
3. System returns LIC_FILE_CORRUPTED error
4. System displays: "License file is corrupted. Please download a fresh copy."
5. System provides link to contact administrator
6. Administrator regenerates .LIC file from admin panel
7. Administrator sends new file to user
```

### Logging and Monitoring

```typescript
interface LicenseEventLog {
  timestamp: Date;
  eventType: string;
  licenseId: string;
  licenseType: 'single-pc' | 'multi-pc';
  machineId?: string;
  adminId?: string;
  success: boolean;
  errorCode?: string;
  details?: Record<string, any>;
}

// Events to log:
// - LICENSE_CREATED
// - MACHINE_ID_ADDED
// - MACHINE_ID_REMOVED
// - LICENSE_UPGRADED
// - LIC_FILE_REGENERATED
// - ACTIVATION_ATTEMPTED
// - ACTIVATION_SUCCEEDED
// - ACTIVATION_FAILED
// - UNAUTHORIZED_ATTEMPT_DETECTED
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified the following redundancies:
- Properties 1.1, 6.4, and 15.2 all test that LIC files contain the correct Machine IDs - combined into Property 1
- Properties 3.1 and 6.3 both test authorization checking - covered by Property 2
- Properties 4.3 and 5.2 both test LIC file regeneration - combined into Property 3
- Properties 10.5 and 18.3 both test upgrade preserves Machine ID - combined into Property 11
- Properties 14.4 and 18.6 both test upgrade audit logging - combined into Property 16
- Properties 11.6 and 2.5 both test single-PC has max_machines = 1 - combined into Property 18

The following properties provide unique validation value and will be implemented:

### Property 1: LIC File Machine ID Array Round Trip

*For any* license with an authorized Machine ID list, creating a LIC file and parsing it should return the same set of Machine IDs in the same order.

**Validates: Requirements 1.1, 6.4, 15.2**

### Property 2: Authorization Check Correctness

*For any* license and any Machine ID, validation should succeed if and only if the Machine ID exists in the authorized Machine ID list and all other validation checks pass (not expired, valid signature, etc.).

**Validates: Requirements 3.1, 3.2, 6.3**

### Property 3: LIC File Regeneration Preserves Non-Machine Data

*For any* license, when the authorized Machine ID list is modified (addition or removal), the regenerated LIC file should preserve all other license properties (license key, expiry date, modules, max prescriptions, customer ID).

**Validates: Requirements 4.3, 5.2, 15.3**

### Property 4: Multi-PC License Machine ID Count Constraint

*For any* multi-PC license, the number of Machine IDs in the authorized list should be between 1 and the PC limit (inclusive).

**Validates: Requirements 1.2, 3.4**

### Property 5: Single-PC License Has Exactly One Machine ID

*For any* single-PC license, the authorized Machine ID list should contain exactly one Machine ID.

**Validates: Requirements 1.3**

### Property 6: Backward Compatibility with v1.0 Format

*For any* legacy v1.0 LIC file with a single Machine ID, parsing it should produce a valid single-PC license with the Machine ID in an array of length 1.

**Validates: Requirements 1.4, 10.1, 10.2, 10.3**

### Property 7: PC Limit Validation Range

*For any* license creation or modification request, if the license type is multi-PC, the PC limit should be between 2 and 100 (inclusive); if single-PC, the PC limit should be exactly 1.

**Validates: Requirements 2.4, 2.5, 11.6, 11.7**

### Property 8: Machine ID Addition Increases List Size

*For any* license with available slots (current count < PC limit), adding a valid Machine ID should increase the authorized Machine ID list size by exactly 1 and the new Machine ID should be present in the list.

**Validates: Requirements 4.1, 4.4**

### Property 9: PC Limit Exceeded Rejection

*For any* license at its PC limit (current count = PC limit), attempting to add another Machine ID should fail with error code "PC_LIMIT_EXCEEDED".

**Validates: Requirements 4.2**

### Property 10: Machine ID Addition Audit Trail

*For any* successful Machine ID addition, the license's addition history should contain an entry with the Machine ID, timestamp, and administrator identity.

**Validates: Requirements 4.5, 14.2**

### Property 11: Machine ID Removal Decreases List Size

*For any* license with more than one Machine ID, removing a Machine ID should decrease the authorized Machine ID list size by exactly 1 and the removed Machine ID should not be present in the list.

**Validates: Requirements 5.1**

### Property 12: Cannot Remove Last Machine ID from Multi-PC License

*For any* multi-PC license with exactly one Machine ID, attempting to remove that Machine ID should fail with an appropriate error.

**Validates: Requirements 5.3**

### Property 13: Machine ID Removal Audit Trail

*For any* successful Machine ID removal, the license's removal history should contain an entry with the Machine ID, timestamp, and administrator identity.

**Validates: Requirements 5.4, 14.3**

### Property 14: Removed Machine ID Becomes Unauthorized

*For any* license, if a Machine ID is removed from the authorized list, subsequent activation attempts with that Machine ID should fail with error code "MACHINE_NOT_AUTHORIZED".

**Validates: Requirements 5.5**

### Property 15: Remaining Slots Calculation

*For any* license, the remaining available slots should equal the PC limit minus the current count of authorized Machine IDs.

**Validates: Requirements 7.3**

### Property 16: Unauthorized Activation Attempt Logging

*For any* activation attempt with a Machine ID not in the authorized list, the system should log the attempt with the unauthorized Machine ID, timestamp, license key, and the list of authorized Machine IDs.

**Validates: Requirements 9.1, 9.2, 9.3**

### Property 17: License Type Storage Validation

*For any* license stored in the database, the license_type field should be either "single-pc" or "multi-pc", and the max_machines field should be a positive integer.

**Validates: Requirements 11.1, 11.2**

### Property 18: Authorized Machine List JSON Serialization Round Trip

*For any* license, serializing the authorized Machine ID list to JSON and deserializing it should produce the same list.

**Validates: Requirements 11.3**

### Property 19: Audit History Storage

*For any* license, the addition_history and removal_history fields should be valid JSON arrays that can be parsed without errors.

**Validates: Requirements 11.4, 11.5**

### Property 20: Format Version Field Presence

*For any* newly generated LIC file (v2.0), the file should contain a format_version field with value "2.0".

**Validates: Requirements 12.1, 12.2**

### Property 21: Legacy Format Version Default

*For any* LIC file without a format_version field, the system should treat it as version "1.0" and parse it accordingly.

**Validates: Requirements 12.3**

### Property 22: Unsupported Format Version Rejection

*For any* LIC file with a format_version that is not "1.0" or "2.0", validation should fail with error code "UNSUPPORTED_FORMAT_VERSION".

**Validates: Requirements 12.5**

### Property 23: License Creation Audit Log

*For any* newly created multi-PC license, the audit log should contain an entry with the license key, PC limit, and initial Machine IDs.

**Validates: Requirements 14.1**

### Property 24: Heartbeat Timestamp Tracking

*For any* active PC using a license, the system should track and update the last heartbeat timestamp for that Machine ID.

**Validates: Requirements 16.3**

### Property 25: Duplicate Machine ID Rejection

*For any* license, attempting to add a Machine ID that already exists in the authorized list should fail with error code "MACHINE_ID_ALREADY_EXISTS".

**Validates: Requirements 17.1, 17.2**

### Property 26: Case-Sensitive Machine ID Comparison

*For any* two Machine IDs that differ only in case, the system should treat them as different Machine IDs (case-sensitive comparison).

**Validates: Requirements 17.3**

### Property 27: LIC File Machine ID Uniqueness Validation

*For any* LIC file, if the authorized Machine ID list contains duplicate Machine IDs, validation should fail.

**Validates: Requirements 17.4**

### Property 28: License Upgrade Preserves Machine ID

*For any* single-PC license upgraded to multi-PC, the original Machine ID should remain in the authorized Machine ID list after the upgrade.

**Validates: Requirements 10.5, 18.3**

### Property 29: License Upgrade Preserves Core Fields

*For any* license upgraded from single-PC to multi-PC, the license key and expiry date should remain unchanged after the upgrade.

**Validates: Requirements 18.4**

### Property 30: License Upgrade Format Version

*For any* license upgraded from single-PC to multi-PC, the regenerated LIC file should have format_version "2.0".

**Validates: Requirements 18.5**

### Property 31: License Upgrade Audit Log

*For any* license upgraded from single-PC to multi-PC, the audit log should contain an entry with the old license type, new license type, and new PC limit.

**Validates: Requirements 14.4, 18.6**

### Property 32: Activation Failure Logging

*For any* failed activation attempt, the system should log the failure with the error code, Machine ID, and timestamp.

**Validates: Requirements 19.5**

### Property 33: Authorized Machine List Encryption

*For any* LIC file, the authorized Machine ID list should be encrypted using the same AES-256-GCM algorithm as other license data.

**Validates: Requirements 20.1**

### Property 34: Authorized Machine List Signature Coverage

*For any* LIC file, if the authorized Machine ID list is modified without updating the cryptographic signature, validation should fail.

**Validates: Requirements 20.2, 20.3**

## Testing Strategy

### Dual Testing Approach

This feature requires both unit testing and property-based testing to ensure comprehensive coverage:

**Unit Tests** will focus on:
- Specific examples of license creation (single-PC with 1 Machine ID, multi-PC with 3 Machine IDs)
- Edge cases (PC limit boundary conditions, empty Machine ID lists)
- Error conditions (invalid Machine ID formats, corrupted LIC files)
- Integration points (database operations, file I/O, API endpoints)
- UI component rendering and user interactions

**Property-Based Tests** will focus on:
- Universal properties that hold for all inputs (all 34 properties listed above)
- Comprehensive input coverage through randomization
- Round-trip properties (serialization/deserialization, encryption/decryption)
- Invariants (PC limit constraints, Machine ID uniqueness)
- State transitions (adding/removing Machine IDs, upgrading licenses)

### Property-Based Testing Configuration

**Library Selection**: 
- TypeScript/JavaScript: `fast-check` library
- Minimum 100 iterations per property test

**Test Tagging Format**:
Each property test must include a comment tag referencing the design property:
```typescript
// Feature: multi-pc-lan-licensing, Property 1: LIC File Machine ID Array Round Trip
test('LIC file round trip preserves Machine ID array', () => {
  fc.assert(
    fc.property(
      fc.array(machineIdArbitrary(), { minLength: 1, maxLength: 100 }),
      (machineIds) => {
        const licFile = createLicFile({ ...licenseData, authorizedMachines: machineIds });
        const parsed = parseLicFile(licFile);
        expect(parsed.authorizedMachines).toEqual(machineIds);
      }
    ),
    { numRuns: 100 }
  );
});
```

**Generator Strategies**:
- Machine IDs: Generate valid format strings (MACHINE-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX)
- PC limits: Generate integers in range [2, 100] for multi-PC, always 1 for single-PC
- License types: Generate 'single-pc' or 'multi-pc'
- Machine ID arrays: Generate arrays with length constraints based on PC limit
- Dates: Generate future dates for expiry, past dates for creation
- Edge cases: Include empty arrays, single-element arrays, max-length arrays

**Property Test Organization**:
- Group tests by component (LIC file, validator, service, database)
- Each property maps to exactly one property-based test
- Use descriptive test names that reference the property number
- Include property text in test comments for traceability

### Unit Test Coverage

**LIC File Format (src/lib/machine-binding/lic-file-v2.ts)**:
- Create v2.0 LIC file with multiple Machine IDs
- Parse v2.0 LIC file successfully
- Parse v1.0 LIC file and migrate to internal v2.0 format
- Reject LIC file with invalid format version
- Reject LIC file with corrupted checksum
- Reject LIC file with tampered Machine ID list

**Multi-PC License Validator (src/lib/machine-binding/multi-pc-validator.ts)**:
- Validate authorized Machine ID successfully
- Reject unauthorized Machine ID with correct error code
- Validate PC limit not exceeded
- Reject when PC limit exceeded
- Validate Machine ID uniqueness in list

**Multi-PC License Service (src/lib/machine-binding/multi-pc-service.ts)**:
- Add Machine ID to license successfully
- Reject adding Machine ID when PC limit reached
- Reject adding duplicate Machine ID
- Remove Machine ID from license successfully
- Reject removing last Machine ID from multi-PC license
- Upgrade single-PC to multi-PC license
- Regenerate LIC file after Machine ID changes

**Database Operations (src/lib/db/multi-pc-license-db.ts)**:
- Store license with authorized Machine ID array
- Retrieve license and parse Machine ID array
- Update authorized Machine ID list
- Store and retrieve addition/removal history
- Query licenses by license type

**API Endpoints**:
- POST /api/admin/licenses/multi-pc - Create multi-PC license
- POST /api/admin/licenses/:id/machines - Add Machine ID
- DELETE /api/admin/licenses/:id/machines/:machineId - Remove Machine ID
- POST /api/admin/licenses/:id/upgrade - Upgrade to multi-PC
- GET /api/admin/licenses/:id/machines - List authorized machines
- POST /api/license/activate-multi-pc - Activate with multi-PC license

**UI Components**:
- LicenseCreationForm: Renders license type selection
- MachineManagementPanel: Displays authorized Machine IDs
- MachineIdDisplay: Shows current Machine ID with copy/export
- ActivationFeedback: Displays success/error messages
- UnauthorizedAttemptDashboard: Lists unauthorized attempts

### Integration Testing

**End-to-End Workflows**:
1. Create multi-PC license → Generate LIC file → Activate on authorized PC → Verify success
2. Create multi-PC license → Activate on unauthorized PC → Verify rejection → Add Machine ID → Activate → Verify success
3. Create single-PC license → Upgrade to multi-PC → Add second Machine ID → Activate on both PCs → Verify both succeed
4. Create multi-PC license at limit → Attempt to add Machine ID → Verify rejection → Remove old Machine ID → Add new Machine ID → Verify success
5. Create multi-PC license → Remove Machine ID → Attempt activation with removed ID → Verify rejection

**Backward Compatibility Testing**:
1. Load existing v1.0 LIC file → Verify parsed as single-PC license
2. Upgrade v1.0 license to multi-PC → Verify Machine ID preserved
3. Mix v1.0 and v2.0 licenses in database → Verify both work correctly

### Performance Testing

**Scalability Targets**:
- LIC file generation: < 100ms for any number of Machine IDs (1-100)
- LIC file parsing: < 50ms for any number of Machine IDs
- Machine ID addition: < 200ms including database update and file regeneration
- Machine ID removal: < 200ms including database update and file regeneration
- Authorization check: < 10ms for any authorized Machine ID list size

**Load Testing**:
- 1000 concurrent activation requests with different Machine IDs
- 100 concurrent Machine ID additions to different licenses
- Database queries with 10,000+ licenses in the system

### Security Testing

**Tamper Detection**:
- Modify Machine ID list in LIC file → Verify signature validation fails
- Modify PC limit in LIC file → Verify signature validation fails
- Replace entire authorized Machine ID array → Verify signature validation fails
- Modify format version → Verify validation fails

**Encryption Validation**:
- Verify Machine ID list is encrypted in LIC file (not readable in hex dump)
- Verify same encryption algorithm as v1.0 (AES-256-GCM)
- Verify IV is unique for each LIC file generation
- Verify auth tag validates encrypted content

**Access Control**:
- Non-admin users cannot add/remove Machine IDs
- Non-admin users cannot upgrade licenses
- Non-admin users cannot view unauthorized attempt logs
- Customers can only download their own LIC files

