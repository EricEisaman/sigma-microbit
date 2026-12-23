import { MicropythonFsHex } from "@microbit/microbit-fs";
import { createBluetoothConnection } from "@microbit/microbit-connection/bluetooth";
import {
  createUSBConnection,
  DeviceSelectionMode,
} from "@microbit/microbit-connection/usb";
import {
  MicrobitDeviceCore,
  type BoardVersion,
  type DeviceEvents,
} from "./device-core";

export type {
  BoardVersion,
  DeviceEvents,
  DeviceSnapshot,
  TransportKind,
} from "./device-core";

const loadRuntimeHex = async (boardVersion: BoardVersion): Promise<string> => {
  const path =
    "hex-files/microbit-micropython-" + boardVersion.toLowerCase() + ".hex";
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) {
    throw new Error(
      "Could not load the MicroPython runtime for " +
        boardVersion +
        " (" +
        response.status +
        ").",
    );
  }
  return response.text();
};

export class MicrobitDevice extends MicrobitDeviceCore {
  constructor(events: DeviceEvents) {
    super({
      usb: createUSBConnection({
        deviceSelectionMode: DeviceSelectionMode.UseAnyAllowed,
        pauseOnHidden: false,
      }),
      createBluetoothConnection: () => createBluetoothConnection(),
      events,
      loadRuntimeHex,
      buildHex: (runtimeHex, mainPy) => {
        const filesystem = new MicropythonFsHex(runtimeHex);
        filesystem.write("main.py", mainPy);
        return filesystem.getIntelHex();
      },
    });
  }
}
