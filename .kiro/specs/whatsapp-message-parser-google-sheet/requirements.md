# Requirements Document

## Introduction

This feature adds WhatsApp message parsing capability to the Online Appointments settings as Option 2 (alongside the existing Google Sheet integration as Option 1). Users can enable WhatsApp message parsing to automatically extract appointment details from WhatsApp messages, validate the data, and append it to a Google Sheet. The existing Google Sheet sync then automatically creates appointments from the parsed data. This provides a zero-infrastructure solution for appointment booking without requiring a bot, server, or webhook costs.

## Glossary

- **WhatsApp_Parser**: A utility that extracts appointment details from WhatsApp message text
- **Online_Appointments_Settings**: The settings page where users configure appointment intake methods (src/app/settings/online-appointments/page.tsx)
- **Google_Sheet**: A spreadsheet where appointment data is stored and synced (Option 1 and destination for parsed data)
- **Parsed_Appointment**: An appointment object extracted from WhatsApp message text containing name, phone, date, time, and optional service/notes
- **Validation**: The process of verifying that extracted appointment data is complete and in correct format
- **Google_Sheet_Sync**: The existing system that reads from Google Sheet and creates appointments (src/lib/google-sheets-sync.ts)
- **Appointment_Details**: The core information needed to create an appointment: patient name, phone number, appointment date, appointment time, and optional service/notes
- **Message_Format**: The structure of WhatsApp messages that the parser can extract data from
- **Parsing_Status**: The result of parsing a message, indicating success or specific error encountered
- **Clinic_Configuration**: Settings specific to each clinic including Google Sheet ID and WhatsApp parser settings

## Requirements

### Requirement 1: Enable WhatsApp Parser in Settings

**User Story:** As a clinic administrator, I want to enable WhatsApp message parsing in the Online Appointments settings, so that I can use WhatsApp as an appointment intake method.

#### Acceptance Criteria

1. THE Online_Appointments_Settings page SHALL display WhatsApp_Parser as Option 2 (after Google_Sheet as Option 1)
2. WHEN the user selects WhatsApp_Parser option, THE system SHALL display a toggle to enable/disable WhatsApp parsing
3. WHEN WhatsApp_Parser is enabled, THE system SHALL require the user to provide a Google_Sheet ID
4. THE system SHALL store the WhatsApp_Parser enabled state in localStorage under the clinic's configuration
5. WHEN the user saves settings, THE system SHALL persist the WhatsApp_Parser configuration to localStorage

### Requirement 2: Parse WhatsApp Messages to Extract Appointment Details

**User Story:** As a clinic user, I want to parse WhatsApp messages to extract appointment details, so that I can quickly create appointments without manual data entry.

#### Acceptance Criteria

1. THE WhatsApp_Parser SHALL extract Appointment_Details from WhatsApp message text: patient name, phone number, appointment date, appointment time, and optional service/notes
2. WHEN a message contains structured data (e.g., "Name: John, Phone: 9876543210, Date: 15-03-2026, Time: 2:30 PM"), THE WhatsApp_Parser SHALL extract all fields
3. WHEN a message contains semi-structured data (e.g., "Book John 9876543210 15-03-2026 2:30 PM"), THE WhatsApp_Parser SHALL extract all fields
4. WHEN a message contains free-form text with appointment details, THE WhatsApp_Parser SHALL attempt to extract Appointment_Details
5. THE WhatsApp_Parser SHALL handle phone numbers with or without country codes and formatting (e.g., 9876543210, +91-9876543210, +919876543210)
6. THE WhatsApp_Parser SHALL extract phone numbers as 10-digit numbers without country code or formatting

### Requirement 3: Support Multiple Date Formats

**User Story:** As a clinic user, I want the parser to recognize multiple date formats, so that I don't need to standardize message formatting.

#### Acceptance Criteria

1. THE WhatsApp_Parser SHALL recognize and parse DD-MM-YYYY date format (e.g., 15-03-2026)
2. THE WhatsApp_Parser SHALL recognize and parse DD/MM/YYYY date format (e.g., 15/03/2026)
3. THE WhatsApp_Parser SHALL recognize and parse YYYY-MM-DD date format (e.g., 2026-03-15)
4. THE WhatsApp_Parser SHALL recognize and parse DD-MMM-YYYY date format (e.g., 15-Mar-2026)
5. THE WhatsApp_Parser SHALL convert all recognized date formats to YYYY-MM-DD format for storage
6. WHEN a date format is not recognized, THE WhatsApp_Parser SHALL return a parsing error indicating invalid date format

### Requirement 4: Support Multiple Time Formats

**User Story:** As a clinic user, I want the parser to recognize multiple time formats, so that messages can use different time notations.

#### Acceptance Criteria

1. THE WhatsApp_Parser SHALL recognize and parse HH:MM time format (e.g., 14:30)
2. THE WhatsApp_Parser SHALL recognize and parse H:MM time format (e.g., 2:30)
3. THE WhatsApp_Parser SHALL recognize and parse HH:MM AM/PM time format (e.g., 2:30 PM)
4. THE WhatsApp_Parser SHALL recognize and parse H:MM AM/PM time format (e.g., 2:30 PM)
5. THE WhatsApp_Parser SHALL convert all recognized time formats to HH:MM 24-hour format for storage
6. WHEN a time format is not recognized, THE WhatsApp_Parser SHALL return a parsing error indicating invalid time format

### Requirement 5: Validate Extracted Appointment Data

**User Story:** As a clinic user, I want the system to validate parsed appointment data before appending to Google Sheet, so that invalid appointments are not created.

#### Acceptance Criteria

1. THE Validation system SHALL verify that patient name is present and not empty
2. THE Validation system SHALL verify that phone number is present and is exactly 10 digits
3. THE Validation system SHALL verify that appointment date is present and is a valid future date (not in the past)
4. THE Validation system SHALL verify that appointment time is present and is in valid HH:MM format
5. WHEN any required field is missing or invalid, THE Validation system SHALL return a specific error message indicating which field failed validation
6. WHEN all required fields are valid, THE Validation system SHALL mark the Parsed_Appointment as valid

### Requirement 6: Auto-Append Parsed Appointments to Google Sheet

**User Story:** As a clinic user, I want parsed appointments to be automatically appended to the Google Sheet, so that they are available for the sync system to create appointments.

#### Acceptance Criteria

1. WHEN a Parsed_Appointment is validated successfully, THE system SHALL append it to the Google_Sheet in the same format as Option 1 (Google_Sheet)
2. THE system SHALL append the appointment data in the correct column order matching the existing Google_Sheet format
3. WHEN appending to Google_Sheet fails, THE system SHALL return a specific error message indicating the failure reason
4. WHEN appending to Google_Sheet succeeds, THE system SHALL display a confirmation message to the user
5. THE system SHALL use the same Google_Sheet ID configured in the Online_Appointments_Settings

### Requirement 7: Handle Parsing Errors Gracefully

**User Story:** As a clinic user, I want clear error messages when parsing fails, so that I can understand what went wrong and correct the message.

#### Acceptance Criteria

1. WHEN WhatsApp_Parser encounters an unparseable message, THE system SHALL return a specific error message indicating what could not be parsed
2. WHEN Validation fails, THE system SHALL return a specific error message indicating which field failed and why
3. WHEN Google_Sheet append fails, THE system SHALL return a specific error message indicating the failure reason
4. THE system SHALL NOT create an appointment if any step (parsing, validation, or appending) fails
5. THE system SHALL display error messages in a user-friendly format in the UI

### Requirement 8: Display Parsing Status and Logs

**User Story:** As a clinic user, I want to see the status of parsing operations and view logs, so that I can track which messages were successfully parsed and which failed.

#### Acceptance Criteria

1. THE system SHALL display a parsing status message after each parse attempt (success or failure)
2. THE system SHALL show the extracted Appointment_Details when parsing succeeds
3. THE system SHALL show a specific error message when parsing fails
4. THE system SHALL maintain a log of recent parsing operations (last 10-20 operations)
5. THE system SHALL display the log in the WhatsApp_Parser UI section
6. THE system SHALL include timestamp, message content, parsing result, and any error details in the log

### Requirement 9: Support Multi-Clinic Setup

**User Story:** As a multi-clinic administrator, I want each clinic to have separate WhatsApp parser settings and Google Sheet, so that clinic data remains isolated.

#### Acceptance Criteria

1. THE system SHALL store WhatsApp_Parser settings per clinic in localStorage
2. WHEN a user switches clinics, THE system SHALL load the WhatsApp_Parser settings for the selected clinic
3. WHEN a user parses a message, THE system SHALL append to the Google_Sheet ID configured for the current clinic
4. THE system SHALL prevent cross-clinic data mixing when parsing and appending appointments

### Requirement 10: Integrate with Existing Google Sheet Sync

**User Story:** As a clinic user, I want parsed appointments to be automatically created as appointments in the system, so that the workflow is seamless.

#### Acceptance Criteria

1. WHEN an appointment is appended to Google_Sheet via WhatsApp_Parser, THE existing Google_Sheet_Sync SHALL detect and process the new row
2. THE Google_Sheet_Sync SHALL create an appointment from the parsed data using the same logic as Option 1
3. THE system SHALL NOT require any additional configuration or manual steps for the sync to work
4. WHEN Google_Sheet_Sync creates an appointment from parsed data, THE appointment SHALL be identical to one created from Option 1 (Google_Sheet)

### Requirement 11: Provide WhatsApp Message Parser UI

**User Story:** As a clinic user, I want a user-friendly interface to paste and parse WhatsApp messages, so that I can easily extract appointment details.

#### Acceptance Criteria

1. THE Online_Appointments_Settings page SHALL display a WhatsApp_Parser section when WhatsApp_Parser option is selected
2. THE WhatsApp_Parser section SHALL include a text area for pasting WhatsApp messages
3. THE WhatsApp_Parser section SHALL include a "Parse Message" button to trigger parsing
4. THE WhatsApp_Parser section SHALL display parsing results (success or error) below the text area
5. THE WhatsApp_Parser section SHALL display extracted Appointment_Details when parsing succeeds
6. THE WhatsApp_Parser section SHALL include a "Confirm and Append to Sheet" button to append validated data
7. THE WhatsApp_Parser section SHALL display a confirmation message after successful append
8. THE WhatsApp_Parser section SHALL display recent parsing logs for reference

### Requirement 12: Handle Edge Cases in Message Parsing

**User Story:** As a clinic user, I want the parser to handle various message formats and edge cases, so that it works with real-world WhatsApp messages.

#### Acceptance Criteria

1. WHEN a message contains extra whitespace or line breaks, THE WhatsApp_Parser SHALL normalize the text before parsing
2. WHEN a message contains multiple phone numbers, THE WhatsApp_Parser SHALL attempt to identify the correct one (longest valid 10-digit number)
3. WHEN a message contains multiple dates, THE WhatsApp_Parser SHALL attempt to identify the correct one (first valid future date)
4. WHEN a message contains multiple times, THE WhatsApp_Parser SHALL attempt to identify the correct one (first valid time)
5. WHEN a message contains special characters or emojis, THE WhatsApp_Parser SHALL ignore them and extract relevant data
6. WHEN a message is empty or contains no parseable data, THE WhatsApp_Parser SHALL return a clear error message

