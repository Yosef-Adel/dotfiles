// Cmd+i: local docs cheat sheet (tmux: prefix+i).
// Like tmux's display-popup: runs the command in a fresh terminal in the focused
// pane's folder and shows it as a peek over the tab. It closes when the command
// exits; "keep" turns it into a tab. Opened from keys.json with mod.open:popup-docs.
import { View, div } from "gpui-kit";
import { hc, home, run, focused, terminals, props, closeOverlay, notify } from "herdr";

const COMMAND = "tmux-cht.sh";

export default class Popup extends View {
  init(_props, cx) {
    cx.spawn(async (cx) => {
      const overlay = props()?.overlay;
      if (!overlay) return;
      try {
        const cwd = focused()?.cwd;
        // Run tmux-cht.sh directly via env/bash without spawning interactive zsh (~970ms faster)
        const r = await hc(["run", "--bg", "--json", "--rm", ...(cwd ? ["--cwd", cwd] : []), "--", "env", "PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin", `${home()}/local/bin/tmux-cht.sh`]);
        if (r.code !== 0) throw new Error(r.stderr || r.stdout);
        const address = JSON.parse(r.stdout).address;
        // The app learns about the new terminal a moment later
        for (let i = 0; i < 80 && !terminals().some((t) => t.address === address); i++) await cx.sleep(25);
        closeOverlay(overlay);
        run("terminal.peek", { terminal: address });
        return;
      } catch (e) {
        notify({ title: "docs failed", body: String(e?.message ?? e), level: "error" });
      }
      if (overlay) closeOverlay(overlay);
    });
  }

  render() {
    return div();
  }
}
