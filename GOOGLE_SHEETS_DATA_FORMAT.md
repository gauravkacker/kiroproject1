# Google Sheets Data Format - Exact Parsing Guide

## How Google Sheets Exports Data

When you export from Google Sheets as CSV, it converts to this format:

```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,EVENING,18:15,Confirmed
```

## Parsing Process

### Step 1: Header Parsing
```
Input: "Timestamp,Name,Mobile,Date,Session,Time,Status"
Output: ['timestamp', 'name', 'mobile', 'date', 'session', 'time', 'status']
Indices: [0, 1, 2, 3, 4, 5, 6]
Note: Timestamp is optional (index 0 can be missing or empty)
```

### Step 2: Data Row Parsing
```
Input: "1/16/2026 13:49:30,Test,9926460599,2026-01-16,EVENING,18:15,Confirmed"
OR (with empty timestamp)
Input: ",Test,9926460599,2026-01-16,EVENING,18:15,Confirmed"
Output: ['1/16/2026 13:49:30', 'Test', '9926460599', '2026-01-16', 'EVENING', '18:15', 'Confirmed']
OR: ['', 'Test', '9926460599', '2026-01-16', 'EVENING', '18:15', 'Confirmed']
```

### Step 3: Field Extraction
```
timestamp: '1/16/2026 13:49:30' or '' (index 0, optional)
name: 'Test'                      (index 1)
mobile: '9926460599'              (index 2)
date: '2026-01-16'                (index 3)
session: 'EVENING'                (index 4)
time: '18:15'                     (index 5)
status: 'Confirmed'               (index 6)
```

## Data Validation

### Name Matching
```
Sheet: "Test"
System: "Test"
Match: ✓ Exact match (case-sensitive)
```

### Mobile Matching
```
Sheet: "9926460599"
System: "9926460599"
Match: ✓ Exact match
```

### Date Parsing
```
Input: "2026-01-16"
Format: YYYY-MM-DD
Parsed: Date(2026, 0, 16)
Valid: ✓
```

### Session Matching
```
Input: "EVENING"
Normalized: "evening"
Slot: "Evening (14:00 - 18:00)"
Match: ✓ Starts with "evening"
```

### Time Parsing
```
Input: "18:15"
Format: HH:MM
Hours: 18 (valid: 0-23)
Minutes: 15 (valid: 0-59)
Valid: ✓
```

### Status Check
```
Input: "Confirmed"
Normalized: "confirmed"
Check: status.toLowerCase() === 'confirmed'
Valid: ✓ Appointment will be created
```

## Common Data Formats Supported

### Date Formats
- ✓ 2026-01-16 (YYYY-MM-DD)
- ✓ 01/16/2026 (MM/DD/YYYY)
- ✓ 16/01/2026 (DD/MM/YYYY)

### Time Formats
- ✓ 18:15 (HH:MM)
- ✓ 09:00 (HH:MM)
- ✓ 23:59 (HH:MM)

### Session Values
- ✓ MORNING (matches "Morning (09:00 - 12:00)")
- ✓ EVENING (matches "Evening (14:00 - 18:00)")
- ✓ morning (case-insensitive)
- ✓ evening (case-insensitive)

### Status Values
- ✓ Confirmed (will sync)
- ✓ CONFIRMED (will sync)
- ✓ confirmed (will sync)
- ✗ Pending (will skip)
- ✗ pending (will skip)

## Whitespace Handling

The parser automatically trims whitespace:

```
Input: "  Test  "
Output: "Test"

Input: "  9926460599  "
Output: "9926460599"
```

## Timestamp Field (Optional)

The Timestamp field is completely optional:

```
✓ With timestamp: "1/16/2026 13:49:30,Test,9926460599,2026-01-16,EVENING,18:15,Confirmed"
✓ Empty timestamp: ",Test,9926460599,2026-01-16,EVENING,18:15,Confirmed"
✓ No timestamp column: "Test,9926460599,2026-01-16,EVENING,18:15,Confirmed"

All three formats work correctly.
Timestamp does NOT affect appointment booking.
```

## Example Complete Flow

### Input Google Sheet
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,EVENING,18:15,Confirmed
```

### Parsing Steps
1. Split by newline → 2 lines
2. Parse header → 7 columns found
3. Parse data row → 7 values extracted
4. Trim whitespace → Clean values
5. Extract fields → All required fields present

### Validation Steps
1. Patient match: "Test" + "9926460599" → Found ✓
2. Slot match: "EVENING" → "Evening (14:00 - 18:00)" ✓
3. Date parse: "2026-01-16" → Valid ✓
4. Time parse: "18:15" → Valid ✓
5. Status check: "Confirmed" → Create ✓

### Result
✓ Appointment created successfully

## Error Cases

### Missing Patient
```
name: "NonExistent"
mobile: "1111111111"
Result: ✗ Skipped - Patient not found
```

### Invalid Session
```
session: "AFTERNOON"
Result: ✗ Skipped - Slot not found
```

### Invalid Date
```
date: "16-01-2026"
Result: ✗ Skipped - Invalid date format
```

### Invalid Time
```
time: "25:00"
Result: ✗ Skipped - Invalid time format
```

### Pending Status
```
status: "Pending"
Result: ✗ Skipped - Not confirmed
```

## CSV Export from Google Sheets

When you export from Google Sheets:
1. Right-click sheet tab
2. Select "Download" → "Comma-separated values (.csv)"
3. File downloads as CSV
4. Copy content and paste in settings

Or use direct CSV export URL:
```
https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid=0
```

## No Mismatch Guarantee

The parser is designed to handle:
- ✓ Extra whitespace
- ✓ Different date formats
- ✓ Case-insensitive values
- ✓ Missing optional columns
- ✓ Empty rows
- ✓ Quoted values with commas

The only requirements are:
- ✓ Required columns present (Name, Mobile, Date, Session, Time, Status)
- ✓ Data matches system records (patient name/mobile, slot name)
- ✓ Date/time in valid format
- ✓ Status is "Confirmed"
