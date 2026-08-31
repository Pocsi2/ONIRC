import { expect, it } from "vitest";
import { toArchiveErrorMessage } from "@/lib/public-archive";

it("normaliza un fallo de publicación sin filtrar detalles privados", () => {
  expect(toArchiveErrorMessage(new Error("internal uid users/123")))
    .toBe("No se pudo publicar el sueño. Sigue siendo privado.");
});
