# Implementation Plan: Receipt Generation Bugfix

## Overview

This implementation plan follows the exploratory bugfix workflow:
1. **Explore** - Write tests BEFORE fix to understand the bug (Fault Condition)
2. **Preserve** - Write tests for non-buggy behavior (Preservation Requirements)
3. **Implement** - Apply the fix with understanding (Expected Behavior)
4. **Validate** - Verify fix works and doesn't break anything

---

## Phase 1: Bug Exploration

- [-] 1. Write bug condition exploration test
  - **Property 1: Fault Condition** - Multiple Receipts Generated for Same Fee
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope the property to concrete failing cases to ensure reproducibility
  - Test implementation details from Fault Condition in design:
    - Simulate fee payment in appointment module with amount ₹300 → generates Receipt RCP-1
    - Simulate same fee processed in billing module → should NOT generate Receipt RCP-2
    - Assert: Only one receipt exists with one RCP number
    - Test that receiptNumber is preserved when amount is updated
    - Test that RCP number is NOT regenerated on amount updates
  - The test assertions should match the Expected Behavior Properties from design (2.1, 2.3, 2.4, 2.5)
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found to understand root cause:
    - Multiple receipts with different RCP numbers for same fee
    - RCP number changes when amount is updated
    - Receipt generation occurs in multiple modules without coordination
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

---

## Phase 2: Preservation Testing

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Non-Buggy Fee Behavior Remains Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy inputs:
    - Pending fees (paymentStatus = 'pending') do NOT generate receipts
    - Exempt fees (netAmount = 0) do NOT generate receipts
    - Different fees for different visits generate separate receipts
    - Fee display, patient navigation, and button clicks work correctly
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements:
    - Property: For all pending fees, no receipt is generated (validates 3.2)
    - Property: For all exempt fees (₹0), no receipt is generated (validates 3.3)
    - Property: For all fees with different visitIds, separate receipts are generated (validates 3.4)
    - Property: For all non-receipt-generation interactions, behavior is unchanged (validates 3.5)
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

---

## Phase 3: Implementation

- [x] 3. Fix receipt generation logic to centralize and prevent duplicates

  - [x] 3.1 Create centralized receipt generation function
    - Create `createOrReuseReceipt()` function in `src/lib/db/database.ts`
    - Function checks if receipt already exists by:
      - receiptNumber on BillingQueueItem
      - billingQueueId in BillingReceipt table
      - visitId in BillingReceipt table
    - If receipt exists, return existing receipt without creating duplicate
    - If no receipt exists and netAmount > 0 and paymentStatus = 'paid', generate new receipt with RCP number
    - Return receipt object with receiptNumber
    - _Bug_Condition: isBugCondition(input) where receipt generation occurs multiple times for same fee_
    - _Expected_Behavior: createOrReuseReceipt() returns exactly one receipt with one RCP number_
    - _Preservation: Pending and exempt fees continue to not generate receipts_
    - _Requirements: 2.1, 2.3, 2.4, 2.5_

  - [x] 3.2 Update appointments module to use centralized function
    - Modify `src/app/appointments/[id]/page.tsx`
    - When fee is paid with amount > 0, call `createOrReuseReceipt()` instead of generating receipt directly
    - Store receiptNumber on BillingQueueItem for future reference
    - Remove direct receipt generation logic from appointments module
    - _Bug_Condition: Appointments module generates receipt without checking if one already exists_
    - _Expected_Behavior: Appointments module uses centralized function to prevent duplicates_
    - _Preservation: Fees paid in appointments continue to generate receipts immediately_
    - _Requirements: 2.1, 3.1_

  - [x] 3.3 Update doctor panel to preserve RCP on amount updates
    - Modify `src/app/doctor-panel/page.tsx`
    - When updating fee amount, check if receiptNumber already exists
    - If receiptNumber exists, preserve it and don't regenerate
    - Only update the amount in BillingQueueItem and BillingReceipt
    - Don't call receipt generation logic on amount updates
    - _Bug_Condition: Amount updates trigger new RCP number generation_
    - _Expected_Behavior: Amount updates preserve existing RCP number_
    - _Preservation: Doctor panel continues to allow amount changes for pending fees_
    - _Requirements: 2.4, 2.5_

  - [x] 3.4 Update billing module to check for existing receipts
    - Modify `src/app/billing/page.tsx`
    - When marking fee as paid, call `createOrReuseReceipt()` function
    - Check for existing receipt before creating new one
    - Use receiptNumber from BillingQueueItem if available
    - Query BillingReceipt by visitId as fallback
    - Remove direct receipt generation logic from billing module
    - _Bug_Condition: Billing module generates receipt without checking if one already exists_
    - _Expected_Behavior: Billing module uses centralized function to prevent duplicates_
    - _Preservation: Billing module continues to generate receipts for pending fees marked as paid_
    - _Requirements: 2.1, 2.3, 3.2_

  - [x] 3.5 Update billing UI to remove manual receipt generation
    - Modify `src/app/billing/page.tsx` UI components
    - Remove "Generate Receipt" button from billing interface
    - Receipt generation is now automatic when fee is marked paid
    - Update button labels: "Save" for pending fees, "Complete" for paid fees
    - Complete button moves patient from pending to completed tab without generating new receipt
    - _Bug_Condition: Manual receipt generation button allows duplicate receipt creation_
    - _Expected_Behavior: Receipt generation is automatic, no manual button needed_
    - _Preservation: Patient workflow (pending → completed) continues to work correctly_
    - _Requirements: 3.5_

---

## Phase 4: Validation

- [x] 4. Verify bug condition exploration test now passes
  - **Property 1: Expected Behavior** - Multiple Receipts Bug is Fixed
  - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
  - The test from task 1 encodes the expected behavior
  - When this test passes, it confirms the expected behavior is satisfied
  - Run bug condition exploration test from step 1
  - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
  - Verify that:
    - Only one receipt is generated for same fee across modules
    - RCP number is preserved on amount updates
    - No duplicate receipts with different RCP numbers
  - _Requirements: 2.1, 2.3, 2.4, 2.5_

- [x] 5. Verify preservation tests still pass
  - **Property 2: Preservation** - Non-Buggy Behavior Unchanged
  - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
  - Run preservation property tests from step 2
  - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
  - Verify that:
    - Pending fees continue to not generate receipts
    - Exempt fees continue to not generate receipts
    - Different fees continue to generate separate receipts
    - UI interactions continue to work correctly
  - Confirm all tests still pass after fix (no regressions)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 6. Checkpoint - Ensure all tests pass
  - Verify all exploration tests pass (Property 1)
  - Verify all preservation tests pass (Property 2)
  - Verify all unit tests pass for centralized function
  - Verify all integration tests pass for end-to-end flows
  - Ensure no regressions in existing functionality
  - Ask the user if questions arise or if additional testing is needed
