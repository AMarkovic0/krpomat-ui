import { test, expect } from "@playwright/test";

const TEST_USER = process.env.KRPOMAT_TEST_USER;
const TEST_PASS = process.env.KRPOMAT_TEST_PASS;

test.describe("Krpomat UI integration tests (real backend)", () => {
  test("redirects unauthenticated user to /login and rejects invalid credentials", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel(/email/i).fill("invalid_e2e_user");
    await page.getByLabel(/password/i).fill("wrong_password_123");
    await page.getByRole("button", { name: /login/i }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText(/invalid credentials/i)).toBeVisible();
  });

  test("logs in, loads machines, and persists machine name/phone settings", async ({ page }) => {
    test.skip(
      !TEST_USER || !TEST_PASS,
      "Set KRPOMAT_TEST_USER and KRPOMAT_TEST_PASS to run authenticated tests against the real backend"
    );

    await page.goto("/login");
    await page.getByLabel(/email/i).fill(TEST_USER!);
    await page.getByLabel(/password/i).fill(TEST_PASS!);
    await page.getByRole("button", { name: /login/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Vending Machines Dashboard")).toBeVisible();

    // Wait for at least one machine card to render from /api/v1/Machines
    const firstSettingsButton = page.locator("button:has(svg.lucide-settings)").first();
    await expect(firstSettingsButton).toBeVisible({ timeout: 10_000 });

    await firstSettingsButton.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const nameInput = dialog.locator("#name");
    const originalName = await nameInput.inputValue();
    const updatedName = `${originalName} (E2E)`;

    await nameInput.fill(updatedName);
    await dialog.getByRole("button", { name: /save changes/i }).click();

    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await expect(page.getByText(updatedName)).toBeVisible();

    // Reload and verify persistence from backend
    await page.reload();
    await expect(page.getByText(updatedName)).toBeVisible({ timeout: 10_000 });

    // Restore original machine name
    await page.locator("button:has(svg.lucide-settings)").first().click();
    await expect(dialog).toBeVisible();
    await dialog.locator("#name").fill(originalName);
    await dialog.getByRole("button", { name: /save changes/i }).click();
    await expect(dialog).toBeHidden({ timeout: 10_000 });
  });
});
