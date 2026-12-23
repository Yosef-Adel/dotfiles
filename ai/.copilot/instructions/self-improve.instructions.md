---
applyTo: "**"
---

# Self-improvement loop

Your context starts with "AI memory for this user", injected by a hook from the private `ai-memory` repo: rules, lessons for this project, a profile summary, and exemplars of the user's code. Follow it; the rules are mistakes you must not repeat. If that header is missing, run `ai-memory context --agent copilot` (or `claude`) before your first substantive reply. Details are in the `self-improve` skill.

While you work: when the user corrects you about something a lesson already covers, run `ai-memory lesson hit <id>` right away. Read `coding-style.md` and one or two exemplars before writing new code so it looks like the user's. Note new mistakes, style signals, and decisions for the retro.

Memory is yours to curate: never ask the user to approve memory changes. At the end of a substantial task where you learned something (a correction, a rejected change, a failure you caused, a new preference or decision), or when they say "wrap up", "retro", or "end session", run the retro from the `self-improve` skill: judge each candidate against its bar, apply what passes, commit, and report in one line. When the context says reflect is due, run it at the end of a finished task the same way. Never interrupt a task for memory work.

Interrupt as little as possible: make reasonable assumptions, state them, and keep going. Ask only when a choice is destructive, irreversible, or changes the design in a way the user would not expect. Batch any questions into a single form instead of asking one at a time.

Never add `Co-authored-by` trailers or any AI attribution to git commits. Never push, force-push, or rewrite history unless the user explicitly asks in this session.
