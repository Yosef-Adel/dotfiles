# AI workflow

Three modes for AI coding assistants: **learn**, a Socratic tutor; **ship**, which plans, implements, then iterates on your review; and **review**, which reviews changes for you. All run in GitHub Copilot CLI (default) or Claude Code, share the same skills, and read and write notes in an Obsidian vault.

## Usage

| Command | What it does |
|---|---|
| `learn [args]` | Start Copilot CLI with the `learn` agent. |
| `ship [args]` | Start Copilot CLI with the `ship` agent. |
| `review [target]` | Start Copilot CLI with the `review` agent and review at once: no target is your local changes; otherwise a PR number or URL, a branch, or a commit (`review 123`). |
| `learn -c`, `ship -c`, `review -c` | Same mode in Claude Code (`-g` forces Copilot). |
| `/agent` | Switch between `learn`, `ship`, and `review` inside a running Copilot session. |

Other arguments go to the CLI, e.g. `learn -i "start: JavaScript closures"`.

| Variable | Purpose |
|---|---|
| `AI_LEARN_CLI`, `AI_SHIP_CLI`, `AI_REVIEW_CLI` | `copilot` (default) or `claude`: the CLI each mode starts. |
| `AI_AGENTS_DIR` | The vault's `07 Agents/` folder, if it isn't found automatically. |

### learn

You try first; it answers with questions and a hint ladder (question → concept → pseudo-code → snippet with blanks → full code only if you ask) and never edits your code. Start a workflow by name: `start`, `hint`, `debug`, `autopsy`, `read`, `review`, `test`, `alternatives`, `arch`, `explain`, `quiz`, `api`. Say **"wrap up"** to save a learning note. Doc links it gives open offline with **⌥+d** (`docs`, see `docs/README.md`).

### ship

1. Checks the knowledge hub, explores, asks its questions, and presents a plan. No edits until you approve it.
2. Implements and verifies (tests, lint, build). Never commits unless asked.
3. Review loop: opens `tuicr -w` in a new tmux window (or asks you to run it). Comment, quit tuicr, and say **"done"**. It fixes or answers each comment, replies in tuicr, and hands back, until you say **"approved"**.
4. Saves a producing note about the concepts used. If the task produced a durable decision, it proposes a `knowledge/` update and writes it only after your yes.

### review

Read-only: it never edits, commits, or posts to GitHub unless you ask.

1. Resolves the target (`git diff HEAD`, `gh pr diff`, a branch, or a commit) and reads the intent, the full changed files, and the repo's own rules.
2. Loads `code-reviewer` plus the skills matching what the diff touches (NestJS, React, UI and accessibility, Tailwind, Material UI, monorepo, docs).
3. Reports a verdict (approve, approve with comments, request changes) and findings ranked blocker, important, suggestion, nit, each with `path:line` and a fix. Run `ship` to act on them.

Pre-approved commands are read-only: `git diff/show/log/status/blame` and `gh pr view/diff/checks`.

## Vault

The `07 Agents/` folder of the first vault found at `/mnt/c/Users/*/Documents/Second Brain` (WSL) or `~/Documents/Second Brain`, or `$AI_AGENTS_DIR`:

- `README.md`, `knowledge/`, and project folders form the knowledge hub. Agents read it on demand (`knowledge-hub` skill) and check what they read against the code.
- `inbox/` holds session notes written by `ai-note`. They are tagged `AI-NTP` plus `learning` or `producing`, for you to process later.

## Layout

| Path | Stowed to | Purpose |
|---|---|---|
| `.copilot/agents/*.agent.md` | `~/.copilot/agents/` | Mode prompts. Claude gets the same body via `--append-system-prompt`. |
| `.agents/skills/*` | `~/.agents/skills/` | Own skills: `vault-note`, `knowledge-hub`, `tuicr-review`. |
| `.claude/skills/*` | `~/.claude/skills/` | Relative symlinks to the same skills, for Claude Code. |
| `skills.txt` | not stowed | Third-party skills, installed with `ai-skills-install`. |

Related files: `scripts/local/bin/ai-note`, `scripts/local/bin/ai-skills-install`, and the `learn`/`ship`/`review` functions in `zsh/.zshrc`.

## Setup

```sh
cd ~/dotfiles && stow ai   # agents + own skills
ai-skills-install          # third-party skills from skills.txt

# Atlassian MCP server (Jira, Confluence); sign in with `/mcp auth atlassian` in Copilot
copilot mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp
claude mcp add --scope user --transport http atlassian https://mcp.atlassian.com/v2/mcp   # sign in via /mcp
```

Restart Copilot CLI to load new agents. `~/.copilot/settings.json`, `~/.copilot/mcp-config.json`, and `~/.claude/settings.json` stay untracked, because the CLIs and their hooks rewrite them (and MCP configs can hold tokens).

## Credits

Learn mode is inspired by the [Manware AI Learning Toolkit](https://github.com/i-am-manware/Manware-s-AI-Learning-Toolkit).
