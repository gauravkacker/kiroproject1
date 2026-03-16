# Google Sheets Sync - Testing Guide

## Pre-Test Checklist

- [ ] At least one patient exists in the system
- [ ] At least one slot exists (e.g., "Morning (09:00 - 12:00)", "Evening (14:00 - 18:00)")
- [ ] Google Sheet is created with correct columns
- [ ] Google Sheet is shared with "Anyone with the link can view"
- [ ] Software is running and you're logged in

## Test 1: Manual Sync with Single Appointment

### Setup
1. Create a Google Sheet with one test appointment
2. Patient name and mobile must match an existing patient in system
3. Date should be today or future date
4. Session should be "MORNING" or "EVENING"
5. Status should be "Confirmed"

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,EVENING,18:15,Confirmed
```

### Steps
1. Go to Settings → Online Appointments
2. Paste Google Sheet link
3. Click "Save Settings"
4. Click "Sync Now"
5. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (1 created, 0 skipped)"
- New appointment appears in Appointments module
- Last synced time is updated

---

## Test 2: Duplicate Prevention

### Setup
1. Sync the same appointment twice

### Steps
1. Click "Sync Now" again
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- No duplicate appointment created
- Existing appointment remains unchanged

---

## Test 3: Patient Not Found Error

### Setup
1. Add appointment with non-existent patient name/mobile

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Non Existent,1111111111,2026-01-16,MORNING,10:30,Confirmed
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- Error logged: "Patient not found: Non Existent (1111111111)"
- Check browser console for detailed error

---

## Test 4: Slot Not Found Error

### Setup
1. Add appointment with non-existent session name

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,AFTERNOON,18:15,Confirmed
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- Error logged: "Slot not found for session: AFTERNOON"

---

## Test 5: Invalid Date Format

### Setup
1. Add appointment with invalid date format

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,16-01-2026,MORNING,10:30,Confirmed
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- Error logged: "Invalid date format: 16-01-2026"

---

## Test 6: Invalid Time Format

### Setup
1. Add appointment with invalid time format

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,MORNING,25:00,Confirmed
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- Error logged: "Invalid time format: 25:00"

---

## Test 7: Status Filter (Pending Appointment)

### Setup
1. Add appointment with status "Pending" instead of "Confirmed"

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,MORNING,10:30,Pending
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 1 appointments from Google Sheet (0 created, 1 skipped)"
- Appointment is skipped (not created)
- No error message (this is expected behavior)

---

## Test 8: Auto-Sync Polling

### Setup
1. Enable auto-sync with 1-minute interval
2. Add new appointment to Google Sheet

### Steps
1. Enable "Auto Sync" toggle
2. Select "Every 1 minute"
3. Click "Save Auto Sync Settings"
4. Add new appointment to Google Sheet
5. Wait up to 1 minute
6. Check Appointments module

### Expected Result
- New appointment appears automatically
- Last synced time updates
- No manual sync needed

---

## Test 9: Multiple Appointments

### Setup
1. Add 5 appointments to Google Sheet
2. Mix of valid and invalid entries

### Example Data
```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Test,9926460599,2026-01-16,MORNING,10:30,Confirmed
1/16/2026 13:50:00,Test2,9926460598,2026-01-16,EVENING,15:00,Confirmed
1/16/2026 13:50:30,Invalid Patient,1111111111,2026-01-16,MORNING,11:00,Confirmed
1/16/2026 13:51:00,Test3,9926460597,2026-01-16,AFTERNOON,12:00,Confirmed
1/16/2026 13:51:30,Test4,9926460596,2026-01-16,MORNING,14:00,Pending
```

### Steps
1. Click "Sync Now"
2. Check results message

### Expected Result
- Message shows: "✓ Synced 5 appointments from Google Sheet (2 created, 3 skipped)"
- 2 valid appointments created
- 3 invalid/pending appointments skipped
- Errors logged for each skipped appointment

---

## Test 10: Browser Console Logging

### Steps
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Perform a sync
4. Check console output

### Expected Result
- Logs show: "[Google Sheets Sync] Created appointment for [Patient Name]"
- No error messages
- Sync progress is visible

---

## Debugging Tips

### Check Last Sync Time
- Settings → Online Appointments
- Look for "Last synced: [timestamp]"
- If not updating, auto-sync may not be running

### View Sync Errors
1. Click "Sync Now"
2. Check the message displayed
3. Open browser console (F12)
4. Look for "[Google Sheets Sync]" messages

### Verify Patient Data
1. Go to Patients module
2. Search for patient name
3. Verify mobile number matches exactly
4. Check spelling and case

### Verify Slot Data
1. Go to Settings → Slot Settings
2. Check available slots
3. Verify slot names (e.g., "Morning (09:00 - 12:00)")
4. Use "MORNING" or "EVENING" in Google Sheet

### Test CSV Parsing
1. Open browser console
2. Add test data to Google Sheet
3. Click "Sync Now"
4. Check console for parsing errors

---

## Performance Testing

### Test with Large Sheet
1. Add 100+ appointments to Google Sheet
2. Click "Sync Now"
3. Measure time taken
4. Check for any timeouts or errors

### Expected Result
- Sync completes within reasonable time (< 30 seconds)
- All valid appointments created
- No browser freezing

---

## Cleanup After Testing

1. Delete test appointments from Appointments module
2. Clear Google Sheet test data
3. Disable auto-sync if not needed
4. Clear settings if starting fresh

---

## Success Criteria

All tests pass when:
- ✓ Valid appointments are created
- ✓ Duplicates are prevented
- ✓ Invalid entries are skipped with errors
- ✓ Auto-sync works at configured interval
- ✓ Last sync time updates
- ✓ No console errors
- ✓ Performance is acceptable
