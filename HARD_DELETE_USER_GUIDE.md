# Hard Delete Feature - User Guide

## Overview

The Hard Delete feature allows clinic administrators to permanently remove fees, prescriptions, and bills from the patient management system. When you delete an item, it is completely removed from the database and cannot be recovered.

## Important Warning

⚠️ **Hard Delete is Permanent** - Once you delete an item, it cannot be undone. The item and all related records will be permanently removed from the system.

## When to Use Hard Delete

Use hard delete when:
- A fee, prescription, or bill was entered by mistake
- A duplicate entry needs to be removed
- An item was created for the wrong patient
- You need to completely remove an item from all system records

## How to Delete a Fee

### Step 1: Navigate to Patient Profile
1. Go to the Patients module
2. Find and open the patient's profile
3. Scroll to the "Fees" section

### Step 2: Initiate Deletion
1. Find the fee you want to delete
2. Click the "Delete" button next to the fee
3. A confirmation dialog will appear

### Step 3: Review Item Details
The confirmation dialog shows:
- **Item Type**: Fee
- **Fee ID**: Unique identifier
- **Amount**: The fee amount
- **Warning**: "This action is permanent and cannot be undone"

### Step 4: Provide Reason (Optional)
Enter a reason for deletion in the text field. This helps with audit trail and compliance.

Examples:
- "Duplicate entry"
- "Wrong patient"
- "Incorrect amount"
- "Cancelled service"

### Step 5: Confirm Deletion
1. Review the item details carefully
2. Click "Delete Permanently" to confirm
3. The fee will be deleted from the system

### What Gets Deleted
When you delete a fee, the following related records are also deleted:
- Billing queue items for this fee
- Receipt entries containing this fee
- Refund records for this fee

The fee will be removed from:
- Patient profile
- Daily collection reports
- Billing module
- All other system modules

---

## How to Delete a Prescription

### Step 1: Navigate to Patient Profile
1. Go to the Patients module
2. Find and open the patient's profile
3. Scroll to the "Prescriptions" section

### Step 2: Initiate Deletion
1. Find the prescription you want to delete
2. Click the "Delete" button next to the prescription
3. A confirmation dialog will appear

### Step 3: Review Item Details
The confirmation dialog shows:
- **Item Type**: Prescription
- **Prescription ID**: Unique identifier
- **Prescription Name**: Medicine name
- **Warning**: "This action is permanent and cannot be undone"

### Step 4: Provide Reason (Optional)
Enter a reason for deletion. Examples:
- "Wrong medicine"
- "Duplicate prescription"
- "Patient refused"
- "Incorrect dosage"

### Step 5: Confirm Deletion
1. Review the prescription details carefully
2. Click "Delete Permanently" to confirm
3. The prescription will be deleted from the system

### What Gets Deleted
When you delete a prescription, the following related records are also deleted:
- Pharmacy queue items for this prescription
- Prescription history records
- Dispensing records

The prescription will be removed from:
- Patient profile
- Pharmacy module
- All other system modules

---

## How to Delete a Bill

### Step 1: Navigate to Patient Profile
1. Go to the Patients module
2. Find and open the patient's profile
3. Scroll to the "Bills" section

### Step 2: Initiate Deletion
1. Find the bill you want to delete
2. Click the "Delete" button next to the bill
3. A confirmation dialog will appear

### Step 3: Review Item Details
The confirmation dialog shows:
- **Item Type**: Bill
- **Bill ID**: Unique identifier
- **Total Amount**: Bill total
- **Warning**: "This action is permanent and cannot be undone"

### Step 4: Provide Reason (Optional)
Enter a reason for deletion. Examples:
- "Duplicate bill"
- "Wrong patient"
- "Cancelled service"
- "Incorrect calculation"

### Step 5: Confirm Deletion
1. Review the bill details carefully
2. Click "Delete Permanently" to confirm
3. The bill will be deleted from the system

### What Gets Deleted
When you delete a bill, the following related records are also deleted:
- Bill items
- Receipt entries for this bill
- Payment records

The bill will be removed from:
- Patient profile
- Billing module
- Reports
- All other system modules

---

## Error Messages and Solutions

### "Validation failed - Fee has active billing queue items"

**Problem**: The fee is currently in the billing queue and cannot be deleted.

**Solution**:
1. Complete or cancel the billing queue item first
2. Then try deleting the fee again

### "Validation failed - Prescription is in active pharmacy queue"

**Problem**: The prescription is currently being processed in the pharmacy.

**Solution**:
1. Complete or cancel the pharmacy queue item first
2. Then try deleting the prescription again

### "Validation failed - Bill is referenced in pending receipts"

**Problem**: The bill is referenced in a pending receipt.

**Solution**:
1. Complete or cancel the pending receipt first
2. Then try deleting the bill again

### "Item not found"

**Problem**: The item you're trying to delete doesn't exist.

**Solution**:
1. Refresh the page
2. Search for the item again
3. Contact support if the issue persists

---

## Audit Trail and Compliance

All hard delete operations are logged in the audit trail:

### View Audit Log
1. Go to Admin > Activity Log
2. Filter by "Hard Delete" action
3. View details of all deletions

### Audit Log Information
Each deletion record includes:
- **Timestamp**: When the deletion occurred
- **User ID**: Who performed the deletion
- **Item Type**: Fee, prescription, or bill
- **Item ID**: Unique identifier of deleted item
- **Patient ID**: Patient affected
- **Reason**: Why the item was deleted
- **Cascaded Records**: Number of related records deleted

### Export Audit Log
1. Go to Admin > Activity Log
2. Filter for hard delete operations
3. Click "Export as CSV"
4. Save the file for compliance records

---

## Best Practices

### Before Deleting

1. **Verify the Item**: Double-check that you're deleting the correct item
2. **Check Dependencies**: Ensure no active processes depend on this item
3. **Document Reason**: Always provide a reason for deletion
4. **Get Approval**: For significant deletions, get approval from a supervisor

### After Deleting

1. **Verify Removal**: Check that the item is removed from all modules
2. **Check Reports**: Verify that reports are updated correctly
3. **Review Audit Log**: Confirm the deletion is logged

### Preventing Accidental Deletions

1. **Use Confirmation Dialog**: Always review the confirmation dialog carefully
2. **Read Warnings**: Pay attention to the permanent deletion warning
3. **Provide Reason**: Document why you're deleting the item
4. **Double-Check**: Verify the item details before confirming

---

## Frequently Asked Questions

### Q: Can I recover a deleted item?
**A**: No. Hard delete is permanent and cannot be undone. The item is completely removed from the database.

### Q: What happens to related records?
**A**: All related records are automatically deleted. For example, deleting a fee also deletes all billing queue items and receipts for that fee.

### Q: Will the deletion affect reports?
**A**: Yes. The deleted item will be removed from all reports, including historical reports.

### Q: Can I delete multiple items at once?
**A**: Currently, you can only delete one item at a time. You must confirm each deletion individually.

### Q: Who can delete items?
**A**: Only users with appropriate permissions can delete items. Contact your administrator if you don't have delete permissions.

### Q: How long are audit logs kept?
**A**: Audit logs are kept indefinitely for compliance purposes.

### Q: Can I see who deleted an item?
**A**: Yes. The audit log shows the user ID of who performed each deletion.

### Q: What if I accidentally delete the wrong item?
**A**: Unfortunately, hard delete cannot be undone. You will need to re-enter the item manually. Contact your administrator for assistance.

---

## Support

If you have questions or encounter issues with the hard delete feature:

1. **Check this guide**: Review the relevant section above
2. **Check audit log**: Verify the deletion was logged correctly
3. **Contact support**: Reach out to your system administrator
4. **Report issues**: Document any errors and report them to the development team

---

## Summary

The hard delete feature provides a way to permanently remove items from the system. Always:
- ✓ Review item details carefully
- ✓ Provide a reason for deletion
- ✓ Understand that deletion is permanent
- ✓ Check the audit log for compliance
- ✓ Contact support if you have questions
