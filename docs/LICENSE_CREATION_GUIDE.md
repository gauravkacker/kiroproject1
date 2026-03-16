# License Creation Guide - Step by Step

This guide walks you through the complete process of creating and managing licenses for your customers.

---

## 📋 Complete Workflow Overview

```
STEP 1: Create Customer
    ↓
STEP 2: Create Purchase Plan
    ↓
STEP 3: Generate License (Single-PC or Multi-PC)
    ↓
STEP 4: Generate Deployment Package
    ↓
STEP 5: Deliver to Customer
```

---

## STEP 1: Create Customer Account

**Location**: Admin → Software Delivery → Manage Customers

### What You Need:
- Customer name
- Customer email
- Customer phone (optional)
- Customer company (optional)

### How To:
1. Click "Add New Customer" button
2. Fill in customer details:
   - Name: Full name of the customer
   - Email: Customer's email address
   - Phone: Contact number
   - Company: Company name (if applicable)
3. Click "Create Customer"
4. Note down the Customer ID (you'll need this for Step 3)

### Example:
```
Name: John Doe
Email: john@example.com
Phone: +91-9876543210
Company: ABC Healthcare
```

---

## STEP 2: Create Purchase Plan

**Location**: Admin → Software Delivery → Purchase Plans

### What You Need:
- Plan name
- Validity period (in days)
- Modules to include
- Maximum prescriptions allowed

### How To:
1. Click "Create New Plan" button
2. Fill in plan details:
   - **Plan Name**: Descriptive name (e.g., "Basic Plan - 1 Year")
   - **Validity Days**: Number of days the license is valid (e.g., 365 for 1 year)
   - **Max Prescriptions**: Maximum number of prescriptions allowed (e.g., 10000)
   - **Modules**: Select which features to enable:
     - ✅ Appointments
     - ✅ Prescriptions
     - ✅ Billing
     - ✅ Pharmacy
     - ✅ Reports
     - ✅ Materia Medica
3. Click "Create Plan"
4. Note down the Plan ID (you'll need this for Step 3)

### Example Plans:
```
Basic Plan:
- Validity: 365 days (1 year)
- Max Prescriptions: 5000
- Modules: Appointments, Prescriptions, Billing

Professional Plan:
- Validity: 365 days (1 year)
- Max Prescriptions: 10000
- Modules: All modules

Trial Plan:
- Validity: 30 days
- Max Prescriptions: 100
- Modules: Appointments, Prescriptions only
```

---

## STEP 3: Generate License

**Location**: Admin → Software Delivery → Generate License

This is where you create the actual license file (.LIC) for the customer.

### Option A: Single-PC License (Traditional)

**Use When**: Customer needs license for ONE computer only

#### What You Need:
- Customer ID (from Step 1)
- Plan ID (from Step 2)
- Customer's Machine ID (customer provides this)

#### How To:
1. Select Customer from dropdown
2. Select Plan from dropdown
3. Set Start Date (usually today)
4. End Date auto-calculates based on plan validity
5. **License Type**: Select "Single-PC License (1 computer)"
6. **Machine ID**: Enter the customer's Machine ID
   - Format: `MACHINE-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX`
   - Customer gets this from their software (Settings → License)
7. **Max Concurrent Computers**: Set to 5 (for LAN usage)
8. Click "Generate License"

#### Result:
- License Key: `CUST123-PLAN456-TIME-XXXXX`
- .LIC File: Download and send to customer
- Customer installs .LIC file on their computer

#### Example:
```
Customer: John Doe (ABC Healthcare)
Plan: Professional Plan (365 days)
Start Date: 2024-01-01
License Type: Single-PC
Machine ID: MACHINE-12345678-12345678-12345678-12345678
Max Concurrent: 5
```

---

### Option B: Multi-PC License (LAN Environment)

**Use When**: Customer needs license for MULTIPLE computers in a LAN

#### What You Need:
- Customer ID (from Step 1)
- Plan ID (from Step 2)
- Machine IDs from ALL customer computers (customer provides these)
- Number of PCs to authorize (2-100)

#### How To:
1. Select Customer from dropdown
2. Select Plan from dropdown
3. Set Start Date (usually today)
4. End Date auto-calculates based on plan validity
5. **License Type**: Select "Multi-PC License (2-100 computers)"
6. **PC Limit**: Enter maximum number of computers (e.g., 5)
   - This is the total number of PCs that can use this license
   - Can be 2 to 100 computers
7. **Initial Machine IDs**: Enter Machine IDs (one per line)
   - Format: One Machine ID per line
   - Example:
     ```
     MACHINE-12345678-12345678-12345678-12345678
     MACHINE-87654321-87654321-87654321-87654321
     MACHINE-11111111-22222222-33333333-44444444
     ```
   - You can enter fewer Machine IDs than the PC limit
   - Additional machines can be added later
8. **Max Concurrent Computers**: Set to 5 (for LAN usage)
9. Click "Generate License"

#### Result:
- License Key: `CUST123-PLAN456-TIME-XXXXX`
- .LIC File: ONE file that works on ALL authorized computers
- Customer copies the SAME .LIC file to all computers

#### Example:
```
Customer: John Doe (ABC Healthcare)
Plan: Professional Plan (365 days)
Start Date: 2024-01-01
License Type: Multi-PC
PC Limit: 5 computers
Initial Machine IDs: 3 machines (can add 2 more later)
  - MACHINE-12345678-12345678-12345678-12345678 (Reception PC)
  - MACHINE-87654321-87654321-87654321-87654321 (Doctor PC)
  - MACHINE-11111111-22222222-33333333-44444444 (Pharmacy PC)
Max Concurrent: 5
```

#### Multi-PC Benefits:
- ✅ ONE .LIC file for ALL computers
- ✅ Easy to add/remove computers later
- ✅ Perfect for clinics with multiple PCs
- ✅ No need to regenerate license when adding PCs

---

## STEP 4: Generate Deployment Package

**Location**: Admin → Software Delivery → Generate Packages

### What You Need:
- License ID (from Step 3)
- Customer ID

### How To:
1. Select Customer from dropdown
2. Select License from dropdown
3. Click "Generate Package"
4. Download the ZIP file

### Package Contents:
```
customer-package.zip
├── software.exe (or installer)
├── license.lic (the license file)
├── README.txt (installation instructions)
└── config/ (configuration files)
```

---

## STEP 5: Deliver to Customer

### What to Send:
1. **Deployment Package** (ZIP file from Step 4)
2. **License Key** (from Step 3)
3. **Installation Instructions**

### Customer Installation (Single-PC):
1. Extract the ZIP file
2. Run the installer
3. Copy `license.lic` to the installation folder
4. Launch the software
5. Enter the License Key when prompted
6. Software activates automatically

### Customer Installation (Multi-PC):
1. Extract the ZIP file on EACH computer
2. Run the installer on EACH computer
3. Copy the SAME `license.lic` to EACH computer's installation folder
4. Launch the software on EACH computer
5. Enter the SAME License Key on EACH computer
6. Software activates automatically on all computers

---

## 🔧 Post-Creation Management

### Adding More Machines to Multi-PC License

**Location**: Admin → Software Delivery → Machine Binding

1. Find the license in the list
2. Click "Manage Machines"
3. Click "Add Machine"
4. Enter new Machine ID
5. Click "Add"
6. Customer does NOT need a new .LIC file
7. Existing .LIC file automatically works on the new machine

### Removing Machines from Multi-PC License

**Location**: Admin → Software Delivery → Machine Binding

1. Find the license in the list
2. Click "Manage Machines"
3. Find the machine to remove
4. Click "Remove"
5. Confirm removal
6. That machine can no longer use the license

### Upgrading Single-PC to Multi-PC

**Location**: Admin → Software Delivery → Licenses → [License Details]

1. Find the license
2. Click "Upgrade to Multi-PC"
3. Set new PC limit (2-100)
4. Add additional Machine IDs
5. Generate new .LIC file
6. Send new .LIC file to customer

### Renewing Expired License

**Location**: Admin → Software Delivery → License Renewal

1. Select the expired license
2. Set new expiry date
3. Click "Generate Renewal"
4. Download new .LIC file
5. Send to customer
6. Customer replaces old .LIC file with new one

---

## 📊 Monitoring & Troubleshooting

### View All Licenses
**Location**: Admin → Software Delivery → View All Licenses

- See all active, expired, and suspended licenses
- Filter by customer, status, or date
- View usage statistics

### Monitor Machine Binding
**Location**: Admin → Software Delivery → Machine Binding

- See which machines are using which licenses
- View activation dates
- Check for unauthorized usage

### Track Reuse Attempts
**Location**: Admin → Software Delivery → Reuse Attempts

- Monitor attempts to use license on unauthorized machines
- See which customers are trying to share licenses
- Take action on violations

---

## ❓ Common Questions

### Q: How does the customer get their Machine ID?
**A**: Customer opens the software → Settings → License → Copy Machine ID

### Q: Can I change the Machine ID after generating a license?
**A**: 
- Single-PC: No, you need to generate a new license
- Multi-PC: Yes, you can add/remove machines anytime

### Q: What happens if customer's PC crashes?
**A**: 
- Single-PC: Use License Transfer feature to move to new PC
- Multi-PC: Just add the new PC's Machine ID, remove the old one

### Q: Can one .LIC file work on multiple PCs?
**A**: 
- Single-PC: No, one .LIC file = one PC
- Multi-PC: Yes, one .LIC file = multiple PCs (up to PC limit)

### Q: How many PCs can use the software at the same time?
**A**: Set by "Max Concurrent Computers" (default: 5). This is for LAN usage, separate from PC limit.

### Q: What's the difference between PC Limit and Max Concurrent?
**A**: 
- **PC Limit** (Multi-PC only): Total number of computers that CAN use the license
- **Max Concurrent**: Number of computers that can run the software AT THE SAME TIME on a LAN

---

## 🎯 Quick Reference

### Single-PC License
```
✅ Use for: One computer
✅ Machine IDs: 1
✅ .LIC file: Unique per computer
✅ Adding PCs: Generate new license
✅ Best for: Individual practitioners, single-PC clinics
```

### Multi-PC License
```
✅ Use for: Multiple computers in a LAN
✅ Machine IDs: 2-100
✅ .LIC file: Same file for all computers
✅ Adding PCs: Just add Machine ID (no new .LIC needed)
✅ Best for: Multi-PC clinics, hospitals, chains
```

---

## 📞 Support

For technical issues or questions:
- Check the Admin Guide: `docs/MULTI_PC_ADMIN_GUIDE.md`
- Check the API Reference: `docs/MULTI_PC_API_REFERENCE.md`
- Contact development team

---

**Last Updated**: 2024
**Version**: 2.0 (Multi-PC Support)
