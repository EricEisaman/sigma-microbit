import fs from "node:fs";
import path from "node:path";

const failures = [];
const notes = [];
const cache = new Map();

function fail(message) {
  failures.push(message);
}

function read(rel) {
  if (cache.has(rel)) return cache.get(rel);
  let text = "";
  try {
    text = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
  } catch {
    fail("missing file: " + rel);
  }
  cache.set(rel, text);
  return text;
}

function requireText(rel, needle) {
  if (!read(rel).includes(needle)) {
    fail(rel + " missing required text: " + needle);
  }
}

const skillNames = fs
  .readdirSync(".agents/skills", {
    withFileTypes: true,
  })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const name of skillNames) {
  const skillRel = ".agents/skills/" + name + "/SKILL.md";
  const yamlRel = ".agents/skills/" + name + "/agents/openai.yaml";
  const text = read(skillRel);
  const yaml = read(yamlRel);
  const front = text.match(/^---\n([\s\S]*?)\n---/);
  if (!front) {
    fail(skillRel + " missing frontmatter");
    continue;
  }
  const declared = front[1].match(/^name:\s*(.+)$/m);
  if (!declared || declared[1].trim() !== name) {
    fail(skillRel + " name does not match directory");
  }
  if (!/^description:\s*\S/m.test(front[1])) {
    fail(skillRel + " missing description");
  }
  const disabled = /^disable-model-invocation:\s*true$/m.test(front[1]);
  if (!/display_name:/.test(yaml)) {
    fail(yamlRel + " missing display_name");
  }
  if (!/short_description:/.test(yaml)) {
    fail(yamlRel + " missing short_description");
  }
  const implicitOff = yaml.includes("allow_implicit_invocation: false");
  if (disabled && !implicitOff) {
    fail(yamlRel + " must disable implicit invocation");
  }
  if (!disabled && implicitOff) {
    fail(yamlRel + " disables a model-invoked skill");
  }
}

const askMatt = read(".agents/skills/ask-matt/SKILL.md");
const slashRefs = new Set();
for (const match of askMatt.matchAll(/`\/([a-z][a-z0-9-]+)`/g)) {
  slashRefs.add(match[1]);
}
for (const ref of slashRefs) {
  if (ref === "clear" || ref === "compact") continue;
  if (!skillNames.includes(ref)) {
    fail("ask-matt references missing skill: /" + ref);
  }
}

const staleFiles = [
  "AGENTS.md",
  "GLOSSARY.md",
  "docs/agents/domain.md",
  "docs/agents/issue-tracker.md",
  "docs/agents/triage-labels.md",
  "docs/specs/global.md",
  "docs/specs/audio-sound-music-upgrades.md",
  "docs/adr/0001-strict-mvc-event-driven-no-timeouts.md",
  "scripts/README.md",
  ...skillNames.map((name) => ".agents/skills/" + name + "/SKILL.md"),
];
const stalePatterns = [/GeoSigma/, /GEOSIGMA/, /HTML5/, /\bpnpm\b/];
for (const rel of staleFiles) {
  const lines = read(rel).split("\n");
  lines.forEach((line, index) => {
    for (const pattern of stalePatterns) {
      if (pattern.test(line)) {
        fail(rel + ":" + (index + 1) + " stale reference: " + line.trim());
      }
    }
  });
}

const requiredText = [
  ["AGENTS.md", "EricEisaman/sigma-microbit"],
  ["AGENTS.md", "apps/sigma-microbit"],
  ["AGENTS.md", "GLOSSARY.md"],
  ["AGENTS.md", "MakeCode Reference"],
  ["AGENTS.md", "Physical-Device Test"],
  ["AGENTS.md", "scripts/README.md"],
  ["AGENTS.md", "grill-me"],
  ["AGENTS.md", "implement-spec"],
  ["AGENTS.md", "npm run dev:sigma-microbit"],
  ["AGENTS.md", "docs/specs/global.md"],
  ["docs/agents/domain.md", "docs/specs/global.md"],
  ["docs/specs/global.md", "audio-sound-music-upgrades.md"],
  ["docs/specs/audio-sound-music-upgrades.md", "global.md"],
  ["docs/specs/global.md", "0001-strict-mvc-event-driven-no-timeouts.md"],
  [
    "docs/specs/audio-sound-music-upgrades.md",
    "0001-strict-mvc-event-driven-no-timeouts.md",
  ],
  ["AGENTS.md", "docs/adr/"],
  ["docs/agents/domain.md", "docs/adr/"],
  ["package.json", "dev:sigma-microbit"],
  ["GLOSSARY.md", "Dual Emulator"],
  ["GLOSSARY.md", "Same-Code Pair"],
  ["GLOSSARY.md", "Paired Projects"],
  ["GLOSSARY.md", "MakeCode Reference"],
  ["GLOSSARY.md", "Transport"],
  ["GLOSSARY.md", "Device Core"],
  ["docs/agents/domain.md", "MakeCode Reference"],
  ["docs/agents/domain.md", "Physical-Device Test"],
  ["docs/agents/issue-tracker.md", "EricEisaman/sigma-microbit"],
  ["docs/agents/triage-labels.md", "EricEisaman/sigma-microbit"],
  ["docs/agents/triage-labels.md", "ready-for-agent"],
  ["docs/agents/triage-labels.md", "ready-for-human"],
  [".agents/skills/codespaces-safe-command-blocks/SKILL.md", "scripts/"],
  [".agents/skills/codespaces-safe-command-blocks/SKILL.md", "helper"],
  ["AGENTS.md", "Spec compliance pathway"],
  ["AGENTS.md", "strict MVC"],
  ["AGENTS.md", "no timeouts"],
  ["AGENTS.md", "ready-for-agent"],
  ["docs/specs/global.md", "touching ADRs"],
  ["docs/specs/global.md", "strict MVC"],
  ["docs/specs/global.md", "no timeouts"],
  ["docs/specs/audio-sound-music-upgrades.md", "Parity matrix"],
  ["docs/specs/audio-sound-music-upgrades.md", "Glossary resolution"],
  ["docs/agents/domain.md", "touching ADRs"],
  ["docs/agents/domain.md", "Flag spec conflicts"],
  ["README.md", "global spec and feature specs"],
  ["README.md", "architecture decision records"],
  ["GLOSSARY.md", "Sound Effect"],
  ["GLOSSARY.md", "Speaker"],
  ["GLOSSARY.md", "Volume"],
  ["GLOSSARY.md", "Sound Pin"],
  ["GLOSSARY.md", "Loud Event"],
  ["GLOSSARY.md", "Quiet Event"],
  ["GLOSSARY.md", "Loud Threshold"],
  ["GLOSSARY.md", "Quiet Threshold"],
  ["GLOSSARY.md", "Melody Editor"],
  ["GLOSSARY.md", "Sound-Effect Editor"],
  [
    "docs/adr/0001-strict-mvc-event-driven-no-timeouts.md",
    "explicit main loop",
  ],
];
for (const [rel, needle] of requiredText) {
  requireText(rel, needle);
}

let lockedNames = [];
try {
  const lock = JSON.parse(read("skills-lock.json"));
  lockedNames = Object.keys(lock.skills || {}).sort();
} catch {
  fail("skills-lock.json is not valid JSON");
}
for (const name of lockedNames) {
  if (!skillNames.includes(name)) {
    fail("locked skill is not installed: " + name);
  }
}
const localNames = skillNames.filter((name) => !lockedNames.includes(name));
notes.push("locked skills: " + lockedNames.length);
notes.push("local skills: " + localNames.join(", "));

const scriptNames = fs
  .readdirSync("scripts")
  .filter((name) => name.endsWith(".mjs"))
  .filter((name) => name !== "limits.mjs")
  .sort();
const scriptsReadme = read("scripts/README.md");
for (const name of scriptNames) {
  if (!scriptsReadme.includes(name)) {
    fail("scripts/README.md does not index " + name);
  }
}
notes.push("indexed scripts: " + scriptNames.join(", "));

console.log("skills: " + skillNames.length);
for (const note of notes) {
  console.log(note);
}
if (failures.length > 0) {
  console.error("FAIL verify-agents: " + failures.length + " failure(s)");
  for (const failure of failures) {
    console.error("- " + failure);
  }
  process.exitCode = 1;
} else {
  console.log("PASS verify-agents");
}
