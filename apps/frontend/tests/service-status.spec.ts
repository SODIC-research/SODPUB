import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("sodpub-language", "de"));
});

test("dashboard works without selecting a job and distinguishes unconfigured services", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Service-Status", exact: true }).click();
  const dashboard = page.getByRole("region", { name: "Service-Status", exact: true });
  await expect(dashboard.getByTestId("service-state-api")).toHaveText("Erreichbar");
  await expect(dashboard.getByTestId("service-state-postgres")).toHaveText("Nicht eingerichtet");
  await expect(dashboard.getByTestId("service-state-worker")).toHaveText("Unbekannt");
  await dashboard.getByLabel("Meldungen filtern").selectOption("warning");
  await expect(dashboard.getByRole("list").locator("li").first()).toContainText("Warnungen");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Service status", exact: true })).toBeVisible();
  await expect(page.getByTestId("service-state-worker")).toHaveText("Unknown");
});

test("API loss marks all old observations stale; automatic polling recovers and close stops it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Service-Status", exact: true }).click();
  await expect(page.getByTestId("service-state-api")).toHaveText("Erreichbar");
  await page.route("**/api/ops/services", (route) => route.abort("connectionrefused"));
  await page.getByRole("button", { name: "Jetzt prüfen", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Status-API ist nicht erreichbar" })).toBeVisible();
  await expect(page.getByTestId("service-state-api")).toHaveText("Veraltet");
  await expect(page.getByTestId("service-state-data")).toHaveText("Veraltet");
  await page.unroute("**/api/ops/services");
  await expect(page.getByTestId("service-state-api")).toHaveText("Erreichbar", { timeout: 25000 });
  await page.getByRole("region", { name: "Service-Status", exact: true }).getByRole("button", { name: "Schließen", exact: true }).click();
  let calls = 0;
  await page.route("**/api/ops/services", (route) => { calls++; return route.continue(); });
  await page.clock.install();
  await page.clock.fastForward(31000);
  expect(calls).toBe(0);
});

test("paused checks expire, access denial is clear, and the dashboard fits mobile screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Assistent schließen", exact: true }).click();
  await page.getByRole("button", { name: "Service-Status", exact: true }).click();
  await expect(page.getByTestId("service-state-api")).toHaveText("Erreichbar");
  await page.getByLabel("Automatisch alle 15 Sekunden aktualisieren").uncheck();
  await expect(page.getByRole("button", { name: "Jetzt prüfen", exact: true })).toBeEnabled();
  await page.clock.install();
  await page.clock.fastForward(31000);
  await expect(page.getByTestId("service-state-api")).toHaveText("Veraltet");
  const dashboard = page.locator("#service-status");
  expect(await dashboard.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.route("**/api/ops/services", (route) => route.fulfill({ status: 403, json: { error: "denied" } }));
  await page.getByRole("button", { name: "Jetzt prüfen", exact: true }).click();
  await expect(dashboard.getByRole("alert")).toContainText("Kein Zugriff");
});

test("confirmed incidents and history write errors are visible and recovery clears the incident", async ({ page }) => {
  let recovered = false;
  await page.route("**/api/ops/services", async (route) => {
    const response = await route.fetch();
    const snapshot = await response.json();
    snapshot.monitoring = { backgroundEnabled: true, intervalMs: 15000, persistence: { status: recovered ? "ok" : "error", recovered: false } };
    snapshot.activeAlerts = recovered ? [] : [{ id: "incident-fixture", serviceId: "postgres", status: "down", message: "connection_failed", openedAt: snapshot.checkedAt, lastSeenAt: snapshot.checkedAt }];
    snapshot.services = snapshot.services.map((service: { id: string }) => service.id === "postgres" ? { ...service, status: recovered ? "up" : "down", message: recovered ? "sql_responded" : "connection_failed" } : service);
    await route.fulfill({ response, json: snapshot });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Service-Status", exact: true }).click();
  await expect(page.getByTestId("service-alert-postgres")).toContainText("Besteht seit");
  await expect(page.getByTestId("monitoring-mode")).toContainText("auch bei geschlossenem Dashboard");
  await expect(page.getByRole("alert")).toContainText("nicht zuverlässig gelesen oder gespeichert");
  recovered = true;
  await page.getByRole("button", { name: "Jetzt prüfen", exact: true }).click();
  await expect(page.getByTestId("service-alert-postgres")).toHaveCount(0);
  await expect(page.getByTestId("service-state-postgres")).toHaveText("Erreichbar");
  await expect(page.getByTestId("monitoring-mode")).toContainText("auf Datenträger gespeichert");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
