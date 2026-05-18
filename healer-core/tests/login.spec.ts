import { test, expect } from "@playwright/test";
import { SelfHealingLocator } from "../src/healer";
import { HealingReporter } from "../src/reporter";

const BASE_URL = process.env.TARGET_URL || "http://localhost:3000";

test.describe("Login Flow — Self-Healing Suite", () => {
  let reporter: HealingReporter;

  test.beforeAll(() => {
    reporter = new HealingReporter(BASE_URL);
  });

  test.afterAll(async () => {
    const reportPath = await reporter.save();
    console.log(`[report] Healing report saved to: ${reportPath}`);
  });

  test("should complete login with self-healing selectors", async ({ page }) => {
    const healer = new SelfHealingLocator(page, reporter);

    await page.goto(BASE_URL);
    await page.waitForLoadState("domcontentloaded");

    const emailInput = await healer.locate(
      "#email-input",
      "login-email-input",
      { containerSelector: "[data-testid='login-form']" }
    );
    await emailInput.fill("admin@acme.com");

    const passwordInput = await healer.locate(
      "#password-input",
      "login-password-input",
      { containerSelector: "[data-testid='login-form']" }
    );
    await passwordInput.fill("admin123");

    const submitBtn = await healer.locate(
      "#login-submit-btn",
      "login-submit-button",
      { containerSelector: "[data-testid='login-form']" }
    );
    await submitBtn.click({ force: true });

    const welcomeHeading = page.locator("[data-testid='welcome-heading']");
    await expect(welcomeHeading).toBeVisible({ timeout: 5000 });
    await expect(welcomeHeading).toContainText("Welcome, Admin");

    const logoutBtn = page.locator("[data-testid='logout-button']");
    await expect(logoutBtn).toBeVisible();
  });

  test("should validate email field presence", async ({ page }) => {
    const healer = new SelfHealingLocator(page, reporter);

    await page.goto(BASE_URL);
    await page.waitForLoadState("domcontentloaded");

    const emailInput = await healer.locate(
      "#email-input",
      "validate-email-field",
      { containerSelector: "[data-testid='login-form']" }
    );

    await expect(emailInput).toBeVisible();
    await expect(emailInput).toHaveAttribute("type", "email");
  });

  test("should validate password field presence", async ({ page }) => {
    const healer = new SelfHealingLocator(page, reporter);

    await page.goto(BASE_URL);
    await page.waitForLoadState("domcontentloaded");

    const passwordInput = await healer.locate(
      "#password-input",
      "validate-password-field",
      { containerSelector: "[data-testid='login-form']" }
    );

    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("should reject invalid credentials", async ({ page }) => {
    const healer = new SelfHealingLocator(page, reporter);

    await page.goto(BASE_URL);
    await page.waitForLoadState("domcontentloaded");

    const emailInput = await healer.locate(
      "#email-input",
      "reject-email-input",
      { containerSelector: "[data-testid='login-form']" }
    );
    await emailInput.fill("hacker@evil.com");

    const passwordInput = await healer.locate(
      "#password-input",
      "reject-password-input",
      { containerSelector: "[data-testid='login-form']" }
    );
    await passwordInput.fill("wrongpassword");

    const submitBtn = await healer.locate(
      "#login-submit-btn",
      "reject-submit-button",
      { containerSelector: "[data-testid='login-form']" }
    );
    await submitBtn.click({ force: true });

    const loginForm = page.locator("[data-testid='login-form']");
    await expect(loginForm).toBeVisible({ timeout: 5000 });

    const welcomeHeading = page.locator("[data-testid='welcome-heading']");
    await expect(welcomeHeading).not.toBeVisible();
  });

  test("should validate submit button is interactive", async ({ page }) => {
    const healer = new SelfHealingLocator(page, reporter);

    await page.goto(BASE_URL);
    await page.waitForLoadState("domcontentloaded");

    const submitBtn = await healer.locate(
      "#login-submit-btn",
      "interactive-submit-button",
      { containerSelector: "[data-testid='login-form']" }
    );

    await expect(submitBtn).toBeEnabled();
    await expect(submitBtn).toContainText("Sign In");
  });
});
