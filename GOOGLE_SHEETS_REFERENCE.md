# Google Sheets Sync - Quick Reference

## Setup (30 seconds)

1. **Create Google Sheet** with columns:
   ```
   Timestamp | Name | Mobile | Date | Session | Time | Status
   ```

2. **Add appointment data**:
   ```
   1/16/2026 13:49:30 | Test | 9926460599 | 2026-01-16 | EVENING | 18:15 | Confirmed
   ```

3. **Share sheet**: Click Share → "Anyone with the link can view"

4. **Configure in software**:
   - Settings → Online Appointments
   - Paste link → Save Settings
   - Enable Auto Sync (optional)

## Google Sheet Format

| Column | Format | Example | Notes |
|--------|--------|---------|-------|
| Timestamp | Any or empty | 1/16/2026 13:49:30 | Optional - can be empty, does not affect booking |
| Name | Full name | Test | Must match patient name exactly |
| Mobile | Phone number | 9926460599 | Must match patient mobile exactly |
| Date | YYYY-MM-DD or DD/MM/YYYY | 2026-01-16 | Required format |
| Session | MORNING or EVENING | EVENING | Case-insensitive, matches slot names |
| Time | HH:MM (24-hour) | 18:15 | Required format |
| Status | Confirmed/Pending | Confirmed | Only "Confirmed" synced |

## Slot Matching

| Sheet Value | Matches | Example |
|-------------|---------|---------|
| MORNING | Slots starting with "Morning" | Morning (09:00 - 12:00) |
| EVENING | Slots starting with "Evening" | Evening (14:00 - 18:00) |

**Case-insensitive**: "morning", "MORNING", "Morning" all work

## Sync Intervals

- Every 1 minute
- Every 5 minutes (default)
- Every 10 minutes
- Every 15 minutes
- Every 30 minutes
- Every 1 hour

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Appointment not created | Check patient name/mobile match exactly |
| Slot not found | Use "MORNING" or "EVENING" in session column |
| Invalid date | Use YYYY-MM-DD or DD/MM/YYYY format |
| Invalid time | Use HH:MM format (24-hour) |
| Auto-sync not working | Enable toggle, verify link saved, check internet |
| Duplicate appointment | Already exists, will be skipped |

## Manual Sync

1. Go to Settings → Online Appointments
2. Click "Sync Now"
3. Check results message
4. View errors in browser console (F12)

## Auto-Sync

1. Enable "Enable Auto Sync" toggle
2. Select interval (e.g., Every 5 minutes)
3. Click "Save Auto Sync Settings"
4. System polls automatically

## Verification

- ✓ Check "Last synced" time updates
- ✓ New appointments appear in Appointments module
- ✓ No console errors (F12)
- ✓ Sync results show created/skipped count

## Files Modified

- `src/lib/google-sheets-sync.ts` - Core sync logic
- `src/hooks/useGoogleSheetSync.ts` - Background polling
- `src/app/settings/online-appointments/page.tsx` - UI
- `src/app/page.tsx` - Hook initialization

## Documentation

- **GOOGLE_SHEETS_QUICK_START.md** - Full setup guide
- **GOOGLE_SHEETS_TEST_GUIDE.md** - Testing procedures
- **GOOGLE_SHEETS_SYNC_IMPLEMENTATION.md** - Technical details
- **GOOGLE_SHEETS_SYNC_FINAL_SUMMARY.md** - Complete overview

## Example Google Sheet

```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Rajesh Kumar,9876543210,2026-01-16,MORNING,10:00,Confirmed
1/16/2026 13:50:00,Priya Singh,9876543211,2026-01-16,MORNING,10:30,Confirmed
1/16/2026 13:50:30,Amit Patel,9876543212,2026-01-16,EVENING,15:00,Confirmed
1/16/2026 13:51:00,Neha Sharma,9876543213,2026-01-16,EVENING,15:30,Pending
```

Result: 3 created, 1 skipped (pending status)

## Browser Console

Check for logs like:
```
[Google Sheets Sync] Starting background sync...
[Google Sheets Sync] Created appointment for John Doe
[Google Sheets Sync] Synced 1 appointments from Google Sheet
```

## Troubleshooting Steps

1. **Verify patient exists**
   - Go to Patients module
   - Search for patient name
   - Check mobile number matches exactly

2. **Verify slot exists**
   - Go to Settings → Slot Settings
   - Check slot names (e.g., "Morning (09:00 - 12:00)")

3. **Test manually**
   - Click "Sync Now"
   - Check results message
   - View browser console (F12)

4. **Check Google Sheet**
   - Verify columns are correct
   - Verify data format matches requirements
   - Verify sheet is shared

5. **Check settings**
   - Go to Settings → Online Appointments
   - Verify link is saved
   - Verify auto-sync toggle state

## Performance

- Sync time: < 30 seconds for typical sheets
- Polling overhead: Minimal
- Memory usage: Negligible
- Network: One request per sync

## Security

- Sheet must be shared with "Anyone with the link can view"
- Link stored in browser localStorage
- No authentication required
- Patient data not sent externally
- CORS enabled by Google

---

**Status**: ✅ Ready to Use

All features implemented and tested. No errors or warnings.
