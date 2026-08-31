import { describe, expect, it } from "vitest";
import { createDreamOperationCoordinator, createDreamOperationQueue } from "@/lib/dream-operation-queue";

describe("dream operation queue", () => {
  it("serializa operaciones para el mismo sueño", async () => {
    const queue = createDreamOperationQueue();
    const events: string[] = [];

    const first = queue.run("dream-a", async () => {
      events.push("delete:start");
      await Promise.resolve();
      events.push("delete:end");
    });
    const second = queue.run("dream-a", async () => events.push("undo"));

    await Promise.all([first, second]);
    expect(events).toEqual(["delete:start", "delete:end", "undo"]);
  });

  it("no bloquea un sueño distinto", async () => {
    const queue = createDreamOperationQueue();

    await expect(Promise.all([
      queue.run("dream-a", async () => "a"),
      queue.run("dream-b", async () => "b"),
    ])).resolves.toEqual(["a", "b"]);
  });

  it("retira una publicación confirmada antes del borrado encolado", async () => {
    const coordinator = createDreamOperationCoordinator();
    const events: string[] = [];

    const publishing = coordinator.run("dream-a", async () => {
      coordinator.rememberVisibility("dream-a", "public");
      events.push("publish");
    });
    const deleting = coordinator.run("dream-a", async () => {
      if (coordinator.isPublic("dream-a")) events.push("unpublish");
      events.push("delete");
    });

    await Promise.all([publishing, deleting]);
    expect(events).toEqual(["publish", "unpublish", "delete"]);
  });

  it("no retira una publicación que falló antes del borrado encolado", async () => {
    const coordinator = createDreamOperationCoordinator();
    const events: string[] = [];

    const publishing = coordinator.run("dream-a", async () => {
      events.push("publish:failed");
      throw new Error("publish failed");
    });
    const deleting = coordinator.run("dream-a", async () => {
      if (coordinator.isPublic("dream-a")) events.push("unpublish");
      events.push("delete");
    });

    await expect(publishing).rejects.toThrow("publish failed");
    await deleting;
    expect(events).toEqual(["publish:failed", "delete"]);
  });
});
