import { expect, test } from "@playwright/test";

test("las rutas estáticas principales existen en el release", async ({ page }) => {
  for (const path of ["/", "/calendar/", "/explorar/"]) {
    const response = await page.goto(path);

    expect(response?.ok(), path).toBe(true);
    await expect(page.locator("body")).not.toContainText("Application error");
  }
});

test("mantiene el archivo público congelado con un retorno seguro", async ({ page }) => {
  await page.goto("/explorar/");

  await expect(page.getByText("Publicación desactivada.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Volver a mi calendario privado" })).toHaveAttribute("href", "/calendar");
});
