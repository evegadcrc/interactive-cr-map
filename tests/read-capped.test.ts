import { expect, it } from "vitest";
import { readCapped } from "../src/lib/read-capped";

const post = (body: BodyInit) => new Request("http://x", { method: "POST", body, duplex: "half" } as RequestInit);

it("returns a small body", async () => {
  expect(await readCapped(post("hola, Sámara"), 300)).toBe("hola, Sámara");
});
it("stops reading an endless body that declares no length", async () => {
  let sent = 0;
  const endless = new ReadableStream<Uint8Array>({ pull(c) { sent++; c.enqueue(new Uint8Array(100)); } });
  expect(await readCapped(post(endless), 300)).toBeNull();
  expect(sent).toBeLessThan(10);
});
