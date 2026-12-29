import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { SimpleEventEmitter } from "./simple-event-emitter";

describe("once listeners during reentrant emission", () => {
  for (const Emitter of [SimpleEventEmitter, EventEmitter]) {
    it(`${Emitter.name} calls a once listener only in the nested emission`, () => {
      const emitter = new Emitter();
      const observed: string[] = [];
      emitter.on("event", (value: string) => {
        if (value === "outer") emitter.emit("event", "inner");
      });
      emitter.once("event", (value: string) => observed.push(value));

      emitter.emit("event", "outer");
      emitter.emit("event", "later");

      expect(observed).toEqual(["inner"]);
      expect(emitter.listenerCount("event")).toBe(1);
    });
  }

  it("does not invoke a throwing once listener again from the outer snapshot", () => {
    const emitter = new SimpleEventEmitter();
    let calls = 0;
    emitter.on("event", (nested: boolean) => {
      if (!nested) emitter.emit("event", true);
    });
    emitter.once("event", () => {
      calls++;
      throw new Error("listener failed");
    });

    emitter.emit("event", false);

    expect(calls).toBe(1);
  });

  it("allows a once listener to emit the same event itself", () => {
    const emitter = new SimpleEventEmitter();
    let calls = 0;
    emitter.once("event", () => {
      calls++;
      emitter.emit("event");
    });
    emitter.emit("event");
    expect(calls).toBe(1);
    expect(emitter.listenerCount("event")).toBe(0);
  });
});
