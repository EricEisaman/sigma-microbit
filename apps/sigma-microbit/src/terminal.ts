import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";

export interface SerialTerminal {
  write: (data: string) => void;
  clear: () => void;
  fit: () => void;
  focus: () => void;
}

export function createSerialTerminal(
  parent: HTMLElement,
  onData: (data: string) => void,
): SerialTerminal {
  const terminal = new Terminal({
    cursorBlink: true,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 13.5,
    lineHeight: 1.35,
    scrollback: 5000,
    theme: {
      background: "#0d1117",
      foreground: "#e6edf3",
      cursor: "#a5b4fc",
      selectionBackground: "rgba(99, 102, 241, 0.4)",
    },
  });
  const fitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);
  terminal.open(parent);
  const fit = () => {
    if (parent.clientWidth > 0 && parent.clientHeight > 0) {
      try {
        fitAddon.fit();
      } catch {
        return;
      }
    }
  };
  fit();
  new ResizeObserver(fit).observe(parent);
  terminal.onData(onData);
  return {
    write: (data) => terminal.write(data),
    clear: () => terminal.clear(),
    fit,
    focus: () => terminal.focus(),
  };
}
