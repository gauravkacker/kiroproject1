# Machine-Binding Licensing System - Requirements

## Overview

The machine-binding licensing system adds anti-piracy protection to the clinic management software by binding licenses to specific machines. This prevents license sharing across multiple computers and ensures compliance with licensing agreements.

## Business Requirements

### BR1: Two-Part Validation System
- **Requirement**: License activation requires both a human-readable license key AND a machine-bound .LIC file
- **Rationale**: Prevents casual license sharing and ensures only authorized machines can use the software
- **Acceptance Criteria**:
  - License key alone cannot activate the software
  - .LIC file alone cannot activate the software
  - Both must be present and valid for activation to succeed
  - System clearly communicates which component is missing

### BR2: Machine Identification
- **Requirement**: System must generate a unique, stable Machine ID for each computer
- **Rationale**: Enables binding licenses to specific machines and detecting license reuse
- **Machine ID Components**:
  - CPU signature (processor model, cores, frequency)
  - Disk serial number (primary storage device)
  - OS hash (Windows version, build number, installation date)
- **Acceptance Criteria**:
  - Machine ID remains consistent across OS restarts
  - Machine ID changes when hardware is replaced
  - Machine ID changes when OS is reinstalled
  - Machine ID is generated on first launch

### BR3: .LIC File Format
- **Requirement**: .LIC file is an encrypted, machine-bound license file
- **Rationale**: Prevents manual editing and ensures license is tied to specific machine
- **File Characteristics**:
  - Binary encrypted format (not human-readable)
  - Contains encrypted license data
  - Contains machine ID hash
  - Contains expiration timestamp
  - Contains module list
  - Size: ~2-5 KB
- **Acceptance Criteria**:
  - .LIC file cannot be manually edited
  - .LIC file cannot be copied to another machine
  - .LIC file is validated on every startup
  - Corrupted .LIC file is detected and reported

### BR4: License Activation Flow
- **Requirement**: First-time activation follows a specific workflow
- **Rationale**: Ensures proper license binding and prevents unauthorized activation
- **Activation Steps**:
  1. User launches software for first time
  2. Software generates Machine ID
  3. Software displays Machine ID to user
  4. User sends Machine ID to clinic admin
  5. Admin generates .LIC file in admin panel
  6. User uploads/pastes .LIC file into software
  7. Software validates .LIC file against Machine ID
  8. Software activates and becomes fully functional
- **Acceptance Criteria**:
  - Each step is clearly communicated to user
  - Machine ID is easily copyable (copy button, QR code)
  - .LIC file upload is simple (file picker, paste text)
  - Activation confirmation is clear
  - Error messages guide user to next step

### BR5: Offline Support
- **Requirement**: License validation works offline after initial activation
- **Rationale**: Clinic software must work without internet connection
- **Offline Behavior**:
  - After activation, software works offline indefinitely
  - License validation uses local .LIC file
  - No server communication required for normal operation
  - Usage tracking happens locally
  - Sync to server happens when internet is available
- **Acceptance Criteria**:
  - Software starts without internet connection
  - All features work offline (except cloud sync)
  - License expiration is checked locally
  - Usage is tracked locally
  - Sync happens automatically when online

### BR6: Reinstall / PC Change Scenarios

#### Scenario 1: Same PC, Reinstall OS
- **Requirement**: License should be recoverable without admin intervention
- **Behavior**:
  - User backs up .LIC file before OS reinstall
  - After OS reinstall, user restores .LIC file
  - Software detects Machine ID has changed (OS hash different)
  - Software validates .LIC file against new Machine ID
  - If validation passes, software activates automatically
  - No admin intervention needed
- **Acceptance Criteria**:
  - Backup/restore process is documented
  - Software detects OS reinstall
  - License auto-validates after restore
  - User is guided through backup/restore process

#### Scenario 2: New PC
- **Requirement**: License must be transferable to new machine with admin approval
- **Behavior**:
  - User generates new Machine ID on new PC
  - User sends new Machine ID to admin
  - Admin generates new .LIC file for new Machine ID
  - Old license is invalidated
  - User uploads new .LIC file
  - Software activates on new PC
  - Remaining license days are preserved
- **Acceptance Criteria**:
  - Admin can generate new .LIC file for different Machine ID
  - Old .LIC file becomes invalid
  - Remaining days are carried forward
  - Process is documented
  - User is guided through process

### BR7: License Renewal Logic
- **Requirement**: License renewal extends existing license without data loss
- **Rationale**: Ensures continuity of service and data preservation
- **Renewal Behavior**:
  - Admin generates renewal .LIC file
  - New .LIC file has extended expiration date
  - Remaining days from old license are added to new license
  - All data is preserved
  - Old .LIC file is invalidated
  - No downtime required
- **Acceptance Criteria**:
  - Renewal extends license duration
  - Remaining days are calculated correctly
  - Data is not affected by renewal
  - Old license is invalidated
  - Smooth transition to new license

### BR8: License Expiry Behavior
- **Requirement**: Software enters read-only mode on license expiry
- **Rationale**: Prevents data loss and allows graceful degradation
- **Expiry Behavior**:
  - Software detects license expiration
  - Software enters read-only mode
  - Users can view all existing data
  - Users cannot create new entries
  - Users cannot edit existing entries
  - Users can export/backup data
  - Users can print reports
  - Renewal option is prominently displayed
- **Acceptance Criteria**:
  - Read-only mode is enforced at API level
  - UI clearly indicates read-only status
  - All read operations work
  - All write operations are blocked
  - Export/backup still works
  - Renewal option is easy to find

### BR9: License Reuse Detection
- **Requirement**: System detects and prevents license reuse on multiple machines
- **Rationale**: Ensures compliance with licensing agreement
- **Detection Mechanism**:
  - Each .LIC file is bound to specific Machine ID
  - If .LIC file is used on different Machine ID, activation fails
  - Admin is notified of reuse attempt
  - Reuse attempts are logged
- **Acceptance Criteria**:
  - .LIC file cannot be used on different machine
  - Clear error message when reuse is detected
  - Admin receives notification
  - Reuse attempts are logged with timestamp and Machine ID

### BR10: Backup & Restore
- **Requirement**: Users can backup and restore .LIC file for disaster recovery
- **Rationale**: Protects against accidental loss of license file
- **Backup/Restore Process**:
  - User can export .LIC file to external storage
  - User can restore .LIC file from backup
  - Backup file is encrypted
  - Restore validates .LIC file integrity
  - User is guided through process
- **Acceptance Criteria**:
  - Export button is available in settings
  - Restore button is available in settings
  - Backup file is encrypted
  - Restore validates file integrity
  - Clear instructions are provided

## User Stories

### US1: First-Time Activation
**As a** clinic doctor
**I want to** activate the software with a license key and .LIC file
**So that** I can start using the clinic management system

**Acceptance Criteria**:
- Software displays Machine ID on first launch
- I can copy Machine ID easily
- I can upload .LIC file via file picker or paste
- Software validates and activates
- Confirmation message is displayed

### US2: OS Reinstall Recovery
**As a** clinic doctor
**I want to** recover my license after reinstalling Windows
**So that** I don't lose access to the software

**Acceptance Criteria**:
- I can backup .LIC file before reinstall
- I can restore .LIC file after reinstall
- Software auto-validates and activates
- No admin intervention needed
- Process is documented

### US3: PC Upgrade
**As a** clinic doctor
**I want to** move my license to a new computer
**So that** I can upgrade my hardware

**Acceptance Criteria**:
- I can generate new Machine ID on new PC
- Admin can generate new .LIC file
- Old license is invalidated
- Remaining days are preserved
- Process is documented

### US4: License Renewal
**As a** clinic admin
**I want to** renew a customer's license
**So that** they can continue using the software

**Acceptance Criteria**:
- I can generate renewal .LIC file
- Remaining days are calculated correctly
- Old license is invalidated
- Customer receives new .LIC file
- Data is preserved

### US5: Expired License Handling
**As a** clinic doctor
**I want to** know when my license expires
**So that** I can renew it before losing access

**Acceptance Criteria**:
- Software shows expiration date
- Warning appears 30 days before expiry
- Software enters read-only mode on expiry
- I can still view and export data
- Renewal option is prominent

### US6: License Reuse Prevention
**As a** clinic admin
**I want to** prevent license sharing across multiple computers
**So that** licensing agreements are enforced

**Acceptance Criteria**:
- .LIC file cannot be used on different machine
- Reuse attempts are detected
- Admin is notified
- Reuse attempts are logged

## Non-Functional Requirements

### NFR1: Performance
- Machine ID generation: < 1 second
- .LIC file validation: < 500ms
- License check on startup: < 2 seconds
- No noticeable impact on application startup time

### NFR2: Security
- Machine ID cannot be spoofed
- .LIC file is encrypted with AES-256
- Private key is stored securely
- License data is tamper-proof
- No hardcoded secrets in code

### NFR3: Reliability
- License validation works offline
- .LIC file is validated on every startup
- Corrupted .LIC file is detected
- Graceful degradation on expiry
- No data loss on license expiry

### NFR4: Usability
- Machine ID is easily copyable
- .LIC file upload is simple
- Error messages are clear
- Process is documented
- UI is intuitive

### NFR5: Compatibility
- Works on Windows 7+
- Works on macOS 10.12+
- Works on Linux (Ubuntu 18.04+)
- Works offline
- Works with existing database

## Constraints

### C1: Backward Compatibility
- Must work with existing license keys
- Must not break existing installations
- Must support migration from old system

### C2: Data Preservation
- No data loss on license expiry
- No data loss on license renewal
- No data loss on PC change
- All existing patient data is preserved

### C3: Offline Operation
- Must work without internet
- Must not require server communication for normal operation
- Must sync when online

## Success Criteria

1. License cannot be shared across multiple machines
2. License reuse is detected and prevented
3. Users can recover license after OS reinstall
4. Users can move license to new PC with admin approval
5. License renewal preserves all data
6. Expired license enters read-only mode
7. All existing data is accessible in read-only mode
8. System works offline
9. Machine ID is stable and unique
10. .LIC file is encrypted and tamper-proof

## Out of Scope

- Cloud-based license management (future phase)
- License sharing/concurrent usage (intentionally prevented)
- Automatic license renewal (manual process)
- Hardware upgrade detection (manual process)
- License transfer without admin approval

