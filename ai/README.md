# AI workflow

A self-improvement loop for plain GitHub Copilot CLI and Claude Code. The assistant reads a private memory about you at the start of every session, notices its own mistakes and how you code while it works, and at the end runs a retro that proposes updates to that memory. You approve every update. Over time it repeats fewer mistakes and writes code more like you.

## The loop

1. **Load.** Global instructions tell the agent to use the `self-improve` skill: run `ai-memory where`, then read `profile.md`, `lessons.md`, and `coding-style.md`.
2. **Notice.** While working it tracks its mistakes (corrections, reverted changes, repeated instructions, interrupted commands, failed builds), your style (your edits, your review comments), and your decisions.
3. **Retro.** Say **"wrap up"**, **"retro"**, or **"end session"**. It writes a retro to `retros/`, then proposes lessons, style rules, decisions, and profile facts in one form. It writes only what you pick and commits the memory repo. It never pushes.

## Memory

A private git repo outside these dotfiles: `$AI_MEMORY_DIR`, else `~/personal/ai-memory`.

| File | Holds |
|---|---|
| `profile.md` | Who you are, your environment, how you want the agent to work |
| `coding-style.md` | How you write code |
| `decisions.md` | Your technical decisions and their reasons |
| `lessons.md` | Rules learned from the agent's mistakes |
| `retros/` | One retro per session |
| `archive/` | Git-ignored source material |

`ai-memory` manages it: `where` prints the path, `init` creates an empty repo, `retro --title T < body` writes and commits a retro, and `commit [msg]` commits your edits. You can edit the files by hand at any time.

## Layout

| Path | Stowed to | Purpose |
|---|---|---|
| `.copilot/instructions/self-improve.instructions.md` | `~/.copilot/instructions/` | Global Copilot instructions that start the loop. |
| `.claude/CLAUDE.md` | `~/.claude/CLAUDE.md` | Symlink to the same instructions, for Claude Code. |
| `.agents/skills/*` | `~/.agents/skills/` | Own skills: `self-improve` and `tuicr-review` (a review loop in the `tuicr` diff viewer). |
| `.claude/skills/*` | `~/.claude/skills/` | Relative symlinks to the same skills, for Claude Code. |
| `skills.txt` | not stowed | Third-party skills, installed with `ai-skills-install`. |

Related files: `scripts/local/bin/ai-memory` and `scripts/local/bin/ai-skills-install`.

## Setup

```sh
cd ~/dotfiles && stow ai   # instructions + own skills
ai-memory init             # only on a new machine without the memory repo
ai-skills-install          # third-party skills from skills.txt

# Atlassian MCP server (Jira, Confluence); sign in with `/mcp auth atlassian` in Copilot
copilot mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp
claude mcp add --scope user --transport http atlassian https://mcp.atlassian.com/v2/mcp   # sign in via /mcp
```

Restart Copilot CLI to load new instructions. Turn off commit attribution in both CLIs: `copilot config includeCoAuthoredBy false`, and `"includeCoAuthoredBy": false` in `~/.claude/settings.json`. `~/.copilot/settings.json`, `~/.copilot/mcp-config.json`, and `~/.claude/settings.json` stay untracked, because the CLIs and their hooks rewrite them (and MCP configs can hold tokens).
