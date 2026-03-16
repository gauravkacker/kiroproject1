# Bugfix Requirements Document

## Introduction

This bugfix addresses an issue in the Billing module where patients with Free Follow-up fees (₹0) and a paid bill status are not being marked as completed and moved to the bottom of the billing queue. The system currently only marks patients as completed when both fees AND bill status are paid, but fails to account for the case where the fee is 0 (Free Follow-up) and the bill status is already paid. This causes Free Follow-up patients to remain in the active queue even though they should be considered completed.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the system does NOT mark the patient as completed
1.2 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the system does NOT move the patient to the bottom of the billing queue
1.3 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the patient remains in the active billing queue

### Expected Behavior (Correct)

2.1 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the system SHALL mark the patient as completed
2.2 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the system SHALL move the patient to the bottom of the billing queue
2.3 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = Paid THEN the patient SHALL be grayed out in the UI

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a patient has Fee = ₹X (where X > 0) AND Bill Status = Paid THEN the system SHALL CONTINUE TO mark the patient as completed
3.2 WHEN a patient has Fee = ₹X (where X > 0) AND Bill Status = Paid THEN the system SHALL CONTINUE TO move the patient to the bottom of the billing queue
3.3 WHEN a patient has Fee = ₹0 (Free Follow-up) AND Bill Status = NOT Paid THEN the system SHALL CONTINUE TO keep the patient in the active queue
3.4 WHEN a patient has Fee = ₹X (where X > 0) AND Bill Status = NOT Paid THEN the system SHALL CONTINUE TO keep the patient in the active queue
