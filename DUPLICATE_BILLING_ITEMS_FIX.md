# Duplicate Billing Items Fix

## Problem Identified
- Billing queue showing **(0 active, 2 completed)** when only 1 patient was completed
- Dashboard showing 600 Rs instead of 300 Rs for a single patient
- **Root cause:** Duplicate billing items were being created for the same visit

## Why Duplicates Were Created

### Scenario 1: Pharmacy Queue Processing
1. Pharmacy item marked as "prepared"
2. `checkPharmacyQueue()` runs every 3 seconds
3. Creates a billing item for the visit
4. If `checkPharmacyQueue()` runs again before deduplication, it creates another item
5. Result: 2 billing items for the same visit

### Scenario 2: Fee Payment Processing
1. Fee is marked as paid
2. Billing item is updated
3. If the same fee is processed again (double-click), another item is created
4. Result: 2 billing items for the same visit

## Solution Implemented

### 1. Immediate Deduplication After Item Creation
**Location:** `src/app/billing/page.tsx` - `checkPharmacyQueue()` function

When a new billing item is created:
```typescript
// CRITICAL: Immediately check for duplicates after creation
const allBillingAfterCreate = billingQueueDb.getAll();
const duplicatesForThisVisit = allBillingAfterCreate.filter(b => b.visitId === pharmacyItem.visitId);

if (duplicatesForThisVisit.length > 1) {
  // Keep newest, delete older ones
  const sorted = duplicatesForThisVisit.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  
  for (let i = 1; i < sorted.length; i++) {
    billingQueueDb.delete(sorted[i].id);
  }
}
```

### 2. Deduplication After Fee Payment
**Location:** `src/app/billing/page.tsx` - Fee payment handler

When a fee is marked as paid:
```typescript
// Check for duplicates after fee payment
const allBillingAfterFeePayment = billingQueueDb.getAll();
const duplicatesForThisVisit = allBillingAfterFeePayment.filter(b => b.visitId === selectedItem.visitId);

if (duplicatesForThisVisit.length > 1) {
  // Keep the updated one, delete others
  const sorted = duplicatesForThisVisit.sort((a, b) => 
    new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
  );
  
  for (let i = 1; i < sorted.length; i++) {
    billingQueueDb.delete(sorted[i].id);
  }
}
```

### 3. Deduplication After Bill Payment
**Location:** `src/app/billing/page.tsx` - Bill payment handler

When a bill is marked as paid:
```typescript
// Check for duplicates after bill payment
const allBillingAfterBillPayment = billingQueueDb.getAll();
const duplicatesForThisVisit = allBillingAfterBillPayment.filter(b => b.visitId === viewingBillingItem.visitId);

if (duplicatesForThisVisit.length > 1) {
  // Keep the updated one, delete others
  const sorted = duplicatesForThisVisit.sort((a, b) => 
    new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
  );
  
  for (let i = 1; i < sorted.length; i++) {
    billingQueueDb.delete(sorted[i].id);
  }
}
```

## How It Works

### Before Fix
```
1. Create patient → 1 billing item
2. Mark fee as paid → 1 billing item (updated)
3. Pharmacy queue runs → 2 billing items (duplicate created!)
4. Dashboard counts both → Shows 600 Rs (300 + 300)
5. Billing queue shows (0 active, 2 completed)
```

### After Fix
```
1. Create patient → 1 billing item
2. Mark fee as paid → 1 billing item (updated)
   → Deduplication runs → Still 1 item ✅
3. Pharmacy queue runs → Detects duplicate
   → Deduplication runs → Deletes duplicate ✅
4. Dashboard counts once → Shows 300 Rs ✅
5. Billing queue shows (0 active, 1 completed) ✅
```

## Console Logs for Debugging

When duplicates are detected and removed, you'll see:
```
[Billing] ⚠️ DUPLICATE DETECTED after creation! Found 2 items for visitId: visit-123
[Billing] ✅ Deleted duplicate: billing-456 (keeping newest: billing-123)
```

## Testing Steps

1. **Create a patient with 300 Rs fee**
   - Verify billing queue shows (0 active, 1 pending)

2. **Mark fee as paid**
   - Verify billing queue shows (0 active, 1 completed)
   - Verify dashboard shows 300 Rs (not 600 Rs)
   - Check console for deduplication logs

3. **Refresh the page**
   - Verify billing queue still shows (0 active, 1 completed)
   - Verify dashboard still shows 300 Rs

4. **Create another patient**
   - Verify billing queue shows (1 pending, 1 completed)
   - Verify dashboard shows 300 Rs (only the completed one)

5. **Mark second patient's fee as paid**
   - Verify billing queue shows (0 active, 2 completed)
   - Verify dashboard shows 600 Rs (both completed)

## Expected Results

✅ **Billing queue count is accurate** - Shows correct number of items
✅ **Dashboard shows correct totals** - 300 Rs per completed patient
✅ **No duplicate items** - Deduplication removes duplicates immediately
✅ **Console logs show deduplication** - Can verify in browser console
✅ **Auto-completion works** - Items move to completed when both fee and bill are paid

## Files Modified
- `src/app/billing/page.tsx` - Added immediate deduplication after item creation, fee payment, and bill payment

## Related Fixes
- Auto-completion logic - Automatically completes items when both fee and bill are paid
- Dashboard filtering - Filters deleted patients and counts only completed items
- Deduplication in loadQueue - Removes duplicates when loading queue for a date
