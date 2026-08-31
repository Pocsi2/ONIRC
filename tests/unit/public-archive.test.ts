import { describe, expect, it } from "vitest";
import { isPublicArchiveAvailable, publicArchiveState, resolvePublicArchiveConfiguration } from "@/lib/archive-state";
import { isPublicDream } from "@/lib/public-archive";

describe("public archive release gate", () => {
  it("stays frozen unless a release build explicitly enables it", () => {
    expect(publicArchiveState).toBe("frozen");
    expect(isPublicArchiveAvailable).toBe(false);
  });

  it("requires an explicit trusted Worker URL as well as the release flag", () => {
    expect(resolvePublicArchiveConfiguration("available", undefined)).toEqual({ state: "frozen", apiUrl: null });
    expect(resolvePublicArchiveConfiguration("available", "http://unsafe.example")).toEqual({ state: "frozen", apiUrl: null });
    expect(resolvePublicArchiveConfiguration("available", "https://archive.example/")).toEqual({
      state: "available",
      apiUrl: "https://archive.example",
    });
  });

  it("rechaza una proyección que intenta devolver identificadores internos", () => {
    const safeDream = {
      id: "p_opaque123",
      visibility: "visible" as const,
      schemaVersion: 2 as const,
      date: "2026-08-14",
      title: "Una memoria",
      body: "Una memoria pública sin referencias privadas.",
      hue: "lavender" as const,
      authorName: "Marea quieta",
      publishedAt: "2026-08-14T12:00:00.000Z",
    };

    expect(isPublicDream(safeDream)).toBe(true);
    expect(isPublicDream({ ...safeDream, ownerId: "private-user" })).toBe(false);
    expect(isPublicDream({ ...safeDream, neuroFileUrl: "https://private.test/eeg" })).toBe(false);
  });
});
