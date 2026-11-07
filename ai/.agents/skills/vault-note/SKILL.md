---
name: vault-note
description: Save a session note into the user's Obsidian "Second Brain" vault (`07 Agents/inbox/`, tagged AI-NTP) with the `ai-note` command. Use when wrapping up a learn session (learning note), after the user approves a ship task (producing note), or when the user asks to save notes from the session.
---

# Vault note

Session notes are fleeting notes the user processes later. `ai-note` writes them to the vault's `07 Agents/inbox/` and generates the filename, frontmatter, and tags (`AI-NTP` + mode); you only write the Markdown body.

## Write it

Pass the body on stdin with a quoted heredoc so `$`, backticks, and quotes stay literal:

```bash
ai-note --mode learning --title "JS closures and stale state" --agent copilot <<'EOF'
## Summary
...
EOF
```

- `--mode`: `learning` for learn sessions, `producing` for ship tasks.
- `--title`: 3–8 words naming the topic (the filename already gets a timestamp).
- `--agent`: `copilot` or `claude`, whichever CLI you are running in.
- `--project`: defaults to the current git repo name; set it only if that's wrong.
- `--dry-run` previews without writing.

Show the user the printed path. If `ai-note` fails, show the error (setting `AI_AGENTS_DIR` fixes a vault that wasn't found) and don't write the note anywhere else.

## Learning note (learn mode)

A session summary for the user's future self:

```markdown
## Summary
1–2 sentences: what we worked on and where it ended.

## Concepts
- **Concept** — plain-words explanation, why it works, when not to use it.

## Mistakes & misconceptions
- What they believed or did → what's actually true, and how they found out.

## Open questions
- What to explore next.

## Recall
> [!question]- A question that tests understanding, not trivia?
> The answer.

## Sources
- [Page title](https://official.docs/page)
```

Write 3–6 Recall questions, each answerable from the note itself. Drop empty sections, but always keep Summary and Recall.

## Producing note (ship mode)

The concepts behind what was built, so the user can learn from it:

```markdown
## Summary
What changed and why (1–2 sentences).

## Concepts used
- **Concept, pattern, or API** — what it is, why it fit here, where (`path/to/file`), [docs](https://official.docs/page).

## Decisions & trade-offs
- Choice → alternative considered → why this one.

## Worth learning next
- Topics this task touched that deserve a learn session.
```

## Rules

- One note per learn session or ship task.
- Keep code to short illustrative snippets. Never include secrets, credentials, or tokens, or paste large chunks of proprietary code.
- Use plain Markdown links for sources; don't invent `[[wikilinks]]` to notes that may not exist.
- Never edit, move, or delete other vault notes with this skill; curated hub notes are covered by the knowledge-hub skill.
