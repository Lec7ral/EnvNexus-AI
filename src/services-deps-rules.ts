import type {
  LanguageDependencyItem,
  LanguageEcosystemId,
  LocalServiceConfig,
  LocalServiceId,
  LocalServiceInfo,
  LocalServiceStatusKind,
} from "./types";

export interface ServicesSummary {
  total: number;
  running: number;
  stopped: number;
  notInstalled: number;
}

export function serviceStatusSummary(services: LocalServiceInfo[]): ServicesSummary {
  return {
    total: services.length,
    running: services.filter((service) => service.status === "running").length,
    stopped: services.filter((service) => service.status === "stopped").length,
    notInstalled: services.filter((service) => service.status === "notInstalled").length,
  };
}

export function validateServiceConfigInput(input: {
  serviceId: LocalServiceId;
  portRaw: string;
  serviceName?: string;
  executablePath?: string;
  dataDir?: string;
}): { ok: true; config: LocalServiceConfig } | { ok: false; error: string } {
  const port = Number.parseInt(input.portRaw.trim(), 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return {
      ok: false,
      error: "El puerto debe ser un número entero entre 1 y 65535.",
    };
  }
  const serviceName = input.serviceName?.trim() || undefined;
  if (serviceName && !/^[A-Za-z0-9_.\-$]+$/.test(serviceName)) {
    return {
      ok: false,
      error:
        "El nombre del servicio Windows solo admite letras, números, guiones y puntos.",
    };
  }
  return {
    ok: true,
    config: {
      serviceId: input.serviceId,
      port,
      serviceName,
      executablePath: input.executablePath?.trim() || undefined,
      dataDir: input.dataDir?.trim() || undefined,
    },
  };
}

export function serviceActionAvailability(status: LocalServiceStatusKind): {
  canStart: boolean;
  canStop: boolean;
  canRestart: boolean;
} {
  if (status === "running") {
    return { canStart: false, canStop: true, canRestart: true };
  }
  if (status === "stopped" || status === "error") {
    return { canStart: true, canStop: false, canRestart: false };
  }
  return { canStart: false, canStop: false, canRestart: false };
}

export type DependencyFilterKind = "all" | "direct" | "indirect" | "outdated";

export interface DependenciesSummary {
  total: number;
  direct: number;
  indirect: number;
  globalBinaries: number;
  outdated: number;
}

export interface EcosystemMeta {
  id: LanguageEcosystemId;
  label: string;
  installLabel: string;
  placeholder: string;
}

const DEFAULT_ECOSYSTEM: EcosystemMeta = {
  id: "go",
  label: "Go",
  installLabel: "Instalar binario / módulo Go",
  placeholder: "Ej.: golang.org/x/tools/gopls@latest o github.com/gin-gonic/gin",
};

export const SUPPORTED_ECOSYSTEMS: EcosystemMeta[] = [
  DEFAULT_ECOSYSTEM,
  {
    id: "node",
    label: "Node.js (npm)",
    installLabel: "Instalar paquete global",
    placeholder: "Ej.: pnpm o typescript@latest",
  },
  {
    id: "python",
    label: "Python (pip)",
    installLabel: "Instalar paquete pip",
    placeholder: "Ej.: fastapi o ruff",
  },
  {
    id: "rust",
    label: "Rust (cargo)",
    installLabel: "Instalar crate global",
    placeholder: "Ej.: sqlx-cli o cargo-watch",
  },
];

export function findEcosystemMeta(languageId: LanguageEcosystemId): EcosystemMeta {
  return (
    SUPPORTED_ECOSYSTEMS.find((item) => item.id === languageId) ?? DEFAULT_ECOSYSTEM
  );
}

export function summarizeDependencies(
  dependencies: LanguageDependencyItem[],
): DependenciesSummary {
  return {
    total: dependencies.length,
    direct: dependencies.filter((item) => !item.indirect).length,
    indirect: dependencies.filter((item) => item.indirect).length,
    globalBinaries: dependencies.filter((item) => item.kind === "globalBinary").length,
    outdated: dependencies.filter((item) => item.outdated).length,
  };
}

export function filterDependencies(
  dependencies: LanguageDependencyItem[],
  query: string,
  filter: DependencyFilterKind,
): LanguageDependencyItem[] {
  const needle = query.trim().toLowerCase();
  return dependencies.filter((item) => {
    if (filter === "direct" && item.indirect) return false;
    if (filter === "indirect" && !item.indirect) return false;
    if (filter === "outdated" && !item.outdated) return false;
    if (!needle) return true;
    const target = `${item.name} ${item.version} ${item.scope} ${item.licenseOrSource ?? ""}`.toLowerCase();
    return target.includes(needle);
  });
}

export function validateDependencyPackageInput(
  rawSpec: string,
): { ok: true; packageName: string; version?: string } | { ok: false; error: string } {
  const trimmed = rawSpec.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Ingresa el nombre o ruta del paquete a instalar.",
    };
  }
  if (
    trimmed.startsWith("-") ||
    /\s/.test(trimmed) ||
    /[&|;$`><()"'\\]/.test(trimmed)
  ) {
    return {
      ok: false,
      error: "El nombre del paquete contiene espacios o caracteres no permitidos.",
    };
  }
  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex > 0) {
    const pkg = trimmed.slice(0, atIndex);
    const version = trimmed.slice(atIndex + 1);
    if (!pkg) {
      return { ok: false, error: "Nombre de paquete inválido." };
    }
    return { ok: true, packageName: pkg, version: version || undefined };
  }
  return { ok: true, packageName: trimmed };
}

export function isElevationRequiredError(errorText: string): boolean {
  const lower = errorText.toLowerCase();
  return (
    lower.includes("[elevation_required]") ||
    lower.includes("access is denied") ||
    lower.includes("acceso denegado") ||
    lower.includes("permisos de administrador") ||
    lower.includes("拒绝访问")
  );
}

export function formatProbeLatency(latencyMs: number): string {
  if (!Number.isFinite(latencyMs) || latencyMs < 0) return "—";
  if (latencyMs >= 1000) return `${(latencyMs / 1000).toFixed(2)} s`;
  return `${Math.round(latencyMs)} ms`;
}

export function supportsProjectPackageInstall(languageId: LanguageEcosystemId): boolean {
  return languageId === "go" || languageId === "node" || languageId === "python";
}

export function projectInstallButtonLabel(
  languageId: LanguageEcosystemId,
  detectedNodeManager = "npm",
  hasPythonVenv = false,
): string {
  if (languageId === "go") return "go get (Proyecto)";
  if (languageId === "node") {
    return detectedNodeManager === "npm"
      ? "npm install (Proyecto)"
      : `${detectedNodeManager} add (Proyecto)`;
  }
  if (languageId === "python") {
    return hasPythonVenv ? "pip install (.venv)" : "pip install (Proyecto)";
  }
  return "Instalar en proyecto";
}

export function batchUpdateButtonLabel(outdatedCount: number): string {
  return outdatedCount > 0
    ? `Actualizar todas (${outdatedCount})`
    : "Actualizar todas";
}
