# Claude Code hooks: implementation report

30 December 2026. Claude Code 2.1.358, Bun 1.4.5, Windows 11.

All eight hooks are implemented, tested and active. How to use them: [.claude/README.md](../.claude/README.md).

## Implemented hooks and configuration

Each event has one command hook in `.claude/settings.json`, started as `bun --no-env-file <script>`, so the values in `.env` never enter the hook's environment. There was no project settings file before.

| Event | Matcher | Timeout | Can stop Claude |
|---|---|---|---|
| SessionStart | startup, resume, clear, compact, fork | 15 s | no |
| UserPromptSubmit | none supported | 10 s | no |
| PreToolUse | Bash, PowerShell, Write, Edit, Read, Grep | 15 s | deny, or ask the user |
| PostToolUse | Write, Edit, Bash, PowerShell | 60 s | no, reports problems |
| PostToolUseFailure | Write, Edit, Read, Bash, PowerShell | 15 s | no |
| Stop | none supported | 90 s | at most twice per prompt |
| PreCompact | manual, auto | 15 s | no |
| SubagentStop | all; only specialists are checked | 30 s | once per agent |

Other changes: `test:hooks` script in `package.json`; `.claude/hooks` in `tsconfig.json`; an ESLint exception for `node:test` in the hook tests; logs, saved progress and local settings in `.gitignore`. No dependency was added.

## Security controls

- Commands are parsed, not searched for keywords. `echo "rm -rf /"` passes; `bash -c`, `$(...)`, pipes, package scripts and variables set in the same command are followed.
- Denied: changes to production, test runs against production, wiping the project or home folder, printing credentials, committing env files, real-looking keys in commands or files.
- The user decides: unknown hosts, DELETE in shared environments, Git operations that lose work, migrations, deployments, removal of tests or other protected files.
- If the check itself fails, the user is asked.
- Logs mask passwords, tokens and authorization headers.

The full table is in [security-rules.md](../.claude/context/security-rules.md).

## Quality controls

- After an edit: type check of the project, ESLint on that file, basic format checks, and project rules (status and body assertions, unique test IDs, no fixed waits, no shared state, no direct requests, correct client methods).
- Before finishing: the same checks on all changed files, a test run that is newer than the last change and covers the changed specs, IDs and requirements in test case documents, links, named files that must exist, and claims about results or coverage.
- The existing `src` and `tests` code has no findings, so the rules match the conventions of the project.

## Validation results

| Check | Result |
|---|---|
| Hook tests (`bun run test:hooks`) | 218 passed, 0 failed |
| API tests (`bun run test`) | 43 passed, 0 failed |
| Type check, ESLint | no errors |

Dangerous commands were only parsed as text. None was executed.

| Required scenario | Test file in `.claude/hooks/tests/` |
|---|---|
| 1 Session startup | `hooks.test.ts` |
| 2, 3 API prompt, unrelated prompt | `hooks.test.ts`, `validators.test.ts` |
| 4 to 7 Safe request, destructive operation, production, credentials | `hooks.test.ts`, `validators.test.ts` |
| 8 to 10 TypeScript change, lint failure, compilation failure | `post-tool-use.test.ts` |
| 11 Failed tool | `hooks.test.ts` |
| 12 Incomplete task at Stop | `stop.test.ts`, `stop-findings.test.ts` |
| 13 Context before compaction | `pre-compact.test.ts` |
| 14, 15 Valid and incomplete subagent output | `hooks.test.ts` |

**Real sessions.** The log shows all eight hooks running in real Claude Code sessions, with no hook errors. PreToolUse denied and asked, PostToolUse reported lint errors, Stop blocked and later accepted, and progress was saved before compaction. This use exposed four defects, now fixed and covered by tests: files credited to the wrong session, an honest failure report read as a success claim, needless questions about known variables, and progress overwritten by a second session.

Typical time per hook: 0.2 s. An edited `.ts` file: about 3.6 s. Stop after code changes: about 4 to 5 s.

## Known limitations

- **Not a security boundary.** A script file that deletes data or calls production is not inspected, and neither are MCP tools or a recursive `grep` that happens to include `.env`.
- **Production is recognized by host name.** Unknown hosts lead to a question. Set `HOOKS_PRODUCTION_HOSTS` and `HOOKS_SAFE_HOSTS`.
- **Meaning is not checked.** The hooks see that a test case names a requirement, not that it tests it well. Decisions, blocked scenarios and next steps come from Claude's last message, the summary instructions and the notes section of the saved progress.
- **PreCompact cannot add context.** Its output only instructs the summary. SessionStart with source `compact` gives the saved progress back.
- **Hidden test results.** For background runs, or output without the Playwright summary, Stop asks for a visible run.
- **Shell changes** are noticed only when the command names the file or its folder.
- **No formatter is installed**, so only tabs, trailing spaces and the final newline are checked. Prettier is used if it is added.
- **Spreadsheets** are not read. Checks of test case documents cover Markdown.

## Skipped or incomplete validations

- **Real specialist rejection:** only simulated. In real sessions, reviewer agents were accepted.
- **Env file commit check:** `git add .env` is tested. The checks of staged files and of `git add -A` need a Git repository, which this folder is not, and are untested.
- **BRD coverage:** the project has no BRD or API specification, so those comparisons ran on test data without a BRD.
- **macOS and Linux:** not tested.
- **CI:** `CLAUDE.md` names `.github/workflows/api-tests.yml`, but that file does not exist. The hook tests do not run in CI.
