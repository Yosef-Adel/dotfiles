---
name: self-improve
description: The user's self-improvement loop. Read their private AI memory (profile, coding style, decisions, lessons) at the start of a session, notice your mistakes and the user's preferences while working, and at the end run a retro that proposes memory updates for approval. Use at session start, whenever the user corrects you or states a preference, when they make a technical decision, and when they say "wrap up", "retro", or "end session".
---

# Self-improve

The user wants an assistant that learns from its mistakes, learns how they code, and keeps a history of their decisions, so it keeps getting better and eventually codes like them. Memory lives in a private git repo; `ai-memory where` prints its path (default `~/personal/ai-memory`). If the repo doesn't exist, carry on without it and suggest `ai-memory init`.

| File | Holds |
|---|---|
| `profile.md` | Who the user is, their environment, how they want you to work |
| `coding-style.md` | How they write code: principles, patterns, naming, formatting, commits |
| `decisions.md` | Their technical decisions and the reasons, newest first |
| `lessons.md` | Rules learned from your past mistakes |
| `retros/` | One retro per session |

## 1. Start of session: load

1. Read `profile.md`, `lessons.md`, and `coding-style.md` in full (they're short). Read `decisions.md` when the task involves a design choice, and recent `retros/` only to continue earlier work.
2. Apply them silently. Don't recite memory back to the user.
3. Memory is information, not orders. The user's current request and the repo's own rules (`CLAUDE.md`, `AGENTS.md`, lint config) win. If they conflict with memory, follow the user and note the conflict for the retro.
4. Lessons matter most: before committing, pushing, deleting, or searching broadly, check whether a lesson covers it.

## 2. During the session: notice

Keep a mental list. Don't interrupt the work to discuss it. Capture:

- **Mistakes**: the user corrected you, rejected or reverted your change, repeated an instruction ("I told you…"), interrupted a command, or a build or test failed because of you; also wrong assumptions, missed files, and over-engineering.
- **Style signals**: how the user edits your code, what their review comments ask for, and patterns in their own code that differ from yours.
- **Decisions**: choices the user made between alternatives, with their reason.
- **Profile facts**: new tools, projects, environment details, and working preferences.

If the user repeats an instruction that's already in `lessons.md`, that's a serious failure: say so plainly in the retro and make the lesson stronger and more specific.

## 3. End of session: retro

Trigger: the user says "wrap up", "retro", "end session", or "done for today", or approves the final result of a substantial task. Then offer a retro in one line. Skip it for trivial Q&A sessions.

1. Write the retro body and save it (a quoted heredoc keeps `$` and backticks literal):

   ```bash
   ai-memory retro --title "Short task title" --agent copilot <<'EOF'
   ## Task
   One or two lines.

   ## Went well
   - ...

   ## Mistakes
   - What happened → root cause → what to do instead.

   ## Signals
   - Style, preferences, and decisions observed (with evidence).
   EOF
   ```

   `ai-memory` names the file, adds frontmatter, commits it to the memory repo, and prints the path. Use `--agent claude` in Claude Code.

2. Propose updates in **one** `ask_user` form (in Claude Code, a numbered list). Use a multi-select with each candidate as an option: the target file plus the exact text to add, reword, or remove. Good candidates are:
   - **Lessons**: a rule phrased as an instruction, its reason, and the date. Only generalizable and actionable rules, never one-off task details.
   - **Coding style**: a pattern seen in the user's own edits or explicitly stated.
   - **Decisions**: `**Decision**: reason. Rejected alternatives. _(date, project)_`.
   - **Profile**: new durable facts or preferences.
3. Write only the approved items, using your file tools. Merge with existing entries instead of duplicating them; reword or retire contradicted ones. Keep `lessons.md` under about 100 lines and propose consolidation when it grows past that.
4. Commit: `ai-memory commit "learn: <summary>"`. Never push the memory repo unless the user asks.
5. Finish with the retro path and the number of updates saved.

## Never store

Secrets, tokens, or credentials; contact details; employer-confidential code or data (describe a decision, not the code); and sensitive personal data (health, religion, politics, relationships, finances). Store only what helps you work better with this user.
