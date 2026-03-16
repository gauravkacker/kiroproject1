# Implementation Plan: Hard Delete Cascade for Fees, Prescriptions, and Bills

## Overview

This implementation plan breaks down the hard-delete-cascade feature into actionable tasks. The feature ensures that deleting fees, prescriptions, or bills from the patient profile performs a complete hard delete across the entire system, removing all traces from all modules and reports while maintaining data integrity through cascade deletions and audit logging.

The implementation follows a layered approach:
1. Core hard delete service with cascade logic
2. Audit logging infrastructure
3. API endpoints for each entity type
4. Module integration (reports, pharmacy, billing)
5. UI/UX enhancements with confirmation dialogs
6. Comprehensive testing

## Tasks

- [x] 1. Create hard delete service infrastructure
  - [x] 1.1 Create HardDeleteService class with cascade deletion logic
    - Implement core delete method that handles transaction-like behavior
    - Implement cascade deletion for related records
    - Implement orphan detection and cleanup
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 4.2, 4.3, 4.4, 4.5, 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [x]* 1.2 Write property test for cascade deletion atomicity
    - **Property 1: Cascade deletion atomicity** - All related records are deleted together or none are deleted
    - **Validates: Requirements 4.4, 4.5, 7.1, 7.5_

  - [x] 1.3 Create DeleteValidator class for pre-deletion checks
    - Implement validation for external dependencies
    - Implement orphan record detection
    - Implement referential integrity checks
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x]* 1.4 Write unit tests for DeleteValidator
    - Test detection of external dependencies
    - Test orphan record identification
    - Test referential integrity validation
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 2. Implement audit logging system
  - [x] 2.1 Create AuditLogger class for hard delete operations
    - Implement audit log entry creation with timestamp, user ID, item details
    - Implement immutable audit log storage
    - Implement audit log retrieval methods
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x]* 2.2 Write property test for audit log immutability
    - **Property 2: Audit log immutability** - Audit logs cannot be modified or deleted after creation
    - **Validates: Requirements 8.4_

  - [x] 2.3 Add audit log schema to database
    - Create auditLog collection in LocalDatabase
    - Add audit log retrieval endpoints
    - _Requirements: 8.1, 8.2, 8.3, 8.5_

  - [x]* 2.4 Write unit tests for AuditLogger
    - Test audit log entry creation
    - Test audit log retrieval
    - Test immutability enforcement
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 3. Implement fee hard delete functionality
  - [x] 3.1 Create fee cascade deletion logic
    - Identify all related records (payment records, billing queue items, receipts)
    - Implement cascade deletion for related records
    - Remove fee from Daily_Collection_Report
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 4.1, 5.1, 5.2, 5.3, 5.4, 6.1_

  - [x]* 3.2 Write property test for fee cascade deletion
    - **Property 3: Fee cascade deletion completeness** - All fee references are removed from all modules
    - **Validates: Requirements 1.2, 1.3, 1.4, 5.1, 5.2, 5.3, 6.1_

  - [x] 3.2 Create API endpoint for fee hard delete
    - POST /api/patients/[patientId]/fees/[feeId]/hard-delete
    - Implement request validation
    - Implement error handling and rollback
    - _Requirements: 1.1, 1.5, 1.6, 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x]* 3.3 Write unit tests for fee hard delete endpoint
    - Test successful fee deletion
    - Test cascade deletion of related records
    - Test error handling and rollback
    - Test audit log creation
    - _Requirements: 1.1, 1.5, 1.6, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 4. Implement prescription hard delete functionality
  - [x] 4.1 Create prescription cascade deletion logic
    - Identify all related records (pharmacy queue items, dispensing records)
    - Implement cascade deletion for related records
    - Remove prescription from Pharmacy_Module
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.2, 6.2_

  - [x]* 4.2 Write property test for prescription cascade deletion
    - **Property 4: Prescription cascade deletion completeness** - All prescription references are removed from all modules
    - **Validates: Requirements 2.2, 2.3, 2.4, 6.2_

  - [x] 4.3 Create API endpoint for prescription hard delete
    - POST /api/patients/[patientId]/prescriptions/[prescriptionId]/hard-delete
    - Implement request validation
    - Implement error handling and rollback
    - _Requirements: 2.1, 2.5, 2.6, 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x]* 4.4 Write unit tests for prescription hard delete endpoint
    - Test successful prescription deletion
    - Test cascade deletion of related records
    - Test error handling and rollback
    - Test audit log creation
    - _Requirements: 2.1, 2.5, 2.6, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 5. Implement bill hard delete functionality
  - [x] 5.1 Create bill cascade deletion logic
    - Identify all related records (payment transactions, receipt items)
    - Implement cascade deletion for related records
    - Remove bill from Billing_Module
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.3, 6.3_

  - [x]* 5.2 Write property test for bill cascade deletion
    - **Property 5: Bill cascade deletion completeness** - All bill references are removed from all modules
    - **Validates: Requirements 3.2, 3.3, 3.4, 6.3_

  - [x] 5.3 Create API endpoint for bill hard delete
    - POST /api/patients/[patientId]/bills/[billId]/hard-delete
    - Implement request validation
    - Implement error handling and rollback
    - _Requirements: 3.1, 3.5, 3.6, 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x]* 5.4 Write unit tests for bill hard delete endpoint
    - Test successful bill deletion
    - Test cascade deletion of related records
    - Test error handling and rollback
    - Test audit log creation
    - _Requirements: 3.1, 3.5, 3.6, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 6. Integrate hard delete with reports module
  - [x] 6.1 Update Daily_Collection_Report to exclude deleted fees
    - Modify report query to filter out deleted fees
    - Implement report recalculation after fee deletion
    - Ensure historical reports don't display deleted fees
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 6.1_

  - [x]* 6.2 Write property test for report consistency
    - **Property 6: Report consistency after deletion** - Reports accurately reflect only active items
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 6.1_

  - [x] 6.3 Update all system modules to exclude deleted items
    - Update Pharmacy_Module to exclude deleted prescriptions
    - Update Billing_Module to exclude deleted bills and fees
    - Update Reports_Module to exclude all deleted items
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x]* 6.4 Write integration tests for module updates
    - Test that deleted items are removed from all modules
    - Test that module data is updated correctly
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 7. Implement real-time updates for connected clients
  - [x] 7.1 Add WebSocket/event-based notification for deletions
    - Implement deletion event broadcasting
    - Update connected clients with deletion notifications
    - _Requirements: 6.5_

  - [x]* 7.2 Write integration tests for real-time updates
    - Test that connected clients receive deletion notifications
    - Test that UI updates reflect deletions
    - _Requirements: 6.5_

- [x] 8. Create UI/UX components for hard delete
  - [x] 8.1 Create confirmation dialog component
    - Display item details (fee amount, prescription name, bill number)
    - Show warning that action is permanent
    - Implement confirm/cancel buttons
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x]* 8.2 Write unit tests for confirmation dialog
    - Test dialog display with correct item details
    - Test confirm and cancel actions
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 8.3 Create error message component
    - Display clear error messages for failed deletions
    - Suggest corrective actions
    - _Requirements: 10.2, 10.3_

  - [x]* 8.4 Write unit tests for error message component
    - Test error message display
    - Test corrective action suggestions
    - _Requirements: 10.2, 10.3_

  - [x] 8.5 Integrate confirmation dialog into patient profile
    - Add delete buttons to fees, prescriptions, and bills sections
    - Wire delete buttons to confirmation dialog
    - Wire confirmation to hard delete API endpoints
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x]* 8.6 Write integration tests for patient profile delete flow
    - Test delete button functionality
    - Test confirmation dialog flow
    - Test successful deletion and UI update
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 9. Implement error handling and recovery
  - [x] 9.1 Create error handling middleware
    - Implement transaction rollback on deletion failure
    - Implement partial deletion detection
    - Implement recovery process
    - _Requirements: 10.1, 10.4, 10.5_

  - [x]* 9.2 Write property test for error recovery
    - **Property 7: Error recovery completeness** - Failed deletions are fully rolled back
    - **Validates: Requirements 10.1, 10.5_

  - [x] 9.3 Create error logging system
    - Log all deletion failures with full error details
    - Implement error retrieval for debugging
    - _Requirements: 10.4_

  - [x]* 9.4 Write unit tests for error handling
    - Test transaction rollback
    - Test partial deletion detection
    - Test error logging
    - _Requirements: 10.1, 10.4, 10.5_

- [x] 10. Optimize performance for cascade deletions
  - [x] 10.1 Implement database query optimization
    - Create indexes for foreign key lookups
    - Optimize cascade deletion queries
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x]* 10.2 Write performance tests for cascade deletions
    - Test fee deletion with related records completes within 2 seconds
    - Test prescription deletion with related records completes within 2 seconds
    - Test bill deletion with related records completes within 2 seconds
    - _Requirements: 11.1, 11.2, 11.3_

  - [x] 10.3 Implement batch deletion optimization
    - Optimize queries for bulk cascade deletions
    - Implement efficient transaction handling
    - _Requirements: 11.4, 11.5_

  - [x]* 10.4 Write performance tests for batch deletions
    - Test batch deletion performance
    - Test transaction atomicity under load
    - _Requirements: 11.4, 11.5_

- [ ] 11. Implement soft-to-hard delete migration (Optional)
  - [ ] 11.1 Create migration utility for soft-deleted records
    - Identify all soft-deleted records
    - Implement selective hard deletion
    - _Requirements: 12.1, 12.2, 12.3_

  - [ ]* 11.2 Write unit tests for migration utility
    - Test soft-deleted record identification
    - Test selective hard deletion
    - _Requirements: 12.1, 12.2, 12.3_

  - [ ] 11.3 Create backup system for migration
    - Implement backup creation before bulk hard deletes
    - Implement backup restoration
    - _Requirements: 12.4_

  - [ ] 11.4 Create migration report generator
    - Generate report of all records hard deleted during migration
    - _Requirements: 12.5_

  - [ ]* 11.5 Write integration tests for migration
    - Test complete migration workflow
    - Test backup and restoration
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 12. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Create API documentation
  - [x] 13.1 Document hard delete endpoints
    - Document request/response formats
    - Document error codes and messages
    - Document audit log retrieval endpoint
    - _Requirements: 1.6, 2.6, 3.6, 8.1, 8.2, 8.3, 8.5_

  - [x] 13.2 Create user guide for hard delete feature
    - Document confirmation dialog workflow
    - Document error recovery procedures
    - Document audit log access
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.3, 8.1, 8.2, 8.3, 8.5_

- [x] 14. Final checkpoint - Ensure all tests pass and documentation is complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Checkpoints ensure incremental validation
- The implementation uses TypeScript for type safety
- All cascade deletions maintain referential integrity
- Audit logging provides compliance and traceability
- Error handling ensures data consistency and recovery
