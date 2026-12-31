# Negative testing

**Break one thing at a time**, starting from a request proven valid in the same test run. Otherwise you do not know which fault was rejected.

## Expect from every rejection

1. The specific documented 4xx, never 5xx and never 200 with an error inside (unless that is the contract).
2. An error body matching the error schema and naming the offending field.
3. **No state change:** nothing created, updated or sent.
4. No stack trace, SQL, file path or library name.

## Matrix per body field

| Fault | Examples |
|---|---|
| Missing | Key absent |
| Null / empty | `null`, `""`, `[]`, `{}` |
| Whitespace | `"   "`, leading and trailing |
| Wrong type | `"123"` for 123, `1` for `true`, object for string, array for scalar |
| Bad format | `not-an-email`, `2026-02-30`, `not-a-uuid` |
| Bad enum | Unknown value, wrong case, empty |
| Out of range | See `edge-case-testing.md` |
| Unknown extra field | Ignored or rejected, as documented |

If several fields are invalid at once, check whether all errors are returned or only the first, per contract.

## Request level

| Fault | Typical expectation |
|---|---|
| Malformed JSON (trailing comma, truncated) | 400 |
| Empty body where one is required | 400 |
| Valid JSON, wrong root (`[]`, `"x"`, `null`) | 400 |
| Duplicate keys | Consistent handling |
| Wrong or missing `Content-Type` | 415 (or 400) |
| Unsupported `Accept` | 406, or the default type |
| Unsupported method | 405 with `Allow` |
| Unknown path / unknown id / malformed id | 404 / 404 / 400 or 404 |
| Invalid, repeated or unknown query parameters | 400 or ignored, as documented |
| Body over the limit / URL too long | 413 / 414 |

"Typical" is not an oracle. Use the project's contract; if it is silent, report an observation.

Many frameworks raise their own parser errors (bad JSON, oversized body, bad URL encoding) outside the application's error handler. These cases often reveal a stray 500 or an HTML error page.

## State and duplicates

Same unique value twice (409), also with different case or surrounding spaces; action in the wrong state (cancel a shipped order); operate on a deleted resource; replay the same request; expired session halfway through a flow.
