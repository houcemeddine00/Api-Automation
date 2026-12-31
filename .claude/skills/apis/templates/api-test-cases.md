# API test cases: <API or feature>

**Specialists applied:** <see `SKILL.md`, section 1>
**Source of expected results:** <spec, requirement, commit>. **Total:** <n>. **Needs a decision:** <ids>.

## Cases

One row per case, always with these 13 columns, in this order. Use `<br>` for line breaks inside a cell.

| Test Case ID | Test Case Title | Endpoint | Method | Test Type | Priority | Preconditions | Test Data | Test Steps | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| VAL-12 | Whitespace-only name is rejected | `/items/{id}` | PATCH | Negative | High | Item created by the test; admin logged in | Header: admin token<br>Body: `{"name":"  "}` | 1. Send PATCH<br>2. GET the item | 400, error names `name`; item unchanged<br>(spec 4.2) | | Not Executed | |

## Column rules

| Column | Content |
|---|---|
| Test Case ID | Unique; follow the project's scheme if it has one |
| Test Case Title | Expected behavior under which condition |
| Test Type | Functional, Negative, Boundary, Security, Performance, Contract, Integration, Regression |
| Priority | Critical, High, Medium, Low |
| Test Data | Headers, parameters, body. Credentials by role name only |
| Expected Result | Status, body, resulting state, then its source in brackets: requirement id, spec section or file:line. `UNDEFINED - needs decision` if no source defines it |
| Actual Result, Evidence | Empty until the case has really run |
| Status | Passed, Failed, Blocked, Not Executed |

## Already covered

<Existing automated tests for the same scope, by id. Do not repeat them as new cases.>

## Open questions

| Question | Affects |
|---|---|
