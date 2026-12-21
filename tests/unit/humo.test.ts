import { describe, expect, it } from "vitest";
import { MAX_MENSAJES } from "@/lib/config";

describe("configuración base", () => {
  it("define el máximo de mensajes por intento", () => {
    expect(MAX_MENSAJES).toBe(15);
  });
});
