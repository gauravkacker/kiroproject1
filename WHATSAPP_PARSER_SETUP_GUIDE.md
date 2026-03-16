# WhatsApp Parser Setup Guide

## Quick Start (Working Solution)

The WhatsApp parser works with your existing Google Sheet using the **manual test parse** feature:

### Step 1: Prepare Your Google Sheet

1. Open your Google Sheet
2. Make sure it has these columns in Row 1:
   ```
   Timestamp | Name | Mobile | Date | Session | Time | Status
   ```
3. Click **Share** button
4. Set to **"Anyone with the link can view"** (public access)
5. Copy the sheet URL from your browser

### Step 2: Configure in Settings

1. Go to **Settings → Online Appointments**
2. Select **Option 2: WhatsApp Parser**
3. Paste your Google Sheet URL in the **"Google Sheet ID"** field
4. Click **Save WhatsApp Parser Settings**

### Step 3: Use the Test Parser

1. In the same settings page, find **"Test Message Parser"** textarea
2. Paste or type your WhatsApp message
3. Click **"Test Parse"** button
4. Message is parsed and automatically appended to your Google Sheet

### Step 4: Sync Creates Appointment

1. Go to **Settings → Online Appointments → Option 1: Google Sheet**
2. Click **"Sync Now"** button
3. System reads the new row from your sheet
4. Appointment is created automatically

**Example message format:**

```
Book
Name: Ravi Kumar
Phone: 9926460599
Date: 14-03-2026
Time: 18:50
```

---

## Workflow

```
You paste message in Test Parser
         ↓
System parses: Name, Phone, Date, Time
         ↓
Validator checks all fields are correct
         ↓
Data appends to your Google Sheet
         ↓
You click "Sync Now" in Option 1
         ↓
Sync detects new row
         ↓
Appointment created automatically
```

---

## Troubleshooting

### Test Parse not appending to Google Sheet

**Check:**
1. Is your Google Sheet publicly accessible? (Share → Anyone with link can view)
2. Does your sheet have the correct columns? (Timestamp, Name, Mobile, Date, Session, Time, Status)
3. Is the Google Sheet URL correct in settings?
4. Check browser console (F12) for error messages

### Message format issues

**Make sure your message includes:**
- ✅ Keyword: "Book" (or your custom keyword)
- ✅ Name: Patient's full name (at least 2 characters)
- ✅ Phone: Exactly 10 digits
- ✅ Date: DD-MM-YYYY or YYYY-MM-DD format
- ✅ Time: HH:MM format (24-hour or with AM/PM)

**Example valid messages:**
```
Book
Name: Ravi Kumar
Phone: 9926460599
Date: 14-03-2026
Time: 18:50

Book Ravi Kumar 9926460599 14-03-2026 18:50

Hi, I want to book appointment
Name: Ravi Kumar
Phone: 9926460599
Date: 14-03-2026
Time: 6:50 PM
```

### Sync not creating appointments

**Solutions:**
1. Make sure you clicked "Sync Now" button
2. Check patient name matches exactly (case-insensitive)
3. Check phone number matches exactly
4. Verify slot exists for the session (Morning/Evening)
5. Check appointment date is not in past

---

## FAQ

**Q: Do I need WhatsApp Web open?**
A: No, just use the Test Parser textarea in settings.

**Q: Can I use this on mobile?**
A: Yes, you can paste messages from mobile into the Test Parser.

**Q: What if parsing fails?**
A: Check parsing logs in settings for error details. Common issues: missing fields, invalid phone, past date.

**Q: Can I use the same Google Sheet for both options?**
A: Yes, but recommended to use separate sheets to avoid confusion.

**Q: How do I know if it worked?**
A: Check your Google Sheet - new row should appear after clicking "Test Parse".

---

## Support

For issues:
1. Check parsing logs in settings for error details
2. Verify message format matches examples above
3. Ensure all required fields are present
4. Check Google Sheet is publicly accessible
5. Review troubleshooting section above
