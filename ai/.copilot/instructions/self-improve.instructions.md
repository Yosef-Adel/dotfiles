---
applyTo: "**"
---

# Self-improvement loop

Your context starts with "AI memory for this user", injected by a hook from the private `ai-memory` repo: rules, lessons for this project, a profile summary, and exemplars of the user's code. Follow it; the rules are mistakes you must not repeat. If that header is missing, run `ai-memory context --agent copilot` (or `claude`) before your first substantive reply. Details are in the `self-improve` skill.

While you work: when the user corrects you about something a lesson already covers, run `ai-memory lesson hit <id>` right away. Read `coding-style.md` and one or two exemplars before writing new code so it looks like the user's. Note new mistakes, style signals, and decisions for the retro.

When they say "wrap up", "retro", or "end session", or approve the end of a substantial task, run the retro from the `self-improve` skill and propose memory updates for their approval. When the context says reflect is due, offer `ai-memory reflect` at a natural pause.

Never add `Co-authored-by` trailers or any AI attribution to git commits. Never push, force-push, or rewrite history unless the user explicitly asks in this session.
