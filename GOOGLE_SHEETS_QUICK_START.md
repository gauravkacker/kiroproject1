# Google Sheets Sync - Quick Start Guide

## Step 1: Create Your Google Sheet

Create a new Google Sheet with these exact column headers:

```
Timestamp | Name | Mobile | Date | Session | Time | Status
```

## Step 2: Add Appointment Data

Fill in your appointment data:

| Timestamp | Name | Mobile | Date | Session | Time | Status |
|-----------|------|--------|------|---------|------|--------|
| (optional) | Test | 9926460599 | 2026-01-16 | EVENING | 18:15 | Confirmed |
| (optional) | John Doe | 9876543210 | 2026-01-16 | MORNING | 10:30 | Confirmed |

**Important:**
- **Timestamp**: Optional - can be empty, does not affect appointment booking
- **Name**: Must match exactly with patient name in your system
- **Mobile**: Must match exactly with patient mobile in your system
- **Date**: Use YYYY-MM-DD or DD/MM/YYYY format
- **Session**: Use "MORNING" or "EVENING" (case-insensitive) - will match your slot names like "Morning (09:00 - 12:00)"
- **Time**: Use HH:MM format (24-hour)
- **Status**: Only "Confirmed" appointments will be synced

## Step 3: Share Your Google Sheet

1. Click "Share" button
2. Set permission to "Anyone with the link can view"
3. Copy the link

## Step 4: Configure in Software

1. Go to **Settings → Online Appointments**
2. Paste the Google Sheet link
3. Click "Save Settings"

## Step 5: Enable Auto Sync (Optional)

1. Toggle "Enable Auto Sync"
2. Select sync interval (e.g., Every 5 minutes)
3. Click "Save Auto Sync Settings"

The system will now automatically check your Google Sheet and create appointments!

## Manual Sync

To sync immediately without waiting:
1. Click "Sync Now" button
2. Check the results message

## Troubleshooting

### Appointments Not Syncing?

1. **Check Patient Match**
   - Verify patient name matches exactly (case-sensitive)
   - Verify mobile number matches exactly

2. **Check Session Match**
   - Use "MORNING" or "EVENING" in your sheet
   - System will match to your slot names like "Morning (09:00 - 12:00)"
   - Session matching is case-insensitive

3. **Check Date/Time Format**
   - Date: Use YYYY-MM-DD or DD/MM/YYYY
   - Time: Use HH:MM (24-hour format)

4. **Check Status**
   - Only "Confirmed" appointments are synced
   - Status is case-insensitive

5. **Manual Sync**
   - Click "Sync Now" to see detailed error messages
   - Check browser console for detailed logs

### Common Errors

| Error | Solution |
|-------|----------|
| Patient not found | Verify name and mobile match exactly |
| Slot not found | Use "MORNING" or "EVENING" in session column |
| Invalid date format | Use YYYY-MM-DD or DD/MM/YYYY |
| Invalid time format | Use HH:MM (24-hour) |
| Duplicate appointment | Appointment already exists, will be skipped |

## Tips

- Use Google Forms to collect appointment requests and auto-populate the sheet
- Keep patient names and mobile numbers consistent
- Test with one appointment first before bulk importing
- Check "Last synced" time to verify sync is working
- Enable auto-sync for hands-free operation

## Example Google Sheet

Here's a complete example:

```
Timestamp,Name,Mobile,Date,Session,Time,Status
1/16/2026 13:49:30,Rajesh Kumar,9876543210,2026-01-16,MORNING,10:00,Confirmed
1/16/2026 13:50:00,Priya Singh,9876543211,2026-01-16,MORNING,10:30,Confirmed
1/16/2026 13:50:30,Amit Patel,9876543212,2026-01-16,EVENING,15:00,Confirmed
1/16/2026 13:51:00,Neha Sharma,9876543213,2026-01-16,EVENING,15:30,Pending
```

In this example:
- First 3 appointments will be synced (status = "Confirmed")
- Last appointment will be skipped (status = "Pending")
- MORNING and EVENING will match your slot names automatically
