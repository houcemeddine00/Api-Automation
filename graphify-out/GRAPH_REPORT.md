# Graph Report - api-tests  (2026-12-31)

## Corpus Check
- Corpus is ~32,903 words - fits in a single context window. You may not need a graph.

## Summary
- 515 nodes · 1252 edges · 17 communities
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 54 edges (avg confidence: 0.89)
- Token cost: 197,244 input · 0 output

## Community Hubs (Navigation)
- API Test Suite Core
- Hook Logging and Checks
- Command Security Validation
- Review Checklist and Samples
- Project Docs and Rules
- File Validation and Context
- Review Checker Script
- Hook Test Sandbox
- Package Dependencies and Lint
- Deliverable and Completion Review
- Mock API Server
- TypeScript Compiler Options
- Review Workflow and Reports
- Hook Event Settings
- Review Table Parsing
- Test Case Reviewer Agent
- Review Coverage Metrics

## God Nodes (most connected - your core abstractions)
1. `validateCommand()` - 18 edges
2. `Answer Key for the Sample Documents` - 18 edges
3. `Claude Code setup (.claude/README.md)` - 17 edges
4. `Claude Code hooks: implementation report` - 17 edges
5. `Project context (generated)` - 14 edges
6. `ShopLite Orders BRD v1.2` - 14 edges
7. `listFiles()` - 13 edges
8. `Sandbox` - 12 edges
9. `record()` - 12 edges
10. `deny()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `API log with masked secrets` --conceptually_related_to--> `maskSecrets()`  [INFERRED]
  CLAUDE.md → src/fixtures/api.fixture.ts
- `Hook log masking` --semantically_similar_to--> `API log with masked secrets`  [INFERRED] [semantically similar]
  docs/claude-hooks-implementation-report.md → CLAUDE.md
- `Add a domain (procedure)` --references--> `BaseClient`  [EXTRACTED]
  README.md → src/clients/base.client.ts
- `Test independence` --references--> `buildUser()`  [EXTRACTED]
  .claude/context/api-testing-standards.md → src/data/user.factory.ts
- `Fully parallel tests on shared state` --references--> `buildUser()`  [EXTRACTED]
  CLAUDE.md → src/data/user.factory.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Secret protection measures** — claude_api_log, claude_context_security_rules_secret_exposure_prevention, docs_claude_hooks_implementation_report_env_isolation, docs_claude_hooks_implementation_report_log_masking [INFERRED 0.85]
- **Test isolation and cleanup** — claude_parallel_shared_state, claude_context_api_testing_standards_test_independence, claude_context_api_testing_standards_requests_through_clients, claude_api_log, claude_log_based_cleanup [INFERRED 0.85]
- **Claude Code hook lifecycle** — claude_hooks_session_start, claude_hooks_user_prompt_submit, claude_hooks_pre_tool_use, claude_hooks_post_tool_use, claude_hooks_post_tool_use_failure, claude_hooks_stop, claude_hooks_pre_compact, claude_hooks_subagent_stop [EXTRACTED 1.00]
- **Nine-Report Review Output** — claude_skills_api_testcase_review_references_output_formats_brd_analysis, claude_skills_api_testcase_review_references_output_formats_api_endpoint_inventory, claude_skills_api_testcase_review_references_output_formats_requirement_api_mapping, claude_skills_api_testcase_review_references_output_formats_existing_testcase_review, claude_skills_api_testcase_review_references_output_formats_missing_api_testcases, claude_skills_api_testcase_review_references_output_formats_corrected_testcases, claude_skills_api_testcase_review_references_output_formats_automation_readiness, claude_skills_api_testcase_review_references_output_formats_coverage_report, claude_skills_api_testcase_review_references_output_formats_final_review_summary [EXTRACTED 1.00]
- **ShopLite Order Lifecycle Rules** — claude_skills_api_testcase_review_samples_inputs_brd_br_03, claude_skills_api_testcase_review_samples_inputs_brd_br_06, claude_skills_api_testcase_review_samples_inputs_brd_br_07, claude_skills_api_testcase_review_samples_inputs_brd_br_08, claude_skills_api_testcase_review_samples_inputs_brd_br_09 [INFERRED 0.85]
- **Source Document Protection** — claude_agents_api_testcase_reviewer_safety_rules, claude_skills_api_testcase_review_scripts_guard_writes, claude_skills_api_testcase_review_skill_source_checksums [INFERRED 0.95]

## Communities (17 total, 0 thin omitted)

### Community 0 - "API Test Suite Core"
Cohesion: 0.08
Nodes (39): Project context (generated), @playwright/test, zod, AuthClient, ApiCall, BaseClient, parseBody(), UsersClient (+31 more)

### Community 1 - "Hook Logging and Checks"
Cohesion: 0.08
Nodes (51): cases(), decide(), jwt, sandbox, TimedRun, detectIntents(), INTENTS, TEST_WORD (+43 more)

### Community 2 - "Command Security Validation"
Cohesion: 0.09
Nodes (54): check(), argsOf(), ask(), baseName(), checkDelete(), database(), deletion(), deny() (+46 more)

### Community 3 - "Review Checklist and Samples"
Cohesion: 0.06
Nodes (46): Report 07 Automation Readiness, Report 06 Corrected Test Cases, Report 04 Existing Test Case Review, Review Checklist, Automation Readiness Levels, Boundary and Edge Dimension, Test Case Classification, OWASP API Security Top 10 (2023) (+38 more)

### Community 4 - "Project Docs and Rules"
Cohesion: 0.09
Nodes (19): Bun runtime, CI workflow (.github/workflows/api-tests.yml), API testing standards, Scenarios per endpoint, Security rules, Operations that ask the user, Denied operations, Claude Code setup (.claude/README.md) (+11 more)

### Community 5 - "File Validation and Context"
Cohesion: 0.12
Nodes (29): ask(), clientRequests(), countTests(), everyMatch(), Finding, lineFinder(), listFiles(), METHOD_OF (+21 more)

### Community 6 - "Review Checker Script"
Cohesion: 0.06
Nodes (29): added, addedIds, applicable, CLASSES, classOf, closedBy, corrected, correctedIds (+21 more)

### Community 7 - "Hook Test Sandbox"
Cohesion: 0.14
Nodes (15): bash(), COPIED, edited(), HookOutput, HookRun, passed, realRoot, Sandbox (+7 more)

### Community 8 - "Package Dependencies and Lint"
Cohesion: 0.09
Nodes (27): devDependencies, dotenv@^18.0.10, eslint@^10.17.0, express@^5.3.0, @playwright/test@^1.66.1, @types/express@^5.0.6, @types/node@^26.6.12, typescript@~6.0 (+19 more)

### Community 9 - "Deliverable and Completion Review"
Cohesion: 0.15
Nodes (25): admitsProblem(), collectWork(), covers(), isCode(), needsTests(), reviewClaims(), reviewDocuments(), reviewTestRuns() (+17 more)

### Community 10 - "Mock API Server"
Cohesion: 0.13
Nodes (15): app, authenticate(), createBody, getUser(), HttpError, loginBody, nameSchema, parseBody() (+7 more)

### Community 11 - "TypeScript Compiler Options"
Cohesion: 0.17
Nodes (11): compilerOptions, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters, skipLibCheck, strict (+3 more)

### Community 12 - "Review Workflow and Reports"
Cohesion: 0.31
Nodes (10): Phase 11 Independent Verification, Eleven-Phase Review Workflow, Report Formats, Report 02 API Endpoint Inventory, Report 01 BRD Analysis, Report 08 Coverage Report, Report 09 Final Review Summary, Report 05 Missing API Test Cases (+2 more)

### Community 13 - "Hook Event Settings"
Cohesion: 0.22
Nodes (9): hooks, PostToolUse, PostToolUseFailure, PreCompact, PreToolUse, SessionStart, Stop, SubagentStop (+1 more)

### Community 14 - "Review Table Parsing"
Cohesion: 0.25
Nodes (9): caseDetails(), cells(), check(), clean(), oneOf(), rows(), tables(), text (+1 more)

### Community 15 - "Test Case Reviewer Agent"
Cohesion: 0.32
Nodes (6): api-testcase-reviewer Agent, Reviewer Safety Rules, target, { tool_input, cwd }, api-testcase-review Skill, Three Mandatory Documents (BRD, API Spec, Test Cases)

### Community 16 - "Review Coverage Metrics"
Cohesion: 0.50
Nodes (4): countBy(), coverage(), metrics, percent()

## Knowledge Gaps
- **7 isolated node(s):** `Boundary and Edge Dimension`, `Role by Endpoint Matrix`, `OWASP API Security Top 10 (2023)`, `Payment Service`, `TC-02 Wrong Password` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 138 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Claude Code setup (.claude/README.md)` connect `Project Docs and Rules` to `API Test Suite Core`, `Hook Logging and Checks`, `Command Security Validation`, `File Validation and Context`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **What connects `Boundary and Edge Dimension`, `Role by Endpoint Matrix`, `OWASP API Security Top 10 (2023)` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API Test Suite Core` be split into smaller, more focused modules?**
  _Cohesion score 0.08269394714407502 - nodes in this community are weakly interconnected._
- **Why does `api-testcase-reviewer Agent` connect `Test Case Reviewer Agent` to `Review Checklist and Samples`, `Review Workflow and Reports`, `Review Checker Script`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Should `Hook Logging and Checks` be split into smaller, more focused modules?**
  _Cohesion score 0.08158508158508158 - nodes in this community are weakly interconnected._
- **Why does `Answer Key for the Sample Documents` connect `Review Checklist and Samples` to `Test Case Reviewer Agent`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Should `Command Security Validation` be split into smaller, more focused modules?**
  _Cohesion score 0.08813559322033898 - nodes in this community are weakly interconnected._