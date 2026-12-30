# Security rules

The PreToolUse hook enforces these rules. Claude reads this file when a call was stopped.

| Operation | Decision |
|---|---|
| POST, PUT, PATCH or DELETE to production; test or load runs against production | denied |
| Writes to a production database; deleting production infrastructure | denied |
| Recursive deletion of the project, the home folder, a drive or `.git` | denied |
| Printing `.env`, all environment variables, a secret variable, or `curl -v` with credentials | denied |
| `git add` or `git commit` of an env file | denied |
| A real-looking key or token in a command or file | denied |
| Mutating requests or test runs on a host that is not known to be a test environment | asks the user |
| DELETE in a shared test environment | asks the user |
| `git reset --hard`, force push, `clean -f`, discarding changes | asks the user |
| Database resets and migrations, deployments, publishing | asks the user |
| Deleting or emptying tests, configuration, reports, documents or project code | asks the user |
| Changing `.env` | asks the user |

When a call is denied, do not look for another way to do the same thing. Tell the user what was stopped and why. The user can run it with the `!` prefix.

**Hosts.** Names with `prod`, `production`, `prd` or `live` are production. Names with `dev`, `test`, `qa`, `uat`, `staging`, `sandbox` and similar are test environments. For other hosts, set comma-separated host names in the `env` section of `.claude/settings.json`: `HOOKS_PRODUCTION_HOSTS` and `HOOKS_SAFE_HOSTS`.

**Variable names without values:** `cut -d= -f1 .env`
