# WhatsApp Web Integration Guide

## Overview

The WhatsApp Web integration allows you to automatically capture appointment booking messages from WhatsApp Web and parse them into your system without manual copy-paste.

**How it works:**
1. Patient sends appointment details via WhatsApp with "Book" keyword
2. System automatically captures the message
3. Parser extracts appointment details
4. Data appends to Google Sheet
5. Sync creates appointments automatically

---

## Setup Instructions

### Step 1: Enable WhatsApp Parser in Settings

1. Go to **Settings → Online Appointments**
2. Select **Option 2: WhatsApp Parser**
3. Enter your **Google Sheet ID** (for appending parsed data)
4. Enable **WhatsApp Parser toggle**
5. Click **Save WhatsApp Parser Settings**

### Step 2: Configure WhatsApp Web Listener

1. **Open WhatsApp Web** in the same browser tab
   - Go to https://web.whatsapp.com
   - Scan QR code with your phone
   - Wait for chats to load

2. **Return to Settings → Online Appointments**

3. **Set Keyword to Monitor**
   - Default: "Book"
   - You can change to: "Appointment", "Schedule", "Booking", etc.
   - Patients must include this keyword in their message

4. **Enable WhatsApp Web Listener**
   - Toggle the "WhatsApp Web Listener" switch
   - Status should show: 🟢 Monitoring
   - System will now capture messages automatically

### Step 3: Test the Integration

**Send a test message from WhatsApp:**

```
Hi, I want to book an appointment
Name: John Doe
Phone: 9876543210
Date: 20-03-2026
Time: 2:30 PM
```

**Expected result:**
- Message is captured automatically
- Parsed data appears in parsing logs
- Data appends to your Google Sheet
- Sync creates appointment

---

## Message Formats Supported

### Format 1: Structured (Recommended)
```
Book appointment
Name: Rajesh Kumar
Phone: 9876543210
Date: 15-03-2026
Time: 10:30 AM
```

### Format 2: Semi-Structured
```
Book Priya Singh 9123456789 18-03-2026 3:00 PM
```

### Format 3: Free-form with Keyword
```
Hi, I want to book an appointment for Amit Patel, my number is 9988776655, date 25-03-2026 at 11:00 AM
```

### Format 4: With Colons
```
Book
name: john doe
phone: 9876543210
date: 2026-03-20
time: 14:30
```

---

## Important Notes

### ✅ What Works

- Messages containing the keyword (default: "Book")
- Multiple date formats: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD
- Multiple time formats: HH:MM, H:MM, HH:MM AM/PM
- Phone numbers with/without country codes (+91)
- Free-form text extraction

### ❌ What Doesn't Work

- Messages without the keyword won't be captured
- Past dates are rejected (only today/future dates)
- Invalid phone numbers (must be 10 digits)
- Messages from archived chats
- Messages sent before listener was enabled

### 🔒 Privacy & Security

- Messages are processed locally in your browser
- No data sent to external servers
- Only messages with keyword are captured
- Parsing logs stored in browser localStorage
- Data appended to your own Google Sheet

---

## Troubleshooting

### Listener Not Capturing Messages

**Problem:** Status shows "Disconnected" or messages not being captured

**Solutions:**
1. Make sure WhatsApp Web is open in the same browser tab
2. Refresh the page and re-enable listener
3. Check that message contains the keyword (case-insensitive)
4. Verify Google Sheet ID is correct

### Messages Not Parsing

**Problem:** Message captured but shows "Parse failed"

**Solutions:**
1. Check message format - must include: name, phone, date, time
2. Phone must be exactly 10 digits
3. Date must be today or future (not past)
4. Name must be at least 2 characters

### Data Not Appending to Sheet

**Problem:** Parsing succeeds but data doesn't appear in Google Sheet

**Solutions:**
1. Verify Google Sheet ID is correct
2. Check sheet has correct columns: Timestamp, Name, Mobile, Date, Session, Time, Status
3. Ensure sheet is publicly accessible
4. Check parsing logs for append errors

### Appointments Not Creating

**Problem:** Data in sheet but appointments not created

**Solutions:**
1. Run manual sync: Settings → Online Appointments → Sync Now
2. Check patient name matches exactly (case-insensitive)
3. Check phone number matches exactly
4. Verify slot exists for the session (Morning/Evening)
5. Check appointment date is not in past

---

## Monitoring & Logs

### View Parsing Logs

1. Go to **Settings → Online Appointments**
2. Select **Option 2: WhatsApp Parser**
3. Enable **WhatsApp Parser toggle**
4. Scroll to **Recent Parsing Logs**
5. See last 5 parse attempts with status

### Log Details

Each log shows:
- **Timestamp** - When message was processed
- **Status** - Success ✓ or Failed ✗
- **Error** - What went wrong (if failed)

### Clear Logs

Logs are automatically limited to 20 per clinic. Oldest logs are removed when limit is reached.

---

## Advanced Configuration

### Change Keyword

1. Go to Settings → Online Appointments
2. Find "Keyword to Monitor" field
3. Change from "Book" to your preferred keyword
4. Re-enable listener for changes to take effect

**Examples:**
- "Book" - for booking appointments
- "Appointment" - for appointment requests
- "Schedule" - for scheduling
- "Consult" - for consultations

### Multiple Keywords

Currently supports one keyword. To monitor multiple keywords:
1. Create separate WhatsApp groups/chats
2. Use same keyword in all
3. Or manually test messages in settings

### Disable Listener

1. Toggle off "WhatsApp Web Listener"
2. Status shows "⚫ Disconnected"
3. Messages will no longer be captured

---

## Example Workflow

### Patient Sends Message
```
Hi doc, I want to book appointment
Name: Priya Singh
Phone: 9123456789
Date: 20-03-2026
Time: 2:30 PM
```

### System Processes
1. ✓ Message captured (contains "book")
2. ✓ Parsed successfully
3. ✓ Validated (all fields correct)
4. ✓ Appended to Google Sheet
5. ✓ Sync detects new row
6. ✓ Appointment created

### Result
- Appointment visible in system
- Patient can see token number
- Doctor can call patient

---

## FAQ

**Q: Do I need to keep WhatsApp Web open?**
A: Yes, WhatsApp Web must be open in the browser tab for listener to work.

**Q: Can I use this on mobile?**
A: No, WhatsApp Web only works on desktop browsers.

**Q: What if patient sends multiple messages?**
A: Each message is processed independently. Only messages with keyword are captured.

**Q: Can I change the keyword?**
A: Yes, in Settings → Online Appointments → Keyword to Monitor.

**Q: Are messages stored?**
A: Only parsing logs are stored (last 20). Original messages stay in WhatsApp.

**Q: What if parsing fails?**
A: Check parsing logs for error details. Common issues: missing fields, invalid phone, past date.

**Q: Can I use same Google Sheet for both options?**
A: Yes, but recommended to use separate sheets to avoid confusion.

**Q: How often are messages checked?**
A: Messages are captured in real-time as they arrive in WhatsApp Web.

---

## Support

For issues or questions:
1. Check parsing logs for error details
2. Verify message format matches examples
3. Ensure all required fields are present
4. Check Google Sheet configuration
5. Review troubleshooting section above
