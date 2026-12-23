// Renders cached sesh entries and project folders while refreshing in the background.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, home, spaces, run, theme, settings, props, closeOverlay, shared, setShared } from "herdr";

const CACHE_KEY = "popup-sesh.entries";
const ROW_H = 34;

function mergeProjects(entries, paths) {
  const seen = new Set();
  entries = entries.filter((entry) => {
    const duplicate = seen.has(entry.path);
    seen.add(entry.path);
    return !duplicate || entry.src === "config";
  });
  const projects = normalize(paths.filter(Boolean).sort().map((path) => ({ Path: path, Src: "project" })));
  for (const project of projects) {
    if (!seen.has(project.path)) {
      entries.push(project);
      seen.add(project.path);
    }
  }
  return entries;
}

function normalize(raw) {
  const h = home();
  return (raw ?? []).map((e) => {
    const rawPath = (e.Path ?? "").replace(/^~(?=\/|$)/, h).replace(/\/+$/, "") || h;
    const shortPath = rawPath === h ? "~" : rawPath.startsWith(h + "/") ? "~" + rawPath.slice(h.length) : rawPath;
    let name = e.Name ?? "";
    const isPathName = !name || name === e.Path || name === rawPath || name.startsWith("~") || name.startsWith("/");
    if (isPathName) name = rawPath === h ? "~" : rawPath.split("/").pop() || rawPath;
    return {
      label: e.Name || name,
      name,
      path: rawPath,
      shortPath,
      src: e.Src ?? "",
      startup: (e.StartupCommand ?? "").trim(),
    };
  });
}

// Fast fzf-like scorer: exact/prefix/substring matches rank above fuzzy subsequence matches.
function scoreEntry(entry, q) {
  if (!q) return 1;
  const hay = `${entry.label} ${entry.shortPath}`.toLowerCase();
  const idx = hay.indexOf(q);
  if (idx === 0) return 1000;
  if (idx > 0) return 500 - idx;
  let qi = 0;
  let streak = 0;
  let score = 100;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) {
      qi++;
      streak++;
      score += streak * 4;
    } else {
      streak = 0;
    }
  }
  return qi === q.length ? score : 0;
}

export default class SeshPicker extends View {
  init(_props, cx) {
    this.filter = "";
    this.at = 0;
    this.scroll = 0;
    this.listHeight = 360;
    this.entries = Array.isArray(shared(CACHE_KEY)) ? shared(CACHE_KEY) : [];
    this.loading = this.entries.length === 0;
    this.error = "";
    this.handle = cx.focus_handle();

    this.input = InputState.new({ placeholder: "Pick a sesh…" });
    this.input.on("change", (_e, cx) => {
      this.filter = this.input.value();
      this.at = 0;
      this.scroll = 0;
      cx.notify();
    });
    this.input.on("submit", () => {
      const list = this.filtered();
      if (list[this.at]) this.pick(list[this.at]);
    });
    this.input.focus();

    // Only run sesh when opened as a real overlay (keeps `herdr-app check` fast & clean).
    if (!props()?.overlay) return;

    cx.spawn(async (cx) => {
      try {
        const roots = ["dev", "devops", "personal"].map((dir) => `${home()}/${dir}`);
        const [sessions, projects] = await Promise.all([
          exec("sesh", ["list", "-c", "-z", "-d", "-j"]),
          exec("find", [...roots, "-mindepth", "1", "-maxdepth", "1", "(", "-type", "d", "-o", "-xtype", "d", ")", "!", "-name", ".*", "-print0"]),
        ]);
        if (sessions.code !== 0) throw new Error(`sesh: ${sessions.stderr || `exit ${sessions.code}`}`);
        if (projects.code !== 0) throw new Error(`project scan: ${projects.stderr || `exit ${projects.code}`}`);
        this.entries = mergeProjects(normalize(JSON.parse(sessions.stdout)), projects.stdout.split("\0"));
        setShared(CACHE_KEY, this.entries);
      } catch (error) {
        this.error = `Could not refresh projects: ${error.message || String(error)}`;
      }
      this.loading = false;
      cx.notify();
    });
  }

  close() {
    const id = props()?.overlay;
    if (id) closeOverlay(id);
  }

  filtered() {
    const q = this.filter.trim().toLowerCase();
    if (!q) return this.entries;
    const scored = [];
    for (const e of this.entries) {
      const s = scoreEntry(e, q);
      if (s > 0) scored.push({ e, s });
    }
    scored.sort((a, b) => b.s - a.s);
    return scored.map((x) => x.e);
  }

  pick(entry) {
    this.close();
    const openSpaces = spaces();
    const existing = openSpaces.find((s) => s.folder?.replace(/\/+$/, "") === entry.path);
    if (existing) {
      run("space.select", { id: existing.id });
      return;
    }
    const name = openSpaces.some((s) => s.name === entry.name) ? entry.shortPath : entry.name;
    const args = { name, folder: entry.path };
    if (entry.startup) args.argv = ["zsh", "-c", entry.startup];
    run("space.new", args);
  }

  render() {
    const t = theme();
    const openPaths = new Set(spaces().map((s) => s.folder?.replace(/\/+$/, "")));
    const list = this.filtered();
    if (list.length === 0) this.at = 0;
    else this.at = Math.max(0, Math.min(this.at, list.length - 1));

    const total = list.length * ROW_H;
    const height = Math.min(380, this.listHeight ?? 380);
    const fixed = total > height;
    const maxScroll = Math.max(0, total - height);
    this.scroll = Math.max(0, Math.min(this.scroll, maxScroll));
    const selTop = this.at * ROW_H;
    if (selTop < this.scroll) this.scroll = selTop;
    if (selTop + ROW_H > this.scroll + height) this.scroll = selTop + ROW_H - height;

    const place = (el, i) =>
      fixed
        ? el.absolute().left(0).right(0).top(i * ROW_H - this.scroll).bottom(height - ((i + 1) * ROW_H - this.scroll))
        : el;
    const visible = (i) => !fixed || ((i + 1) * ROW_H > this.scroll && i * ROW_H < this.scroll + height);

    const row = (e, i) => {
      const on = i === this.at;
      const isOpen = openPaths.has(e.path);
      const isConfig = e.src === "config";
      return h_flex()
        .id(`sesh-${i}`)
        .mx(4)
        .px(10)
        .h(ROW_H)
        .rounded(7)
        .gap(10)
        .items_center()
        .cursor_pointer()
        .when(on, (el) => el.bg(t.hover))
        .hover((s) => s.bg(t.hover))
        .on_click(() => this.pick(e))
        .child(
          div()
            .w(12)
            .flex_none()
            .text_size(11)
            .text_color(isOpen ? t.done : isConfig ? t.accent : t.dim)
            .child(isOpen ? "●" : isConfig ? "⚡" : "·"),
        )
        .child(
          div()
            .flex_1()
            .truncate()
            .text_color(t.foreground)
            .when(on, (d) => d.font_semibold())
            .child(e.label),
        )
        .when(e.label !== e.shortPath, (el) =>
          el.child(div().text_size(11).text_color(t.dim).truncate().child(e.shortPath)),
        );
    };

    const move = (delta, cx) => {
      if (!list.length) return;
      this.at = (this.at + delta + list.length) % list.length;
      cx.stop_propagation();
      cx.notify();
    };

    return v_flex()
      .id("popup-sesh")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(12)
      .gap(8)
      .bg(t.popover)
      .text_size(13)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") {
          cx.stop_propagation();
          return this.close();
        }
        if (k === "down" || (k === "tab" && !e.modifiers.shift) || ((k === "j" || k === "n") && e.modifiers.control)) {
          return move(1, cx);
        }
        if (k === "up" || (k === "tab" && e.modifiers.shift) || ((k === "k" || k === "p") && e.modifiers.control)) {
          return move(-1, cx);
        }
      })
      .child(
        h_flex()
          .h(36)
          .flex_none()
          .px(10)
          .gap(8)
          .items_center()
          .rounded(9)
          .border_1()
          .border_color(t.accent)
          .bg(t.background)
          .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
          .child(Input.new(this.input).flex_1().h_full().text_size(13).text_color(t.foreground))
          .child(div().text_size(11).text_color(t.dim).child(`${list.length}`)),
      )
      .when(this.error, (el) =>
        el.child(div().px(12).text_size(12).text_color(t.dim).child(this.error)),
      )
      .child(
        list.length === 0
          ? div()
              .px(12)
              .py(18)
              .text_size(12.5)
              .text_color(t.dim)
              .child(this.loading ? "Loading sessions…" : "No matching sessions")
          : v_flex()
              .id("sesh-list")
              .on_size_change((size, cx) => {
                this.listHeight = size.height / settings().zoom;
                cx.notify();
              })
              .h(Math.min(380, total))
              .min_h(0)
              .when(fixed, (el) =>
                el.overflow_hidden().on_scroll_wheel((e, cx) => {
                  this.scroll = Math.max(0, Math.min(this.scroll - e.delta.y, maxScroll));
                  while (this.at < list.length - 1 && this.at * ROW_H < this.scroll) this.at++;
                  while (this.at > 0 && (this.at + 1) * ROW_H > this.scroll + height) this.at--;
                  cx.notify();
                }),
              )
              .children(list.map((e, i) => (visible(i) ? place(row(e, i), i) : null)).filter(Boolean)),
      );
  }
}
