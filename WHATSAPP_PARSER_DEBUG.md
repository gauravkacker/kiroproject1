# WhatsApp Parser Debugging Guide

## Issue 1: Test Parse Not Appending to Google Sheet

**Fixed!** I've updated the test parse button to now append to Google Sheet.

**To verify it's working:**
1. Go to Settings → Online Appointments → Option 2
2. Make sure you have a Google Sheet ID entered
3. Paste your test message in the textarea
4. Click "Test Parse"
5. Check your Google Sheet - new row should appear

**If still not working:**
- Open browser console (F12)
- Look for logs starting with `[Settings]`
- Check if you see "Appending to Google Sheet" message
- If you see an error, share it with me

## Issue 2: WhatsApp Web Listener Not Capturing Messages

**Possible causes:**

### 1. Listener not injected properly
- Open browser console (F12)
- Look for: `[WhatsApp Web] Listener injected successfully`
- If not there, listener didn't start

### 2. Message not detected
- Send a message with "Book" keyword in WhatsApp Web
- Check console for: `[WhatsApp Web] Message captured:`
- If not there, message wasn't detected

### 3. Message detected but not processed
- Check console for: `[WhatsApp Web] Processing message:`
- If you see this, message was captured
- Look for parse/validation errors below

## How to Debug

### Step 1: Open Browser Console
- Press F12
- Go to "Console" tab
- Keep it open while testing

### Step 2: Enable Listener
- Go to Settings → Online Appointments
- Toggle "WhatsApp Web Listener" ON
- Look for console logs

### Step 3: Send Test Message
- Go to WhatsApp Web
- Send message: "Book Name: Ravi Kumar Phone: 9926460599 Date: 14-03-2026 Time: 18:50"
- Watch console for logs

### Step 4: Check Logs
Look for these messages in order:
1. `[WhatsApp Web] Message captured:` - Message was found
2. `[WhatsApp Web] Processing message:` - Processing started
3. `[WhatsApp Web] Appending to Google Sheet:` - Appending started
4. `[WhatsApp Web] Append result:` - Result received
5. `[WhatsApp Web] ✓ Message processed successfully` - Success!

## Common Issues

### "Message captured" but no "Processing message"
- Check if parsing failed
- Look for parse error in console
- Message format might be wrong

### "Processing message" but no append
- Check if Google Sheet ID is configured
- Look for "No Google Sheet ID configured" message
- Verify sheet is publicly accessible

### Append fails
- Check error message in console
- Verify Google Sheet URL is correct
- Make sure sheet is publicly shared

## Quick Test

Use this exact message format:
```
Book
Name: Ravi Kumar
Phone: 9926460599
Date: 14-03-2026
Time: 18:50
```

All fields must be present and valid.
