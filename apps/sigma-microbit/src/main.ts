import "@xterm/xterm/css/xterm.css";
import "./style.css";
import { createCodeEditor } from "./editor";
import { createEmulator, type SimulatorState } from "./emulator";
import {
  MicrobitDevice,
  type BoardVersion,
  type TransportKind,
} from "./microbit";
import {
  createProject,
  loadProjectStore,
  persistProjectStore,
  projectDownloadName,
} from "./projects";
import { createSnippetPanel } from "./snippets";
import { createSerialTerminal } from "./terminal";

const starterCode = `from microbit import *

display.scroll("Sigma")

while True:
    if button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    sleep(50)
`;

const blankCode = `from microbit import *

while True:
    sleep(50)
`;

const lt = String.fromCharCode(60);
const expandIcon =
  lt +
  'svg viewBox="0 0 24 24" aria-hidden="true">' +
  lt +
  'path d="M4 9V4h5M20 9V4h-5' +
  ' M4 15v5h5M20 15v5h-5" fill="none"' +
  ' stroke="currentColor" stroke-width="2"' +
  ' stroke-linecap="round"' +
  ' stroke-linejoin="round"/>' +
  lt +
  "/svg>";
const compressIcon =
  lt +
  'svg viewBox="0 0 24 24" aria-hidden="true">' +
  lt +
  'path d="M9 4v5H4M15 4v5h5' +
  ' M9 20v-5H4M15 20v-5h5" fill="none"' +
  ' stroke="currentColor" stroke-width="2"' +
  ' stroke-linecap="round"' +
  ' stroke-linejoin="round"/>' +
  lt +
  "/svg>";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app mount point");
}

app.innerHTML = `
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-mark" aria-hidden="true">σ</div>
      <div>
        <h1>σ micro:bit</h1>
        <p>MicroPython studio</p>
      </div>
    </div>
    <p class="lede">
      Write Python, test it in the emulator, then run it on a real
      micro:bit over USB or Bluetooth.
    </p>
    <section class="connection-card" aria-label="Connection">
      <div class="segmented transport-segmented" role="group" aria-label="Connection type">
        <button id="transportUsbBtn" type="button" aria-pressed="true">USB</button>
        <button id="transportBluetoothBtn" type="button" aria-pressed="false">Bluetooth</button>
      </div>
      <div class="status-row">
        <span id="statusDot" class="status-dot" data-state="off"></span>
        <span id="statusText">Not connected</span>
      </div>
      <button id="connectBtn" class="button button-primary button-wide" type="button">
        Connect via USB
      </button>
      <p id="transportNote" class="note"></p>
      <p id="availabilityNote" class="note" hidden></p>
      <p id="message" class="message" aria-live="polite">Ready.</p>
    </section>
    <section class="projects-card" aria-label="Projects">
      <h2>Projects</h2>
      <label class="field-label" for="projectSelect">Saved in this browser</label>
      <select id="projectSelect" class="project-select"></select>
      <label class="field-label" for="projectName">Project name</label>
      <input id="projectName" class="project-name" maxlength="80" />
      <div class="project-actions">
        <button id="newProjectBtn" class="button button-small" type="button">New</button>
        <button id="duplicateProjectBtn" class="button button-small" type="button">Duplicate</button>
        <button id="deleteProjectBtn" class="button button-small" type="button">Delete</button>
      </div>
      <p class="note">Projects autosave to local storage on this device.</p>
    </section>
    <section class="sidebar-section shortcuts">
      <h2>Shortcuts</h2>
      <p><kbd>Ctrl</kbd> + <kbd>Enter</kbd> run emulator</p>
      <p><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd> run in REPL</p>
      <p><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> send to micro:bit</p>
      <p><kbd>Ctrl</kbd> + <kbd>S</kbd> download project</p>
      <p><kbd>Ctrl</kbd> + <kbd>C</kbd> in terminal interrupts</p>
    </section>
  </aside>
  <main class="workspace">
    <div class="studio-top">
      <section id="emulatorPanel" class="panel emulator-panel" aria-label="Emulator">
        <header class="panel-header">
          <div class="panel-title">Emulator</div>
          <span id="emulatorStatus" class="panel-meta">Loading...</span>
          <div class="spacer"></div>
          <button id="runEmulatorBtn" class="button button-small button-primary" type="button">Run</button>
          <button id="stopEmulatorBtn" class="button button-small" type="button">Stop</button>
          <button id="resetEmulatorBtn" class="button button-small" type="button">Reset</button>
          <button id="muteEmulatorBtn" class="button button-small" type="button">Mute</button>
          <button class="icon-button" type="button" data-fullscreen-target="emulatorPanel" aria-label="Fullscreen emulator" title="Fullscreen emulator">${expandIcon}</button>
        </header>
        <div id="emulatorHost" class="emulator-host"></div>
        <details class="sensors">
          <summary>Sensors</summary>
          <div id="sensorList" class="sensor-list">Waiting for emulator...</div>
        </details>
      </section>
      <section class="panel snippets-panel" aria-label="Python snippets">
        <header class="panel-header">
          <div class="panel-title">Snippets</div>
          <span class="panel-meta">Python</span>
        </header>
        <div id="snippetHost" class="snippet-host"></div>
      </section>
      <section id="editorPanel" class="panel editor-panel" aria-label="Code editor">
        <header class="panel-header">
          <div class="file-tab">main.py</div>
          <span id="projectMeta" class="panel-meta"></span>
          <span id="savedState" class="panel-meta">Saved locally</span>
          <div class="spacer"></div>
          <button id="downloadBtn" class="button button-small" type="button">Download</button>
          <button id="stopBtn" class="button button-small" type="button">Stop</button>
          <button id="resetBtn" class="button button-small" type="button">Reset</button>
          <button id="sendBtn" class="button button-small button-primary" type="button" title="Flash main.py to the connected micro:bit">Send</button>
          <button id="runBtn" class="button button-small" type="button" title="Run current code in the REPL without flashing">Run device</button>
          <button class="icon-button" type="button" data-fullscreen-target="editorPanel" aria-label="Fullscreen editor" title="Fullscreen editor">${expandIcon}</button>
        </header>
        <div id="editorHost" class="editor-host"></div>
      </section>
    </div>
    <section id="terminalPanel" class="panel terminal-panel" aria-label="Serial terminal">
      <header class="panel-header">
        <div class="panel-title">Terminal</div>
        <div class="segmented" role="group" aria-label="Terminal input target">
          <button id="targetEmulatorBtn" type="button" aria-pressed="true">Emulator</button>
          <button id="targetDeviceBtn" type="button" aria-pressed="false">Device</button>
        </div>
        <span class="panel-meta">Serial · REPL</span>
        <div class="spacer"></div>
        <button id="clearTermBtn" class="button button-small" type="button">Clear</button>
        <button class="icon-button" type="button" data-fullscreen-target="terminalPanel" aria-label="Fullscreen terminal" title="Fullscreen terminal">${expandIcon}</button>
      </header>
      <div id="terminalHost" class="terminal-host"></div>
    </section>
  </main>
`;

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error("Missing element #" + id);
  }
  return element as T;
};

const connectBtn = byId<HTMLButtonElement>("connectBtn");
const transportUsbBtn = byId<HTMLButtonElement>("transportUsbBtn");
const transportBluetoothBtn = byId<HTMLButtonElement>("transportBluetoothBtn");
const runBtn = byId<HTMLButtonElement>("runBtn");
const sendBtn = byId<HTMLButtonElement>("sendBtn");
const stopBtn = byId<HTMLButtonElement>("stopBtn");
const resetBtn = byId<HTMLButtonElement>("resetBtn");
const downloadBtn = byId<HTMLButtonElement>("downloadBtn");
const clearTermBtn = byId<HTMLButtonElement>("clearTermBtn");
const statusDot = byId<HTMLSpanElement>("statusDot");
const statusText = byId<HTMLSpanElement>("statusText");
const message = byId<HTMLParagraphElement>("message");
const availabilityNote = byId<HTMLParagraphElement>("availabilityNote");
const transportNote = byId<HTMLParagraphElement>("transportNote");
const savedState = byId<HTMLSpanElement>("savedState");
const projectMeta = byId<HTMLSpanElement>("projectMeta");
const projectSelect = byId<HTMLSelectElement>("projectSelect");
const projectName = byId<HTMLInputElement>("projectName");
const newProjectBtn = byId<HTMLButtonElement>("newProjectBtn");
const duplicateProjectBtn = byId<HTMLButtonElement>("duplicateProjectBtn");
const deleteProjectBtn = byId<HTMLButtonElement>("deleteProjectBtn");
const emulatorStatus = byId<HTMLSpanElement>("emulatorStatus");
const runEmulatorBtn = byId<HTMLButtonElement>("runEmulatorBtn");
const stopEmulatorBtn = byId<HTMLButtonElement>("stopEmulatorBtn");
const resetEmulatorBtn = byId<HTMLButtonElement>("resetEmulatorBtn");
const muteEmulatorBtn = byId<HTMLButtonElement>("muteEmulatorBtn");
const sensorList = byId<HTMLDivElement>("sensorList");
const targetEmulatorBtn = byId<HTMLButtonElement>("targetEmulatorBtn");
const targetDeviceBtn = byId<HTMLButtonElement>("targetDeviceBtn");

let selectedTransport: TransportKind = "usb";
const availabilityByTransport: Partial<Record<TransportKind, string>> = {};
let availabilityRequest = 0;
let busy = false;
let saveTimer: number | undefined;
let suppressEditorChange = false;
let terminalTarget: "emulator" | "device" = "emulator";
let emulatorMuted = false;

const projectStore = loadProjectStore(starterCode);

function activeProject() {
  const project = projectStore.projects.find(
    (item) => item.id === projectStore.activeId,
  );
  if (!project) {
    throw new Error("Active project missing");
  }
  return project;
}

const showMessage = (text: string) => {
  message.textContent = text;
};

const humanStatus = (status: string) => {
  const spaced = status.replace(/([a-z])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

function persistProjects(): boolean {
  const ok = persistProjectStore(projectStore);
  savedState.textContent = ok
    ? "Saved locally " +
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Local save unavailable";
  return ok;
}

function refreshProjectSelect(): void {
  projectSelect.innerHTML = "";
  for (const project of projectStore.projects) {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent = project.name || "Untitled project";
    projectSelect.append(option);
  }
  projectSelect.value = projectStore.activeId;
  projectName.value = activeProject().name;
  projectMeta.textContent = activeProject().name;
  deleteProjectBtn.disabled = projectStore.projects.length <= 1;
}

const runtime: {
  device?: MicrobitDevice;
  emulator?: ReturnType<typeof createEmulator>;
} = {};

function setTerminalTarget(target: "emulator" | "device"): void {
  terminalTarget = target;
  targetEmulatorBtn.setAttribute("aria-pressed", String(target === "emulator"));
  targetDeviceBtn.setAttribute("aria-pressed", String(target === "device"));
}

const transportLabel = (transport: TransportKind): string =>
  transport === "usb" ? "USB" : "Bluetooth";

const boardLabel = (boardVersion: BoardVersion | undefined): string =>
  boardVersion ? "micro:bit " + boardVersion : "micro:bit";

function transportGuidance(
  connected: boolean,
  boardVersion: BoardVersion | undefined,
): string {
  if (selectedTransport === "usb") {
    return connected
      ? "Connected over USB to " +
          boardLabel(boardVersion) +
          ". Send flashes main.py, then the terminal stays ready."
      : "USB can Send to V1 and V2 and is the recovery path if " +
          "Bluetooth pairing fails.";
  }
  if (!connected) {
    return (
      "Bluetooth Send needs a V2 in pairing mode: hold A + B, tap " +
      "reset, and release when the pattern appears. It updates " +
      "main.py only when the running MicroPython matches this studio."
    );
  }
  if (boardVersion === "V2") {
    return (
      "Connected over Bluetooth to micro:bit V2. Send updates " +
      "main.py, then reconnect after the micro:bit restarts."
    );
  }
  if (boardVersion === "V1") {
    return (
      "Connected over Bluetooth to micro:bit V1. Terminal and REPL " +
      "work here, but Send needs USB."
    );
  }
  return (
    "Connected over Bluetooth. Send unlocks when the board " + "reports V2."
  );
}

function renderAvailability(): void {
  const availability = availabilityByTransport[selectedTransport];
  if (!availability || availability === "available") {
    availabilityNote.hidden = true;
    availabilityNote.textContent = "";
    return;
  }
  availabilityNote.hidden = false;
  availabilityNote.textContent =
    selectedTransport === "usb"
      ? "WebUSB is " +
        availability +
        " in this browser. Use Chrome or Edge on desktop over HTTPS."
      : "Web Bluetooth is " +
        availability +
        " in this browser. Use Chrome or Edge on desktop over " +
        "HTTPS, with Bluetooth turned on.";
}

function renderConnection(): void {
  const snapshot = runtime.device?.snapshot;
  if (snapshot) {
    selectedTransport = snapshot.transport;
  }
  const connected = Boolean(snapshot?.connected);
  transportUsbBtn.setAttribute(
    "aria-pressed",
    String(selectedTransport === "usb"),
  );
  transportBluetoothBtn.setAttribute(
    "aria-pressed",
    String(selectedTransport === "bluetooth"),
  );
  transportUsbBtn.disabled = busy || connected;
  transportBluetoothBtn.disabled = busy || connected;
  statusDot.dataset.state = connected ? "on" : "off";
  statusText.textContent = connected
    ? "Connected · " +
      transportLabel(selectedTransport) +
      (snapshot?.boardVersion ? " · " + snapshot.boardVersion : "")
    : humanStatus(snapshot?.status ?? "NoAuthorizedDevice") +
      " · " +
      transportLabel(selectedTransport);
  const availability = availabilityByTransport[selectedTransport];
  connectBtn.disabled =
    busy || (availability !== undefined && availability !== "available");
  connectBtn.textContent = connected
    ? "Disconnect"
    : "Connect via " + transportLabel(selectedTransport);
  sendBtn.disabled = busy || !connected || !snapshot?.canSend;
  sendBtn.title = !connected
    ? "Connect a micro:bit before sending main.py"
    : selectedTransport === "bluetooth"
      ? snapshot?.canSend
        ? "Send main.py over Bluetooth, then reconnect after restart"
        : "Bluetooth Send needs a micro:bit V2 in pairing mode"
      : "Flash main.py to the connected micro:bit over USB";
  transportNote.textContent = transportGuidance(
    connected,
    snapshot?.boardVersion,
  );
  renderAvailability();
}

function updateButtons(): void {
  renderConnection();
  const connected = Boolean(runtime.device?.connected);
  runBtn.disabled = busy || !connected;
  stopBtn.disabled = busy || !connected;
  resetBtn.disabled = busy || !connected;
}

async function refreshAvailability(transport: TransportKind): Promise<void> {
  const request = ++availabilityRequest;
  try {
    const availability = await runtime.device?.availability(transport);
    if (availability) {
      availabilityByTransport[transport] = availability;
    }
  } catch (error) {
    availabilityByTransport[transport] = "unsupported";
    if (selectedTransport === transport) {
      showMessage(error instanceof Error ? error.message : String(error));
    }
  } finally {
    if (request === availabilityRequest) {
      updateButtons();
    }
  }
}

const terminal = createSerialTerminal(
  byId<HTMLDivElement>("terminalHost"),
  (data) => {
    if (terminalTarget === "device") {
      if (!runtime.device?.connected) {
        if (data === "\r") {
          showMessage("Connect a micro:bit first, then type in the terminal.");
        }
        return;
      }
      void runtime.device.write(data).catch((error: unknown) => {
        showMessage(error instanceof Error ? error.message : String(error));
      });
      return;
    }
    if (!runtime.emulator?.ready) {
      if (data === "\r") {
        showMessage("Emulator is still loading.");
      }
      return;
    }
    runtime.emulator.sendSerial(data);
  },
);

runtime.device = new MicrobitDevice({
  onStatus: () => {
    updateButtons();
  },
  onSerial: (data) => terminal.write(data),
  onSerialReset: () => terminal.write("\r\n[serial reset]\r\n"),
  onError: (text) => showMessage(text),
});
terminal.write(
  "σ micro:bit terminal\r\n" +
    "Emulator and device share this terminal. " +
    "Use the target toggle to choose where typing goes.\r\n\r\n",
);

const editor = createCodeEditor(
  byId<HTMLDivElement>("editorHost"),
  activeProject().code,
  (code) => {
    if (suppressEditorChange) {
      return;
    }
    const project = activeProject();
    project.code = code;
    project.updatedAt = Date.now();
    savedState.textContent = "Saving...";
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      persistProjects();
    }, 300);
  },
);

createSnippetPanel(byId<HTMLDivElement>("snippetHost"), (code, inline) => {
  editor.insertSnippet(code, inline);
  showMessage("Snippet inserted.");
});

function renderSensors(state: SimulatorState): void {
  sensorList.innerHTML = "";
  let count = 0;
  for (const [key, sensor] of Object.entries(state)) {
    if (
      sensor.type !== "range" ||
      typeof sensor.min !== "number" ||
      typeof sensor.max !== "number"
    ) {
      continue;
    }
    const id = sensor.id ?? key;
    const row = document.createElement("label");
    row.className = "sensor-row";
    const name = document.createElement("span");
    name.textContent = humanStatus(id);
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(sensor.min);
    input.max = String(sensor.max);
    input.step = "1";
    input.value = String(sensor.value ?? sensor.min);
    const value = document.createElement("output");
    value.textContent = input.value;
    input.addEventListener("input", () => {
      value.textContent = input.value;
      runtime.emulator?.setSensor(id, Number(input.value));
    });
    row.append(name, input, value);
    sensorList.append(row);
    count += 1;
  }
  if (count === 0) {
    sensorList.textContent =
      "No adjustable range sensors reported by the emulator.";
  }
}

runtime.emulator = createEmulator(byId<HTMLDivElement>("emulatorHost"), {
  onSerial: (data) => terminal.write(data),
  onStatus: (text) => {
    emulatorStatus.textContent = text;
  },
  onError: (text) => showMessage(text),
  onReady: (state) => renderSensors(state),
  onRunRequest: () => {
    setTerminalTarget("emulator");
    terminal.write("\r\n[emulator run]\r\n");
  },
  getCode: () => editor.getCode(),
});

function switchProject(id: string): void {
  if (id === projectStore.activeId) {
    refreshProjectSelect();
    return;
  }
  activeProject().code = editor.getCode();
  projectStore.activeId = id;
  suppressEditorChange = true;
  editor.setCode(activeProject().code);
  suppressEditorChange = false;
  persistProjects();
  refreshProjectSelect();
  showMessage("Loaded " + activeProject().name + ".");
  editor.focus();
}

function uniqueProjectName(base: string): string {
  let name = base;
  let suffix = 2;
  while (projectStore.projects.some((project) => project.name === name)) {
    name = base + " " + suffix;
    suffix += 1;
  }
  return name;
}

projectSelect.addEventListener("change", () => {
  switchProject(projectSelect.value);
});

projectName.addEventListener("input", () => {
  const project = activeProject();
  project.name = projectName.value;
  project.updatedAt = Date.now();
  const option = projectSelect.selectedOptions[0];
  if (option) {
    option.textContent = project.name || "Untitled project";
  }
  projectMeta.textContent = project.name;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    persistProjects();
  }, 300);
});

projectName.addEventListener("change", () => {
  if (!projectName.value.trim()) {
    activeProject().name = uniqueProjectName("Untitled project");
    persistProjects();
    refreshProjectSelect();
  }
});

newProjectBtn.addEventListener("click", () => {
  const project = createProject(
    uniqueProjectName("Untitled project"),
    blankCode,
  );
  projectStore.projects.push(project);
  switchProject(project.id);
  projectName.focus();
  projectName.select();
});

duplicateProjectBtn.addEventListener("click", () => {
  const current = activeProject();
  const project = createProject(
    uniqueProjectName(current.name + " copy"),
    editor.getCode(),
  );
  projectStore.projects.push(project);
  switchProject(project.id);
});

deleteProjectBtn.addEventListener("click", () => {
  if (projectStore.projects.length <= 1) {
    return;
  }
  const deleted = activeProject();
  if (!window.confirm('Delete project "' + deleted.name + '"?')) {
    return;
  }
  projectStore.projects = projectStore.projects.filter(
    (project) => project.id !== deleted.id,
  );
  projectStore.activeId = projectStore.projects[0].id;
  suppressEditorChange = true;
  editor.setCode(activeProject().code);
  suppressEditorChange = false;
  persistProjects();
  refreshProjectSelect();
  showMessage("Deleted " + deleted.name + ".");
});

const runAction = async (action: () => Promise<void>) => {
  busy = true;
  updateButtons();
  try {
    await action();
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    showMessage(/cancel/i.test(text) ? "Connection cancelled." : text);
  } finally {
    busy = false;
    updateButtons();
  }
};

function chooseTransport(transport: TransportKind): void {
  if (!runtime.device || busy || runtime.device.transport === transport) {
    return;
  }
  try {
    runtime.device.setTransport(transport);
    selectedTransport = runtime.device.transport;
    showMessage(
      transport === "usb"
        ? "USB selected."
        : "Bluetooth selected. Put the V2 in pairing mode, then connect.",
    );
    void refreshAvailability(transport);
  } catch (error) {
    selectedTransport = runtime.device.transport;
    showMessage(error instanceof Error ? error.message : String(error));
  }
  updateButtons();
}

transportUsbBtn.addEventListener("click", () => chooseTransport("usb"));
transportBluetoothBtn.addEventListener("click", () =>
  chooseTransport("bluetooth"),
);

connectBtn.addEventListener("click", () => {
  void runAction(async () => {
    const target = runtime.device;
    if (!target) {
      return;
    }
    if (target.connected) {
      const label = transportLabel(target.transport);
      await target.disconnect();
      showMessage("Disconnected from " + label + ".");
    } else {
      await target.connect();
      setTerminalTarget("device");
      showMessage(
        "Connected over " +
          transportLabel(target.transport) +
          (target.boardVersion ? " to micro:bit " + target.boardVersion : "") +
          ". Send main.py, run in the REPL, or type in the terminal.",
      );
      terminal.focus();
    }
  });
});

function runEmulator(): void {
  setTerminalTarget("emulator");
  terminal.write("\r\n[emulator run]\r\n");
  runtime.emulator?.flash(editor.getCode());
  showMessage("Running in the emulator.");
}

function runDevice(): void {
  if (!runtime.device?.connected) {
    showMessage("Connect a micro:bit first, then run on device.");
    return;
  }
  setTerminalTarget("device");
  void runAction(async () => {
    terminal.write("\r\n[run main.py in device REPL]\r\n");
    await runtime.device?.run(editor.getCode());
    showMessage("Running current code in the micro:bit REPL.");
    terminal.focus();
  });
}

function sendDevice(): void {
  const target = runtime.device;
  if (!target?.connected) {
    showMessage("Connect a micro:bit first, then send main.py.");
    return;
  }
  if (!target.canSend) {
    showMessage(
      "Bluetooth Send needs a micro:bit V2 in pairing mode. " +
        "Send over USB for V1.",
    );
    return;
  }
  const transport = target.transport;
  setTerminalTarget("device");
  void runAction(async () => {
    terminal.write("\r\n[send main.py to device]\r\n");
    showMessage("Preparing to send main.py…");
    await target.flash(editor.getCode(), (stage, value) => {
      let label = "Sending main.py…";
      switch (stage) {
        case "Initializing":
          label = "Preparing to send main.py…";
          break;
        case "FindingDevice":
          label = "Finding micro:bit…";
          break;
        case "CheckingBond":
          label = "Checking micro:bit connection…";
          break;
        case "ResettingDevice":
          label = "Resetting micro:bit…";
          break;
        case "Connecting":
          label = "Connecting to micro:bit…";
          break;
        case "PartialFlashing":
          label = "Sending main.py…";
          break;
        case "FullFlashing":
          label = "Sending MicroPython and main.py…";
          break;
      }
      const percent =
        value === undefined ? "" : " " + Math.round(value * 100) + "%";
      showMessage(label + percent);
    });
    terminal.write("\r\n[send complete]\r\n");
    showMessage(
      transport === "bluetooth"
        ? "Sent main.py over Bluetooth. Reconnect after the " +
            "micro:bit restarts to use the terminal."
        : "Sent main.py. It runs after reset and on power-up.",
    );
    terminal.focus();
  });
}

runEmulatorBtn.addEventListener("click", runEmulator);
stopEmulatorBtn.addEventListener("click", () => runtime.emulator?.stop());
resetEmulatorBtn.addEventListener("click", () => runtime.emulator?.reset());
muteEmulatorBtn.addEventListener("click", () => {
  emulatorMuted = !emulatorMuted;
  runtime.emulator?.setMuted(emulatorMuted);
  muteEmulatorBtn.textContent = emulatorMuted ? "Unmute" : "Mute";
});

runBtn.addEventListener("click", runDevice);
sendBtn.addEventListener("click", sendDevice);
stopBtn.addEventListener("click", () => {
  void runAction(async () => {
    await runtime.device?.stop();
    showMessage("Interrupt sent.");
    terminal.focus();
  });
});
resetBtn.addEventListener("click", () => {
  void runAction(async () => {
    terminal.write("\r\n[device reset]\r\n");
    await runtime.device?.reset();
    showMessage("Reset sent.");
    terminal.focus();
  });
});

downloadBtn.addEventListener("click", () => {
  const blob = new Blob([editor.getCode()], { type: "text/x-python" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = projectDownloadName(activeProject().name);
  link.click();
  URL.revokeObjectURL(url);
  showMessage("Downloaded " + link.download + ".");
});

targetEmulatorBtn.addEventListener("click", () => {
  setTerminalTarget("emulator");
  terminal.focus();
});
targetDeviceBtn.addEventListener("click", () => {
  setTerminalTarget("device");
  terminal.focus();
});

clearTermBtn.addEventListener("click", () => {
  terminal.clear();
  terminal.focus();
});

document
  .querySelectorAll<HTMLButtonElement>("[data-fullscreen-target]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.fullscreenTarget;
      if (!targetId) {
        return;
      }
      const panel = byId<HTMLElement>(targetId);
      void (async () => {
        try {
          if (document.fullscreenElement === panel) {
            await document.exitFullscreen();
          } else {
            await panel.requestFullscreen();
          }
        } catch (error) {
          showMessage(error instanceof Error ? error.message : String(error));
        }
      })();
    });
  });

document.addEventListener("fullscreenchange", () => {
  const activePanel = document.fullscreenElement;
  document
    .querySelectorAll<HTMLButtonElement>("[data-fullscreen-target]")
    .forEach((button) => {
      const targetId = button.dataset.fullscreenTarget;
      const active = Boolean(targetId && activePanel?.id === targetId);
      button.innerHTML = active ? compressIcon : expandIcon;
      button.setAttribute(
        "aria-label",
        active ? "Exit fullscreen" : "Enter fullscreen",
      );
    });
  window.setTimeout(() => {
    terminal.fit();
    if (activePanel?.id === "editorPanel") {
      editor.focus();
    }
    if (activePanel?.id === "terminalPanel") {
      terminal.focus();
    }
  }, 60);
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    if (event.shiftKey) {
      runDevice();
    } else {
      runEmulator();
    }
  }
  if (
    (event.ctrlKey || event.metaKey) &&
    event.shiftKey &&
    event.key.toLowerCase() === "s"
  ) {
    event.preventDefault();
    sendDevice();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    downloadBtn.click();
  }
});

refreshProjectSelect();
setTerminalTarget("emulator");
updateButtons();

void (async () => {
  await refreshAvailability(selectedTransport);
  updateButtons();
  editor.focus();
})();
