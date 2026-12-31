# Boundary and edge cases

## Boundaries

For a limit from min to max, test min - 1, min, max, max + 1. Add a middle value once. Inclusive or exclusive must come from the requirement.

| Type | Values |
|---|---|
| String | 0, 1, max, max + 1 characters; is length counted in characters or bytes? |
| Integer | 0, -1, -0, 2147483647 / 2147483648, 9007199254740991 / 9007199254740993 (JavaScript loses precision above 2^53 - 1) |
| Decimal | 0.1 + 0.2, more decimals than allowed, rounding at .5, `1e3`. JSON has no `NaN` or `Infinity` |
| Money | Smallest unit, zero, negative, currencies with 0 or 3 decimals |
| Array | 0, 1, max, max + 1 items; duplicates; order |
| Nesting | Deeply nested JSON is refused, not a crash |

## Text

- Accents, Arabic or Hebrew (right to left), Chinese, emoji, a joined emoji sequence (one symbol, many code points).
- `é` as one code point or two: same user name or not?
- Zero-width space, null character `\u0000` (PostgreSQL text refuses it: watch for a 500), lone surrogate.
- Quotes, backslashes, `<>&`, newlines: stored and returned unchanged.
- Case rules for unique fields: `A@x.com` and `a@x.com`; Turkish dotless i.

## Date and time

- 29 February in leap and non-leap years, 31 April, end of year.
- `Z`, `+03:00`, no offset; is the same instant stored and returned?
- Daylight saving: a local time that happens twice or not at all.
- "Today" when client and server are on different dates.
- Ranges: is the end inclusive? Start equal to end; start after end.
- Epoch seconds sent where milliseconds are expected; dates after 2038-01-19.

## Concurrency

Send the requests together (`Promise.all`) and assert on the **final state**, not only the responses.

| Scenario | Correct result |
|---|---|
| Two creates with the same unique value | One 201, one 409, one row |
| Two updates of one record | Last write wins or 409/412, as documented; never a mix |
| Last item in stock, N buyers | Exactly one success; stock never negative |
| Double submit with one idempotency key | One effect |
| Update during delete | No revived or half-written record |

One pass proves little: repeat the scenario, for example 20 times, and report how many failed.

## Unexpected responses

When the API depends on others, or for the client under test: empty body with 200, HTML instead of JSON, missing or extra fields, truncated body, very slow response, connection reset.
