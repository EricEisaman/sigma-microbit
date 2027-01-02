import { describe, expect, it } from "vitest";
import {
  importInsertion,
  planSnippetInsertion,
  previewSnippetCode,
  snippetCategories,
} from "../src/snippets";
import { blankCode, starterCode } from "../src/starter-code";

const snippets = snippetCategories.flatMap((category) =>
  category.snippets.map((snippet) => ({ category: category.name, ...snippet })),
);
const byLabel = (label: string) =>
  snippets.find((snippet) => snippet.label === label);

describe("audio surfaces", () => {
  it("loads demo Melody in starter code", () => {
    expect(starterCode).toContain("import music");
    expect(starterCode).toContain('"f#5:3"');
    expect(starterCode).toContain('"a4:1", "b4:1", "d5:1", "b4:1"');
    expect(starterCode).toContain('"f#5:3", "f#5:3", "e5:6"');
    expect(starterCode).toContain('"e5:3", "e5:3", "d5:2", "c#5:1", "b4:3"');
    expect(starterCode).toContain('"d5:4", "e5:2", "c#5:3", "b4:1", "a4:2"');
    expect(starterCode).toContain('"d5:8", "r:8"');
    expect(starterCode).toContain("music.set_tempo(ticks=4, bpm=120)");
    expect(starterCode).toContain("music.play(demo_melody, wait=False)");
    expect(blankCode).not.toContain("music.play");
  });

  it("keeps sound sensing in Input", () => {
    expect(byLabel("sound level (V2)")?.category).toBe("Input");
    expect(byLabel("loud event (V2)")?.code).toContain("SoundEvent.LOUD");
    expect(byLabel("quiet event (V2)")?.code).toContain("SoundEvent.QUIET");
    expect(byLabel("set loud threshold (V2)")?.code).toContain("set_threshold");
    expect(byLabel("set quiet threshold (V2)")?.code).toContain(
      "set_threshold",
    );
  });

  it("covers Music runtime snippets", () => {
    const labels = snippets
      .filter((snippet) => snippet.category === "Music")
      .map((snippet) => snippet.label);
    expect(labels).toEqual(
      expect.arrayContaining([
        "play note",
        "ring tone",
        "rest for one beat",
        "set volume (V2)",
        "speaker off to pin0 (V2)",
        "play pitch on sound pin",
        "play sound effect (V2)",
      ]),
    );
    expect(byLabel("ring tone")?.code).toContain("wait=False");
    expect(byLabel("change tempo")?.code).toContain("ticks=ticks");
    expect(byLabel("stop all sounds (V2)")?.code).toContain("audio.stop()");
  });

  it("excludes decibel extension terms", () => {
    const text = snippets
      .map((snippet) => snippet.label + " " + snippet.code)
      .join("\n")
      .toLowerCase();
    expect(text).not.toContain("decibel");
    expect(text).not.toContain("pitch pin");
    expect(text).not.toContain("sound expression");
  });

  it("brings missing imports with Snippet usage", () => {
    const current = "from microbit import *\n";
    const plan = planSnippetInsertion(current, "music.play(music.NYAN)▮");
    expect(plan.imports).toEqual(["import music"]);
    expect(plan.code).toBe("music.play(music.NYAN)▮");
    const both = planSnippetInsertion(
      current,
      byLabel("stop all sounds (V2)")?.code ?? "",
    );
    expect(both.imports).toEqual(["import music", "import audio"]);
  });

  it("does not duplicate imports already present", () => {
    const current = "from microbit import *\nimport music\n";
    expect(planSnippetInsertion(current, "music.stop()▮").imports).toEqual([]);
    expect(planSnippetInsertion(current, "import music▮")).toEqual({
      imports: [],
      code: "",
    });
  });

  it("plans radio, randint, and microbit imports", () => {
    expect(
      planSnippetInsertion("", "radio.send(str(randint(1, 6)))").imports,
    ).toEqual(["import radio", "from random import randint"]);
    expect(planSnippetInsertion("", "display.scroll('hi')").imports).toEqual([
      "from microbit import *",
    ]);
    expect(
      planSnippetInsertion(
        "from microbit import *\nimport music\n",
        "music.pitch(440, pin=sound_pin)",
      ).code,
    ).toContain("sound_pin = pin1\nmusic.pitch");
  });

  it("previews imports and places them with existing imports", () => {
    expect(previewSnippetCode("music.play(music.NYAN)▮")).toBe(
      "import music\nmusic.play(music.NYAN)",
    );
    expect(
      importInsertion("from microbit import *\ndisplay.scroll('hi')\n", [
        "import music",
      ]),
    ).toEqual({ from: 22, text: "\nimport music" });
    expect(
      importInsertion("display.scroll('hi')\n", ["from microbit import *"]),
    ).toEqual({ from: 0, text: "from microbit import *\n\n" });
  });
});
