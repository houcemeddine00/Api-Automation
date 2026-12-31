# <Method> <endpoint>: <what goes wrong> when <condition>

| Field | Value |
|---|---|
| ID | |
| Severity | Critical / High / Medium / Low - <reason> |
| Priority | |
| Classification | Product defect (confirmed) / Suspected |
| Environment and build | |
| Role | |
| Found by | <test case id> |
| Reproducibility | <n of n attempts> |
| Requirement violated | <reference> |

## Summary and impact
<Who is affected and what they can or cannot do.>

## Preconditions

## Steps to reproduce
1.

```bash
curl -i -X POST "$API_BASE_URL/resource" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"field":"value"}'
```

## Expected result
<Status and body, with the source.>

## Actual result
<Status, body, error message.>

## Evidence
<Request, response, correlation id, log lines. Secrets as [REDACTED].>

## Notes
<Suspected cause with file:line if known. Related endpoints checked.>
