/**
 * (c) 2021, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: 【entity-MIT¦canonical_name=MIT】
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BleClient } from "@capacitor-community/bluetooth-le";
import { UARTService } from "./uart-service.js";

vi.mock("@capacitor-community/bluetooth-le", () => ({
  BleClient: {
    startNotifications: vi.fn(),
    stopNotifications: vi.fn(),
    writeWithoutResponse: vi.fn(),
  },
}));

type MockFn = ReturnType<typeof vi.fn>;
const bleClient = BleClient as unknown as {
  startNotifications: MockFn;
  stopNotifications: MockFn;
  writeWithoutResponse: MockFn;
};

describe("UARTService byte handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    bleClient.startNotifications.mockResolvedValue(undefined);
    bleClient.stopNotifications.mockResolvedValue(undefined);
    bleClient.writeWithoutResponse.mockResolvedValue(undefined);
  });

  it("dispatches only the notification DataView byte range as a copy", async () => {
    const dispatch = vi.fn();
    const service = new UARTService("device-1", dispatch);
    await service.startNotifications("uartdata");

    const callback = bleClient.startNotifications.mock.calls[0][3] as (
      value: DataView,
    ) => void;
    const backing = new Uint8Array([9, 2, 3, 4, 9]);
    callback(new DataView(backing.buffer, 1, 3));
    backing[1] = 99;

    expect(dispatch).toHaveBeenCalledWith("uartdata", {
      value: new Uint8Array([2, 3, 4]),
    });
  });

  it("writes only the intended subarray bytes as an exact copy", async () => {
    const service = new UARTService("device-1", vi.fn());
    const backing = new Uint8Array([9, 1, 2, 3, 9]);

    const write = service.writeData(backing.subarray(1, 4));
    backing[1] = 99;
    await write;

    expect(bleClient.writeWithoutResponse).toHaveBeenCalledTimes(1);
    const dataView = bleClient.writeWithoutResponse.mock
      .calls[0][3] as DataView;
    expect(dataView.byteOffset).toBe(0);
    expect(dataView.byteLength).toBe(3);
    expect(
      new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength),
    ).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("reports notification startup failures as background errors", async () => {
    bleClient.startNotifications.mockRejectedValue(new Error("no UART"));
    const dispatch = vi.fn();
    const service = new UARTService("device-1", dispatch);

    await service.startNotifications("uartdata");

    expect(dispatch).toHaveBeenCalledWith(
      "backgrounderror",
      expect.objectContaining({ event: "uartdata" }),
    );
  });

  it("reports notification shutdown failures as background errors", async () => {
    bleClient.stopNotifications.mockRejectedValue(new Error("gone"));
    const dispatch = vi.fn();
    const service = new UARTService("device-1", dispatch);

    await service.stopNotifications("uartdata");

    expect(dispatch).toHaveBeenCalledWith(
      "backgrounderror",
      expect.objectContaining({ event: "uartdata" }),
    );
  });

  it("ignores unrelated notification types", async () => {
    const service = new UARTService("device-1", vi.fn());
    await service.startNotifications("buttonachanged");
    await service.stopNotifications("buttonachanged");
    expect(bleClient.startNotifications).not.toHaveBeenCalled();
    expect(bleClient.stopNotifications).not.toHaveBeenCalled();
  });
});
