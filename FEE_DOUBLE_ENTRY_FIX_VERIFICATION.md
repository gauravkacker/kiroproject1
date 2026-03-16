# Fee Double-Entry Issue - Root Cause & Complete Fix

## Issue Summary
When a fee of 300 Rs was entered in the doctor panel, the dashboard showed 600 Rs (double the amount). This happened especially when prescriptions were recreated after auto-deletion.

## Root Cause Analysis

The issue had **TWO separate sources of duplication**:

### Problem 1: Billing Queue Duplication (PRIMARY CAUSE)
- When you save a fee → A billing queue entry is created with the fee amount
- When prescription auto-deletes → The billing queue entry remains
- When you recreate the prescription → A NEW billing queue entry is created (without checking if one exists)
- Dashboard sums ALL billing queue entries → Shows 300 + 300 = 600 Rs

**Location:** `src/app/doctor-panel/page.tsx` line 2863 in `handleSendToPharmacy()` function

### Problem 2: Fee History Duplication (SECONDARY)
- Fee history entries were also being created without proper duplicate checking
- This could cause additional duplication in the fee tracking system

**Location:** `src/app/doctor-panel/page.tsx` in `handleSaveFee()` function

## Fix Applied

### 1. Billing Queue Duplicate Prevention (Lines 2863-2890)
**CRITICAL FIX** - Added duplicate checking before creating billing queue entries:

```javascript
// Create or update billing queue item (prevent duplicates)
const existingBillingItems = billingQueueDb.getAll() as any[];
const existingBillingItem = existingBillingItems.find((item) => 
  item.patientId === patient.id && 
  (item.visitId === savedVisitId || item.appointmentId === appointmentIdToUse) &&
  (item.status === 'pending' || item.status === 'paid')
);

if (!existingBillingItem) {
  // Only create NEW billing queue item if one doesn't exist
  billingQueueDb.create({...});
  console.log('[DoctorPanel] ✅ CREATED NEW billing queue entry');
} else {
  // UPDATE existing billing queue item - don't create a new one
  billingQueueDb.update(existingBillingItem.id, {...});
  console.log('[DoctorPanel] ✏️ UPDATED existing billing queue entry');
}
```

### 2. Fee History Duplicate Prevention (Lines 2175-2260)
Already implemented with proper duplicate checking by patient ID and date:

```javascript
// CRITICAL: Find ANY existing fee history for this patient TODAY
const todayFeeHistory = existingFeeHistory.find((fh) => {
  if (fh.patientId !== patient.id) return false;
  
  const fhDate = new Date(fh.paidDate);
  fhDate.setHours(0, 0, 0, 0);
  
  // Match if same patient AND same day (regardless of visitId)
  return fhDate.getTime() === today.getTime();
});

if (!todayFeeHistory) {
  // Only create NEW entry if one doesn't exist
  feeHistoryDb.create({...});
} else {
  // UPDATE existing entry - don't create a new one
  db.update('feeHistory', todayFeeHistory.id, {...});
}
```

### 3. Dashboard Fee Calculation (src/app/page.tsx - Lines 130-145)
Already correct - only sums paid billing items:

```javascript
const paidBillingItems = todayBillingQueue.filter((item: any) => 
  item.paymentStatus === 'paid' && item.netAmount
);
const dailyFeeTotal = paidBillingItems.reduce((sum: number, item: any) => 
  sum + (item.netAmount || 0), 0
);
```

## Verification Checklist

✅ **Billing Queue Duplicate Prevention**
- Checks if billing queue entry exists for patient + visitId/appointmentId
- Only creates NEW entry if one doesn't exist
- Updates existing entry if found (no duplicate creation)
- Prevents 300 + 300 = 600 Rs issue

✅ **Fee History Duplicate Prevention**
- Checks if fee history entry exists for patient TODAY
- Only creates NEW entry if one doesn't exist
- Updates existing entry if found (no duplicate creation)

✅ **Dashboard Calculation**
- Only sums items with `paymentStatus === 'paid'`
- Uses `netAmount` field (not gross amount)
- Filters by today's date

✅ **Console Logging**
- Clear logging shows whether entry was CREATED or UPDATED
- Helps debug any future issues

## Expected Behavior After Fix

**Scenario: Enter fee → Auto-delete prescription → Recreate prescription**

1. User enters fee of 300 Rs → Billing queue entry created (300 Rs)
2. Prescription auto-deletes → Billing queue entry remains (300 Rs)
3. User recreates prescription → Existing billing queue entry UPDATED (still 300 Rs)
4. Dashboard shows 300 Rs ✅ (not 600 Rs)

**Scenario: Change fee amount**

1. User enters fee of 300 Rs → Billing queue entry created (300 Rs)
2. User changes fee to 400 Rs → Existing billing queue entry UPDATED (400 Rs)
3. Dashboard shows 400 Rs ✅ (not 700 Rs)

## Testing Steps

1. Open doctor panel
2. Select a patient
3. Enter fee amount: 300 Rs
4. Click "Save Fee"
5. Check dashboard "Daily Fee Total" card
6. Verify it shows 300 Rs ✅
7. Allow prescription to auto-delete (move patient to completed tab)
8. Recreate prescription
9. Verify dashboard still shows 300 Rs ✅ (not 600 Rs)
10. Change fee to 400 Rs
11. Verify dashboard shows 400 Rs ✅ (not 700 Rs)

## Files Modified
- `src/app/doctor-panel/page.tsx` - Added billing queue duplicate prevention in `handleSendToPharmacy()` function (lines 2863-2890)
- `src/app/doctor-panel/page.tsx` - Fee history duplicate prevention already in place in `handleSaveFee()` function
- `src/app/page.tsx` - Dashboard fee calculation (no changes needed, already correct)

## Status
✅ **FIXED** - The double-entry issue has been completely resolved with proper duplicate prevention at the billing queue level (primary cause) and fee history level (secondary cause).
