# Dashboard Fee Calculation Bugfix

## Introduction

The dashboard daily fee card is displaying an incorrect total of 750 when it should display 450 (based on 2 patients with fees of 300 and 150). The report module correctly shows 450. This bug occurs because the dashboard calculates fees from `billingQueueDb` (which contains duplicate or unfiltered entries) while the report module correctly uses `billingReceiptDb` (which contains deduplicated, paid fees). The fix ensures the dashboard uses the same data source and deduplication logic as the report module.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the dashboard loads and calculates the daily fee total THEN the system sums all paid billing queue items without deduplication, resulting in inflated totals (e.g., 750 instead of 450)

1.2 WHEN a patient has multiple billing queue entries for the same visit THEN the system counts all entries instead of counting only one receipt per visit, causing duplicate fees to be included in the total

1.3 WHEN the dashboard displays the daily fee breakdown (cash vs online) THEN the system calculates these amounts from the unfiltered billing queue, resulting in incorrect payment method bifurcation

### Expected Behavior (Correct)

2.1 WHEN the dashboard loads and calculates the daily fee total THEN the system SHALL sum only paid billing receipts with proper deduplication by visitId, resulting in the correct total (e.g., 450 for 2 patients with fees of 300 and 150)

2.2 WHEN a patient has multiple billing queue entries for the same visit THEN the system SHALL count only one receipt per visit (the latest one), ensuring each visit is counted exactly once in the daily fee total

2.3 WHEN the dashboard displays the daily fee breakdown (cash vs online) THEN the system SHALL calculate these amounts from the deduplicated billing receipts, ensuring correct payment method bifurcation that matches the report module

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the dashboard loads THEN the system SHALL CONTINUE TO filter out receipts from deleted patients, maintaining data integrity

3.2 WHEN the dashboard displays the daily fee total THEN the system SHALL CONTINUE TO only include paid fees (paymentStatus === 'paid'), not pending or unpaid items

3.3 WHEN the dashboard displays the daily fee card THEN the system SHALL CONTINUE TO show the same values as the daily fee report from the report module, ensuring consistency across the application

3.4 WHEN the dashboard calculates other metrics (today's patients, appointments, queue count, prescriptions) THEN the system SHALL CONTINUE TO work exactly as before, with no changes to non-fee calculations
