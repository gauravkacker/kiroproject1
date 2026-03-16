# Implementation Plan

## Phase 1: Exploratory Bug Condition Testing

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Free Follow-up Completion
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope the property to the concrete failing case(s) to ensure reproducibility
  - Test implementation details from Bug Condition in design:
    - Create a patient with Fee = ₹0 (Free Follow-up) and Bill Status = "Paid"
    - Assert that isCompleted = true
    - Assert that patient is moved to bottom of queue
    - Assert that UI display shows grayed-out state
  - The test assertions should match the Expected Behavior Properties from design
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found to understand root cause:
    - Observe whether isCompleted remains false
    - Observe whether patient stays in active queue
    - Observe whether UI does not gray out the patient
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 2.1, 2.2, 2.3_

## Phase 2: Preservation Testing

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Non-Zero Fee and Other States
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy inputs:
    - Observe: Patients with Fee > ₹0 and Bill Status = "Paid" are marked as completed
    - Observe: Patients with Fee > ₹0 and Bill Status = "Unpaid" remain in active queue
    - Observe: Patients with Fee = ₹0 and Bill Status = "Unpaid" remain in active queue
    - Observe: Queue ordering places completed patients at bottom
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements:
    - Property: For all patients where NOT (Fee = ₹0 AND Bill Status = "Paid"), completion status should match original behavior
    - Property: For all non-zero fee patients with paid status, isCompleted = true
    - Property: For all non-zero fee patients with unpaid status, isCompleted = false
    - Property: For all zero-fee patients with unpaid status, isCompleted = false
    - Property: Queue ordering is preserved - completed patients appear at bottom
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

## Phase 3: Implementation

- [ ] 3. Fix for Free Follow-up Completion Logic

  - [ ] 3.1 Implement the fix
    - Locate the completion status logic in the Billing module (likely in `src/app/billing/page.tsx` or related service)
    - Identify the completion condition that currently excludes zero-fee patients
    - Update the condition to include zero-fee patients with paid bill status:
      - Change from: `if (fee > 0 && billStatus === "Paid")` or similar
      - Change to: `if (billStatus === "Paid")` (since zero-fee patients with paid status should be completed)
      - OR: `if ((fee >= 0) && billStatus === "Paid")` (explicitly include zero-fee case)
    - Ensure the completion logic does not have separate branches for zero-fee vs non-zero-fee patients
    - Verify that queue filtering logic correctly moves completed patients to bottom
    - Verify that UI display logic correctly grays out completed patients regardless of fee amount
    - Ensure state transitions are handled: when bill status changes to "Paid" for zero-fee patient, completion status updates immediately
    - Verify data persistence: completion status is properly saved and retrieved
    - _Bug_Condition: isBugCondition(patient) where patient.fee == 0 AND patient.billStatus == "Paid" AND patient.isCompleted == false_
    - _Expected_Behavior: Patient should be marked as completed (isCompleted = true) and moved to bottom of queue with grayed-out UI display_
    - _Preservation: Patients with Fee > ₹0 and any bill status, and patients with Fee = ₹0 and Bill Status = "Unpaid" must maintain existing behavior_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4_

  - [ ] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Free Follow-up Completion
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - Verify that patients with Fee = ₹0 and Bill Status = "Paid" are now marked as completed
    - Verify that these patients are moved to bottom of queue
    - Verify that UI correctly displays them as grayed-out
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Non-Zero Fee and Other States
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)
    - Verify that non-zero fee patients continue to work as before
    - Verify that unpaid bills continue to work as before
    - Verify that queue ordering is preserved
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

## Phase 4: Validation

- [ ] 4. Checkpoint - Ensure all tests pass
  - Verify that all exploration tests pass (Property 1: Expected Behavior)
  - Verify that all preservation tests pass (Property 2: Preservation)
  - Verify that no regressions were introduced
  - Verify that the fix correctly handles all edge cases:
    - Multiple free follow-up patients with paid status
    - Switching bill status from Paid to Unpaid for free follow-up patients
    - Switching bill status from Unpaid to Paid for free follow-up patients
    - Mixed queue with both zero-fee and non-zero-fee patients
  - Ensure all tests pass, ask the user if questions arise
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4_
