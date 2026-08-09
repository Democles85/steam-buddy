import { expect, test } from "@playwright/test";

test("landing page explains the product and offers Steam sign-in", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Don't know what to play?",
  );
  await expect(page.getByRole("link", { name: /Sign in with Steam/i }).first()).toBeVisible();
  await expect(page.getByText("How it works").first()).toBeVisible();
});

test("protected routes redirect unauthenticated users", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/authRequired=1/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("recommend route is auth-gated", async ({ page }) => {
  await page.goto("/recommend");
  await expect(page).toHaveURL(/authRequired=1/);
});

test("library route is auth-gated", async ({ page }) => {
  await page.goto("/library");
  await expect(page).toHaveURL(/authRequired=1/);
});
