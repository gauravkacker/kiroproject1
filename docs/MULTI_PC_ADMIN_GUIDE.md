# Multi-PC License Management - Admin Guide

## Overview

Multi-PC licensing allows one license to work on multiple computers in a LAN environment. This guide covers how to create, manage, and upgrade multi-PC licenses.

## Creating a Multi-PC License

### Step 1: Collect Machine IDs

Before creating a multi-PC license, collect Machine IDs from all computers that will use the license:

1. Have the customer run the software on each computer
2. Each computer will display its unique Machine ID
3. Customer should collect all Machine IDs in one document

### Step 2: Generate the License

1. Navigate to Admin Panel → Software Delivery → Generate License
2. Select the customer and plan
3. Choose "Multi-PC License" as the license type
4. Set the PC Limit (2-100 computers)
5. Enter the initial Machine IDs (one per line)
6. Click "Generate License"

The system will:
- Create a license with the specified PC limit
- Add all initial Machine IDs to the authorized list
- Generate ONE .LIC file that works on all authorized computers

### Step 3: Distribute the License

1. Download the generated .LIC file
2. Send the SAME .LIC file to the customer
3. Customer installs the .LIC file on each authorized computer

## Managing Machine IDs

### Viewing Authorized Machines

1. Navigate to Admin Panel → Software Delivery → Licenses
2. Click on a license to view details
3. The Machine ID Management Panel shows:
   - PC Limit
   - Number of authorized machines
   - Available slots
   - List of all authorized Machine IDs with status

### Adding a Machine ID

1. Open the license details page
2. Click "Add Machine ID" button
3. Enter the new Machine ID
4. Click "Add"

The system will:
- Validate the Machine ID format
- Check if PC limit allows adding more machines
- Add the Machine ID to the authorized list
- Regenerate the .LIC file automatically
- Download the updated .LIC file

**Important**: Send the new .LIC file to the customer to replace the old one on ALL computers.

### Removing a Machine ID

1. Open the license details page
2. Find the Machine ID in the table
3. Click "Remove" button
4. Confirm the removal

The system will:
- Remove the Machine ID from the authorized list
- Regenerate the .LIC file automatically
- Download the updated .LIC file

**Note**: You cannot remove the last Machine ID from a multi-PC license.

## Upgrading Single-PC to Multi-PC

### When to Upgrade

Upgrade a single-PC license to multi-PC when:
- Customer needs to use the license on multiple computers
- Customer is expanding their LAN setup
- Customer wants to add more workstations

### Upgrade Process

1. Open the single-PC license details page
2. Click "Upgrade to Multi-PC" button
3. Enter the new PC limit (minimum 2)
4. Review the warning about preserving the existing Machine ID
5. Click "Upgrade License"

The system will:
- Convert the license type from single-PC to multi-PC
- Preserve the existing Machine ID in the authorized list
- Set the new PC limit
- Generate a new v2.0 .LIC file
- Log the upgrade in the audit trail

**Important**: This action cannot be undone.

## Audit Trail

All multi-PC operations are logged in the audit trail:

- License creation with initial Machine IDs
- Machine ID additions (with admin ID and timestamp)
- Machine ID removals (with admin ID and timestamp)
- License upgrades (with old/new PC limits)
- .LIC file regenerations

To view the audit trail:
1. Open the license details page
2. Click "View Audit Log" tab
3. Filter by event type if needed

## Troubleshooting

### Customer Can't Activate License

**Error**: "Machine Not Authorized"

**Solution**:
1. Verify the Machine ID is in the authorized list
2. If not, add the Machine ID using the admin panel
3. Send the updated .LIC file to the customer

### PC Limit Reached

**Error**: "Cannot add more machines - PC limit reached"

**Solution**:
1. Review the current authorized machines
2. Remove unused Machine IDs if possible
3. Or upgrade the license to a higher PC limit (contact sales)

### .LIC File Not Working

**Solution**:
1. Verify the customer is using the latest .LIC file
2. Check that the .LIC file hasn't been corrupted during transfer
3. Regenerate the .LIC file from the admin panel
4. Send the new file to the customer

## Best Practices

1. **Document Machine IDs**: Keep a record of which Machine ID belongs to which computer
2. **Regular Audits**: Review authorized machines periodically to remove unused ones
3. **Communicate Changes**: Always inform customers when sending updated .LIC files
4. **Test First**: When possible, test license changes with one computer before rolling out to all
5. **Backup .LIC Files**: Keep copies of generated .LIC files for reference

## API Reference

For programmatic access, see the API documentation:
- POST `/api/admin/licenses` - Create license
- GET `/api/admin/licenses/[id]/machines` - List authorized machines
- POST `/api/admin/licenses/[id]/machines` - Add Machine ID
- DELETE `/api/admin/licenses/[id]/machines` - Remove Machine ID
- POST `/api/admin/licenses/[id]/upgrade` - Upgrade license
- GET `/api/admin/licenses/[id]/audit-log` - View audit trail
