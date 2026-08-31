import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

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

test("conserva foco, accesibilidad y ancho en la matriz responsive", async ({ page }) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1366, height: 768 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/calendar/");

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${viewport.width}px`).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test("conserva la jerarquía de la portada con reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Tus sueños para siempre." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar a mi calendario privado" })).toBeVisible();
  await expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
