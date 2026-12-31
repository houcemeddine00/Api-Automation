# Contract testing

## Which kind

| Situation | Approach |
|---|---|
| You have an OpenAPI spec and want to know whether the API follows it | Validate real responses against the spec |
| Teams deploy consumer and provider separately | Consumer-driven contracts (Pact) |
| You need to know whether a spec change breaks clients | Compare the old and new spec (`oasdiff breaking`, `buf breaking` for protobuf) |
| No spec | Schemas in the tests (Zod, JSON Schema, Pydantic), strict on responses |

## Validating against OpenAPI

- Validate **every** documented status, error bodies included, not only 200.
- Find drift both ways: documented but not implemented, and implemented but not documented.
- Specs often allow extra fields by default, so a leaked `password` still validates. Use `additionalProperties: false`, or strict schemas in tests.
- OpenAPI 3.0 uses `nullable: true`; 3.1 uses `type: [string, "null"]`. Use a validator for the right version.
- `format` (email, date-time) is often not enforced unless the validator is told to.
- Requests: values the spec forbids must be refused by the server; values it allows must be accepted.

## Is a change breaking?

| Change | Request | Response |
|---|---|---|
| Add optional field | Safe | Usually safe (breaks strict clients) |
| Add required field | **Breaking** | Safe |
| Remove field | Usually safe if ignored | **Breaking** |
| Rename or change type | **Breaking** | **Breaking** |
| Required becomes optional | Safe | **Breaking** |
| Tighter limit or pattern | **Breaking** | Safe |
| Add enum value | Safe | **Can break** exhaustive clients |
| Remove enum value | **Breaking** | Safe |
| Change status code, error format, default or default sort | **Breaking** | **Breaking** |
| New auth or scope requirement | **Breaking** | - |

Changes in meaning with the same shape (cents instead of euros) pass every schema check. Look for them by hand.

## Pact essentials

- The consumer test exercises the real client code, and asserts only fields the consumer uses.
- Match by type, not exact value, unless the value matters.
- Provider states set up data; the provider is verified for real, with only its external dependencies stubbed.
- `can-i-deploy` gates the release. Pact does not replace functional tests of the provider.
