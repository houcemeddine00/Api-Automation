# API testing library for Claude Code

One command, `/apis`, that picks the right API testing specialists for a task, applies them to your project and reports the results.

## Use

```
/apis test all endpoints
/apis security testing
/apis negative testing
/apis performance testing
/apis generate test cases
/apis regression testing
/apis analyze API documentation
/apis test authentication and authorization
/apis test critical business flows
/apis identify API coverage gaps
```

Add detail in plain words: `/apis negative testing for POST /users, test cases only, no code`.

Claude inspects the project, selects specialists, checks that the target is safe to test, runs the work with your existing framework, and writes a report. Changing data, active security tests and load tests never run against production or an unknown target; security and load tests on a shared test environment need you to state authorization or limits.

## Contents

| Path | What it is |
|---|---|
| `SKILL.md` | The orchestrator: routing table, safety gate, workflow |
| `skills/` | Specialist skills from https://qaskills.sh, unmodified, plus custom ones (listed in `INVENTORY.md`) |
| `extra/` | Single skills on narrow topics, mostly short generic templates; opened only when named |
| `knowledge/` | Concise guides written for this library, including topics QASkills only covers with empty templates (GraphQL, gRPC, webhooks, pagination, OpenAPI) |
| `templates/` | Test plan, test cases, bug report, execution report, coverage matrix |
| `INVENTORY.md` | What was installed or skipped, with source, version and reason |
| `VALIDATION.md` | How the library was tested, and the results |
| `scripts/validate.mjs` | Structure and link check |

The specialists do not appear as their own commands. `/apis` opens them when needed, which keeps them out of the context of unrelated sessions.

## Install

The folder must be at `~/.claude/skills/apis` (all projects) or `<project>/.claude/skills/apis` (one project). Copy it there and start a new session. Do not add a `.claude-plugin` folder: that would replace `/apis` with `/apis:<name>` commands.

## Add or update a specialist

```sh
# PowerShell: $env:QASKILLS_TELEMETRY = "0"
export QASKILLS_TELEMETRY=0
npx @qaskills/cli@0.4.1 add <skill> --agent claude-code --dir ./staging --yes
```

1. Read `staging/<skill>/SKILL.md`. Check that it is the skill you asked for, has real content and contains nothing unsafe.
2. Copy it to `skills/<skill>`. If it mentions a `references/` folder that is missing, get it from the source repository; the CLI can omit it.
3. Add it to the routing tables in `SKILL.md` and to `INVENTORY.md`.
4. Run `node scripts/validate.mjs`.

## Licence

The QASkills repository is MIT licensed (`LICENSE-qaskills`). Community skills keep the licence stated in their own metadata; authors are listed in `INVENTORY.md`.
