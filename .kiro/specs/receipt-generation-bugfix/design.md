# Receipt Generation Bugfix Design

## Overview

The billing system currently generates multiple receipts for the same fee with different RCP numbers because receipt generation logic is scattered across three modules (appointments, doctor panel, and billing) without centralized control. This design formalizes the fix by establishing a single point of receipt generation that occurs only when a fee is first paid with amount > 0, with the RCP number generated only at that initial save point. Subsequent amount updates will only modify the amount without generating new RCP numbers.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when receipt generation occurs multiple times for the same fee across different modules, or when RCP numbers are regenerated on amount updates
- **Property (P)**: The desired behavior - receipts generate exactly once when amount > 0 and is paid, with RCP number generated only at initial save
- **Preservation**: Existing behavior for fee payment, receipt display, and patient workflow that must remain unchanged
- **receiptNumber**: The unique RCP identifier generated once per fee and stored in both BillingQueueItem and BillingReceipt
- **paymentStatus**: The payment state of a fee (pending, paid, partial, exempt) that determines receipt generation eligibility
- **netAmount**: The final amount after discounts, must be > 0 to generate a receipt
- **BillingQueueItem**: The fee record in the billing queue that tracks appointment fees
- **BillingReceipt**: The receipt record that stores receipt details and RCP number
- **visitId**: The unique identifier linking a fee to a doctor visit, used to prevent duplicate receipts

## Bug Details

### Fault Condition

The bug manifests when receipt generation logic is triggered multiple times for the same fee across different modules (appointments, doctor panel, billing), or when amount updates cause new RCP numbers to be generated. The system lacks a centralized control point to ensure receipts are generated exactly once at the correct time.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type FeeUpdateEvent
  OUTPUT: boolean
  
  RETURN (input.module IN ['appointments', 'doctor-panel', 'billing'])
         AND (input.paymentStatus = 'paid' OR input.paymentStatus = 'partial')
         AND (input.netAmount > 0)
         AND (receiptAlreadyExists(input.visitId) OR 
              receiptGeneratedInDifferentModule(input.visitId) OR
              rcpNumberRegenerated(input.visitId))
END FUNCTION
```

### Examples

**Example 1: Duplicate Receipt from Appointment and Billing**
- Appointment module: Fee paid with amount ₹300 → Generates Receipt RCP-1772862765381
- Billing module: Same fee processed → Generates Receipt RCP-1772862749702 (different RCP)
- Expected: Only one receipt with one RCP number
- Actual: Two receipts with different RCP numbers

**Example 2: RCP Number Regenerated on Amount Update**
- Initial save: Fee amount ₹300, RCP-1772862765381 generated
- Doctor panel updates amount to ₹400 → New RCP-1772862749702 generated
- Expected: Same RCP-1772862765381, only amount updated to ₹400
- Actual: New RCP number generated, creating confusion in records

**Example 3: Pending Fee Updated Then Paid**
- Doctor panel: Updates pending fee from ₹0 to ₹300 (no receipt, pending)
- Billing module: Marks as paid → Generates Receipt RCP-1772862765381
- Expected: Single receipt generated only when marked paid
- Actual: May generate multiple receipts if logic not centralized

**Example 4: Free Follow-up Then Billing Update**
- Appointment: Free follow-up (₹0, no receipt)
- Doctor panel: Updates to ₹300 (still pending, no receipt)
- Billing module: Marks as paid → Generates Receipt RCP-1772862765381
- Expected: Single receipt generated only in billing module
- Actual: Correct in this scenario, but inconsistent with other flows

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Fees paid in appointment scheduling with amount > 0 must continue to generate receipts immediately
- Fees updated in doctor panel must continue to allow amount changes
- Billing module must continue to process pending fees and mark them as complete
- Patient workflow (pending → completed tab) must remain unchanged
- Receipt display in Fee/History tab must continue to show all receipts
- Report tab must continue to display receipt information correctly
- Multiple fees for different visits must continue to generate separate receipts

**Scope:**
All inputs that do NOT involve duplicate receipt generation or RCP regeneration should be completely unaffected by this fix. This includes:
- Mouse clicks on buttons and UI interactions
- Fee display and formatting
- Patient search and filtering
- Receipt printing and sharing
- Historical data and reports

## Hypothesized Root Cause

Based on the bug description and code analysis, the most likely issues are:

1. **Scattered Receipt Generation Logic**: Receipt generation occurs in three separate modules (appointments, doctor panel, billing) without coordination
   - Appointments module generates receipts when fee is paid
   - Billing module generates receipts independently without checking if one already exists
   - No centralized check to prevent duplicate generation

2. **Missing Receipt Existence Checks**: When processing fees, modules don't properly check if a receipt already exists
   - receiptNumber field on BillingQueueItem may not be consistently populated
   - billingReceiptDb queries may not find existing receipts by visitId
   - Fee history may have receipt references that aren't checked

3. **RCP Number Regeneration on Updates**: Amount updates trigger new RCP number generation instead of reusing existing ones
   - generateReceiptNumber() is called on every fee update
   - No logic to preserve existing RCP number when only amount changes
   - receiptNumber field not properly maintained across updates

4. **Incomplete Receipt Tracking**: No reliable way to track which fees already have receipts
   - receiptNumber field on BillingQueueItem not always populated
   - No single source of truth for receipt-to-fee mapping
   - Multiple query methods (by receiptNumber, by billingQueueId, by visitId) may return inconsistent results

5. **Module Coordination Issues**: Modules don't communicate about receipt generation status
   - Appointments module generates receipt without notifying billing
   - Billing module doesn't know if appointment already generated receipt
   - Doctor panel updates don't preserve receipt information

## Correctness Properties

Property 1: Fault Condition - Single Receipt Generation for Paid Fees

_For any_ fee where the payment status changes to 'paid' and netAmount > 0, the fixed system SHALL generate exactly one receipt with one RCP number, regardless of which module initiates the payment. If a receipt already exists for that fee, the system SHALL reuse the existing receipt and NOT generate a new one.

**Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Preservation - RCP Number Stability on Amount Updates

_For any_ fee that already has a receipt with an RCP number, subsequent amount updates SHALL only modify the amount field and NOT regenerate the RCP number. The original RCP number SHALL be preserved and remain associated with the fee.

**Validates: Requirements 2.4, 2.5**

Property 3: Preservation - Non-Paid Fee Behavior

_For any_ fee with paymentStatus = 'pending' or 'partial', the fixed system SHALL NOT generate a receipt, regardless of which module processes the fee. Receipt generation SHALL be deferred until the fee is marked as 'paid'.

**Validates: Requirements 2.2, 3.2**

Property 4: Preservation - Existing Workflow Behavior

_For any_ user interaction that does NOT involve receipt generation (fee display, patient navigation, button clicks, report viewing), the fixed system SHALL produce exactly the same behavior as the original system, preserving all existing functionality.

**Validates: Requirements 3.1, 3.3, 3.4, 3.5**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct, the fix requires centralizing receipt generation logic and ensuring RCP numbers are generated only once.

**File**: `src/lib/db/database.ts`

**New Function**: `createOrReuseReceipt()`

**Specific Changes**:

1. **Create Centralized Receipt Generation Function**:
   - New function `createOrReuseReceipt(billingQueueItem, receiptItems)` in database.ts
   - This function checks if receipt already exists by multiple methods (receiptNumber, billingQueueId, visitId)
   - If receipt exists, returns existing receipt without creating duplicate
   - If no receipt exists and netAmount > 0 and paymentStatus = 'paid', generates new receipt with RCP number
   - Returns receipt object with receiptNumber

2. **Preserve RCP Number on Amount Updates**:
   - When updating BillingQueueItem amount, check if receiptNumber already exists
   - If receiptNumber exists, preserve it and don't regenerate
   - Only update the amount in the receipt, not the RCP number
   - Update billingReceiptDb with new amounts if receipt exists

3. **Update Appointments Module**:
   - When fee is paid in appointment scheduling, call centralized `createOrReuseReceipt()` function
   - Store receiptNumber on BillingQueueItem for future reference
   - Don't create receipt directly in appointments module

4. **Update Billing Module**:
   - When marking fee as paid, call centralized `createOrReuseReceipt()` function
   - Check for existing receipt before creating new one
   - Use receiptNumber from BillingQueueItem if available
   - Query billingReceiptDb by visitId as fallback

5. **Update Doctor Panel**:
   - When updating fee amount, preserve existing receiptNumber
   - Don't regenerate RCP number on amount updates
   - Only update amount in BillingQueueItem and BillingReceipt if receipt exists

6. **Remove "Generate Receipt" Button from Billing Module**:
   - Remove manual receipt generation button from UI
   - Receipt generation is now automatic when fee is marked paid
   - Show "Save" button for pending fees, "Complete" button for paid fees

7. **Update Complete Button Behavior**:
   - Complete button moves patient from pending to completed tab
   - Does NOT generate new receipt (receipt already exists if fee was paid)
   - Only updates status to 'completed'

### Implementation Details

**Centralized Receipt Generation Logic:**
```
FUNCTION createOrReuseReceipt(billingQueueItem, receiptItems)
  INPUT: billingQueueItem (BillingQueueItem), receiptItems (BillingReceiptItem[])
  OUTPUT: BillingReceipt with receiptNumber
  
  // Check if receipt already exists
  IF billingQueueItem.receiptNumber THEN
    existingReceipt := billingReceiptDb.getByReceiptNumber(billingQueueItem.receiptNumber)
    IF existingReceipt THEN
      RETURN existingReceipt
    END IF
  END IF
  
  // Check by billingQueueId
  existingReceipt := billingReceiptDb.getByBillingQueueId(billingQueueItem.id)
  IF existingReceipt THEN
    RETURN existingReceipt
  END IF
  
  // Check by visitId
  existingReceipt := billingReceiptDb.getByVisitId(billingQueueItem.visitId)
  IF existingReceipt THEN
    RETURN existingReceipt
  END IF
  
  // No existing receipt - create new one only if conditions met
  IF billingQueueItem.netAmount > 0 AND billingQueueItem.paymentStatus = 'paid' THEN
    receiptNumber := generateReceiptNumber()
    receipt := {
      receiptNumber,
      billingQueueId: billingQueueItem.id,
      visitId: billingQueueItem.visitId,
      patientId: billingQueueItem.patientId,
      items: receiptItems,
      netAmount: billingQueueItem.netAmount,
      paymentStatus: 'paid',
      paymentMethod: billingQueueItem.paymentMethod,
      createdAt: NOW()
    }
    RETURN billingReceiptDb.create(receipt)
  END IF
  
  RETURN null
END FUNCTION
```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Fault Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Write tests that simulate fee payment in different modules and assert that only one receipt is generated with one RCP number. Run these tests on the UNFIXED code to observe failures and understand the root cause.

**Test Cases**:

1. **Appointment Payment Test**: Simulate paying fee in appointment scheduling with amount ₹300 (will fail on unfixed code - may generate receipt)
2. **Billing Payment Test**: Simulate marking same fee as paid in billing module (will fail on unfixed code - generates duplicate receipt with different RCP)
3. **Amount Update Test**: Simulate updating fee amount from ₹300 to ₹400 (will fail on unfixed code - regenerates RCP number)
4. **Pending to Paid Test**: Simulate fee starting as pending, then marked as paid (will fail on unfixed code - may generate multiple receipts)

**Expected Counterexamples**:
- Multiple receipts generated for same fee with different RCP numbers
- RCP number changes when amount is updated
- Possible causes: scattered receipt generation logic, missing existence checks, RCP regeneration on updates

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := fixedSystem.processFee(input)
  ASSERT result.receiptCount = 1
  ASSERT result.rcpNumber = result.originalRcpNumber
  ASSERT result.paymentStatus = 'paid'
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalSystem.processFee(input) = fixedSystem.processFee(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for non-duplicate scenarios, then write property-based tests capturing that behavior.

**Test Cases**:

1. **Pending Fee Preservation**: Verify pending fees don't generate receipts on unfixed code, then write test to verify this continues after fix
2. **Exempt Fee Preservation**: Verify exempt fees (₹0) don't generate receipts on unfixed code, then write test to verify this continues after fix
3. **Multiple Fees Preservation**: Verify different fees generate separate receipts on unfixed code, then write test to verify this continues after fix
4. **UI Interaction Preservation**: Verify button clicks and navigation work correctly on unfixed code, then write test to verify this continues after fix

### Unit Tests

- Test centralized `createOrReuseReceipt()` function with existing receipt
- Test centralized `createOrReuseReceipt()` function with no existing receipt
- Test that receiptNumber is preserved on amount updates
- Test that RCP number is not regenerated when amount changes
- Test that pending fees don't generate receipts
- Test that exempt fees (₹0) don't generate receipts
- Test that paid fees with amount > 0 generate receipts

### Property-Based Tests

- Generate random fee amounts and verify receipt generation only occurs when amount > 0 and status = 'paid'
- Generate random amount updates and verify RCP number remains stable
- Generate random fee sequences and verify each unique fee gets exactly one receipt
- Generate random payment status transitions and verify receipts only generate on 'paid' status

### Integration Tests

- Test full flow: Appointment → Fee paid → Receipt generated → Billing shows receipt
- Test full flow: Appointment → Fee pending → Doctor panel updates amount → Billing marks paid → Receipt generated
- Test full flow: Free follow-up → Doctor panel updates amount → Billing marks paid → Receipt generated
- Test Complete button moves patient without generating new receipt
- Test that receipt appears in Fee/History tab after payment
- Test that receipt appears in Report tab
