# Bugfix Requirements Document: Receipt Generation Logic

## Introduction

The billing system is generating multiple receipts for the same fee with different RCP numbers. This occurs because receipt generation logic is scattered across multiple modules (appointments, doctor panel, and billing) without a centralized control point. The bug manifests as duplicate receipts appearing in the Fee/History tab and Report tab, creating confusion and data inconsistency. The fix requires centralizing receipt generation to occur only once when an amount is first paid and greater than zero, with the RCP number generated only at that initial point.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a fee is paid in the appointment scheduling module THEN the system generates a receipt with an RCP number, AND the billing module later generates another receipt with a different RCP number for the same fee

1.2 WHEN the doctor panel updates a fee amount for a pending fee THEN the system may generate a receipt, AND the billing module may generate another receipt with a different RCP number

1.3 WHEN the billing module processes a fee that already has a receipt from another module THEN the system generates an additional receipt with a new RCP number instead of reusing the existing receipt

1.4 WHEN a fee amount is updated multiple times THEN the system generates a new RCP number for each update, resulting in multiple RCP numbers for the same fee (e.g., RCP-1772862765381 and RCP-1772862749702)

### Expected Behavior (Correct)

2.1 WHEN a fee is paid in the appointment scheduling module with amount > 0 THEN the system SHALL generate exactly one receipt with one RCP number, AND the billing module SHALL NOT generate a duplicate receipt

2.2 WHEN the doctor panel updates a fee amount for a pending fee THEN the system SHALL NOT generate a receipt (receipt generation is deferred to billing module)

2.3 WHEN the billing module processes a fee that already has a receipt from another module THEN the system SHALL reuse the existing receipt and NOT generate a new receipt with a different RCP number

2.4 WHEN a fee amount is updated multiple times THEN the system SHALL maintain the original RCP number and only update the amount, NOT generate new RCP numbers

2.5 WHEN a fee is first saved with amount > 0 THEN the system SHALL generate the RCP number at that point, AND subsequent amount changes SHALL only update the amount without generating new RCP numbers

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a fee is paid in the appointment scheduling module with amount > 0 THEN the system SHALL CONTINUE TO generate a receipt immediately

3.2 WHEN the billing module completes a pending fee with amount > 0 THEN the system SHALL CONTINUE TO generate a receipt if one doesn't already exist

3.3 WHEN a fee is exempt or has zero amount THEN the system SHALL CONTINUE TO handle it appropriately without generating unnecessary receipts

3.4 WHEN a patient has multiple fees across different visits THEN the system SHALL CONTINUE TO generate separate receipts for each visit

3.5 WHEN the "Complete" button is clicked in the billing module THEN the system SHALL CONTINUE TO move the patient from pending to completed tab without generating a new receipt
