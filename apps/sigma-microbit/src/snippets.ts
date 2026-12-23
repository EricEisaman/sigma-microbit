export interface Snippet {
  label: string;
  code: string;
  inline?: boolean;
}

export interface SnippetCategory {
  name: string;
  color: string;
  icon: string;
  snippets: Snippet[];
}

const s = (label: string, code: string, inline = false): Snippet =>
  inline ? { label, code, inline: true } : { label, code };

export const snippetCategories: SnippetCategory[] = [
  {
    name: "Basic",
    color: "#2f7de1",
    icon: "▦",
    snippets: [
      s("show string", 'display.scroll("Hello ▮")'),
      s("show number", "display.scroll(▮42)"),
      s("show icon", "display.show(Image.HEART▮)"),
      s("pause", "sleep(▮1000)"),
      s("forever", "while True:\n    ▮\n    sleep(50)"),
      s("clear screen", "display.clear()▮"),
    ],
  },
  {
    name: "Input",
    color: "#d6339e",
    icon: "◎",
    snippets: [
      s("button A pressed", "if button_a.is_pressed():\n    ▮"),
      s("button A was pressed", "if button_a.was_pressed():\n    ▮"),
      s("button B pressed", "if button_b.is_pressed():\n    ▮"),
      s("on shake", 'if accelerometer.was_gesture("shake"):\n    ▮'),
      s("temperature", "temp = temperature()▮"),
      s("light level", "light = display.read_light_level()▮"),
      s("sound level", "sound = microphone.sound_level()▮"),
      s("compass heading", "heading = compass.heading()▮"),
      s("logo touched", "if pin_logo.is_touched():\n    ▮"),
    ],
  },
  {
    name: "Music",
    color: "#e5484d",
    icon: "♪",
    snippets: [
      s("import music", "import music▮"),
      s("play melody", "music.play(music.NYAN)▮"),
      s("play tone", "music.pitch(▮440, 500)"),
      s("set tempo", "music.set_tempo(bpm=▮120)"),
      s("stop music", "music.stop()▮"),
    ],
  },
  {
    name: "LED",
    color: "#7c3aed",
    icon: "●",
    snippets: [
      s("plot", "display.set_pixel(▮2, 2, 9)"),
      s("unplot", "display.set_pixel(▮2, 2, 0)"),
      s("point", "brightness = display.get_pixel(▮2, 2)"),
      s("toggle", "display.set_pixel(2, 2, 9 - display.get_pixel(2, 2))▮"),
      s("clear", "display.clear()▮"),
    ],
  },
  {
    name: "Radio",
    color: "#ec4899",
    icon: "⌁",
    snippets: [
      s("import radio", "import radio▮"),
      s("radio on", "radio.on()▮"),
      s("set group", "radio.config(group=▮1)"),
      s("send string", 'radio.send("hello ▮")'),
      s(
        "receive string",
        "message = radio.receive()\nif message:\n    display.scroll(message)▮",
      ),
    ],
  },
  {
    name: "Loops",
    color: "#22a06b",
    icon: "↻",
    snippets: [
      s("forever", "while True:\n    ▮\n    sleep(50)"),
      s("repeat", "for i in range(▮4):\n    sleep(100)"),
      s("for each item", "for item in ▮items:\n    print(item)"),
      s("while condition", "while ▮True:\n    sleep(50)"),
    ],
  },
  {
    name: "Logic",
    color: "#0e9594",
    icon: "⇄",
    snippets: [
      s("if", "if ▮True:\n    display.show(Image.YES)"),
      s(
        "if else",
        "if ▮True:\n    display.show(Image.YES)\nelse:\n    display.show(Image.NO)",
      ),
      s("and", "▮a and b", true),
      s("or", "▮a or b", true),
      s("not", "not ▮True", true),
    ],
  },
  {
    name: "Variables",
    color: "#d92d20",
    icon: "x",
    snippets: [
      s("set variable", "score = ▮0"),
      s("change by 1", "score += ▮1"),
      s("counter", "count = 0\nwhile True:\n    count += 1\n    display.scroll(count)▮"),
    ],
  },
  {
    name: "Math",
    color: "#9333ea",
    icon: "∑",
    snippets: [
      s("import randint", "from random import randint▮"),
      s("random number", "randint(▮1, 6)", true),
      s("minimum", "min(▮a, b)", true),
      s("maximum", "max(▮a, b)", true),
      s("round", "round(▮3.14)", true),
      s(
        "map range",
        "def map_range(value, in_min, in_max, out_min, out_max):\n    return (value - in_min) * (out_max - out_min) // (in_max - in_min) + out_min▮",
      ),
    ],
  },
  {
    name: "Text",
    color: "#b7791f",
    icon: "T",
    snippets: [
      s("join text", '"Hello " + ▮name', true),
      s("length", "len(▮text)", true),
      s("contains", '"a" in ▮text', true),
      s("upper case", "▮text.upper()", true),
      s("f string", 'print(f"Score: {score}")▮'),
    ],
  },
  {
    name: "Images",
    color: "#7c3aed",
    icon: "▧",
    snippets: [
      s("happy", "display.show(Image.HAPPY)▮"),
      s("heart", "display.show(Image.HEART)▮"),
      s(
        "custom image",
        'display.show(Image("09090:99999:99999:09990:00900"))▮',
      ),
      s("scroll image", "display.scroll(Image.ARROW_E)▮"),
    ],
  },
  {
    name: "Pins",
    color: "#c2410c",
    icon: "⌖",
    snippets: [
      s("read analog pin 0", "value = pin0.read_analog()▮"),
      s("write analog pin 0", "pin0.write_analog(▮512)"),
      s("read digital pin 0", "value = pin0.read_digital()▮"),
      s("write digital pin 0", "pin0.write_digital(▮1)"),
      s("servo pin 0", "pin0.set_analog_period(20)\npin0.write_analog(▮75)"),
    ],
  },
  {
    name: "Serial",
    color: "#2563eb",
    icon: "⎆",
    snippets: [
      s("print", 'print("hello ▮")'),
      s("print value", "print(▮value)"),
      s("uart write", 'uart.write("hello\\n")▮'),
      s("uart read", "data = uart.read()▮"),
    ],
  },
  {
    name: "Functions",
    color: "#1d4ed8",
    icon: "ƒ",
    snippets: [
      s("define function", "def greet():\n    display.scroll(\"Hi\")▮"),
      s(
        "function with parameter",
        "def show_score(score):\n    display.scroll(score)▮",
      ),
      s(
        "function with return",
        "def double(value):\n    return value * 2▮",
      ),
    ],
  },
  {
    name: "Lists",
    color: "#ea580c",
    icon: "☰",
    snippets: [
      s("create list", "items = [▮1, 2, 3]"),
      s("append", "items.append(▮4)"),
      s("first item", "first = items[▮0]"),
      s("list length", "count = len(items)▮"),
      s("loop list", "for item in items:\n    display.scroll(item)▮"),
    ],
  },
];

export function createSnippetPanel(
  parent: HTMLElement,
  onInsert: (code: string, inline: boolean) => void,
): void {
  let openCategory = "Basic";
  let query = "";

  const searchWrap = document.createElement("div");
  searchWrap.className = "snippet-search-wrap";
  const search = document.createElement("input");
  search.className = "snippet-search";
  search.type = "search";
  search.placeholder = "Search Python snippets";
  search.setAttribute("aria-label", "Search Python snippets");
  searchWrap.append(search);

  const list = document.createElement("div");
  list.className = "snippet-list";
  parent.append(searchWrap, list);

  const appendSnippet = (
    container: HTMLElement,
    category: SnippetCategory,
    snippet: Snippet,
    showCategory: boolean,
  ) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "snippet-button";
    button.style.setProperty("--cat", category.color);
    const label = document.createElement("span");
    label.className = "snippet-label";
    label.textContent = showCategory
      ? category.name + " · " + snippet.label
      : snippet.label;
    const code = document.createElement("code");
    code.textContent = snippet.code.replace("▮", "");
    button.append(label, code);
    button.addEventListener("click", () => {
      onInsert(snippet.code, Boolean(snippet.inline));
    });
    container.append(button);
  };

  const render = () => {
    list.innerHTML = "";
    const needle = query.trim().toLowerCase();
    if (needle) {
      let matches = 0;
      for (const category of snippetCategories) {
        for (const snippet of category.snippets) {
          const haystack = (
            category.name +
            " " +
            snippet.label +
            " " +
            snippet.code
          ).toLowerCase();
          if (haystack.includes(needle)) {
            appendSnippet(list, category, snippet, true);
            matches += 1;
          }
        }
      }
      if (matches === 0) {
        const empty = document.createElement("p");
        empty.className = "snippet-empty";
        empty.textContent = "No Python snippets match that search.";
        list.append(empty);
      }
      return;
    }

    for (const category of snippetCategories) {
      const section = document.createElement("section");
      section.className = "snippet-category";
      const header = document.createElement("button");
      header.type = "button";
      header.className = "category-button";
      header.style.setProperty("--cat", category.color);
      header.setAttribute(
        "aria-expanded",
        String(openCategory === category.name),
      );
      const icon = document.createElement("span");
      icon.className = "category-icon";
      icon.textContent = category.icon;
      const name = document.createElement("span");
      name.className = "category-name";
      name.textContent = category.name;
      const chevron = document.createElement("span");
      chevron.className = "category-chevron";
      chevron.textContent = openCategory === category.name ? "▾" : "▸";
      header.append(icon, name, chevron);
      header.addEventListener("click", () => {
        openCategory = openCategory === category.name ? "" : category.name;
        render();
      });
      section.append(header);
      if (openCategory === category.name) {
        const snippets = document.createElement("div");
        snippets.className = "category-snippets";
        for (const snippet of category.snippets) {
          appendSnippet(snippets, category, snippet, false);
        }
        section.append(snippets);
      }
      list.append(section);
    }
  };

  search.addEventListener("input", () => {
    query = search.value;
    render();
  });
  render();
}
