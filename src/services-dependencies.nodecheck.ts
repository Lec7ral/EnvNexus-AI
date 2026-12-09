import test from "node:test";
import assert from "node:assert/strict";
import {
  batchUpdateButtonLabel,
  filterDependencies,
  formatProbeLatency,
  isElevationRequiredError,
  projectInstallButtonLabel,
  serviceActionAvailability,
  serviceStatusSummary,
  summarizeDependencies,
  supportsProjectPackageInstall,
  validateDependencyPackageInput,
  validateServiceConfigInput,
} from "./services-deps-rules";
import type { LanguageDependencyItem, LocalServiceInfo } from "./types";

const sampleServices: LocalServiceInfo[] = [
  {
    id: "memurai",
    displayName: "Memurai (Redis)",
    engineLabel: "Redis",
    status: "stopped",
    controlMode: "windowsService",
    port: 6379,
    host: "127.0.0.1",
    connectionUri: "redis://127.0.0.1:6379",
    cliCommand: "memurai-cli -h 127.0.0.1 -p 6379 ping",
    statusDetail: "Detenido",
    lastCheckedAt: "2026-12-09T00:00:00.000Z",
  },
  {
    id: "postgresql",
    displayName: "PostgreSQL",
    engineLabel: "PostgreSQL",
    status: "running",
    controlMode: "windowsService",
    port: 5432,
    host: "127.0.0.1",
    connectionUri: "postgresql://postgres@127.0.0.1:5432/postgres",
    cliCommand: "psql -h 127.0.0.1 -p 5432 -U postgres",
    statusDetail: "Activo",
    lastCheckedAt: "2026-12-09T00:00:00.000Z",
  },
];

test("serviceStatusSummary counts running, stopped, and notInstalled services", () => {
  const summary = serviceStatusSummary(sampleServices);
  assert.equal(summary.total, 2);
  assert.equal(summary.running, 1);
  assert.equal(summary.stopped, 1);
  assert.equal(summary.notInstalled, 0);
});

test("serviceActionAvailability toggles start/stop/restart based on service status", () => {
  assert.deepEqual(serviceActionAvailability("running"), {
    canStart: false,
    canStop: true,
    canRestart: true,
  });
  assert.deepEqual(serviceActionAvailability("stopped"), {
    canStart: true,
    canStop: false,
    canRestart: false,
  });
  assert.deepEqual(serviceActionAvailability("notInstalled"), {
    canStart: false,
    canStop: false,
    canRestart: false,
  });
});

test("validateServiceConfigInput accepts valid ports and rejects invalid ports or unsafe names", () => {
  const ok = validateServiceConfigInput({
    serviceId: "postgresql",
    portRaw: "5433",
    serviceName: "postgresql-x64-17",
    executablePath: " C:\\Program Files\\PostgreSQL\\17\\bin\\pg_ctl.exe ",
    dataDir: " D:\\pgdata ",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.config.port, 5433);
    assert.equal(ok.config.serviceName, "postgresql-x64-17");
    assert.equal(
      ok.config.executablePath,
      "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_ctl.exe",
    );
    assert.equal(ok.config.dataDir, "D:\\pgdata");
  }

  const badPort = validateServiceConfigInput({
    serviceId: "memurai",
    portRaw: "70000",
  });
  assert.equal(badPort.ok, false);

  const badName = validateServiceConfigInput({
    serviceId: "memurai",
    portRaw: "6379",
    serviceName: "Memurai && calc",
  });
  assert.equal(badName.ok, false);
});

const sampleDeps: LanguageDependencyItem[] = [
  {
    name: "golang.org/x/tools/gopls",
    version: "v0.18.1",
    latestVersion: "v0.19.0",
    kind: "globalBinary",
    indirect: false,
    outdated: true,
    scope: "GOBIN",
  },
  {
    name: "github.com/gin-gonic/gin",
    version: "v1.10.0",
    kind: "module",
    indirect: false,
    outdated: false,
    scope: "go.mod",
  },
  {
    name: "golang.org/x/crypto",
    version: "v0.31.0",
    latestVersion: "v0.32.0",
    kind: "module",
    indirect: true,
    outdated: true,
    scope: "go.mod",
  },
];

test("summarizeDependencies and filterDependencies filter direct, indirect, outdated, and queries", () => {
  assert.deepEqual(summarizeDependencies(sampleDeps), {
    total: 3,
    direct: 2,
    indirect: 1,
    globalBinaries: 1,
    outdated: 2,
  });
  assert.equal(filterDependencies(sampleDeps, "", "direct").length, 2);
  assert.equal(filterDependencies(sampleDeps, "", "indirect").length, 1);
  assert.equal(filterDependencies(sampleDeps, "", "outdated").length, 2);
  assert.equal(filterDependencies(sampleDeps, "gin", "all").length, 1);
  assert.equal(filterDependencies(sampleDeps, "gopls", "indirect").length, 0);
});

test("validateDependencyPackageInput parses package@version and rejects unsafe input", () => {
  assert.deepEqual(validateDependencyPackageInput("golang.org/x/tools/gopls@latest"), {
    ok: true,
    packageName: "golang.org/x/tools/gopls",
    version: "latest",
  });
  assert.deepEqual(validateDependencyPackageInput("github.com/gin-gonic/gin"), {
    ok: true,
    packageName: "github.com/gin-gonic/gin",
  });
  assert.equal(validateDependencyPackageInput("").ok, false);
  assert.equal(validateDependencyPackageInput("--help").ok, false);
  assert.equal(validateDependencyPackageInput("pkg && whoami").ok, false);
});

test("service probe latency, UAC detection, project install labels, and batch update labels", () => {
  assert.equal(isElevationRequiredError("[ELEVATION_REQUIRED] Access is denied."), true);
  assert.equal(isElevationRequiredError("Acceso denegado en sc start"), true);
  assert.equal(isElevationRequiredError("Servicio iniciado correctamente"), false);

  assert.equal(formatProbeLatency(12.4), "12 ms");
  assert.equal(formatProbeLatency(1500), "1.50 s");
  assert.equal(formatProbeLatency(-1), "—");

  assert.equal(supportsProjectPackageInstall("go"), true);
  assert.equal(supportsProjectPackageInstall("node"), true);
  assert.equal(supportsProjectPackageInstall("python"), true);
  assert.equal(supportsProjectPackageInstall("rust"), false);

  assert.equal(projectInstallButtonLabel("go"), "go get (Proyecto)");
  assert.equal(projectInstallButtonLabel("node", "pnpm"), "pnpm add (Proyecto)");
  assert.equal(projectInstallButtonLabel("node", "npm"), "npm install (Proyecto)");
  assert.equal(projectInstallButtonLabel("python", "npm", true), "pip install (.venv)");
  assert.equal(projectInstallButtonLabel("python", "npm", false), "pip install (Proyecto)");

  assert.equal(batchUpdateButtonLabel(3), "Actualizar todas (3)");
  assert.equal(batchUpdateButtonLabel(0), "Actualizar todas");
});
