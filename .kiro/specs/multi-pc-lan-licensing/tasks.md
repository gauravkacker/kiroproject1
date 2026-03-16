# Implementation Tasks

## Task 1: Database Schema Extensions

Extend the database schema to support multi-PC licensing.

**References**: Requirements 11, 14

- [x] 1.1 Add `license_type` column to licenses table (values: 'single-pc', 'multi-pc', default: 'single-pc')
- [x] 1.2 Add `max_machines` column to licenses table (integer, default: 1, range: 1-100)
- [x] 1.3 Add `authorized_machines` column to licenses table (JSON array of Machine IDs)
- [x] 1.4 Add `machine_history` column to licenses table (JSON array of add/remove events)
- [x] 1.5 Create database migration script for existing licenses
- [x] 1.6 Add indexes for performance (license_type, authorized_machines)
- [x] 1.7 Extend license_reuse_attempts table with license_type and authorized_machine_ids columns
- [x] 1.8 Update database schema TypeScript interfaces

## Task 2: LIC File Format v2.0 Implementation

Implement the new .LIC file format that supports multiple Machine IDs.

**References**: Requirements 1, 12, 20

- [x] 2.1 Extend LicenseDataV2 interface with licenseType, maxMachines, authorizedMachines fields
- [x] 2.2 Update LIC file generation to include formatVersion "2.0"
- [x] 2.3 Implement Machine ID array encryption in payload
- [x] 2.4 Update LIC file parser to detect format version (1.0 vs 2.0)
- [x] 2.5 Implement backward compatibility: convert v1.0 single machineId to array format
- [x] 2.6 Add validation for authorizedMachines array in v2.0 format
- [x] 2.7 Update checksum calculation to include Machine ID array
- [x] 2.8 Write unit tests for v2.0 format generation and parsing

## Task 3: Multi-PC License Manager Core

Create the core service for managing multi-PC licenses.

**References**: Requirements 2, 4, 5, 17

- [x] 3.1 Create `src/lib/machine-binding/multi-pc-license-manager.ts`
- [x] 3.2 Implement `addMachineId()` function with PC limit validation
- [x] 3.3 Implement `removeMachineId()` function with last-machine protection
- [x] 3.4 Implement `validatePCLimit()` function
- [x] 3.5 Implement `validateMachineIdUniqueness()` function
- [x] 3.6 Implement `upgradeLicense()` function (single-PC to multi-PC)
- [x] 3.7 Implement `getLicenseDetails()` function
- [x] 3.8 Add error handling with specific error codes
- [x] 3.9 Write unit tests for all manager functions

## Task 4: Multi-PC License Validator

Extend the license validator to support multi-Machine ID validation.

**References**: Requirements 3, 10

- [x] 4.1 Extend `src/lib/machine-binding/license-binding.ts` with multi-PC validation
- [x] 4.2 Implement `isMachineAuthorized()` function to check Machine ID in array
- [x] 4.3 Update `validateLicense()` to handle both v1.0 and v2.0 formats
- [x] 4.4 Implement automatic v1.0 to v2.0 migration during validation
- [x] 4.5 Add validation for PC limit not exceeded
- [x] 4.6 Update error messages for MACHINE_NOT_AUTHORIZED
- [x] 4.7 Write unit tests for multi-PC validation scenarios
- [x] 4.8 Write integration tests for v1.0 backward compatibility

## Task 5: LIC File Regeneration

Implement automatic .LIC file regeneration when Machine IDs are modified.

**References**: Requirements 15

- [x] 5.1 Extend `src/lib/machine-binding/lic-file-manager.ts` with regeneration function
- [x] 5.2 Implement `regenerateLicFile()` that preserves all non-machine data
- [x] 5.3 Add validation to ensure regeneration completes within 1 second
- [x] 5.4 Implement transaction rollback if regeneration fails
- [x] 5.5 Add logging for regeneration events
- [x] 5.6 Write unit tests for regeneration preserving license properties
- [x] 5.7 Write performance tests for regeneration speed

## Task 6: Admin API - Machine ID Management

Create API endpoints for adding and removing Machine IDs.

**References**: Requirements 4, 5, 7

- [x] 6.1 Create `src/app/api/admin/licenses/[id]/machines/route.ts`
- [x] 6.2 Implement POST endpoint to add Machine ID
- [x] 6.3 Implement DELETE endpoint to remove Machine ID
- [x] 6.4 Implement GET endpoint to list authorized machines
- [ ] 6.5 Add admin authentication middleware
- [x] 6.6 Add input validation for Machine ID format
- [x] 6.7 Return regenerated .LIC file in response
- [x] 6.8 Write API integration tests

## Task 7: Admin API - License Upgrade

Create API endpoint for upgrading single-PC to multi-PC licenses.

**References**: Requirements 18

- [x] 7.1 Create `src/app/api/admin/licenses/[id]/upgrade/route.ts`
- [x] 7.2 Implement POST endpoint for license upgrade
- [x] 7.3 Validate new PC limit (minimum 2)
- [x] 7.4 Preserve existing Machine ID in authorized list
- [x] 7.5 Regenerate .LIC file with v2.0 format
- [x] 7.6 Log upgrade event in machine_history
- [x] 7.7 Write API integration tests

## Task 8: Admin UI - License Creation Form

Update license creation form to support multi-PC licenses.

**References**: Requirements 2

- [x] 8.1 Update `src/app/admin/software-delivery/generate-license/page.tsx`
- [x] 8.2 Add radio buttons for license type selection (single-PC / multi-PC)
- [x] 8.3 Add conditional PC limit input (shown only for multi-PC)
- [x] 8.4 Add multi-line textarea for initial Machine IDs (one per line)
- [x] 8.5 Add real-time validation for Machine ID format
- [x] 8.6 Validate PC limit matches number of initial Machine IDs
- [x] 8.7 Update form submission to include license type and max_machines
- [x] 8.8 Write component tests

## Task 9: Admin UI - Machine ID Management Panel

Create UI for viewing and managing authorized Machine IDs.

**References**: Requirements 7

- [x] 9.1 Create `src/components/admin/MachineIdManagementPanel.tsx`
- [x] 9.2 Display table of authorized Machine IDs with columns: ID, Added Date, Added By, Last Activation, Status
- [x] 9.3 Display PC limit and current count
- [x] 9.4 Display remaining available slots
- [x] 9.5 Add "Add Machine ID" button (disabled if limit reached)
- [x] 9.6 Add "Remove" button for each Machine ID (disabled if only one remains)
- [x] 9.7 Add "Download .LIC File" button
- [x] 9.8 Implement add/remove Machine ID modals
- [x] 9.9 Write component tests

## Task 10: Admin UI - License Upgrade Dialog

Create UI for upgrading single-PC to multi-PC licenses.

**References**: Requirements 18

- [x] 10.1 Create `src/components/admin/LicenseUpgradeDialog.tsx`
- [x] 10.2 Display current license type and Machine ID
- [x] 10.3 Add input for new PC limit (minimum 2)
- [x] 10.4 Show warning about preserving existing Machine ID
- [x] 10.5 Implement upgrade confirmation
- [x] 10.6 Display success message with download link for new .LIC file
- [x] 10.7 Write component tests

## Task 11: Client UI - Enhanced Machine ID Display

Update Machine ID display to support multi-PC scenarios.

**References**: Requirements 8

- [x] 11.1 Update `src/components/license/MachineIdDisplay.tsx`
- [x] 11.2 Add indicator for multi-PC license scenario
- [x] 11.3 Add instructions for collecting Machine IDs from all PCs
- [x] 11.4 Enhance "Export to File" to include multi-PC instructions
- [x] 11.5 Write component tests

## Task 12: Client UI - Enhanced Activation Feedback

Update activation feedback to show multi-PC license information.

**References**: Requirements 13

- [x] 12.1 Update `src/components/license/LicenseActivation.tsx`
- [x] 12.2 Display "X of Y PCs authorized" for multi-PC licenses
- [x] 12.3 Show enhanced error messages for MACHINE_NOT_AUTHORIZED
- [x] 12.4 Show PC limit in error messages when applicable
- [x] 12.5 Write component tests

## Task 13: Unauthorized Machine Detection

Extend reuse detection to handle multi-PC unauthorized attempts.

**References**: Requirements 9

- [x] 13.1 Update `src/lib/machine-binding/reuse-detector.ts`
- [x] 13.2 Log unauthorized Machine ID with full authorized list
- [x] 13.3 Distinguish between single-PC reuse and multi-PC unauthorized attempts
- [x] 13.4 Update reuse attempts dashboard to show license type
- [x] 13.5 Add "Add to License" quick action (if PC limit allows)
- [x] 13.6 Write unit tests for multi-PC unauthorized detection

## Task 14: Audit Trail Implementation

Implement comprehensive audit logging for multi-PC operations.

**References**: Requirements 14

- [x] 14.1 Log license creation with initial Machine IDs
- [x] 14.2 Log Machine ID additions with timestamp and admin ID
- [x] 14.3 Log Machine ID removals with timestamp and admin ID
- [x] 14.4 Log license upgrades with old/new PC limits
- [x] 14.5 Log .LIC file regeneration events
- [x] 14.6 Create audit log view in admin panel
- [x] 14.7 Add filtering by event type
- [x] 14.8 Write tests for audit logging

## Task 15: Update Existing License Generation

Update the existing license generation flow to support multi-PC.

**References**: Requirements 2, 6

- [x] 15.1 Update `src/app/api/admin/licenses/route.ts` POST endpoint
- [x] 15.2 Accept licenseType and maxMachines parameters
- [x] 15.3 Accept array of initial Machine IDs
- [x] 15.4 Generate v2.0 .LIC file with Machine ID array
- [x] 15.5 Store authorized_machines in database
- [x] 15.6 Initialize machine_history with creation event
- [x] 15.7 Write integration tests

## Task 16: Update License Activation Flow

Update the activation flow to validate against authorized Machine ID list.

**References**: Requirements 3, 16

- [x] 16.1 Update `src/app/api/license/activate-machine-binding/route.ts`
- [x] 16.2 Parse .LIC file format version
- [x] 16.3 Extract authorized Machine ID list
- [x] 16.4 Validate current Machine ID is in authorized list
- [x] 16.5 Return enhanced error for MACHINE_NOT_AUTHORIZED
- [x] 16.6 Track last activation timestamp for each Machine ID
- [x] 16.7 Support concurrent activation on all authorized PCs
- [x] 16.8 Write integration tests

## Task 17: Property-Based Tests

Implement property-based tests for correctness properties.

**References**: Design Document - Correctness Properties

- [ ]* 17.1 Install fast-check library for property-based testing
- [ ]* 17.2 Create test data generators (Machine IDs, license keys, PC limits)
- [ ]* 17.3 Implement Property 1: LIC File Machine ID Array Round Trip
- [ ]* 17.4 Implement Property 2: Authorization Check Correctness
- [ ]* 17.5 Implement Property 3: LIC File Regeneration Preserves Non-Machine Data
- [ ]* 17.6 Implement Property 4: Multi-PC License Machine ID Count Constraint
- [ ]* 17.7 Implement Property 5: Single-PC License Has Exactly One Machine ID
- [ ]* 17.8 Implement Property 6: Backward Compatibility with v1.0 Format
- [ ]* 17.9 Implement Property 7: PC Limit Validation Range
- [ ]* 17.10 Implement Property 8: Machine ID Addition Increases List Size
- [ ]* 17.11 Implement Property 9: PC Limit Exceeded Rejection
- [ ]* 17.12 Implement Property 10: Machine ID Addition Audit Trail
- [ ]* 17.13 Implement Property 11: Machine ID Removal Decreases List Size
- [ ]* 17.14 Implement Property 12: Cannot Remove Last Machine ID from Multi-PC License
- [ ]* 17.15 Implement Property 13: Machine ID Removal Audit Trail
- [ ]* 17.16 Implement Property 14: Removed Machine ID Becomes Unauthorized
- [ ]* 17.17 Implement Property 15: Remaining Slots Calculation
- [ ]* 17.18 Implement Property 16: Unauthorized Activation Attempt Logging
- [ ]* 17.19 Implement Property 17: License Type Storage Validation
- [ ]* 17.20 Implement Property 18: Authorized Machine List JSON Serialization Round Trip
- [ ]* 17.21 Implement Property 19: Audit History Storage
- [ ]* 17.22 Implement Property 20: Format Version Field Validation

## Task 18: Documentation and Migration

Create documentation and migration guides.

**References**: Requirements 10, 18

- [x] 18.1 Create admin guide for multi-PC license management
- [x] 18.2 Create customer guide for Machine ID collection and activation
- [x] 18.3 Create migration guide for upgrading single-PC to multi-PC
- [x] 18.4 Document API endpoints (OpenAPI/Swagger)
- [x] 18.5 Create troubleshooting guide for common errors
- [x] 18.6 Update LAN_SETUP_GUIDE.md with multi-PC licensing information
