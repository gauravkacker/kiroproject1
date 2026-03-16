# Requirements Document: Hard Delete Cascade for Fees, Prescriptions, and Bills

## Introduction

This feature implements hard delete functionality for fees, prescriptions, and bills in the patient management system. Currently, when these items are deleted from the patient profile, they remain in other modules (reports, daily collection, etc.), causing data inconsistency. This feature ensures that deleting any of these items from the patient profile performs a complete hard delete across the entire system, removing all traces from all modules and reports.

## Glossary

- **Hard Delete**: Permanent removal of a record from the database that cannot be recovered
- **Cascade Delete**: Automatic deletion of related records when a parent record is deleted
- **Patient Profile**: The main patient management interface where fees, prescriptions, and bills are managed
- **Daily Collection Report**: Report module showing daily fee collections
- **Fees**: Charges associated with patient consultations or services
- **Prescriptions**: Medical prescriptions issued to patients
- **Bills**: Invoices or billing records for patient services
- **Soft Delete**: Marking a record as deleted without removing it from the database (opposite of hard delete)
- **Referential Integrity**: Database constraint ensuring related records remain consistent
- **Orphaned Records**: Records that reference deleted parent records
- **System Module**: Any feature or section of the software that displays or uses fees, prescriptions, or bills

## Requirements

### Requirement 1: Hard Delete Fees from Patient Profile

**User Story:** As a clinic administrator, I want to permanently delete fees from the patient profile, so that the fee is completely removed from the system and cannot appear in any report or module.

#### Acceptance Criteria

1. WHEN a fee is deleted from the patient profile, THE System SHALL remove the fee record from the database
2. WHEN a fee is deleted, THE System SHALL remove all references to that fee from the Daily_Collection_Report
3. WHEN a fee is deleted, THE System SHALL remove all references to that fee from all other reports and modules
4. WHEN a fee is deleted, THE System SHALL verify that no orphaned records remain in the database
5. IF a fee deletion fails, THEN THE System SHALL rollback the transaction and preserve data integrity
6. THE System SHALL log all hard delete operations with timestamp, user ID, and deleted fee details for audit purposes

### Requirement 2: Hard Delete Prescriptions from Patient Profile

**User Story:** As a clinic administrator, I want to permanently delete prescriptions from the patient profile, so that the prescription is completely removed from the system and cannot appear in any report or module.

#### Acceptance Criteria

1. WHEN a prescription is deleted from the patient profile, THE System SHALL remove the prescription record from the database
2. WHEN a prescription is deleted, THE System SHALL remove all references to that prescription from the Pharmacy_Module
3. WHEN a prescription is deleted, THE System SHALL remove all references to that prescription from all reports and modules
4. WHEN a prescription is deleted, THE System SHALL verify that no orphaned records remain in the database
5. IF a prescription deletion fails, THEN THE System SHALL rollback the transaction and preserve data integrity
6. THE System SHALL log all hard delete operations with timestamp, user ID, and deleted prescription details for audit purposes

### Requirement 3: Hard Delete Bills from Patient Profile

**User Story:** As a clinic administrator, I want to permanently delete bills from the patient profile, so that the bill is completely removed from the system and cannot appear in any report or module.

#### Acceptance Criteria

1. WHEN a bill is deleted from the patient profile, THE System SHALL remove the bill record from the database
2. WHEN a bill is deleted, THE System SHALL remove all references to that bill from the Billing_Module
3. WHEN a bill is deleted, THE System SHALL remove all references to that bill from all reports and modules
4. WHEN a bill is deleted, THE System SHALL verify that no orphaned records remain in the database
5. IF a bill deletion fails, THEN THE System SHALL rollback the transaction and preserve data integrity
6. THE System SHALL log all hard delete operations with timestamp, user ID, and deleted bill details for audit purposes

### Requirement 4: Cascade Delete Related Records

**User Story:** As a system administrator, I want related records to be automatically deleted when a parent record is deleted, so that the database remains consistent and no orphaned records exist.

#### Acceptance Criteria

1. WHEN a fee is deleted, THE System SHALL delete all related payment records associated with that fee
2. WHEN a prescription is deleted, THE System SHALL delete all related pharmacy dispensing records associated with that prescription
3. WHEN a bill is deleted, THE System SHALL delete all related payment transaction records associated with that bill
4. WHILE deleting a record, THE System SHALL maintain referential integrity by ensuring all dependent records are deleted in the correct order
5. IF any cascade delete operation fails, THEN THE System SHALL rollback all deletions and restore the database to its previous state

### Requirement 5: Remove from Daily Collection Report

**User Story:** As a clinic administrator, I want deleted fees to be removed from the daily collection report, so that the report accurately reflects only active fees.

#### Acceptance Criteria

1. WHEN a fee is deleted from the patient profile, THE Daily_Collection_Report SHALL no longer display that fee
2. WHEN a fee is deleted, THE Daily_Collection_Report totals SHALL be recalculated to exclude the deleted fee
3. WHEN viewing historical daily collection reports, THE System SHALL not display deleted fees in any date range
4. THE System SHALL ensure that daily collection calculations remain accurate after fee deletion

### Requirement 6: Remove from All System Modules

**User Story:** As a clinic administrator, I want deleted items to be removed from all system modules, so that there is no data inconsistency across the application.

#### Acceptance Criteria

1. WHEN a fee is deleted, THE System SHALL remove it from the Billing_Module, Reports_Module, and any other module displaying fees
2. WHEN a prescription is deleted, THE System SHALL remove it from the Pharmacy_Module, Reports_Module, and any other module displaying prescriptions
3. WHEN a bill is deleted, THE System SHALL remove it from the Billing_Module, Reports_Module, and any other module displaying bills
4. WHEN a user navigates to any module after deletion, THE System SHALL display updated data without the deleted items
5. WHERE real-time updates are supported, THE System SHALL immediately reflect deletions across all connected clients

### Requirement 7: Data Integrity and Validation

**User Story:** As a system administrator, I want to ensure data integrity is maintained during hard delete operations, so that the database remains consistent and valid.

#### Acceptance Criteria

1. WHEN a hard delete operation is performed, THE System SHALL verify that all related records are identified before deletion
2. BEFORE executing a hard delete, THE System SHALL check for any external references or dependencies
3. IF external dependencies exist, THEN THE System SHALL either delete them or prevent the deletion with a clear error message
4. AFTER a hard delete operation completes, THE System SHALL verify that no orphaned records remain
5. THE System SHALL maintain database constraints and relationships after deletion

### Requirement 8: Audit Logging and Traceability

**User Story:** As a compliance officer, I want all hard delete operations to be logged, so that I can maintain an audit trail for regulatory compliance.

#### Acceptance Criteria

1. WHEN a fee, prescription, or bill is hard deleted, THE Audit_Logger SHALL record the deletion event
2. THE Audit_Log entry SHALL include the timestamp, user ID, item type, item ID, and deleted item details
3. THE Audit_Log entry SHALL include the reason for deletion if provided by the user
4. THE System SHALL prevent modification or deletion of audit log entries
5. THE System SHALL provide a way to retrieve audit logs for compliance and investigation purposes

### Requirement 9: User Confirmation for Hard Delete

**User Story:** As a clinic administrator, I want to confirm before performing a hard delete, so that accidental deletions are prevented.

#### Acceptance Criteria

1. WHEN a user initiates a hard delete from the patient profile, THE System SHALL display a confirmation dialog
2. THE confirmation dialog SHALL clearly state what will be deleted and that the action is permanent
3. THE confirmation dialog SHALL show the item details (fee amount, prescription name, bill number, etc.)
4. IF the user confirms, THE System SHALL proceed with the hard delete
5. IF the user cancels, THE System SHALL abort the deletion and preserve all data

### Requirement 10: Error Handling and Recovery

**User Story:** As a system administrator, I want errors during hard delete to be handled gracefully, so that the system remains stable and data is protected.

#### Acceptance Criteria

1. IF a hard delete operation fails, THEN THE System SHALL rollback all changes and restore the database to its previous state
2. WHEN a deletion fails, THE System SHALL display a clear error message to the user
3. THE error message SHALL explain why the deletion failed and suggest corrective actions
4. THE System SHALL log all deletion failures with full error details for debugging
5. IF a partial deletion occurs, THEN THE System SHALL detect this and trigger a recovery process

### Requirement 11: Performance and Scalability

**User Story:** As a system administrator, I want hard delete operations to complete efficiently, so that the system remains responsive even with large datasets.

#### Acceptance Criteria

1. WHEN deleting a fee with related records, THE System SHALL complete the operation within 2 seconds
2. WHEN deleting a prescription with related records, THE System SHALL complete the operation within 2 seconds
3. WHEN deleting a bill with related records, THE System SHALL complete the operation within 2 seconds
4. THE System SHALL use database transactions to ensure atomicity of multi-record deletions
5. THE System SHALL optimize queries to minimize database load during cascade deletions

### Requirement 12: Soft Delete Migration (Optional)

**User Story:** As a system administrator, I want to optionally migrate from soft delete to hard delete, so that the system can transition to permanent deletion strategy.

#### Acceptance Criteria

1. WHERE the system currently uses soft delete flags, THE System SHALL provide a migration utility
2. THE migration utility SHALL identify all soft-deleted records
3. THE migration utility SHALL allow selective hard deletion of soft-deleted records
4. THE System SHALL create backups before executing bulk hard deletes
5. THE System SHALL provide a report of all records that were hard deleted during migration

