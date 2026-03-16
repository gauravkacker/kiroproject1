# Implementation Plan: WhatsApp Message Parser to Google Sheet Integration

## Overview

This implementation plan breaks down the WhatsApp Message Parser feature into discrete, incremental coding tasks. The feature adds WhatsApp message parsing capability to the Online Appointments settings, allowing users to extract appointment details from messages and automatically append them to a Google Sheet. The implementation follows a layered approach: core parsing services first, then Google Sheets integration, then UI, then storage and logging, and finally integration testing.

## Tasks

- [x] 1. Set up project structure and core interfaces
  - Create `src/lib/whatsapp-parser.ts` with TypeScript interfaces and type definitions
  - Create `src/lib/whatsapp-validator.ts` with validation interfaces
  - Create `src/lib/date-time-parser.ts` with date/time parsing interfaces
  - Create `src/lib/google-sheets-service.ts` with Google Sheets interfaces
  - Create `src/lib/db/whatsapp-parser-storage.ts` with storage interfaces
  - Define all TypeScript types and interfaces for the feature
  - _Requirements: 2.1, 5.1, 8.1_

- [x] 2. Implement message normalization and phone number extraction
  - [x] 2.1 Implement message normalization function
    - Remove extra whitespace, line breaks, emojis, and special characters
    - Convert to lowercase and trim
    - _Requirements: 12.1, 12.5_
  
  - [ ]* 2.2 Write property test for message normalization idempotence
    - **Property 11: Message Normalization Idempotence**
    - **Validates: Requirements 12.1, 12.5**
  
  - [x] 2.3 Implement phone number extraction function
    - Extract 10-digit phone numbers with or without country codes
    - Handle multiple phone numbers (select longest valid)
    - Return as 10-digit string without formatting
    - _Requirements: 2.5, 2.6, 12.2_
  
  - [ ]* 2.4 Write property test for phone number normalization
    - **Property 2: Phone Number Normalization**
    - **Validates: Requirements 2.5, 2.6**

- [x] 3. Implement date format parsing
  - [x] 3.1 Implement date parsing function supporting multiple formats
    - Support DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-MMM-YYYY formats
    - Convert all formats to YYYY-MM-DD
    - Validate dates are today or in future
    - Handle multiple dates (select first valid future date)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 12.3_
  
  - [ ]* 3.2 Write property test for date format conversion round-trip
    - **Property 3: Date Format Conversion Round-Trip**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
  
  - [ ]* 3.3 Write unit tests for date parsing edge cases
    - Test past date rejection
    - Test future date acceptance
    - Test invalid date format handling
    - _Requirements: 3.5, 5.3_

- [x] 4. Implement time format parsing
  - [x] 4.1 Implement time parsing function supporting multiple formats
    - Support HH:MM, H:MM, HH:MM AM/PM, H:MM AM/PM formats
    - Convert all formats to HH:MM 24-hour format
    - Handle multiple times (select first valid time)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 12.4_
  
  - [ ]* 4.2 Write property test for time format conversion round-trip
    - **Property 4: Time Format Conversion Round-Trip**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**
  
  - [ ]* 4.3 Write unit tests for time parsing edge cases
    - Test valid time ranges (00:00-23:59)
    - Test invalid time format handling
    - _Requirements: 4.5_

- [x] 5. Implement WhatsApp message parser
  - [x] 5.1 Implement main parseWhatsAppMessage function
    - Normalize message
    - Extract name, phone, date, time, optional service/notes
    - Return ParsedAppointment or error
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
  
  - [ ]* 5.2 Write property test for parsing idempotence
    - **Property 1: Parsing Idempotence**
    - **Validates: Requirements 2.1, 2.4, 12.1**
  
  - [ ]* 5.3 Write unit tests for message parsing
    - Test structured data extraction: "Name: John, Phone: 9876543210, Date: 15-03-2026, Time: 2:30 PM"
    - Test semi-structured data extraction: "Book John 9876543210 15-03-2026 2:30 PM"
    - Test free-form text extraction
    - Test empty message error handling
    - Test message with no parseable data
    - _Requirements: 2.2, 2.3, 2.4, 7.1_

- [x] 6. Implement validation service
  - [x] 6.1 Implement validateParsedAppointment function
    - Validate name (non-empty, at least 2 characters)
    - Validate phone (exactly 10 digits)
    - Validate date (valid future date)
    - Validate time (valid HH:MM format)
    - Return specific error messages for each field
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  
  - [ ]* 6.2 Write property test for validation determinism
    - **Property 5: Validation Determinism**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**
  
  - [ ]* 6.3 Write property test for future date enforcement
    - **Property 6: Future Date Enforcement**
    - **Validates: Requirements 5.3**
  
  - [ ]* 6.4 Write property test for phone validation strictness
    - **Property 7: Phone Validation Strictness**
    - **Validates: Requirements 5.2**
  
  - [ ]* 6.5 Write unit tests for validation edge cases
    - Test name validation (empty, too short, valid)
    - Test phone validation (9 digits, 11 digits, 10 digits)
    - Test date validation (past, future, invalid)
    - Test time validation (invalid format, valid format)
    - Test all fields present and valid
    - Test missing required fields
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [x] 7. Checkpoint - Ensure all parsing and validation tests pass
  - Ensure all unit tests and property tests pass for parsing and validation
  - Ensure no console errors
  - Ask the user if questions arise

- [x] 8. Implement Google Sheets append service
  - [x] 8.1 Implement appendToGoogleSheet function
    - Format ParsedAppointment to match Google Sheet columns
    - Append row to configured Google Sheet
    - Handle authentication and errors
    - Return specific error messages
    - _Requirements: 6.1, 6.2, 6.5_
  
  - [ ]* 8.2 Write property test for data integrity on append
    - **Property 8: Data Integrity on Append**
    - **Validates: Requirements 6.1, 6.2, 6.5**
  
  - [ ]* 8.3 Write unit tests for Google Sheets append
    - Test successful append with valid data
    - Test append with invalid sheet ID
    - Test data formatting matches Google Sheet columns
    - Test timestamp generation
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 9. Implement parsing logs storage service
  - [x] 9.1 Implement addParsingLog function
    - Store parsing log with timestamp, message, results
    - Enforce 20-log limit per clinic
    - Support multi-clinic isolation
    - _Requirements: 8.4, 8.5, 8.6, 9.1, 9.2, 9.3, 9.4_
  
  - [x] 9.2 Implement getParsingLogs function
    - Retrieve logs for current clinic
    - Support limit parameter
    - _Requirements: 8.4, 8.5, 8.6_
  
  - [x] 9.3 Implement clearParsingLogs function
    - Clear logs for current clinic
    - _Requirements: 8.4_
  
  - [ ]* 9.4 Write property test for multi-clinic isolation
    - **Property 9: Multi-Clinic Isolation**
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.4**
  
  - [ ]* 9.5 Write property test for log limit enforcement
    - **Property 10: Log Limit Enforcement**
    - **Validates: Requirements 8.4**
  
  - [ ]* 9.6 Write unit tests for parsing logs storage
    - Test log creation and retrieval
    - Test log limit enforcement (max 20)
    - Test multi-clinic isolation
    - Test log clearing
    - Test log persistence across page reloads
    - _Requirements: 8.4, 8.5, 8.6, 9.1, 9.2, 9.3, 9.4_

- [x] 10. Checkpoint - Ensure all storage and validation tests pass
  - Ensure all unit tests and property tests pass for storage
  - Ensure no console errors
  - Ask the user if questions arise

- [x] 11. Add WhatsApp parser UI to settings page
  - [x] 11.1 Modify settings page to add WhatsApp parser as Option 2
    - Add radio button/toggle for WhatsApp parser option
    - Show/hide WhatsApp parser section based on selection
    - _Requirements: 1.1, 1.2, 11.1_
  
  - [x] 11.2 Implement WhatsApp parser UI component
    - Add textarea for message input
    - Add "Parse Message" button
    - Add results display area
    - Add "Confirm and Append to Sheet" button
    - Add parsing logs display
    - _Requirements: 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8_
  
  - [x] 11.3 Implement WhatsApp parser settings storage
    - Store whatsappParserEnabled state in localStorage
    - Store whatsappParserGoogleSheetId in localStorage
    - Load settings on page load
    - _Requirements: 1.3, 1.4, 1.5_

- [x] 12. Implement WhatsApp parser UI functionality
  - [x] 12.1 Implement parse message button handler
    - Call parseWhatsAppMessage function
    - Display extracted appointment details
    - Display error messages if parsing fails
    - _Requirements: 2.1, 7.1, 8.1, 8.2, 8.3_
  
  - [x] 12.2 Implement confirm and append button handler
    - Call validateParsedAppointment function
    - Call appendToGoogleSheet function
    - Display confirmation or error message
    - Add log entry to parsing logs
    - _Requirements: 5.1, 6.1, 6.2, 8.1, 8.2, 8.3_
  
  - [x] 12.3 Implement parsing logs display
    - Fetch and display recent parsing logs
    - Show timestamp, message, result, and errors
    - _Requirements: 8.4, 8.5, 8.6_

- [x] 13. Implement multi-clinic support
  - [x] 13.1 Update settings storage to support multi-clinic
    - Store settings per clinic ID
    - Load correct settings when clinic changes
    - _Requirements: 9.1, 9.2, 9.3, 9.4_
  
  - [x] 13.2 Update parsing logs storage to support multi-clinic
    - Store logs per clinic ID
    - Prevent cross-clinic data mixing
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 14. Implement Google Sheet sync integration
  - [x] 14.1 Verify existing Google Sheet sync detects appended rows
    - Ensure sync system reads new rows appended by parser
    - Ensure sync creates appointments using existing logic
    - _Requirements: 10.1, 10.2, 10.3_
  
  - [x] 14.2 Verify appointments created from parsed data match Option 1
    - Test that parsed appointments create identical appointments to direct Google Sheet entry
    - _Requirements: 10.4_

- [x] 15. Implement sync integration consistency property test
  - [x]* 15.1 Write property test for sync integration consistency
    - **Property 15: Sync Integration Consistency**
    - **Validates: Requirements 10.1, 10.2, 10.4**

- [x] 16. Comprehensive integration testing
  - [x]* 16.1 Write integration tests for full parsing flow
    - Test parse → validate → append → sync flow
    - Test error handling at each step
    - Test multi-clinic scenarios
    - Test concurrent parsing operations
    - Test localStorage persistence across page reloads
    - _Requirements: 2.1, 5.1, 6.1, 8.1, 9.1, 10.1_

- [x] 17. Final checkpoint - Ensure all tests pass
  - Ensure all unit tests, property tests, and integration tests pass
  - Ensure no console errors
  - Verify feature works end-to-end
  - Ask the user if questions arise

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties across all inputs
- Unit tests validate specific examples and edge cases
- Checkpoints ensure incremental validation and catch issues early
- All code should be written in TypeScript for type safety
- Use existing patterns from the codebase (e.g., localStorage usage, error handling)
- Ensure multi-clinic support is maintained throughout implementation
- Integration with existing Google Sheet sync requires no changes to sync logic
