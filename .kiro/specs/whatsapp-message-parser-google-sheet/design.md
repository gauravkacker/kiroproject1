# Design Document: WhatsApp Message Parser to Google Sheet Integration

## Overview

The WhatsApp Message Parser feature enables clinic administrators to parse appointment details directly from WhatsApp messages and automatically append them to a Google Sheet. This creates a seamless workflow where:

1. User pastes a WhatsApp message into the parser UI
2. System extracts appointment details (name, phone, date, time)
3. System validates the extracted data
4. System appends valid data to the configured Google Sheet
5. Existing Google Sheet Sync automatically creates appointments

This provides a zero-infrastructure solution for appointment booking without requiring bots, servers, or webhook costs.

### Key Design Principles

- **Non-invasive Integration**: Adds WhatsApp parser as Option 2 alongside existing Google Sheet integration (Option 1)
- **Seamless Workflow**: Parsed data flows directly to Google Sheet, leveraging existing sync infrastructure
- **Multi-Clinic Support**: Each clinic maintains separate parser settings and Google Sheet configuration
- **Graceful Error Handling**: Clear, specific error messages for parsing, validation, and append failures
- **Audit Trail**: Maintains logs of parsing operations for troubleshooting and compliance

## Architecture

### System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    WhatsApp Message Parser Flow                 │
└─────────────────────────────────────────────────────────────────┘

User Input (WhatsApp Message)
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 1. Message Normalization                                        │
│    - Remove extra whitespace                                    │
│    - Handle line breaks                                         │
│    - Remove emojis/special chars                                │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Data Extraction (whatsapp-parser.ts)                         │
│    - Extract name                                               │
│    - Extract phone (10-digit)                                   │
│    - Extract date (multiple formats)                            │
│    - Extract time (multiple formats)                            │
│    - Extract optional service/notes                             │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Validation (whatsapp-validator.ts)                           │
│    - Name: non-empty                                            │
│    - Phone: exactly 10 digits                                   │
│    - Date: valid future date                                    │
│    - Time: valid HH:MM format                                   │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─ INVALID ──────────────────────────────────────────┐
         │                                                    │
         │                                    Display Error Message
         │                                    Log to Parsing Logs
         │
         ├─ VALID ────────────────────────────────────────────┐
         │                                                    │
         ▼                                                    │
┌─────────────────────────────────────────────────────────────────┐
│ 4. Google Sheet Append (google-sheets-service.ts)               │
│    - Format data to match Google Sheet columns                  │
│    - Append row to configured Google Sheet                      │
│    - Handle append errors                                       │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─ APPEND FAILED ────────────────────────────────────┐
         │                                                    │
         │                                    Display Error Message
         │                                    Log to Parsing Logs
         │
         ├─ APPEND SUCCESS ───────────────────────────────────┐
         │                                                    │
         ▼                                                    │
┌─────────────────────────────────────────────────────────────────┐
│ 5. Existing Google Sheet Sync (google-sheets-sync.ts)           │
│    - Detects new row in Google Sheet                            │
│    - Creates appointment using existing logic                   │
│    - Maintains deduplication                                    │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
    Appointment Created
```

### Component Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│              Online Appointments Settings Page                  │
│         (src/app/settings/online-appointments/page.tsx)         │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─ Option 1: Google Sheet Integration (existing)
         │
         └─ Option 2: WhatsApp Message Parser (new)
                │
                ├─ WhatsApp Parser UI Component
                │  ├─ Message Input Textarea
                │  ├─ Parse Button
                │  ├─ Results Display
                │  ├─ Confirm & Append Button
                │  └─ Parsing Logs
                │
                └─ Backend Services
                   ├─ whatsapp-parser.ts (extraction)
                   ├─ whatsapp-validator.ts (validation)
                   ├─ date-time-parser.ts (format parsing)
                   ├─ google-sheets-service.ts (append)
                   └─ whatsapp-parser-storage.ts (logs)
```

### Multi-Clinic Architecture

```
localStorage
├─ onlineAppointmentsSettings (per clinic)
│  ├─ googleSheetLink
│  ├─ autoSyncEnabled
│  ├─ syncInterval
│  ├─ whatsappParserEnabled (new)
│  ├─ whatsappParserGoogleSheetId (new)
│  └─ lastSyncTime
│
└─ whatsappParserLogs (per clinic) (new)
   ├─ clinic_id_1
   │  └─ [parsing logs array]
   └─ clinic_id_2
      └─ [parsing logs array]
```

## Components and Interfaces

### 1. WhatsApp Parser Service (`src/lib/whatsapp-parser.ts`)

**Purpose**: Extract appointment details from WhatsApp message text

**Key Functions**:

```typescript
interface ParsedAppointment {
  name: string;
  phone: string;        // 10-digit format
  date: string;         // YYYY-MM-DD format
  time: string;         // HH:MM format
  service?: string;     // Optional
  notes?: string;       // Optional
}

interface ParsingResult {
  success: boolean;
  data?: ParsedAppointment;
  error?: string;
}

function parseWhatsAppMessage(message: string): ParsingResult
function extractName(text: string): string | null
function extractPhone(text: string): string | null
function extractDate(text: string): string | null
function extractTime(text: string): string | null
function normalizeMessage(message: string): string
```

**Extraction Strategy**:
- Normalize message (remove extra whitespace, emojis, special chars)
- Use regex patterns to identify structured data (key:value pairs)
- Fall back to pattern matching for semi-structured data
- Extract longest valid 10-digit phone number
- Extract first valid future date
- Extract first valid time

### 2. Date/Time Parser Service (`src/lib/date-time-parser.ts`)

**Purpose**: Parse multiple date and time formats

**Key Functions**:

```typescript
interface DateParseResult {
  success: boolean;
  date?: string;        // YYYY-MM-DD format
  error?: string;
}

interface TimeParseResult {
  success: boolean;
  time?: string;        // HH:MM format
  error?: string;
}

function parseDate(dateStr: string): DateParseResult
function parseTime(timeStr: string): TimeParseResult
function isValidFutureDate(date: string): boolean
function isValidTimeFormat(time: string): boolean
```

**Supported Formats**:
- Dates: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-MMM-YYYY
- Times: HH:MM, H:MM, HH:MM AM/PM, H:MM AM/PM

### 3. Validation Service (`src/lib/whatsapp-validator.ts`)

**Purpose**: Validate extracted appointment data

**Key Functions**:

```typescript
interface ValidationResult {
  valid: boolean;
  errors: string[];     // Specific error messages
}

function validateParsedAppointment(data: ParsedAppointment): ValidationResult
function validateName(name: string): { valid: boolean; error?: string }
function validatePhone(phone: string): { valid: boolean; error?: string }
function validateDate(date: string): { valid: boolean; error?: string }
function validateTime(time: string): { valid: boolean; error?: string }
```

**Validation Rules**:
- Name: non-empty, at least 2 characters
- Phone: exactly 10 digits
- Date: valid date, not in past
- Time: valid HH:MM format, 00:00-23:59

### 4. Google Sheets Service (`src/lib/google-sheets-service.ts`)

**Purpose**: Append parsed appointments to Google Sheet

**Key Functions**:

```typescript
interface AppendResult {
  success: boolean;
  message: string;
  error?: string;
}

async function appendToGoogleSheet(
  googleSheetUrl: string,
  appointment: ParsedAppointment
): Promise<AppendResult>

async function appendRowToSheet(
  spreadsheetId: string,
  values: string[]
): Promise<AppendResult>
```

**Implementation Details**:
- Uses Google Sheets API (via googleapis library)
- Formats data to match existing Google Sheet columns
- Handles authentication and error cases
- Returns specific error messages for debugging

### 5. Parser Storage Service (`src/lib/db/whatsapp-parser-storage.ts`)

**Purpose**: Store and retrieve parsing logs

**Key Functions**:

```typescript
interface ParsingLog {
  id: string;
  timestamp: string;
  message: string;
  result: ParsingResult;
  validationResult?: ValidationResult;
  appendResult?: AppendResult;
  clinicId: string;
}

function addParsingLog(log: ParsingLog): void
function getParsingLogs(clinicId: string, limit?: number): ParsingLog[]
function clearParsingLogs(clinicId: string): void
```

**Storage Strategy**:
- Store in localStorage under `whatsappParserLogs_{clinicId}`
- Keep last 20 logs per clinic
- Include timestamp, message, and all results
- Auto-cleanup of old logs

## Data Models

### ParsedAppointment

```typescript
{
  name: string;           // "John Doe"
  phone: string;          // "9876543210" (10 digits, no formatting)
  date: string;           // "2026-03-15" (YYYY-MM-DD)
  time: string;           // "14:30" (HH:MM 24-hour)
  service?: string;       // "Consultation" (optional)
  notes?: string;         // "Follow-up" (optional)
}
```

### Google Sheet Row Format

```
Timestamp | Name | Mobile | Date | Session | Time | Status
2026-03-15T10:30:00 | John Doe | 9876543210 | 2026-03-15 | Morning | 14:30 | Confirmed
```

**Mapping**:
- ParsedAppointment.name → Name
- ParsedAppointment.phone → Mobile
- ParsedAppointment.date → Date
- "Morning" or "Evening" (derived from time) → Session
- ParsedAppointment.time → Time
- "Confirmed" → Status (always)
- Current timestamp → Timestamp

### Settings Storage

```typescript
{
  googleSheetLink: string;
  autoSyncEnabled: boolean;
  syncInterval: number;
  lastSyncTime: string;
  whatsappParserEnabled: boolean;        // NEW
  whatsappParserGoogleSheetId: string;   // NEW
}
```

## Error Handling

### Parsing Errors

| Error | Message | User Action |
|-------|---------|-------------|
| Empty message | "Please enter a message to parse" | Paste a message |
| No data found | "Could not extract appointment details from message" | Rephrase message |
| Invalid date | "Date format not recognized. Use DD-MM-YYYY or similar" | Correct date format |
| Invalid time | "Time format not recognized. Use HH:MM or similar" | Correct time format |
| Invalid phone | "Phone number must be 10 digits" | Correct phone number |

### Validation Errors

| Error | Message | User Action |
|-------|---------|-------------|
| Missing name | "Patient name is required" | Add name to message |
| Missing phone | "Phone number is required" | Add phone to message |
| Invalid phone | "Phone must be exactly 10 digits" | Correct phone format |
| Missing date | "Appointment date is required" | Add date to message |
| Past date | "Date must be today or in the future" | Use future date |
| Missing time | "Appointment time is required" | Add time to message |
| Invalid time | "Time must be in HH:MM format" | Correct time format |

### Append Errors

| Error | Message | User Action |
|-------|---------|-------------|
| Invalid sheet ID | "Google Sheet ID is invalid" | Check settings |
| Sheet not found | "Could not access Google Sheet" | Verify sheet is shared |
| Auth failed | "Authentication failed. Check sheet permissions" | Re-share sheet |
| Network error | "Network error. Please try again" | Check connection |

## Testing Strategy

### Dual Testing Approach

The feature requires both unit tests and property-based tests for comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property Tests**: Verify universal properties across all inputs
- Together: Comprehensive coverage (unit tests catch concrete bugs, property tests verify general correctness)

### Unit Testing

**Parser Tests** (specific examples and edge cases):
- Test extraction of structured data: "Name: John, Phone: 9876543210, Date: 15-03-2026, Time: 2:30 PM"
- Test extraction of semi-structured data: "Book John 9876543210 15-03-2026 2:30 PM"
- Test extraction of free-form text with appointment details
- Test phone number normalization: 9876543210, +91-9876543210, +919876543210
- Test handling of multiple phone numbers (select longest valid)
- Test handling of multiple dates (select first valid future)
- Test handling of multiple times (select first valid)
- Test whitespace and emoji handling: "John 😊 9876543210 15-03-2026 2:30 PM"
- Test empty message error handling
- Test message with no parseable data

**Date/Time Parser Tests** (specific examples):
- Test DD-MM-YYYY format: "15-03-2026"
- Test DD/MM/YYYY format: "15/03/2026"
- Test YYYY-MM-DD format: "2026-03-15"
- Test DD-MMM-YYYY format: "15-Mar-2026"
- Test HH:MM format: "14:30"
- Test H:MM format: "2:30"
- Test HH:MM AM/PM format: "2:30 PM"
- Test H:MM AM/PM format: "2:30 PM"
- Test invalid date formats
- Test invalid time formats
- Test past date rejection
- Test future date acceptance

**Validator Tests** (specific examples):
- Test name validation: empty, too short, valid
- Test phone validation: 9 digits, 11 digits, 10 digits (valid)
- Test date validation: past date, future date, invalid date
- Test time validation: invalid format, valid format
- Test all fields present and valid
- Test missing required fields

**Google Sheets Service Tests** (specific examples):
- Test successful append with valid data
- Test append with invalid sheet ID
- Test append with network error
- Test data formatting matches Google Sheet columns
- Test timestamp generation

**Storage Tests** (specific examples):
- Test log creation and retrieval
- Test log limit enforcement (max 20)
- Test multi-clinic isolation
- Test log clearing
- Test log persistence across page reloads

### Property-Based Testing

Property-based tests will be implemented using the project's PBT library (minimum 100 iterations per test):

**Property 1: Parsing Idempotence**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 1: Parsing Idempotence
- For any WhatsApp message, parsing it multiple times should produce identical results

**Property 2: Phone Number Normalization**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 2: Phone Number Normalization
- For any phone number with or without country code and formatting, extract exactly 10 digits

**Property 3: Date Format Conversion Round-Trip**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 3: Date Format Conversion Round-Trip
- For any date in supported format, convert to YYYY-MM-DD and back preserves the date

**Property 4: Time Format Conversion Round-Trip**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 4: Time Format Conversion Round-Trip
- For any time in supported format, convert to HH:MM 24-hour and back preserves the time

**Property 5: Validation Determinism**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 5: Validation Determinism
- For any parsed appointment, validation produces same result when called multiple times

**Property 6: Future Date Enforcement**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 6: Future Date Enforcement
- For any appointment date, if validation passes, date must be today or future

**Property 7: Phone Validation Strictness**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 7: Phone Validation Strictness
- For any phone number, validation passes if and only if exactly 10 digits

**Property 8: Data Integrity on Append**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 8: Data Integrity on Append
- For any valid parsed appointment, appended data matches parsed data exactly

**Property 9: Multi-Clinic Isolation**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 9: Multi-Clinic Isolation
- For any two clinics, parsing logs from one clinic never appear in another clinic's logs

**Property 10: Log Limit Enforcement**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 10: Log Limit Enforcement
- For any clinic, parsing logs never exceed 20 entries

**Property 11: Message Normalization Idempotence**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 11: Message Normalization Idempotence
- For any message with extra whitespace/line breaks/special chars, normalizing multiple times produces same result

**Property 12: Multiple Phone Number Selection**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 12: Multiple Phone Number Selection
- For any message with multiple phone numbers, select longest valid 10-digit number

**Property 13: Multiple Date Selection**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 13: Multiple Date Selection
- For any message with multiple dates, select first valid future date

**Property 14: Multiple Time Selection**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 14: Multiple Time Selection
- For any message with multiple times, select first valid time

**Property 15: Sync Integration Consistency**
- Tag: Feature: whatsapp-message-parser-google-sheet, Property 15: Sync Integration Consistency
- For any appointment appended via parser, sync creates identical appointment to direct Google Sheet entry

### Integration Testing

- Test full flow: parse → validate → append → sync
- Test error handling at each step (parsing error, validation error, append error)
- Test multi-clinic scenarios (switch clinics, verify isolation)
- Test concurrent parsing operations
- Test localStorage persistence across page reloads
- Test that sync detects and processes appended rows
- Test that appointments created from parsed data match Option 1 appointments

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Parsing Idempotence

For any WhatsApp message, parsing it multiple times should produce identical results.

**Validates: Requirements 2.1, 2.4, 12.1**

### Property 2: Phone Number Normalization

For any phone number with or without country code and formatting, the parser should extract exactly 10 digits without formatting.

**Validates: Requirements 2.5, 2.6**

### Property 3: Date Format Conversion Round-Trip

For any date in a supported format (DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-MMM-YYYY), parsing and converting to YYYY-MM-DD should produce a valid date that represents the same calendar day.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

### Property 4: Time Format Conversion Round-Trip

For any time in a supported format (HH:MM, H:MM, HH:MM AM/PM, H:MM AM/PM), parsing and converting to HH:MM 24-hour format should produce a valid time that represents the same moment.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 5: Validation Determinism

For any parsed appointment data, validation should produce the same result when called multiple times.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**

### Property 6: Future Date Enforcement

For any appointment date, if validation passes, the date must be today or in the future (never in the past).

**Validates: Requirements 5.3**

### Property 7: Phone Validation Strictness

For any phone number, validation should pass if and only if it is exactly 10 digits.

**Validates: Requirements 5.2**

### Property 8: Data Integrity on Append

For any valid parsed appointment, the data appended to Google Sheet should match the parsed data exactly (with proper format conversion to match Google Sheet column format).

**Validates: Requirements 6.1, 6.2, 6.5**

### Property 9: Multi-Clinic Isolation

For any two clinics, parsing logs from one clinic should never appear in another clinic's logs, and parsing in one clinic should not affect the other clinic's stored settings.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4**

### Property 10: Log Limit Enforcement

For any clinic, the parsing logs should never exceed 20 entries (oldest entries are removed when limit is reached).

**Validates: Requirements 8.4**

### Property 11: Message Normalization Idempotence

For any WhatsApp message with extra whitespace, line breaks, special characters, or emojis, normalizing it multiple times should produce the same result.

**Validates: Requirements 12.1, 12.5**

### Property 12: Multiple Phone Number Selection

For any message containing multiple phone numbers, the parser should select the longest valid 10-digit number (or first if tied).

**Validates: Requirements 12.2**

### Property 13: Multiple Date Selection

For any message containing multiple dates, the parser should select the first valid future date.

**Validates: Requirements 12.3**

### Property 14: Multiple Time Selection

For any message containing multiple times, the parser should select the first valid time.

**Validates: Requirements 12.4**

### Property 15: Sync Integration Consistency

For any appointment appended to Google Sheet via WhatsApp parser, the appointment created by Google Sheet Sync should have identical properties to one created directly from Google Sheet (same patient, date, time, slot, token number).

**Validates: Requirements 10.1, 10.2, 10.4**

## Implementation Details

### Message Normalization Algorithm

```
1. Convert to lowercase
2. Remove leading/trailing whitespace
3. Replace multiple spaces with single space
4. Remove emojis and special characters (keep alphanumeric, punctuation, spaces)
5. Replace multiple line breaks with single space
6. Trim again
```

### Phone Number Extraction Algorithm

```
1. Find all sequences of digits
2. Filter sequences that are 10 digits long
3. If multiple 10-digit sequences found:
   - Prefer sequences with country code prefix (+91, +1, etc.)
   - Otherwise, select the longest sequence
   - If tied, select the first occurrence
4. Return as 10-digit string without formatting
```

### Date Extraction Algorithm

```
1. Try each supported date format regex
2. For each match:
   - Parse to Date object
   - Check if date is today or in future
   - If valid, return in YYYY-MM-DD format
3. If multiple valid dates found:
   - Select the first valid future date
4. If no valid date found:
   - Return error
```

### Time Extraction Algorithm

```
1. Try each supported time format regex
2. For each match:
   - Parse to hours and minutes
   - Validate hours (0-23) and minutes (0-59)
   - Convert to 24-hour HH:MM format
3. If multiple valid times found:
   - Select the first valid time
4. If no valid time found:
   - Return error
```

### Google Sheet Append Implementation

**Using Google Sheets API**:
- Authenticate using service account or OAuth
- Use `sheets.spreadsheets.values.append()` method
- Append to "appointments" sheet (or first sheet if not found)
- Format: `[Timestamp, Name, Mobile, Date, Session, Time, Status]`
- Session derived from time: "Morning" (before 12:00), "Evening" (12:00 or later)

**Fallback (if API unavailable)**:
- Use CSV export URL with append parameter
- Format data as CSV row
- Append to sheet via public URL

## Integration with Existing Systems

### Google Sheet Sync Integration

The WhatsApp parser appends data to the same Google Sheet that the existing sync system reads from. The sync system will:

1. Detect new rows appended by the parser
2. Process them using existing logic (patient matching, slot matching, deduplication)
3. Create appointments with same properties as Option 1

**No changes required** to existing sync logic.

### Settings Page Integration

The WhatsApp parser is added as Option 2 in the Online Appointments Settings page:

```
Option 1: Google Sheet Integration (existing)
Option 2: WhatsApp Message Parser (new)
```

When Option 2 is selected:
- Show WhatsApp parser UI
- Require Google Sheet ID configuration
- Show parsing logs
- Show parse/append buttons

### Multi-Clinic Support

Each clinic's settings are stored separately in localStorage:
- `onlineAppointmentsSettings_{clinicId}`
- `whatsappParserLogs_{clinicId}`

When user switches clinics, the UI loads the correct settings and logs.

## Files to Create/Modify

### New Files

1. `src/lib/whatsapp-parser.ts` - Message parsing logic
2. `src/lib/whatsapp-validator.ts` - Validation logic
3. `src/lib/date-time-parser.ts` - Date/time format parsing
4. `src/lib/google-sheets-service.ts` - Google Sheets append service
5. `src/lib/db/whatsapp-parser-storage.ts` - Parsing logs storage

### Modified Files

1. `src/app/settings/online-appointments/page.tsx` - Add WhatsApp parser UI

## Security Considerations

1. **Data Privacy**: Phone numbers and names are stored only in localStorage (client-side)
2. **Google Sheet Access**: Requires public sharing (same as existing Option 1)
3. **Input Validation**: All user input is validated before processing
4. **Error Messages**: Generic error messages to prevent information leakage
5. **Log Retention**: Logs are limited to 20 entries per clinic to prevent storage bloat

## Performance Considerations

1. **Parsing**: Regex-based extraction is fast (< 100ms for typical messages)
2. **Validation**: Simple checks, no database queries (< 10ms)
3. **Google Sheet Append**: Network-dependent, typically 1-2 seconds
4. **Storage**: localStorage limited to ~5MB per domain, logs use minimal space
5. **UI Responsiveness**: All operations are async, UI remains responsive

## Future Enhancements

1. **AI-Powered Extraction**: Use NLP to extract details from unstructured messages
2. **Batch Processing**: Parse multiple messages at once
3. **Template Support**: Allow users to define custom message templates
4. **Webhook Integration**: Receive messages via webhook instead of manual paste
5. **WhatsApp Business API**: Direct integration with WhatsApp Business API
6. **Appointment Confirmation**: Send confirmation message back to patient
7. **Analytics**: Track parsing success rates and common error patterns
