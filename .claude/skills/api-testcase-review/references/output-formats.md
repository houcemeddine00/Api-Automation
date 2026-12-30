# Report formats

`check-review.mjs` reads the tables below by their column names. Keep the names exactly, add columns to the right if useful, and write `\|` for a pipe inside a cell. Separate several IDs with commas; write `-` for none.

IDs: requirements `BR-..` (or the BRD's own), discrepancies `D-001`, questions `Q-001`, scenarios `S-001`, new cases `NEW-001`. Existing and corrected cases keep their original ID.

Endpoints are always written `METHOD /path`, for example `GET /orders/{id}`.

## 01-brd-analysis.md

| Requirement ID | Requirement | Type | Applicable | Source |
|---|---|---|---|---|

`Applicable` is `YES` or `NO`. `NO` means that the documents place it outside this API; give the reason. A requirement with no endpoint is still `YES`.
Then: roles and permissions, workflows and transitions, calculations with their exact formula, field rules, ambiguities.

## 02-api-endpoint-inventory.md

| Endpoint | Auth and roles | Requirement IDs | Existing Test Cases | Source |
|---|---|---|---|---|

Then one section per endpoint: parameters, headers, request schema, response schema, status codes, dependencies.
Then the discrepancies:

| Discrepancy ID | Source A says | Source B says | Prevails | Question |
|---|---|---|---|---|

## 03-requirement-api-mapping.md

| BRD Requirement ID | Business Requirement | Endpoint | Existing Test Cases | Coverage | Missing Scenarios |
|---|---|---|---|---|---|

One row per requirement from report 01. `Coverage` is:

- `FULL`: every scenario of this requirement in the inventory is COVERED, by VALID cases.
- `PARTIAL`: some are.
- `NONE`: no existing case correctly checks it.
- `N/A`: not applicable in report 01.

Then these lists, each with "none" if empty: requirements without test cases, requirements without endpoints, endpoints without test cases, endpoints without requirements, test cases without a requirement, endpoints with weak negative coverage, missing role and permission combinations. Every endpoint of report 02 appears in this report.

## 04-existing-testcase-review.md

| Test Case ID | Requirement ID | Endpoint | Classification | Severity | Findings | Source |
|---|---|---|---|---|---|---|

One row per source case. `Severity` is `-` for VALID. Then a short section for each case that is not VALID: what is wrong, the quote from the source, the correction.

## 05-missing-api-testcases.md and 06-corrected-testcases.md

One heading per case (`### NEW-001 Title`), followed by this table with all 15 fields:

| Field | Description |
|---|---|
| Test Case ID | NEW-001 |
| Requirement ID | BR-03 |
| Endpoint | /orders |
| HTTP Method | POST |
| Test Case Title | Subtotal of exactly 500.00 gets the 10% discount |
| Test Type | Functional, Negative, Edge, Security, Authorization, Integration or Performance |
| Priority | Critical, High, Medium or Low |
| Preconditions | |
| Headers | |
| Test Data | exact values, not descriptions |
| Test Steps | 1. ... 2. ... |
| Expected Status Code | 201 (openapi.yaml, POST /orders) or NEEDS CLARIFICATION (Q-001) |
| Expected Response | |
| Additional Assertions | |
| Automation Notes | |

Report 06 holds each case classified INCORRECT, INCOMPLETE or PARTIALLY VALID, with a line `Changed:` that says what differs from the original. Duplicated and not traceable cases get a recommendation in report 04 instead. Report 06 starts with the list of existing valid cases, which stay unchanged.

## 07-automation-readiness.md

| Test Case ID | Origin | Readiness | Reason |
|---|---|---|---|

`Origin` is `EXISTING`, `CORRECTED` or `NEW`. One row per case: a corrected case has its `CORRECTED` row only. A case that contains `NEEDS CLARIFICATION` is `BLOCKED`. Then the framework compatibility section.

## 08-coverage-report.md

Metrics block printed by the checker, pasted unchanged. Then the scenario inventory:

| Scenario ID | Dimension | Requirement ID | Endpoint | Scenario | Status | Test Cases | Gap Closed By |
|---|---|---|---|---|---|---|---|

- `Dimension`: Functional, Negative, Edge, Security, Authorization, Integration or Performance. A scenario counts in one dimension only.
- `Status`: `COVERED` needs at least one VALID case in `Test Cases`. `PARTIAL` and `MISSING` need a `NEW-` case, a corrected case or a question in `Gap Closed By`.

Requirement coverage and scenario coverage are different measures. Never merge them.

## 09-final-review-summary.md

Verdict; main metrics; findings by severity; bugs that could still escape, each with the cases that would catch it; what still escapes after the new cases; discrepancies; open questions table (`Question ID`, `Question`, `Owner`, `Blocks`); changes made by the phase 11 verification; limits of this review.
