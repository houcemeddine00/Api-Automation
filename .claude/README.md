# Claude Code setup

Hooks that keep Claude to the rules of this project. They are configured in `settings.json` and run on Bun, without extra packages.

| Event | Script | What it does |
|---|---|---|
| SessionStart | `hooks/session-start.ts` | Gives Claude the project facts, the testing standards and, after compaction or resume, the saved progress |
| UserPromptSubmit | `hooks/user-prompt-submit.ts` | Adds the standards and matching hints to API testing prompts; stays silent for others |
| PreToolUse | `hooks/pre-tool-use.ts` | Denies or asks about dangerous commands, file changes and secret output |
| PostToolUse | `hooks/post-tool-use.ts` | Checks an edited `.ts` file: types, ESLint, format, project rules. Records test runs |
| PostToolUseFailure | `hooks/post-tool-use-failure.ts` | Names the kind of failure and the next step; stops retries after 3 failures |
| Stop | `hooks/stop.ts` | Compares the work with its evidence; sends Claude back at most twice per prompt |
| PreCompact | `hooks/pre-compact.ts` | Saves the progress and tells the summary what to keep |
| SubagentStop | `hooks/subagent-stop.ts` | Checks test case, security and review agents; sends them back once |

`hooks/utils/` holds the rules, `hooks/tests/` their tests, and `context/` the texts for Claude. `context/project-context.md` and `context/execution-state.md` are generated.

## Use

- Accept the trust dialog of the folder. `/hooks` lists the active hooks.
- `bun run test:hooks` tests the hooks. Run it after each change in `hooks/`: a change is live at once in every open session.
- `hooks/logs/hooks.jsonl` shows each run and each decision, with secrets masked. It is limited to about 1 MB.
- To switch the hooks off for yourself, set `"disableAllHooks": true` in `.claude/settings.local.json`.

## Test environments

`context/security-rules.md` lists what is denied and what needs your approval. Host names decide which environment is production. If yours do not contain a word such as `prod` or `qa`, name them in `settings.json`:

```json
"env": { "HOOKS_PRODUCTION_HOSTS": "api.acme.com", "HOOKS_SAFE_HOSTS": "sut.acme.com" }
```

The hooks prevent accidents. They are not a security boundary: keep production credentials away from this project.
