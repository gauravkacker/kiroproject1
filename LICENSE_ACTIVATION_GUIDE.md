# License Activation Guide for LAN Multi-Computer Setup

## Overview

This guide explains how to activate and use the software license in a LAN (Local Area Network) environment with multiple computers.

## Architecture

```
Main Server (1 Computer)
    ↓
License Key Stored Here
    ↓
Multiple Client Computers Access via Browser
```

## Step-by-Step Setup

### Step 1: Generate License (Admin/Vendor Side)

1. **Access Admin Panel**
   - Navigate to `/admin/software-delivery`
   - Login with admin credentials

2. **Create Customer**
   - Go to "Customers" tab
   - Click "Add Customer"
   - Fill in:
     - Customer Name
     - Email
     - Phone
     - Clinic Name
     - Address
   - Select a Purchase Plan
   - Click "Save"

3. **Generate License**
   - System automatically generates a license key
   - Format: `CLINIC-XXXXX-XXXXX-XXXXX-XXXXX`
   - Copy this license key
   - Send to customer via email/WhatsApp

4. **Download Deployment Package** (Optional)
   - Go to "Packages" tab
   - Select customer
   - Choose package type (PM2/EXE/Portable)
   - Select modules to include
   - Click "Generate Package"
   - Download and send to customer

### Step 2: Install Software (Customer Side)

#### Option A: Manual Installation

1. **Install Node.js**
   - Download from https://nodejs.org
   - Install version 18 or higher

2. **Extract Software**
   - Unzip the provided software package
   - Place in a folder (e.g., `C:\ClinicSoftware`)

3. **Install Dependencies**
   ```bash
   cd C:\ClinicSoftware
   npm install
   # or
   bun install
   ```

4. **Configure Environment**
   - Create `.env.local` file
   - Add:
     ```
     LICENSE_KEY=CLINIC-XXXXX-XXXXX-XXXXX-XXXXX
     ```

5. **Start Server**
   ```bash
   npm run build
   npm run start
   # or
   bun run build
   bun run start
   ```

#### Option B: Using Deployment Package

1. **Run Installer**
   - Double-click the `.exe` installer
   - Follow installation wizard
   - Enter license key when prompted
   - Software will auto-start

### Step 3: Activate License (First Time)

1. **Access Application**
   - Open browser on main server computer
   - Navigate to `http://localhost:3000`

2. **License Activation Screen**
   - On first launch, you'll see license activation screen
   - Enter the license key: `CLINIC-XXXXX-XXXXX-XXXXX-XXXXX`
   - Click "Activate"

3. **Validation**
   - System validates the license key
   - Checks:
     - Key format is correct
     - Key exists in database
     - License is active (not expired/revoked)
     - Modules are enabled
   - If valid, you'll be redirected to login page

4. **Login**
   - Use default admin credentials:
     - Username: `admin`
     - Password: `admin123`
   - Change password immediately after first login

### Step 4: Configure LAN Access

1. **Find Server IP Address**
   
   **On Windows:**
   ```cmd
   ipconfig
   ```
   Look for "IPv4 Address" (e.g., `192.168.1.100`)

   **On Linux/Mac:**
   ```bash
   ifconfig
   # or
   ip addr show
   ```

2. **Configure Firewall**
   
   **Windows:**
   - Open Windows Defender Firewall
   - Click "Advanced settings"
   - Click "Inbound Rules" → "New Rule"
   - Select "Port" → Next
   - Select "TCP" → Specific local ports: `3000`
   - Allow the connection
   - Apply to all profiles
   - Name: "Clinic Software"

   **Linux:**
   ```bash
   sudo ufw allow 3000/tcp
   ```

3. **Test Local Access**
   - On server computer, open browser
   - Navigate to `http://localhost:3000`
   - Should see login page

4. **Test LAN Access**
   - On another computer on same network
   - Open browser
   - Navigate to `http://192.168.1.100:3000` (use your server IP)
   - Should see same login page

### Step 5: Connect Client Computers

1. **On Each Client Computer**
   - Open any modern browser (Chrome, Firefox, Edge)
   - Navigate to: `http://[SERVER_IP]:3000`
   - Example: `http://192.168.1.100:3000`

2. **Login**
   - Use your credentials
   - Each user can have their own account
   - All users share the same license

3. **Bookmark the URL**
   - Save the URL for easy access
   - Create desktop shortcut if needed

## License Management

### Checking License Status

1. **View License Info**
   - Login as admin
   - Go to Settings → License
   - View:
     - License key
     - Expiration date
     - Days remaining
     - Modules enabled
     - Usage statistics

2. **License Warnings**
   - System shows warnings when:
     - License expires in 30 days
     - License expires in 7 days
     - License has expired
     - Usage limit reached (90%)

### Renewing License

1. **Contact Vendor**
   - Email or call your software vendor
   - Provide:
     - Customer name
     - Current license key
     - Clinic name

2. **Receive New License**
   - Vendor will generate new license
   - You'll receive new license key

3. **Update License**
   - Login as admin
   - Go to Settings → License
   - Click "Update License"
   - Enter new license key
   - Click "Activate"
   - System validates and updates

### Module Access

**Enabled Modules** (based on your plan):
- ✅ Appointments
- ✅ Prescriptions
- ✅ Billing
- ✅ Pharmacy
- ✅ Reports
- ❌ Materia Medica (upgrade required)
- ❌ Advanced Analytics (upgrade required)

**Upgrading Modules:**
1. Contact vendor
2. Purchase upgrade
3. Vendor updates your license
4. New modules automatically enabled

## Troubleshooting

### License Validation Failed

**Error:** "Invalid license key format"
- **Solution:** Check that you entered the key correctly
- Format must be: `CLINIC-XXXXX-XXXXX-XXXXX-XXXXX`
- No spaces, all uppercase

**Error:** "License key not found"
- **Solution:** Contact vendor to verify the key
- Key may not be generated yet
- Key may be for different software version

**Error:** "License has expired"
- **Solution:** Contact vendor to renew license
- Provide current license key
- Purchase renewal

**Error:** "License is inactive"
- **Solution:** Contact vendor
- License may be revoked
- Payment may be pending

### Cannot Access from Client Computer

**Problem:** "Cannot connect to server"

**Solutions:**
1. **Check server is running**
   - On server computer, open browser
   - Navigate to `http://localhost:3000`
   - Should see login page

2. **Check IP address**
   - Verify you're using correct server IP
   - Run `ipconfig` on server to confirm

3. **Check firewall**
   - Ensure port 3000 is allowed
   - Temporarily disable firewall to test
   - If works, add firewall rule

4. **Check network**
   - Ensure both computers on same network
   - Try pinging server: `ping 192.168.1.100`
   - Should get replies

5. **Check router**
   - Some routers block inter-device communication
   - Check router settings for "AP Isolation"
   - Disable if enabled

### License Not Syncing to Clients

**Problem:** Clients see "No license" even though server has valid license

**Solution:**
- This shouldn't happen in browser-based setup
- All clients access same server
- License is validated server-side
- If issue persists:
  1. Clear browser cache on client
  2. Restart server
  3. Check server logs for errors

## Best Practices

### Security

1. **Change Default Password**
   - Change admin password immediately
   - Use strong passwords
   - Don't share admin credentials

2. **User Accounts**
   - Create separate accounts for each user
   - Assign appropriate roles
   - Don't share accounts

3. **Network Security**
   - Use secure WiFi (WPA2/WPA3)
   - Change default router password
   - Keep software updated

### Performance

1. **Server Requirements**
   - Minimum: 4GB RAM, Dual-core CPU
   - Recommended: 8GB RAM, Quad-core CPU
   - SSD storage preferred

2. **Network**
   - Use wired connection for server if possible
   - Ensure good WiFi signal for clients
   - Use 5GHz WiFi if available

3. **Maintenance**
   - Restart server weekly
   - Clear browser cache monthly
   - Backup data regularly

### Backup

1. **Data Backup**
   - Data stored in `.data/database.json`
   - Backup this file daily
   - Store backups in multiple locations

2. **Automated Backup**
   - Set up scheduled task
   - Copy `.data` folder to backup location
   - Keep 7 days of backups

## Support

### Contact Information

**Vendor Support:**
- Email: support@clinicsoftware.com
- Phone: +91-XXXXXXXXXX
- Hours: 9 AM - 6 PM (Mon-Sat)

### Self-Help Resources

- User Manual: `/docs/user-manual.pdf`
- Video Tutorials: https://youtube.com/clinicsoftware
- FAQ: https://clinicsoftware.com/faq

## Appendix

### License Key Format

```
CLINIC-XXXXX-XXXXX-XXXXX-XXXXX
  │      │      │      │      │
  │      │      │      │      └─ Checksum (validation)
  │      │      │      └──────── Random segment
  │      │      └─────────────── Random segment
  │      └────────────────────── Random segment
  └───────────────────────────── Prefix (identifies product)
```

### Network Ports

- **3000**: Main application (HTTP)
- **3001**: WebSocket (real-time updates)
- **5432**: Database (if using PostgreSQL)

### File Locations

- **Application**: `C:\ClinicSoftware\` (Windows) or `/opt/clinic-software/` (Linux)
- **Data**: `.data/database.json`
- **Logs**: `.next/server/app-build-manifest.json`
- **Config**: `.env.local`

### Common Commands

**Start Server:**
```bash
npm run start
# or
bun run start
```

**Stop Server:**
- Press `Ctrl+C` in terminal
- Or close terminal window

**Restart Server:**
```bash
# Stop (Ctrl+C)
# Then start again
npm run start
```

**Check Status:**
```bash
# Open browser
http://localhost:3000
```

**View Logs:**
```bash
# In application folder
cat .next/server/app-build-manifest.json
```

