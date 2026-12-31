---
name: api-flow
description: Use when the user wants API test cases created, enhanced and reviewed in one run from a BRD and an API specification. Trigger on /api-flow, "run the API test case flow", "create, enhance and review the test cases".
argument-hint: "[BRD file or link] [API spec path] [optional: module, role or requirement IDs]"
---

# API test case flow

Three stages, each in its own new agent, one after the other: create, enhance, review. You coordinate: collect inputs, start an agent, check its files, then start the next. Do not write or edit test cases yourself.

User input: $ARGUMENTS

## 0. Collect the inputs

Get these before starting any agent, because the review cannot run without them:

- **BRD** (or the requirements source that `create-test-cases` accepts)
- **API specification**: OpenAPI, Swagger, Postman or equivalent

Use the arguments. If one is missing, ask the user and stop. Offer a file found in the project only as a question. Source code and `mock-api/` are neither.

Output folder: `test-cases/<brd-or-feature-name>/`. If it already holds test cases, ask before replacing them.

## Rules for every stage

- Run the agents in order. Start a stage only after the previous one has returned and its check has passed.
- Each stage gets a new agent, not a fork. Pass file paths, the scope and the user's answers. Do not pass your opinion of the test cases.
- Agents cannot reach the user. Each prompt ends: "You cannot ask the user. Where the skill says to ask, stop and return the questions." Ask the user yourself, then send the answers to the same agent with SendMessage.
- If a check fails, send the errors to the same agent. If it still fails after two rounds, stop and report it.

## Source and format rules

Put these, word for word, where the prompts of stages 1 and 2 say `<source and format rules>`. The project's `SubagentStop` hook checks the result.

> The API specification is a source too: it decides paths, methods, schemas and status codes, and the BRD decides business behavior. Append its text to `source.txt` so that it can be quoted. A conflict between the two is a question.
> Add an `Endpoint` column at the end (method and path, such as `POST /users`). Where no source gives the status code, write `UNDEFINED Qn: NEEDS CLARIFICATION`; never invent one.
> If a hook sends you back while you are waiting for the user's answers, or asks for something that no source gives, say so and return the questions. Do not add cases or results to satisfy it.

## 1. Create

Start a `general-purpose` agent:

> Invoke the `create-test-cases` skill with the Skill tool and follow it. BRD: `<path>`. API specification: `<path>`. Scope: `<scope or "all">`. Output folder: `<out>`. `<source and format rules>`

It may return up to 4 questions. Ask them once, and send the answers back.

**Check:** `bun .claude/skills/create-test-cases/scripts/check.mjs "<out>"` passes.

## 2. Enhance

Start a new `general-purpose` agent:

> Invoke the `enhance-test-cases` skill with the Skill tool and follow it. BRD: `<path>`. API specification: `<path>`. Existing test cases: `<out>`.
> Copy `requirements.md`, `test-cases.md` and `source.txt` to `<out>/enhanced/` and change only those copies.
> `<source and format rules>` Scope: `<scope or "all">`. User's answers: `<answers or "none">`.
> Keep the 12 columns, the `Endpoint` column and the rules of `.claude/skills/create-test-cases/SKILL.md`: one objective per case, `UNDEFINED Qn` where no source gives the result, no case added only to reach a count. Put the other fields that `enhance-test-cases` requires in extra columns at the end. Keep the Coverage table complete. Return the number of cases added and changed.

**Check:** `bun .claude/skills/create-test-cases/scripts/check.mjs "<out>/enhanced"` passes, and no case ID from `<out>/test-cases.md` is missing.

## 3. Review

Follow the `api-testcase-review` skill yourself. Its `api-testcase-reviewer` agent is the new agent for this stage; do not wrap it in another one. Inputs: the BRD, the API specification, `<out>/enhanced/test-cases.md`, the scope and the user's answers. Do its checks, including the checksums and the CRITICAL quotes.

## 4. Report

- Case counts after create and after enhance, from the output of the check script
- The review verdict, metrics, CRITICAL and HIGH findings
- Open questions
- Paths: `<out>`, `<out>/enhanced/`, the review report folder
- That nothing was executed

Do not apply the review's corrections unless the user asks.

## If a stage fails

Report which stage, why, and which files exist. Do not do that stage's work yourself and do not skip to the next one. On a rerun, reuse a stage's output when its check passes and the user agrees.
