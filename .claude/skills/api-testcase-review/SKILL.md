---
name: api-testcase-review
description: Use when API test cases need a review against a BRD and an API specification (OpenAPI, Swagger, Postman) - coverage gaps, wrong expected results, duplicates, traceability, automation readiness, or missing API scenarios. Trigger on /api-testcase-review, "review my API test cases", "what are my API tests missing", "requirement to endpoint traceability".
argument-hint: "[BRD path] [API spec path] [test cases path]"
---

# API test case review

The `api-testcase-reviewer` agent does the review. It cannot ask the user questions while it runs, so collect its inputs first.

1. **Find the three mandatory documents**: BRD, API specification (OpenAPI, Swagger, Postman or equivalent), existing API test cases (documents or automated specs). Use the paths in the arguments, then search the project, skipping `node_modules/` and `.claude/`.
2. **If one is missing, ask the user for it** and wait. If there are several candidates for one document, ask which is current. Do not write a substitute, and do not treat source code or a mock as the BRD or the specification unless the user says so.
3. **Look for optional context**: SRS, backend code, database schema, bug reports, auth documentation, acceptance criteria, execution reports, automation framework.
   Record a checksum of each source document. The write guard in the agent file runs only when the user has accepted the trust dialog for this folder, so step 5 compares the checksums.
4. **Start the `api-testcase-reviewer` agent** with all the paths and any limits that the user gave. Pass facts only, not your opinion of the test cases. If that agent type is not available, the session started before the agent file existed: ask the user to restart Claude Code.
5. **Check the result** when it returns:
   - Run `bun .claude/skills/api-testcase-review/scripts/check-review.mjs <report-folder> --cases <count>`, with the number of source test cases that you counted yourself.
   - Compare the checksums. Report any changed source document to the user before anything else.
   - Open the source for each CRITICAL finding and confirm the quote.
   - Send errors back to the same agent to fix.
6. **Tell the user** the verdict, the metrics, the CRITICAL and HIGH findings, the open questions and the report folder. For an Excel source, offer a reviewed copy in the report folder; the original stays unchanged.

Implementing the new cases as Playwright tests is a separate task. Do it only when the user asks.
