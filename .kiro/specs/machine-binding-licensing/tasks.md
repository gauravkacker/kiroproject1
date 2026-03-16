# Implementation Plan: Machine-Binding Licensing System

## Overview

This implementation plan breaks down the machine-binding licensing system into nine phases, progressing from core infrastructure through admin integration and testing. The system adds anti-piracy protection by binding licenses to specific machines through a two-part validation system (license key + encrypted .LIC file).

## Phase 1: Core Infrastructure - Machine ID & Encryption

- [x] 1.1 Create Machine ID generation library
  - Implement CPU signature extraction (processor model, cores, frequency)
  - Implement disk serial number extraction (primary storage device)
  - Implement OS hash generation (Windows version, build number, installation date)
  - Combine components into stable, unique Machine ID
  - _Requirements: BR2_

- [x]* 1.2 Write property tests for Machine ID generation
  - **Property 1: Machine ID Stability** - Machine ID remains consistent across multiple generations on same hardware
  - **Validates: Requirements BR2**

- [x] 1.3 Create encryption/decryption utilities
  - Implement AES-256 encryption for .LIC file content
  - Implement secure key management (private key storage)
  - Implement encryption/decryption functions
  - Ensure no hardcoded secrets in code
  - _Requirements: NFR2_

- [x]* 1.4 Write unit tests for encryption utilities
  - Test encryption/decryption round-trip
  - Test with various payload sizes
  - Test error handling for corrupted data
  - _Requirements: NFR2_

- [x] 1.5 Implement .LIC file format specification
  - Define binary format structure (header, encrypted payload, checksum)
  - Implement .LIC file serialization (write to binary format)
  - Implement .LIC file deserialization (read from binary format)
  - Include: license data, machine ID hash, expiration timestamp, module list
  - _Requirements: BR3_

- [-]* 1.6 Write property tests for .LIC file format
  - **Property 2: .LIC File Round-Trip Consistency** - .LIC file can be written and read back with identical data
  - **Validates: Requirements BR3**

- [x] 1.7 Update database schema for machine binding
  - Add `machine_id` column to licenses table
  - Add `lic_file_hash` column to licenses table (for validation)
  - Add `machine_id_hash` column to licenses table (for reuse detection)
  - Add `backup_lic_file` column to licenses table (for backup/restore)
  - Add migration script
  - _Requirements: BR2, BR3, BR10_

## Phase 2: License Binding & Validation

- [x] 2.1 Implement license binding logic
  - Create function to bind license to Machine ID
  - Validate license key format
  - Generate machine ID hash for binding
  - Store binding information in database
  - _Requirements: BR1, BR2_

- [ ]* 2.2 Write property tests for license binding
  - **Property 3: License Binding Immutability** - Once bound to a Machine ID, license cannot be rebound to different Machine ID
  - **Validates: Requirements BR1, BR9_

- [x] 2.3 Implement .LIC file creation
  - Create function to generate .LIC file from license data
  - Encrypt license data with AES-256
  - Include machine ID hash in encrypted payload
  - Include expiration timestamp
  - Include module list
  - Generate file checksum
  - _Requirements: BR3, BR1_

- [ ]* 2.4 Write unit tests for .LIC file creation
  - Test .LIC file generation with valid license data
  - Test .LIC file size is 2-5 KB
  - Test .LIC file is binary (not human-readable)
  - Test error handling for invalid input
  - _Requirements: BR3_

- [x] 2.5 Implement .LIC file validation
  - Create function to validate .LIC file integrity (checksum)
  - Decrypt .LIC file content
  - Verify machine ID hash matches current Machine ID
  - Verify expiration timestamp
  - Verify module list
  - Return validation result with detailed error messages
  - _Requirements: BR3, BR1_

- [ ]* 2.6 Write property tests for .LIC file validation
  - **Property 4: .LIC File Tamper Detection** - Any modification to .LIC file causes validation to fail
  - **Validates: Requirements BR3, NFR2_

- [x] 2.7 Implement offline validation support
  - Create function to validate .LIC file without server communication
  - Use local .LIC file for validation
  - Check expiration timestamp locally
  - Cache validation result
  - _Requirements: BR5_

- [ ]* 2.8 Write unit tests for offline validation
  - Test validation works without internet connection
  - Test validation uses local .LIC file
  - Test expiration check works offline
  - Test validation caching
  - _Requirements: BR5_

## Phase 3: Activation Flow

- [x] 3.1 Create first-time activation UI component
  - Display Machine ID prominently
  - Add copy-to-clipboard button for Machine ID
  - Add QR code generation for Machine ID
  - Add .LIC file upload component (file picker)
  - Add .LIC file paste component (text area)
  - Add activation button
  - Display clear error messages
  - _Requirements: BR4, US1_

- [ ]* 3.2 Write unit tests for activation UI
  - Test Machine ID display
  - Test copy button functionality
  - Test QR code generation
  - Test file upload handling
  - Test paste functionality
  - _Requirements: BR4, US1_

- [x] 3.3 Implement Machine ID display component
  - Create reusable component to display Machine ID
  - Add copy button with visual feedback
  - Add QR code display
  - Add formatting for readability
  - _Requirements: BR4, US1_

- [x] 3.4 Implement .LIC file upload component
  - Create file picker for .LIC file selection
  - Validate file extension (.lic)
  - Validate file size (2-5 KB)
  - Display upload progress
  - Handle upload errors
  - _Requirements: BR4, US1_

- [x] 3.5 Implement .LIC file paste component
  - Create text area for pasting .LIC file content
  - Support base64-encoded .LIC file
  - Validate pasted content
  - Display validation errors
  - _Requirements: BR4, US1_

- [x] 3.6 Create activation API endpoint
  - Accept Machine ID and .LIC file
  - Validate both components
  - Verify .LIC file matches Machine ID
  - Create license record in database
  - Return activation confirmation
  - _Requirements: BR1, BR4_

- [ ]* 3.7 Write integration tests for activation flow
  - Test complete activation workflow
  - Test with valid Machine ID and .LIC file
  - Test with mismatched Machine ID and .LIC file
  - Test error handling
  - _Requirements: BR1, BR4_

- [x] 3.8 Implement license check on startup
  - Check for existing .LIC file on application start
  - Validate .LIC file
  - Load license data into memory
  - Display activation UI if no valid license found
  - _Requirements: BR1, BR5_

## Phase 4: Offline Support & Sync

- [x] 4.1 Implement local license storage
  - Store .LIC file locally on disk
  - Store license metadata in local database
  - Encrypt local storage
  - _Requirements: BR5, BR10_

- [ ]* 4.2 Write unit tests for local license storage
  - Test .LIC file is stored correctly
  - Test license metadata is stored
  - Test local storage is encrypted
  - Test retrieval of stored license
  - _Requirements: BR5, BR10_

- [x] 4.3 Implement offline validation mechanism
  - Create function to validate license offline
  - Use local .LIC file for validation
  - Check expiration timestamp
  - Return validation result
  - _Requirements: BR5_

- [ ]* 4.4 Write property tests for offline validation
  - **Property 5: Offline Validation Consistency** - Offline validation produces same result as online validation
  - **Validates: Requirements BR5_

- [x] 4.5 Implement usage tracking
  - Track license usage locally (features used, time spent)
  - Store usage data in local database
  - Prepare usage data for sync
  - _Requirements: BR5_

- [x] 4.6 Implement sync mechanism
  - Create function to sync usage data to server when online
  - Detect internet connectivity
  - Queue sync operations
  - Handle sync failures gracefully
  - _Requirements: BR5_

- [ ]* 4.7 Write integration tests for sync mechanism
  - Test sync happens when online
  - Test sync queuing when offline
  - Test sync retry on failure
  - Test data integrity after sync
  - _Requirements: BR5_

- [x] 4.8 Implement heartbeat/status tracking
  - Create heartbeat mechanism to track license status
  - Send heartbeat when online
  - Track last heartbeat timestamp
  - Detect license revocation via heartbeat
  - _Requirements: BR5_

## Phase 5: Reinstall & PC Change Scenarios

- [x] 5.1 Implement backup functionality
  - Create function to export .LIC file
  - Create function to export license metadata
  - Encrypt backup file
  - Add backup button to settings UI
  - _Requirements: BR6, BR10, US2_

- [ ]* 5.2 Write unit tests for backup functionality
  - Test .LIC file export
  - Test metadata export
  - Test backup file encryption
  - Test backup file integrity
  - _Requirements: BR10_

- [x] 5.3 Implement restore functionality
  - Create function to import .LIC file from backup
  - Validate backup file integrity
  - Decrypt backup file
  - Restore license metadata
  - Add restore button to settings UI
  - _Requirements: BR6, BR10, US2_

- [ ]* 5.4 Write unit tests for restore functionality
  - Test .LIC file import
  - Test backup file validation
  - Test backup file decryption
  - Test metadata restoration
  - _Requirements: BR10_

- [x] 5.5 Implement OS reinstall detection
  - Compare current OS hash with stored OS hash
  - Detect OS reinstall (OS hash changed)
  - Trigger license revalidation
  - Display guidance to user
  - _Requirements: BR6, US2_

- [ ]* 5.6 Write property tests for OS reinstall detection
  - **Property 6: OS Reinstall Detection Accuracy** - OS reinstall is correctly detected when OS hash changes
  - **Validates: Requirements BR6_

- [x] 5.7 Implement PC change workflow
  - Create function to generate new Machine ID on new PC
  - Display new Machine ID to user
  - Provide guidance for admin to generate new .LIC file
  - Accept new .LIC file
  - Validate new .LIC file
  - Invalidate old .LIC file
  - _Requirements: BR6, US3_

- [ ]* 5.8 Write integration tests for PC change workflow
  - Test new Machine ID generation
  - Test new .LIC file validation
  - Test old .LIC file invalidation
  - Test remaining days preservation
  - _Requirements: BR6, US3_

- [x] 5.9 Create admin endpoints for new Machine ID
  - Create endpoint to generate new .LIC file for different Machine ID
  - Validate admin authorization
  - Preserve remaining license days
  - Invalidate old .LIC file
  - Return new .LIC file
  - _Requirements: BR6, US3_

- [ ]* 5.10 Write integration tests for admin endpoints
  - Test new .LIC file generation
  - Test admin authorization
  - Test remaining days calculation
  - Test old license invalidation
  - _Requirements: BR6, US3_

## Phase 6: License Renewal & Expiry

- [x] 6.1 Implement renewal .LIC file generation
  - Create function to generate renewal .LIC file
  - Calculate remaining days from old license
  - Add remaining days to new expiration date
  - Preserve module list
  - Invalidate old .LIC file
  - _Requirements: BR7, US4_

- [ ]* 6.2 Write unit tests for renewal .LIC file generation
  - Test renewal .LIC file generation
  - Test remaining days calculation
  - Test module list preservation
  - Test old license invalidation
  - _Requirements: BR7, US4_

- [x] 6.3 Implement remaining days calculation
  - Create function to calculate remaining days
  - Handle edge cases (expired license, future expiration)
  - Return remaining days as integer
  - _Requirements: BR7, BR8_

- [ ]* 6.4 Write property tests for remaining days calculation
  - **Property 7: Remaining Days Accuracy** - Remaining days calculation is always accurate and non-negative
  - **Validates: Requirements BR7, BR8_

- [x] 6.5 Implement read-only mode
  - Create middleware to enforce read-only mode on expired license
  - Block all write operations (POST, PUT, DELETE)
  - Allow all read operations (GET)
  - Allow export/backup operations
  - Display read-only status in UI
  - _Requirements: BR8, US5_

- [ ]* 6.6 Write unit tests for read-only mode
  - Test write operations are blocked
  - Test read operations are allowed
  - Test export operations are allowed
  - Test UI displays read-only status
  - _Requirements: BR8, US5_

- [x] 6.7 Implement expiry detection and handling
  - Create function to detect license expiration
  - Check expiration on startup
  - Check expiration on each API call
  - Trigger read-only mode on expiry
  - Display expiry warning 30 days before expiration
  - _Requirements: BR8, US5_

- [ ]* 6.8 Write integration tests for expiry handling
  - Test expiry detection
  - Test read-only mode activation
  - Test 30-day warning display
  - Test renewal option display
  - _Requirements: BR8, US5_

## Phase 7: License Reuse Detection & Admin Panel

- [x] 7.1 Implement license reuse detection
  - Create function to detect .LIC file usage on different Machine ID
  - Compare current Machine ID with stored machine ID hash
  - Log reuse attempt with timestamp and Machine ID
  - Notify admin of reuse attempt
  - Block activation on reuse
  - _Requirements: BR9, US6_

- [ ]* 7.2 Write property tests for license reuse detection
  - **Property 8: Reuse Detection Accuracy** - .LIC file cannot be used on different Machine ID
  - **Validates: Requirements BR9_

- [x] 7.3 Create admin panel for machine binding management
  - Display list of licensed machines
  - Show Machine ID, license key, expiration date, status
  - Add search/filter functionality
  - Add sort functionality
  - _Requirements: BR9, US6_

- [x] 7.4 Implement reuse detection dashboard
  - Display reuse attempts
  - Show timestamp, Machine ID, license key
  - Add filter by date range
  - Add export functionality
  - _Requirements: BR9, US6_

- [x] 7.5 Implement license transfer UI
  - Create form to generate new .LIC file for different Machine ID
  - Accept new Machine ID input
  - Validate Machine ID format
  - Generate new .LIC file
  - Display new .LIC file for download
  - _Requirements: BR6, US3_

- [x] 7.6 Implement backup/restore UI in admin panel
  - Display backup/restore options
  - Allow admin to view backup history
  - Allow admin to restore from backup
  - Display backup file details
  - _Requirements: BR10_

- [ ]* 7.7 Write integration tests for admin panel
  - Test machine binding management UI
  - Test reuse detection dashboard
  - Test license transfer UI
  - Test backup/restore UI
  - _Requirements: BR9, BR6, BR10_

## Phase 8: Testing & Quality Assurance

- [x] 8.1 Write comprehensive unit tests
  - Test all utility functions
  - Test all validation functions
  - Test all encryption/decryption functions
  - Achieve 80%+ code coverage
  - _Requirements: NFR1, NFR2, NFR3_

- [ ] 8.2 Write comprehensive integration tests
  - Test complete activation workflow
  - Test offline validation
  - Test license renewal
  - Test PC change workflow
  - Test expiry handling
  - _Requirements: BR1-BR10_

- [ ] 8.3 Write end-to-end tests
  - Test first-time activation
  - Test license expiry and renewal
  - Test OS reinstall recovery
  - Test PC change scenario
  - _Requirements: BR1-BR10, US1-US6_

- [ ] 8.4 Performance testing
  - Verify Machine ID generation < 1 second
  - Verify .LIC file validation < 500ms
  - Verify license check on startup < 2 seconds
  - _Requirements: NFR1_

- [ ]* 8.5 Write property tests for security properties
  - **Property 9: Machine ID Uniqueness** - Different machines generate different Machine IDs
  - **Validates: Requirements BR2, NFR2_

- [ ]* 8.6 Write property tests for data integrity
  - **Property 10: License Data Preservation** - License data is preserved through renewal and PC change
  - **Validates: Requirements BR7, BR6_

## Phase 9: Documentation & Deployment

- [ ] 9.1 Create user documentation
  - Write first-time activation guide
  - Write OS reinstall recovery guide
  - Write PC upgrade guide
  - Write license renewal guide
  - Write backup/restore guide
  - Include screenshots and step-by-step instructions
  - _Requirements: BR4, BR6, BR7, BR10, US1-US6_

- [ ] 9.2 Create admin documentation
  - Write admin panel user guide
  - Write license generation guide
  - Write license transfer guide
  - Write reuse detection guide
  - Write troubleshooting guide
  - _Requirements: BR9, BR6, BR7_

- [ ] 9.3 Create migration guide
  - Document migration from old licensing system
  - Provide data migration scripts
  - Document backward compatibility
  - Provide rollback procedures
  - _Requirements: C1_

- [ ] 9.4 Create deployment checklist
  - Database migration steps
  - Configuration steps
  - Testing steps
  - Rollout plan
  - Monitoring steps
  - _Requirements: C1, C2, C3_

- [ ] 9.5 Checkpoint - Final verification
  - Ensure all tests pass
  - Verify all requirements are met
  - Verify all user stories are satisfied
  - Verify documentation is complete
  - Ask the user if questions arise

## Notes

- Tasks marked with `*` are optional property-based and unit tests that can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- All tasks build incrementally on previous phases
- Offline support is critical for clinic operations
- Security and data preservation are paramount
