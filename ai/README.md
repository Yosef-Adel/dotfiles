# AI workflow

A self-improvement harness for plain GitHub Copilot CLI and Claude Code. The agent should not perform the same every session: it learns from its mistakes, learns how you code, and keeps a history of your decisions. A private memory repo holds what it knows; hooks feed that memory at the start of every session, capture signals while it works, and physically block mistakes it has already made twice. A retro at the end of a session and a weekly reflect turn signals into durable rules. You approve every change to memory.

## The loop

```
          ┌──────────────── reflect (weekly) ────────────────┐
          │  promote · prune · merge · drift diffs · evals    │
          ▼                                                   │
 load ──► work ──► notice ──► retro ──► approve ──► commit ───┘
  ▲         │         │
  │         │         └─ hooks: corrections, tool failures, guard blocks, edited files
  │         └─ guards deny known mistakes before the tool runs
  └─ hook injects rules + lessons for this project + profile + exemplars
```

1. **Load** – the `SessionStart` hook injects `ai-memory context`: always-on rules, lessons tagged for this project/language, a profile summary, paths to exemplars of *your* code in that language, and open loop items (sessions with corrections but no retro, reflect due).
2. **Work** – the `PreToolUse` hook runs every script in `guards/`; a guard that exits 2 denies the tool call (e.g. a commit with `Co-authored-by`, `find /`, a push nobody asked for) and counts a hit on its lesson.
3. **Notice** – `UserPromptSubmit` flags prompts that look like corrections and tells the agent to record `ai-memory lesson hit <id>` when it repeats a known lesson. `PostToolUse` / `PostToolUseFailure` log edits, git operations, and failures. `SessionEnd` snapshots every file the agent wrote, so `drift` can later show what you changed afterwards.
4. **Retro** – say **wrap up**, **retro**, or **end session** (the `Stop` hook nudges the agent if it tries to finish without one). It writes `retros/<date>-<title>.md`, proposes lessons, style notes, decisions, and profile facts in one form, applies what you pick, and commits.
5. **Reflect** – once a week the context says reflect is due. `ai-memory reflect` reports corrections, repeated failures, guard blocks, drift diffs, promotion/prune/merge candidates, and eval history. The agent proposes, you approve.

Tiers make the learning stick: a **lesson** is loaded only where its tags match; after two hits it becomes a **rule** that is always injected; a rule that still gets attempted gets a **guard** script so it cannot happen again.

## Memory repo

`$AI_MEMORY_DIR`, else `~/personal/ai-memory`. Private, local, never pushed by tooling.

| Path | Holds |
|---|---|
| `profile.md`, `coding-style.md`, `decisions.md` | who you are, how you code, what you decided (free-form markdown) |
| `lessons.json` → `lessons.md` | lessons with id, rule, why, tags, tier, hits (`lessons.md` is generated) |
| `guards/` | executable scripts run before every tool call; `guards/README.md` has the contract |
| `exemplars/` | your own files per language, mined from your git history |
| `signals/` | per-session JSONL written by hooks; `snapshots/` is git-ignored |
| `retros/`, `reflect/` | retros and weekly reports |
| `evals/tasks/`, `evals/results/` | snapshot tasks (base commit + your diff) and re-run results |

## `ai-memory`

| Command | Purpose |
|---|---|
| `context [--cwd DIR] [--agent A]` | what gets injected at session start |
| `hook <copilot\|claude>` | hook entry point (payload on stdin) |
| `lesson add "rule" --why … --tags …` / `hit ID` / `promote` / `retire` / `edit` / `list` | manage lessons |
| `guard list` / `guard check "cmd"` | inspect guards or test a command against them |
| `signals [--session ID]` | per-session summary or one session's events |
| `drift [--diff] [--path F]` | files the agent wrote that you changed afterwards |
| `exemplars mine <repo> --author NAME` | pick your most-worked files (30–300 lines) per language |
| `eval add <commit> --repo P --task "…"` / `eval run [--agent A]` | snapshot a task you did; re-run it in a throwaway worktree and score the diff |
| `reflect [--since N]` | weekly report + candidates; writes `reflect/<date>.md` |
| `retro --title T [--agent A] < body` / `commit [msg]` / `init` / `where` | retro, commit, bootstrap |

## Layout

| Path | Stowed to | Purpose |
|---|---|---|
| `.copilot/instructions/self-improve.instructions.md` | `~/.copilot/instructions/` | Global Copilot instructions. |
| `.copilot/hooks/ai-memory.json` | `~/.copilot/hooks/` | Copilot hooks → `ai-memory hook copilot`. |
| `.claude/CLAUDE.md` | `~/.claude/CLAUDE.md` | Symlink to the same instructions for Claude Code. |
| `.agents/skills/*` | `~/.agents/skills/` | Own skills: `self-improve` and `tuicr-review`. |
| `.claude/skills/*` | `~/.claude/skills/` | Relative symlinks to the same skills. |
| `skills.txt` | not stowed | Third-party skills, installed with `ai-skills-install`. |

Scripts: `scripts/local/bin/ai-memory` (Python 3, stdlib only) and `scripts/local/bin/ai-skills-install`.

## Setup

```sh
cd ~/dotfiles && stow ai     # instructions, hooks, own skills
ai-memory init               # creates or upgrades the memory repo layout
ai-memory exemplars mine ~/personal/<repo> --author "<git author name>"   # repeat per repo
ai-skills-install            # third-party skills from skills.txt
```

Claude Code reads hooks only from `~/.claude/settings.json`; add the same seven events there, each running `ai-memory hook claude` (`PreToolUse` matcher `Bash`, `PostToolUse` matcher `Edit|Write|MultiEdit|Bash`), plus permissions for `Bash(ai-memory:*)` and `Read/Edit/Write(~/personal/ai-memory/**)`. Turn off commit attribution in both CLIs: `copilot config includeCoAuthoredBy false` and `"includeCoAuthoredBy": false` in `~/.claude/settings.json`.

`~/.copilot/settings.json`, `~/.copilot/mcp-config.json`, and `~/.claude/settings.json` stay untracked: the CLIs rewrite them and MCP configs can hold tokens. Atlassian MCP: `copilot mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp` and the `claude mcp add --scope user` equivalent, then `/mcp auth atlassian`.
