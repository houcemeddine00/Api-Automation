# Webhooks and gRPC

QASkills lists skills for these, but they are empty templates. Streaming, WebSocket, SOAP and Kafka have real specialists: see the protocol table in `../SKILL.md`.

## Webhooks

**As the sender (your API calls a subscriber).** Run a local receiver that records requests, and check:

- event type, payload schema, unique event id and timestamp;
- signature: recompute the HMAC over the **raw body**, not over re-serialized JSON;
- subscriber returns 500 or times out: retries with backoff, a maximum count, and the same event id each time;
- subscriber returns 2xx: no retry; 410: behavior as documented;
- a slow subscriber does not delay the API request that triggered the event;
- a subscriber URL pointing to an internal address is refused (SSRF).

**As the receiver (a provider calls you).**

- valid signature accepted; missing, wrong or old-timestamp signature refused with no side effect;
- the same event id twice is processed once;
- events out of order (`paid` before `created`) leave a correct final state;
- unknown event types are acknowledged and ignored;
- the response is fast and heavy work happens afterwards.

## gRPC

Assert on the status code and message, not HTTP status.

| Situation | Expected code |
|---|---|
| Bad input | `INVALID_ARGUMENT` |
| Input valid but state wrong | `FAILED_PRECONDITION` |
| Missing / insufficient credentials | `UNAUTHENTICATED` / `PERMISSION_DENIED` |
| Missing / duplicate entity | `NOT_FOUND` / `ALREADY_EXISTS` |
| Quota | `RESOURCE_EXHAUSTED` |
| Deadline passed | `DEADLINE_EXCEEDED` |
| Service down, retry allowed | `UNAVAILABLE` |

- Set a deadline on every call. Check that a short one is honored and the server stops working.
- proto3 scalars have default values: "field not sent" and "field sent as 0 or empty" look the same unless the field is `optional`. Test both.
- Metadata: missing or malformed authorization, trailing metadata.
- Message size: at and above the limit (4 MB received by default in most implementations).
- Compatibility: never reuse or renumber a field; reserve removed ones. `buf breaking` checks this against a baseline.
- Reflection should be off in production if that is the policy. `grpcurl` is convenient for manual calls.
