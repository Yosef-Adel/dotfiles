// Cmd+g: lazygit in a popup (tmux: prefix+g).
// Like tmux's display-popup: runs the command in a fresh terminal in the focused
// pane's folder and shows it as a peek over the tab. It closes when the command
// exits; "keep" turns it into a tab. Opened from keys.json with mod.open:popup-lazygit.
import { View, div } from "gpui-kit";
import { hc, run, focused, terminals, props, closeOverlay, notify } from "herdr";

const COMMAND = "lazygit";

export default class Popup extends View {
  init(_props, cx) {
    cx.spawn(async (cx) => {
      const overlay = props()?.overlay;
      if (!overlay) return;
      try {
        const cwd = focused()?.cwd;
        // Run lazygit directly without spawning an interactive zsh (~970ms faster)
        const r = await hc(["run", "--bg", "--json", "--rm", ...(cwd ? ["--cwd", cwd] : []), "--", "env", "PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin", "lazygit"]);
        if (r.code !== 0) throw new Error(r.stderr || r.stdout);
        const address = JSON.parse(r.stdout).address;
        // The app learns about the new terminal a moment later
        for (let i = 0; i < 80 && !terminals().some((t) => t.address === address); i++) await cx.sleep(25);
        closeOverlay(overlay);
        run("terminal.peek", { terminal: address });
        return;
      } catch (e) {
        notify({ title: "lazygit failed", body: String(e?.message ?? e), level: "error" });
      }
      if (overlay) closeOverlay(overlay);
    });
  }

  render() {
    return div();
  }
}
