# Billing Workflow Guide - Complete Flow

## Overview
The billing system now automatically completes items when both fee and bill are paid, eliminating the need for a manual "Done" button click.

## Complete Workflow

### Step 1: Patient Arrives
- Patient is added to the queue
- A billing queue item is created with status='pending'
- Dashboard shows 0 fees (item is pending, not paid)

### Step 2: Fee Payment
**Location:** Billing → Pending tab → "Process Payment" button

1. Click "Process Payment" on the patient's billing item
2. Enter fee details:
   - Fee Amount (default: 300 Rs)
   - Discount (if any)
   - Payment Method (Cash/Card/UPI/etc.)
3. Click "Save Fee"
4. **Automatic Actions:**
   - If NO bill exists → Status changes to 'completed' ✅
   - If bill exists and is NOT paid → Status changes to 'paid' ⏳
   - If bill exists and IS paid → Status changes to 'completed' ✅
5. Receipt is generated and printed

### Step 3: Bill Payment (If Medicines Prescribed)
**Location:** Billing → Pending tab → "Create Bill" button

1. Click "Create Bill" on the patient's billing item
2. Select medicines from prescriptions
3. Enter quantities and amounts
4. Click "Save Bill"
5. Enter payment amount
6. Click "Pay Bill"
7. **Automatic Actions:**
   - If fee is NOT paid → Status stays 'pending' ⏳
   - If fee IS paid → Status automatically changes to 'completed' ✅
8. Invoice is generated and printed

### Step 4: Item Completion
**Automatic - No user action needed!**

When both fee and bill are paid:
- Status automatically changes to 'completed'
- Item moves to bottom of queue
- Item appears grayed out (opacity-60)
- Done button does NOT appear
- Dashboard counts the fee in daily total

## Status Meanings

| Status | Meaning | Visible In | Dashboard Count |
|--------|---------|-----------|-----------------|
| pending | Waiting for fee/bill payment | Top of queue | ❌ No |
| paid | Fee paid, waiting for bill | Top of queue | ❌ No |
| completed | Both fee and bill paid | Bottom of queue (grayed) | ✅ Yes |

## Dashboard Calculation

**Daily Fee Total = Sum of all 'completed' items with paymentStatus='paid'**

Formula:
```
dailyFeeTotal = billingQueue
  .filter(item => item.status === 'completed')
  .filter(item => item.paymentStatus === 'paid')
  .filter(item => patient exists)
  .sum(item.netAmount)
```

## Common Scenarios

### Scenario A: Fee Only (No Medicines)
```
1. Patient arrives
2. Mark fee as paid
3. Status → 'completed' (automatic)
4. Item moves to bottom
5. Dashboard shows fee
```

### Scenario B: Fee + Bill
```
1. Patient arrives
2. Mark fee as paid → Status = 'paid'
3. Create bill
4. Mark bill as paid → Status = 'completed' (automatic)
5. Item moves to bottom
6. Dashboard shows fee
```

### Scenario C: Duplicate Prevention
```
1. Patient arrives
2. Mark fee as paid
3. Accidentally process same patient again
4. System detects duplicate by visitId
5. Keeps paid item, deletes pending item
6. Dashboard shows fee once (not twice)
```

## Troubleshooting

### Issue: Done button still appears
**Solution:** Refresh the page. The auto-completion should have already happened.

### Issue: Dashboard shows 600 instead of 300
**Cause:** Duplicate billing items from double-click
**Solution:** 
1. Go to `/admin/reset` to clear all data
2. Start fresh with clean database
3. Process patient carefully (single click only)

### Issue: Item not moving to bottom after payment
**Cause:** Page not refreshed after payment
**Solution:** Refresh the page or wait 3 seconds for auto-refresh

## Key Features

✅ **Auto-Completion** - No manual "Done" button needed
✅ **Deduplication** - Prevents duplicate billing items
✅ **Dashboard Accuracy** - Shows correct fee totals
✅ **Single Queue** - Completed items at bottom (grayed out)
✅ **Automatic Receipts** - Generated when fee is paid
✅ **Automatic Invoices** - Generated when bill is paid

## Important Notes

1. **Status Changes Automatically** - Don't wait for Done button
2. **Completed Items Stay Visible** - For reference at bottom of queue
3. **Reopen Available** - Click "Reopen" to move item back to top if needed
4. **No Data Loss** - Completed items are never deleted, just moved to bottom
5. **Dashboard Updates Every 3 Seconds** - Live updates of fee totals
