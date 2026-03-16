# Google Sheets Sync Implementation

## Overview
Implemented automatic appointment syncing from Google Sheets. The system fetches patient appointment data from a Google Sheet and automatically creates appointments in the software when conditions are met.

## Features

### 1. Google Sheet Format
The Google Sheet must have the following columns (in order):
- **Timestamp**: When the entry was created (auto-generated)
- **Name**: Patient's full name (must match exactly with system)
- **Mobile**: Patient's mobile number (must match exactly)
- **Date**: Appointment date (YYYY-MM-DD or DD/MM/YYYY)
- **Session**: "MORNING" or "EVENING" (case-insensitive, will match slot names like "Morning (09:00 - 12:00)")
- **Time**: Appointment time (HH:MM format)
- **Status**: Only "Confirmed" appointments are synced

### 2. Automatic Matching
The system automatically:
1. Matches patients by **Name + Mobile** combination
2. Finds the corresponding **Slot** by session name:
   - "MORNING" matches slots starting with "Morning"
   - "EVENING" matches slots starting with "Evening"
   - Matching is case-insensitive
3. Parses the **Date** and **Time** fields
4. Creates appointments only if status is "Confirmed"
5. Prevents duplicate appointments

### 3. Auto-Sync Polling
- Configurable sync interval (1, 5, 10, 15, 30, or 60 minutes)
- Runs in the background when enabled
- Tracks last sync time
- Shows sync results (created/skipped count)

### 4. Manual Sync
- "Sync Now" button for immediate sync
- Shows detailed sync results
- Displays any errors encountered

## Files Created/Modified

### New Files
1. **src/lib/google-sheets-sync.ts**
   - Core sync logic
   - CSV parsing from Google Sheets
   - Patient matching and appointment creation
   - Polling management

2. **src/hooks/useGoogleSheetSync.ts**
   - React hook for background sync
   - Automatically starts sync on app load if enabled
   - Manages polling lifecycle

3. **src/app/settings/online-appointments/page.tsx** (Updated)
   - Google Sheet link input
   - Auto-sync toggle and interval selector
   - Manual sync button
   - Last sync time display
   - Detailed setup instructions

### Modified Files
1. **src/app/page.tsx**
   - Added useGoogleSheetSync hook import
   - Calls hook on dashboard load

## How It Works

### Setup Flow
1. User navigates to Settings → Online Appointments
2. Pastes Google Sheet URL
3. Clicks "Save Settings"
4. Optionally enables "Auto Sync" and sets interval
5. System starts polling automatically

### Sync Flow
1. System fetches CSV data from Google Sheet
2. Parses each row
3. For each "Confirmed" entry:
   - Matches patient by name + mobile
   - Finds corresponding slot
   - Parses date and time
   - Creates appointment if not duplicate
4. Returns sync results (created/skipped/errors)

### Background Polling
1. Hook checks localStorage on app load
2. If auto-sync enabled, starts polling timer
3. Polls at configured interval
4. Updates last sync time
5. Continues until disabled or app closes

## Error Handling

The system handles:
- Invalid Google Sheet URLs
- Missing required columns
- Patient not found (skipped with error logged)
- Slot not found (skipped with error logged)
- Invalid date/time formats (skipped with error logged)
- Duplicate appointments (skipped silently)
- Network errors (logged, retry on next poll)

## Data Validation

- **Patient Matching**: Case-insensitive name match + exact mobile match
- **Date Parsing**: Supports DD/MM/YYYY and YYYY-MM-DD formats
- **Time Parsing**: Validates HH:MM format (0-23 hours, 0-59 minutes)
- **Session Matching**: Case-insensitive slot name matching
- **Status Check**: Only "Confirmed" (case-insensitive) appointments synced

## Performance Considerations

- CSV parsing is efficient for typical sheet sizes
- Polling runs at configurable intervals (minimum 1 minute)
- Duplicate check prevents unnecessary database writes
- Errors are logged but don't stop processing other rows
- Last sync time is persisted in localStorage

## Testing Checklist

- [ ] Create Google Sheet with correct columns
- [ ] Add test appointment with "Confirmed" status
- [ ] Save Google Sheet link in settings
- [ ] Click "Sync Now" and verify appointment created
- [ ] Enable auto-sync and verify polling works
- [ ] Test with different sync intervals
- [ ] Test error handling (invalid patient, slot, date)
- [ ] Test duplicate prevention
- [ ] Verify last sync time updates
- [ ] Test on different browser tabs
- [ ] Verify no console errors

## Future Enhancements

- Add sync history/logs
- Support for multiple Google Sheets
- Webhook-based sync (real-time instead of polling)
- Sync status indicator in header
- Appointment status updates back to Google Sheet
- Batch import from CSV file
- Sync scheduling (specific times only)
