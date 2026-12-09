import { beforeEach, describe, expect, it } from "vitest";
import { webBackend } from "./web-backend";
import {
  renderServicesView,
  serviceActionAvailability,
  serviceStatusSummary,
  validateServiceConfigInput,
} from "./services-view";
import {
  filterDependencies,
  renderDependenciesView,
  summarizeDependencies,
  validateDependencyPackageInput,
} from "./dependencies-view";

describe("local services & dependencies", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("summarizes and validates local service configs cleanly", () => {
    const valid = validateServiceConfigInput({
      serviceId: "memurai",
      portRaw: "6380",
      serviceName: "Memurai",
      executablePath: "C:\\Program Files\\Memurai\\memurai.exe",
      dataDir: "C:\\Program Files\\Memurai\\memurai.conf",
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.config.port).toBe(6380);
    }
    expect(
      validateServiceConfigInput({ serviceId: "memurai", portRaw: "0" }).ok,
    ).toBe(false);
    expect(serviceActionAvailability("running")).toEqual({
      canStart: false,
      canStop: true,
      canRestart: true,
    });
  });

  it("starts, restarts, stops, configures, and persists Memurai and PostgreSQL in webBackend", async () => {
    const initial = await webBackend.listLocalServices();
    expect(initial.map((s) => s.id)).toEqual(["memurai", "postgresql"]);
    expect(serviceStatusSummary(initial).stopped).toBe(2);

    const started = await webBackend.controlLocalService("memurai", "start");
    const memurai = started.find((s) => s.id === "memurai")!;
    expect(memurai.status).toBe("running");
    expect(memurai.pid).toBeTypeOf("number");
    expect(memurai.lastActionMessage).toContain("Memurai");

    const updated = await webBackend.saveLocalServiceConfig({
      serviceId: "postgresql",
      port: 5433,
      serviceName: "postgresql-x64-17",
      executablePath: "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_ctl.exe",
      dataDir: "D:\\PGData",
    });
    const pg = updated.find((s) => s.id === "postgresql")!;
    expect(pg.port).toBe(5433);
    expect(pg.connectionUri).toBe("postgresql://postgres@127.0.0.1:5433/postgres");

    const reloaded = await webBackend.listLocalServices();
    expect(reloaded.find((s) => s.id === "memurai")?.status).toBe("running");
    expect(reloaded.find((s) => s.id === "postgresql")?.port).toBe(5433);

    const stopped = await webBackend.controlLocalService("memurai", "stop");
    expect(stopped.find((s) => s.id === "memurai")?.status).toBe("stopped");
  });

  it("inspects Go and other language dependencies and persists install/update/remove/tidy/cleanCache", async () => {
    const goInitial = await webBackend.inspectLanguageDependencies("go");
    expect(goInitial.languageId).toBe("go");
    expect(goInitial.envVars.some((v) => v.name === "GOPATH")).toBe(true);
    expect(goInitial.dependencies.length).toBeGreaterThan(2);

    const goSummary = summarizeDependencies(goInitial.dependencies);
    expect(goSummary.outdated).toBeGreaterThan(0);

    const installed = await webBackend.runDependencyAction({
      languageId: "go",
      action: "installGlobal",
      packageName: "honnef.co/go/tools/cmd/staticcheck",
      version: "latest",
    });
    expect(installed.success).toBe(true);
    expect(
      installed.snapshot.dependencies.some(
        (d) => d.name === "honnef.co/go/tools/cmd/staticcheck",
      ),
    ).toBe(true);

    const updated = await webBackend.runDependencyAction({
      languageId: "go",
      action: "updatePackage",
      packageName: "golang.org/x/tools/gopls",
    });
    const gopls = updated.snapshot.dependencies.find(
      (d) => d.name === "golang.org/x/tools/gopls",
    );
    expect(gopls?.outdated).toBe(false);

    const removed = await webBackend.runDependencyAction({
      languageId: "go",
      action: "removePackage",
      packageName: "honnef.co/go/tools/cmd/staticcheck",
    });
    expect(
      removed.snapshot.dependencies.some(
        (d) => d.name === "honnef.co/go/tools/cmd/staticcheck",
      ),
    ).toBe(false);

    const cacheCleaned = await webBackend.runDependencyAction({
      languageId: "go",
      action: "cleanCache",
    });
    expect(cacheCleaned.command).toBe("go clean -modcache");
    expect(cacheCleaned.snapshot.cacheSizeLabel).toBe("0 MB");

    const py = await webBackend.inspectLanguageDependencies("python");
    expect(py.dependencies.some((d) => d.name === "psycopg")).toBe(true);
  });

  it("renders unique accessible labels and filters dependencies", async () => {
    const services = await webBackend.listLocalServices();
    const servicesHtml = renderServicesView({
      services,
      loading: false,
      expandedConfigIds: new Set(["postgresql"]),
    });
    expect(servicesHtml).toContain('aria-label="Iniciar Memurai (Redis)"');
    expect(servicesHtml).toContain('aria-label="Ocultar ajustes de PostgreSQL"');

    const snapshot = await webBackend.inspectLanguageDependencies("go");
    const filtered = filterDependencies(snapshot.dependencies, "", "outdated");
    expect(filtered.every((item) => item.outdated)).toBe(true);

    const depsHtml = renderDependenciesView({
      languageId: "go",
      snapshot,
      projectPathInput: snapshot.projectPath ?? "",
      searchQuery: "",
      filter: "all",
      loading: false,
      busyAction: false,
    });
    expect(depsHtml).toContain('aria-label="Quitar golang.org/x/tools/gopls"');
    expect(depsHtml).toContain('id="deps-update-all"');
    expect(validateDependencyPackageInput("--bad").ok).toBe(false);
  });

  it("supports service probe, log reading, and optional UAC elevation feedback", async () => {
    const initialProbe = await webBackend.probeLocalService("memurai");
    expect(initialProbe.ok).toBe(false);
    expect(initialProbe.rawOutput).toContain("Could not connect");

    await webBackend.controlLocalService("memurai", "start", true);
    const liveProbe = await webBackend.probeLocalService("memurai");
    expect(liveProbe.ok).toBe(true);
    expect(liveProbe.rawOutput).toBe("PONG");
    expect(liveProbe.latencyMs).toBeGreaterThan(0);

    const logs = await webBackend.readLocalServiceLogs("memurai", 40);
    expect(logs.lines.some((line) => line.includes("RunAs/UAC"))).toBe(true);

    const services = await webBackend.listLocalServices();
    const html = renderServicesView({
      services,
      loading: false,
      expandedConfigIds: new Set(),
      probeResults: new Map([["memurai", liveProbe]]),
      expandedLogIds: new Set(["memurai"]),
      serviceLogs: new Map([["memurai", logs]]),
      elevationPrompt: {
        serviceId: "postgresql",
        action: "start",
        message: "[ELEVATION_REQUIRED] Access denied",
      },
    });
    expect(html).toContain("data-service-probe-result=\"memurai\"");
    expect(html).toContain("data-service-logs-drawer=\"memurai\"");
    expect(html).toContain("Ejecutar como administrador (UAC)");
  });

  it("detects and safely repairs missing GOBIN and global npm PATH directories", async () => {
    const scan = await webBackend.scanEnvironment();
    const codes = scan.issues.map((issue) => issue.code);
    expect(codes).toContain("PATH_TOOL_BIN_MISSING_用户_GOBIN");
    expect(codes).toContain("PATH_TOOL_BIN_MISSING_用户_NPM");

    const gobinPlan = await webBackend.previewDiagnosticRepair(
      "PATH_TOOL_BIN_MISSING_用户_GOBIN",
    );
    expect(gobinPlan.environmentDiffs[0]?.added).toContain("E:\\Development\\GoWorkspace\\bin");
    await webBackend.applyPlan(gobinPlan.id, gobinPlan.confirmationToken);

    const npmPlan = await webBackend.previewDiagnosticRepair(
      "PATH_TOOL_BIN_MISSING_用户_NPM",
    );
    expect(npmPlan.environmentDiffs[0]?.added).toContain(
      "C:\\Users\\Developer\\AppData\\Roaming\\npm",
    );
    await webBackend.applyPlan(npmPlan.id, npmPlan.confirmationToken);

    const after = await webBackend.refreshEnvironmentScan();
    const remaining = after.issues.map((issue) => issue.code);
    expect(remaining).not.toContain("PATH_TOOL_BIN_MISSING_用户_GOBIN");
    expect(remaining).not.toContain("PATH_TOOL_BIN_MISSING_用户_NPM");
  });

  it("supports batch updateAll and Node pnpm + Python .venv project dependency workflows", async () => {
    const batchGo = await webBackend.runDependencyAction({
      languageId: "go",
      action: "updateAll",
    });
    expect(batchGo.success).toBe(true);
    expect(batchGo.snapshot.dependencies.every((d) => !d.outdated)).toBe(true);

    const nodeSnap = await webBackend.inspectLanguageDependencies("node");
    expect(
      nodeSnap.envVars.find((v) => v.name === "NODE_PACKAGE_MANAGER")?.value,
    ).toBe("pnpm");
    const nodeAdded = await webBackend.runDependencyAction({
      languageId: "node",
      action: "getPackage",
      packageName: "zod@3.24.1",
    });
    expect(nodeAdded.command).toContain("pnpm add zod@3.24.1");
    expect(
      nodeAdded.snapshot.dependencies.some(
        (d) => d.name === "zod" && d.scope === "package.json",
      ),
    ).toBe(true);

    const pySnap = await webBackend.inspectLanguageDependencies(
      "python",
      "E:\\Workspace\\py-api",
    );
    const venvVar = pySnap.envVars.find((v) => v.name === "PROJECT_VENV");
    expect(venvVar?.exists).toBe(true);
    expect(venvVar?.value).toBe("E:\\Workspace\\py-api\\.venv");

    const pyBatch = await webBackend.runDependencyAction({
      languageId: "python",
      action: "updateAll",
    });
    expect(pyBatch.command).toContain(".venv/python -m pip install --upgrade");
    expect(pyBatch.snapshot.dependencies.every((d) => !d.outdated)).toBe(true);
  });
});
