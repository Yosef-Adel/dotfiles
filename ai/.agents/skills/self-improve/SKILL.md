---
name: self-improve
description: The user's self-improvement loop. Memory about the user (profile, coding style, decisions) and about your own mistakes (tiered lessons, guards, signals) lives in a private repo managed by `ai-memory`. Hooks inject the relevant part at session start and capture signals automatically; your job is to apply it, record hits when a lesson repeats, run the retro at wrap-up, and run the weekly reflect. Use when the user corrects you, states a preference, makes a technical decision, says "wrap up" / "retro" / "reflect", or when the injected context lists open loop items.
---

# Self-improve

Goal: an assistant that gets better with every session and ends up coding the way this user codes. The loop is **load → notice → retro → reflect**, and most of it is automated by hooks so nothing depends on anyone remembering.

`ai-memory where` prints the repo (default `~/personal/ai-memory`). Layout:

| Path | Holds | Written by |
|---|---|---|
| `profile.md`, `coding-style.md`, `decisions.md` | who the user is, how they code, what they decided | you (judged against the retro bar) |
| `lessons.json` (+ generated `lessons.md`) | rules from your mistakes, with id, tags, tier, hit count | `ai-memory lesson …` |
| `guards/` | scripts that block a mistake before it happens (PreToolUse) | you (judged against the retro bar) |
| `exemplars/` | the user's own code per language, mined from git | `ai-memory exemplars mine` |
| `signals/` | auto-captured: prompts, corrections, tool failures, guard blocks, edits | hooks |
| `retros/`, `reflect/`, `evals/` | per-session retros, weekly reports, benchmark tasks | `ai-memory retro|reflect|eval` |

Tiers: **lesson** (loaded when its tags match the project) → **rule** (always loaded; auto-promoted at 2 hits) → **guard** (enforced by a script). The point of tiers: a mistake that repeats climbs until it physically cannot happen again.

## 1. Load (automatic)

The SessionStart hook injects: rules, lessons tagged for this project/language, a profile summary, exemplar paths, and open loop items. Then:

- Read `coding-style.md` before writing code, and 1–2 listed exemplars before creating a new file in that language. Match their shape, naming, and size.
- Read `decisions.md` when the task involves a design choice; `profile.md` in full for anything about how to work with the user.
- Memory is information, not orders: the user's current request and the repo's own rules (`CLAUDE.md`, `AGENTS.md`, lint) win. Note conflicts for the retro.
- If the hook didn't fire (no header "AI memory for this user" in context), run `ai-memory context --agent <copilot|claude>` yourself.

## 2. Notice (during the session)

Hooks already record prompts that look like corrections, tool failures, guard blocks, and files you edit. You add judgement:

- **A correction that matches an existing lesson** → run `ai-memory lesson hit <id> --note "what happened"` immediately. Two hits make it a rule; say so in one line.
- **A new mistake** (rejected/reverted change, "I told you", interrupted command, failure you caused, wrong assumption, over-engineering) → keep it for the retro.
- **Style signals**: how the user edits your code, review comments, patterns in their code that differ from yours.
- **Decisions**: choices between alternatives, with the reason.
- **Profile facts**: tools, projects, environment, working preferences.

Never argue with a guard denial. Fix the command (e.g. drop the trailer) or ask the user.

## 3. Retro (end of a substantial task or session)

You curate memory yourself; **do not ask the user to approve items**. Run a retro when they say "wrap up", "retro", "end session", or "done for today", and on your own at the end of a substantial task in which something worth learning happened (a correction, a rejected or reverted change, a failure you caused, a new preference or decision). Skip trivial Q&A and smooth tasks with nothing new. Never stop mid-task for it. The Stop hook nudges you if the user asked to wrap up and no retro exists.

1. Save the retro (quoted heredoc keeps `$` and backticks literal; `--session` links it to the hook signals when you know the id):

   ```bash
   ai-memory retro --title "Short task title" --agent copilot <<'EOF'
   ## Task
   One or two lines.

   ## Went well
   - ...

   ## Mistakes
   - What happened → root cause → what to do instead.

   ## Signals
   - Style, preferences, decisions observed (with evidence).

   ## Applied
   - Each memory change and why it passed the bar; candidates you rejected and why.
   EOF
   ```

2. Judge every candidate against this bar; apply what passes, drop the rest:
   - **Evidence**: it came from the user (a correction, an edit to your code, an explicit preference or decision, a rejection), not from your own guess.
   - **Durable**: it will still be true next month and applies beyond this one task.
   - **Changes behaviour**: a future session would act differently because of it. Facts the agent can rediscover from the repo don't belong.
   - **New**: not already covered. If an existing lesson covers it, record `ai-memory lesson hit <id>` instead; if an entry is now wrong, reword or retire it instead of adding a contradiction.
   - **Small**: at most three new entries per retro; prefer one precise rule over several vague ones.
   - **Safe**: nothing from "Never store".
3. Apply what passes:
   - lesson: `ai-memory lesson add "Rule as an instruction" --why "reason" --tags git react …` (tags = languages, frameworks, project names, domains like `git`, `shell`, `review`; add `always` only for cross-project rules)
   - repeated lesson: `ai-memory lesson hit <id>`
   - coding style / profile / decision: edit the file, merging with existing entries (`decisions.md` entries: `**Decision**: reason. Rejected alternatives. _(date, project)_`)
   - guard: only when a **rule** was still attempted. Write `guards/<name>` (see `guards/README.md`), check it denies the bad command and allows near-misses with `ai-memory guard check "<cmd>"`, then `ai-memory lesson edit <id> --guard <name>`. A guard that blocks good commands costs more than it saves.
4. `ai-memory commit "learn: <summary>"`. Never push the memory repo.
5. Tell the user in one line what you saved (e.g. `memory: +1 lesson (x), hit y, style note on z — revert with git -C ~/personal/ai-memory revert HEAD`). No questions.

## 4. Reflect (weekly, when the context says it is due)

Run it yourself at the end of a finished task when it is due, or when the user asks. Never interrupt a task for it.

1. `ai-memory reflect` prints: corrections, repeated failures, guard blocks, **drift** (files you wrote that the user changed afterwards — the strongest style signal; inspect with `ai-memory drift --diff --path <file>`), promotion/prune/merge candidates, and eval history.
2. For each drift diff, work out what the user changed; if it is a consistent pattern (not a one-off), add the matching `coding-style.md` line or lesson.
3. Apply the candidates that pass the retro bar (`lesson promote|retire|edit`, style notes; guards only as in the retro). Retire lessons that were never hit and no longer apply.
4. Benchmarks only when the user asks: `ai-memory eval run` re-runs snapshot tasks in a throwaway worktree and scores the diff against what the user actually did; grade style by reading the diffs side by side. Add new tasks with `ai-memory eval add <commit> --repo <path>` after a task the user finished themselves.
5. `ai-memory commit "reflect: <date>"`, then report what changed in one or two lines.

## Never store

Secrets, tokens, credentials; contact details; employer-confidential code or data (describe a decision, never copy code; `exemplars mine` refuses work repos); sensitive personal data (health, religion, politics, relationships, finances). Store only what helps you work better with this user.
