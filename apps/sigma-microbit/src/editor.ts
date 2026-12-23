import {
  snippetCompletion,
  type Completion,
  type CompletionSource,
} from "@codemirror/autocomplete";
import { python, pythonLanguage } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";

export interface CodeEditor {
  getCode: () => string;
  setCode: (code: string) => void;
  insertSnippet: (snippet: string, inline?: boolean) => void;
  focus: () => void;
}

const fn = (label: string, detail = "micro:bit"): Completion => ({
  label,
  type: "function",
  detail,
});

const completions: Completion[] = [
  snippetCompletion("from microbit import *\n${}", {
    label: "from microbit import *",
    type: "snippet",
    detail: "micro:bit",
  }),
  snippetCompletion("while True:\n\t${}\n\tsleep(50)", {
    label: "while True",
    type: "snippet",
    detail: "loop",
  }),
  snippetCompletion("for ${index} in range(${10}):\n\t${}", {
    label: "for range",
    type: "snippet",
    detail: "loop",
  }),
  snippetCompletion("if button_a.was_pressed():\n\t${}", {
    label: "if button_a",
    type: "snippet",
    detail: "micro:bit",
  }),
  { label: "display", type: "variable", detail: "micro:bit" },
  { label: "button_a", type: "variable", detail: "micro:bit" },
  { label: "button_b", type: "variable", detail: "micro:bit" },
  { label: "accelerometer", type: "variable", detail: "micro:bit" },
  { label: "compass", type: "variable", detail: "micro:bit" },
  { label: "Image", type: "class", detail: "micro:bit" },
  { label: "Image.HAPPY", type: "constant", detail: "micro:bit" },
  { label: "Image.SAD", type: "constant", detail: "micro:bit" },
  { label: "Image.HEART", type: "constant", detail: "micro:bit" },
  fn("sleep"),
  fn("running_time"),
  fn("display.scroll"),
  fn("display.show"),
  fn("display.set_pixel"),
  fn("display.get_pixel"),
  fn("display.clear"),
  fn("button_a.is_pressed"),
  fn("button_a.was_pressed"),
  fn("button_b.is_pressed"),
  fn("button_b.was_pressed"),
  fn("accelerometer.get_x"),
  fn("accelerometer.get_y"),
  fn("accelerometer.get_z"),
  fn("accelerometer.current_gesture"),
  fn("compass.heading"),
  fn("compass.calibrate"),
  fn("pin0.read_analog"),
  fn("pin0.write_analog"),
  fn("pin0.read_digital"),
  fn("pin0.write_digital"),
  fn("pin1.read_analog"),
  fn("pin2.read_analog"),
  fn("uart.init"),
  fn("uart.write"),
  fn("uart.read"),
  fn("radio.on"),
  fn("radio.config"),
  fn("radio.send"),
  fn("radio.receive"),
  fn("print"),
  fn("range"),
  fn("len"),
];

const microbitCompletions: CompletionSource = (context) => {
  const word = context.matchBefore(/[\w.]+/);
  if (!word || (word.from === word.to && !context.explicit)) {
    return null;
  }
  return {
    from: word.from,
    options: completions,
    validFor: /^[\w.]*$/,
  };
};

const sigmaHighlight = HighlightStyle.define([
  { tag: t.keyword, color: "#c4b5fd" },
  { tag: t.string, color: "#86efac" },
  { tag: t.number, color: "#fca5a5" },
  { tag: t.comment, color: "#64748b", fontStyle: "italic" },
  { tag: t.function(t.variableName), color: "#93c5fd" },
  { tag: t.className, color: "#fde68a" },
  { tag: t.definition(t.variableName), color: "#fde68a" },
  { tag: t.propertyName, color: "#7dd3fc" },
  { tag: t.operator, color: "#e5e7eb" },
  { tag: t.punctuation, color: "#94a3b8" },
  { tag: [t.bool, t.null], color: "#fca5a5" },
  { tag: t.variableName, color: "#e6edf3" },
]);

const sigmaTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "#0d1117",
      color: "#e6edf3",
      fontSize: "14.5px",
    },
    ".cm-scroller": {
      fontFamily:
        "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      lineHeight: "1.65",
    },
    ".cm-gutters": {
      backgroundColor: "#0d1117",
      color: "#64748b",
      border: "none",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(99, 102, 241, 0.08)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "#c7d2fe",
    },
    ".cm-cursor": {
      borderLeftColor: "#a5b4fc",
    },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
      backgroundColor: "rgba(99, 102, 241, 0.35)",
    },
    ".cm-tooltip": {
      backgroundColor: "#111827",
      border: "1px solid #334155",
      color: "#e5e7eb",
    },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
      backgroundColor: "#312e81",
      color: "#ffffff",
    },
  },
  { dark: true },
);

export function createCodeEditor(
  parent: HTMLElement,
  initialCode: string,
  onChange: (code: string) => void,
): CodeEditor {
  const view = new EditorView({
    parent,
    doc: initialCode,
    extensions: [
      basicSetup,
      python(),
      pythonLanguage.data.of({ autocomplete: microbitCompletions }),
      syntaxHighlighting(sigmaHighlight),
      sigmaTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChange(update.state.doc.toString());
        }
      }),
    ],
  });
  return {
    getCode: () => view.state.doc.toString(),
    setCode: (code) => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: code },
        selection: { anchor: 0 },
        scrollIntoView: true,
      });
    },
    insertSnippet: (snippet, inline = false) => {
      const selection = view.state.selection.main;
      const line = view.state.doc.lineAt(selection.from);
      const indent = line.text.match(/^\s*/)?.[0] ?? "";
      const beforeCursor = line.text.slice(0, selection.from - line.from);
      const afterCursor = line.text.slice(selection.to - line.from);
      let text = snippet.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      if (!inline) {
        text = text
          .split("\n")
          .map((part, index) =>
            index === 0 || part.length === 0 ? part : indent + part,
          )
          .join("\n");
      }
      let replaceFrom = selection.from;
      if (!inline && beforeCursor.trim().length === 0) {
        replaceFrom = line.from;
        text = indent + text;
      } else if (!inline && beforeCursor.trim().length > 0) {
        text = "\n" + indent + text;
      }
      if (!inline && afterCursor.trim().length > 0) {
        text = text + "\n" + indent;
      } else if (
        !inline &&
        selection.to === view.state.doc.length &&
        !text.endsWith("\n")
      ) {
        text = text + "\n";
      }
      const markerIndex = text.indexOf("▮");
      const insertText = text.replace("▮", "");
      const cursor =
        replaceFrom + (markerIndex >= 0 ? markerIndex : insertText.length);
      view.dispatch({
        changes: { from: replaceFrom, to: selection.to, insert: insertText },
        selection: { anchor: cursor },
        scrollIntoView: true,
      });
      view.focus();
    },
    focus: () => view.focus(),
  };
}
