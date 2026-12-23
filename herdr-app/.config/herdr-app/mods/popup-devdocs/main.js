// Alt+D: offline DevDocs browser (WSL ~/local/bin/docs; tmux: prefix+D, WezTerm: Alt+d).
// Same peek popup as popup-docs: runs in a fresh terminal in the focused pane's
// folder, closes when docs exits; "keep" turns it into a tab.
// Opened from keys.json with mod.open:popup-devdocs.
import { View, div } from "gpui-kit";
import { hc, home, run, focused, terminals, props, closeOverlay, notify } from "herdr";

export default class Popup extends View {
  init(_props, cx) {
    cx.spawn(async (cx) => {
      const overlay = props()?.overlay;
      if (!overlay) return;
      try {
        const cwd = focused()?.cwd;
        const h = home();
        // docs needs dedoc from ~/.cargo/bin; skip the interactive zsh startup like popup-docs
        const path = `${h}/.cargo/bin:${h}/local/bin:/usr/local/bin:/usr/bin:/bin`;
        const r = await hc(["run", "--bg", "--json", "--rm", ...(cwd ? ["--cwd", cwd] : []), "--", "env", `PATH=${path}`, `${h}/local/bin/docs`]);
        if (r.code !== 0) throw new Error(r.stderr || r.stdout);
        const address = JSON.parse(r.stdout).address;
        // The app learns about the new terminal a moment later
        for (let i = 0; i < 80 && !terminals().some((t) => t.address === address); i++) await cx.sleep(25);
        closeOverlay(overlay);
        run("terminal.peek", { terminal: address });
        return;
      } catch (e) {
        notify({ title: "devdocs failed", body: String(e?.message ?? e), level: "error" });
      }
      if (overlay) closeOverlay(overlay);
    });
  }

  render() {
    return div();
  }
}
