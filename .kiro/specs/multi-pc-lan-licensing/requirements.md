# Requirements Document

## Introduction

This document specifies requirements for extending the existing machine-binding licensing system to support multi-PC licenses for LAN network deployments. The current system binds licenses to a single Machine ID (CPU + Disk + OS hash), which creates operational issues in clinic environments where multiple PCs run the same software and any PC can become the main server. This feature enables a single license to activate on multiple authorized PCs (up to a configurable limit), allowing seamless server transitions without license conflicts.

## Glossary

- **Machine_ID**: A unique identifier generated from CPU, Disk, and OS characteristics of a physical computer
- **LIC_File**: An encrypted license file containing license data, expiry date, and authorized Machine IDs
- **Multi_PC_License**: A license type that authorizes activation on multiple Machine IDs (up to a configured limit)
- **Single_PC_License**: A license type that authorizes activation on exactly one Machine ID
- **License_System**: The machine-binding licensing system that validates and manages licenses
- **Admin_Panel**: The administrative interface for managing licenses and customers
- **Authorized_Machine_List**: The array of Machine IDs permitted to use a specific license
- **PC_Limit**: The maximum number of Machine IDs allowed in a Multi_PC_License
- **Reuse_Detector**: The component that identifies unauthorized license usage attempts
- **License_Validator**: The component that verifies license authenticity and authorization

## Requirements

### Requirement 1: Multi-Machine ID Storage

**User Story:** As a clinic owner, I want one license file to work on all my PCs, so that any PC can become the main server without license issues.

#### Acceptance Criteria

1. THE LIC_File SHALL store an array of Machine IDs instead of a single Machine ID value
2. WHEN a Multi_PC_License is created, THE LIC_File SHALL contain between 1 and PC_Limit Machine IDs
3. WHEN a Single_PC_License is created, THE LIC_File SHALL contain exactly 1 Machine ID
4. THE LIC_File SHALL maintain backward compatibility with existing single Machine ID format

### Requirement 2: License Type Management

**User Story:** As an administrator, I want to create both single-PC and multi-PC licenses, so that I can offer different license tiers to customers.

#### Acceptance Criteria

1. THE License_System SHALL support two license types: Single_PC_License and Multi_PC_License
2. WHEN creating a license, THE Admin_Panel SHALL allow selection of license type
3. WHERE a Multi_PC_License is selected, THE Admin_Panel SHALL require specification of PC_Limit
4. THE PC_Limit SHALL be between 2 and 100 machines
5. WHERE a Single_PC_License is selected, THE PC_Limit SHALL be set to 1

### Requirement 3: Machine ID Validation

**User Story:** As a user, I want my PC to activate only if it's authorized, so that the license system prevents unauthorized usage.

#### Acceptance Criteria

1. WHEN a PC attempts activation, THE License_Validator SHALL verify the PC's Machine ID exists in the Authorized_Machine_List
2. IF the Machine ID is not in the Authorized_Machine_List, THEN THE License_Validator SHALL reject activation with error code "MACHINE_NOT_AUTHORIZED"
3. WHEN the Machine ID is in the Authorized_Machine_List, THE License_Validator SHALL proceed with standard validation checks
4. THE License_Validator SHALL verify the Authorized_Machine_List contains no more than PC_Limit entries

### Requirement 4: Incremental Machine Addition

**User Story:** As a clinic owner, I want to add new PCs to my existing license, so that I don't need to reconfigure all PCs when expanding.

#### Acceptance Criteria

1. WHEN an administrator adds a Machine ID to an existing license, THE License_System SHALL append the Machine ID to the Authorized_Machine_List
2. IF adding a Machine ID would exceed PC_Limit, THEN THE License_System SHALL reject the addition with error code "PC_LIMIT_EXCEEDED"
3. WHEN a Machine ID is added, THE License_System SHALL regenerate the LIC_File with the updated Authorized_Machine_List
4. THE License_System SHALL preserve all existing Machine IDs when adding new ones
5. WHEN a Machine ID is added, THE License_System SHALL record the addition timestamp and administrator identity

### Requirement 5: Machine ID Removal

**User Story:** As an administrator, I want to remove decommissioned PCs from licenses, so that customers can replace old hardware without exceeding their PC limit.

#### Acceptance Criteria

1. WHEN an administrator removes a Machine ID from a license, THE License_System SHALL delete the Machine ID from the Authorized_Machine_List
2. WHEN a Machine ID is removed, THE License_System SHALL regenerate the LIC_File with the updated Authorized_Machine_List
3. THE License_System SHALL allow removal of any Machine ID except when only one remains in a Multi_PC_License
4. WHEN a Machine ID is removed, THE License_System SHALL record the removal timestamp and administrator identity
5. IF the removed Machine ID attempts activation, THEN THE License_Validator SHALL reject with error code "MACHINE_NOT_AUTHORIZED"

### Requirement 6: Unified LIC File Distribution

**User Story:** As a clinic owner, I want to use the same license file on all my PCs, so that license management is simple and consistent.

#### Acceptance Criteria

1. THE License_System SHALL generate one LIC_File per license regardless of the number of authorized machines
2. WHEN a customer receives a LIC_File, THE customer SHALL upload the identical file to all authorized PCs
3. WHEN a LIC_File is uploaded to any authorized PC, THE License_Validator SHALL accept it if the PC's Machine ID is in the Authorized_Machine_List
4. THE LIC_File SHALL contain all Machine IDs in the Authorized_Machine_List

### Requirement 7: Admin Panel Machine ID Management

**User Story:** As an administrator, I want to view and manage all Machine IDs for a license, so that I can support customers effectively.

#### Acceptance Criteria

1. WHEN viewing a license in the Admin_Panel, THE Admin_Panel SHALL display all Machine IDs in the Authorized_Machine_List
2. THE Admin_Panel SHALL display the PC_Limit and current count of Machine IDs
3. THE Admin_Panel SHALL display the remaining available slots (PC_Limit minus current count)
4. THE Admin_Panel SHALL provide an interface to add Machine IDs to the Authorized_Machine_List
5. THE Admin_Panel SHALL provide an interface to remove Machine IDs from the Authorized_Machine_List
6. WHEN displaying Machine IDs, THE Admin_Panel SHALL show the date each Machine ID was added
7. WHERE available, THE Admin_Panel SHALL display the last activation timestamp for each Machine ID

### Requirement 8: Customer Machine ID Collection Workflow

**User Story:** As a customer, I want clear instructions for collecting Machine IDs from all my PCs, so that I can provide the correct information to get my license.

#### Acceptance Criteria

1. WHEN the software first runs on an unlicensed PC, THE License_System SHALL display the PC's Machine ID
2. THE License_System SHALL provide a copy-to-clipboard function for the Machine ID
3. THE License_System SHALL provide an export-to-file function that saves the Machine ID to a text file
4. THE License_System SHALL display instructions explaining that all PC Machine IDs must be collected and sent to the administrator
5. WHEN multiple PCs are involved, THE License_System SHALL indicate this is a multi-PC license scenario

### Requirement 9: Unauthorized Machine Detection

**User Story:** As an administrator, I want to detect when a license file is used on unauthorized PCs, so that I can identify license misuse.

#### Acceptance Criteria

1. WHEN a PC attempts activation with a Machine ID not in the Authorized_Machine_List, THE Reuse_Detector SHALL log the attempt with the unauthorized Machine ID
2. THE Reuse_Detector SHALL record the timestamp, license key, unauthorized Machine ID, and authorized Machine IDs list
3. THE Reuse_Detector SHALL distinguish between single-PC reuse attempts and multi-PC unauthorized attempts
4. WHEN an unauthorized attempt occurs, THE License_System SHALL display an error message indicating the Machine ID is not authorized
5. THE Admin_Panel SHALL display unauthorized activation attempts separately from authorized machine usage

### Requirement 10: Backward Compatibility

**User Story:** As an administrator, I want existing single-PC licenses to continue working, so that current customers are not disrupted.

#### Acceptance Criteria

1. WHEN a legacy LIC_File with single Machine ID format is uploaded, THE License_Validator SHALL treat it as a Single_PC_License
2. THE License_System SHALL automatically migrate legacy single Machine ID format to array format internally
3. WHEN validating a legacy license, THE License_Validator SHALL apply the same validation logic as Single_PC_License
4. THE License_System SHALL allow administrators to upgrade a Single_PC_License to a Multi_PC_License
5. WHEN upgrading from Single_PC_License to Multi_PC_License, THE License_System SHALL preserve the existing Machine ID

### Requirement 11: Database Schema Extensions

**User Story:** As a system, I need to store multi-PC license data persistently, so that license state is maintained across restarts.

#### Acceptance Criteria

1. THE License_System SHALL store a license_type field with values "single-pc" or "multi-pc"
2. THE License_System SHALL store a max_machines field indicating the PC_Limit
3. THE License_System SHALL store the Authorized_Machine_List as a JSON array
4. THE License_System SHALL store an addition_history array recording when each Machine ID was added and by whom
5. THE License_System SHALL store a removal_history array recording when Machine IDs were removed and by whom
6. WHEN license_type is "single-pc", THE max_machines field SHALL equal 1
7. WHEN license_type is "multi-pc", THE max_machines field SHALL be between 2 and 100

### Requirement 12: LIC File Format Version

**User Story:** As a system, I need to identify which LIC file format version is in use, so that I can parse it correctly.

#### Acceptance Criteria

1. THE LIC_File SHALL include a format_version field
2. WHEN a Multi_PC_License is created, THE format_version SHALL be set to "2.0"
3. WHEN a legacy Single_PC_License is encountered without format_version, THE License_System SHALL assume format_version "1.0"
4. THE License_Validator SHALL parse LIC_File content according to the format_version
5. IF an unsupported format_version is encountered, THEN THE License_Validator SHALL reject with error code "UNSUPPORTED_FORMAT_VERSION"

### Requirement 13: Activation Feedback

**User Story:** As a user, I want clear feedback about my license status, so that I understand whether my PC is properly activated.

#### Acceptance Criteria

1. WHEN activation succeeds, THE License_System SHALL display a success message indicating the PC is authorized
2. WHEN activation succeeds on a Multi_PC_License, THE License_System SHALL display the number of authorized PCs
3. IF activation fails due to unauthorized Machine ID, THEN THE License_System SHALL display the PC's Machine ID and instructions to contact the administrator
4. IF activation fails due to PC_Limit exceeded, THEN THE License_System SHALL display the current PC_Limit and suggest contacting the administrator for an upgrade
5. THE License_System SHALL display the license expiry date after successful activation

### Requirement 14: Audit Trail

**User Story:** As an administrator, I want a complete history of license modifications, so that I can track changes and troubleshoot issues.

#### Acceptance Criteria

1. WHEN a Multi_PC_License is created, THE License_System SHALL log the creation with license key, PC_Limit, and initial Machine IDs
2. WHEN a Machine ID is added, THE License_System SHALL log the addition with timestamp, administrator identity, and Machine ID
3. WHEN a Machine ID is removed, THE License_System SHALL log the removal with timestamp, administrator identity, and Machine ID
4. WHEN a license is upgraded from Single_PC_License to Multi_PC_License, THE License_System SHALL log the upgrade with old and new PC_Limit values
5. THE Admin_Panel SHALL provide an audit log view showing all modifications to a license

### Requirement 15: LIC File Regeneration

**User Story:** As an administrator, I want the system to automatically regenerate license files when I modify the authorized machines, so that customers receive updated files immediately.

#### Acceptance Criteria

1. WHEN the Authorized_Machine_List is modified, THE License_System SHALL regenerate the LIC_File within 1 second
2. THE regenerated LIC_File SHALL contain all current Machine IDs in the Authorized_Machine_List
3. THE regenerated LIC_File SHALL maintain the same license key, expiry date, and other license properties
4. THE Admin_Panel SHALL provide a download link for the regenerated LIC_File
5. WHEN regeneration completes, THE License_System SHALL log the regeneration event with timestamp

### Requirement 16: Concurrent Activation Support

**User Story:** As a clinic owner, I want all my authorized PCs to run simultaneously, so that my staff can work on any available computer.

#### Acceptance Criteria

1. THE License_System SHALL allow simultaneous activation on all Machine IDs in the Authorized_Machine_List
2. THE License_System SHALL NOT enforce a concurrent usage limit based on PC_Limit
3. WHEN multiple PCs are active simultaneously, THE License_System SHALL track each PC's last heartbeat timestamp
4. THE Admin_Panel SHALL display which authorized PCs are currently active
5. THE License_System SHALL allow any authorized PC to become the main server regardless of other active PCs

### Requirement 17: Machine ID Uniqueness Validation

**User Story:** As an administrator, I want to prevent duplicate Machine IDs in a license, so that the authorized machine list remains clean and accurate.

#### Acceptance Criteria

1. WHEN adding a Machine ID to the Authorized_Machine_List, THE License_System SHALL verify the Machine ID is not already present
2. IF the Machine ID already exists in the Authorized_Machine_List, THEN THE License_System SHALL reject the addition with error code "MACHINE_ID_ALREADY_EXISTS"
3. THE License_System SHALL perform case-sensitive comparison when checking for duplicate Machine IDs
4. WHEN validating a LIC_File, THE License_Validator SHALL verify all Machine IDs in the Authorized_Machine_List are unique

### Requirement 18: License Upgrade Path

**User Story:** As a customer, I want to upgrade my single-PC license to a multi-PC license, so that I can expand my deployment without losing my existing activation.

#### Acceptance Criteria

1. THE Admin_Panel SHALL provide an upgrade function to convert Single_PC_License to Multi_PC_License
2. WHEN upgrading, THE administrator SHALL specify the new PC_Limit (minimum 2)
3. WHEN upgrading, THE License_System SHALL preserve the existing Machine ID in the Authorized_Machine_List
4. WHEN upgrading, THE License_System SHALL preserve the license key and expiry date
5. WHEN upgrading, THE License_System SHALL regenerate the LIC_File with format_version "2.0"
6. THE License_System SHALL log the upgrade event with old license type, new license type, and new PC_Limit

### Requirement 19: Error Recovery Guidance

**User Story:** As a user, I want helpful error messages when activation fails, so that I can resolve issues quickly.

#### Acceptance Criteria

1. IF activation fails with "MACHINE_NOT_AUTHORIZED", THEN THE License_System SHALL display the user's Machine ID and instructions to send it to the administrator
2. IF activation fails with "PC_LIMIT_EXCEEDED", THEN THE License_System SHALL display the current PC_Limit and suggest requesting a license upgrade
3. IF activation fails with "UNSUPPORTED_FORMAT_VERSION", THEN THE License_System SHALL suggest downloading an updated license file
4. WHEN displaying error messages, THE License_System SHALL provide contact information for support
5. THE License_System SHALL log all activation failures with error codes for administrator review

### Requirement 20: LIC File Encryption Compatibility

**User Story:** As a system, I need to encrypt multi-PC license data securely, so that license information cannot be tampered with.

#### Acceptance Criteria

1. THE License_System SHALL encrypt the Authorized_Machine_List using the same encryption algorithm as existing license data
2. THE License_System SHALL include the Authorized_Machine_List in the cryptographic signature
3. IF the Authorized_Machine_List is modified outside the License_System, THEN THE License_Validator SHALL detect the tampering and reject the LIC_File
4. THE encryption key derivation SHALL remain consistent with the existing machine-binding licensing system
5. THE License_Validator SHALL verify the cryptographic signature before parsing the Authorized_Machine_List
