export type ThemeId =
  | "modern-tech"
  | "cyberpunk"
  | "japanese-light"
  | "game-hud"
  | "professional-minimal";

export type HealthLevel = "healthy" | "warning" | "error" | "unknown";

export interface InstalledVersion {
  version: string;
  path: string;
  source: string;
  isDefault: boolean;
  managed: boolean;
  health: HealthLevel;
  executable?: string;
}

export interface DiagnosticIssue {
  code: string;
  level: "info" | "warning" | "error";
  title: string;
  detail: string;
  evidence?: string;
  repairable: boolean;
}

export interface DiagnosticCommand {
  label: string;
  shell: string;
  command: string;
  changesEnvironment: boolean;
  requiresElevation: boolean;
}

export interface DiagnosticGuidance {
  issueCode: string;
  analysisSource: string;
  summary: string;
  rootCauses: string[];
  machineFactors: string[];
  recommendations: string[];
  commands: DiagnosticCommand[];
  oneClickAvailable: boolean;
  oneClickLabel?: string;
  requiresElevation: boolean;
}

export interface ToolInventory {
  id: string;
  displayName: string;
  category: string;
  icon: string;
  capabilities: {
    install: boolean;
    switchDefault: boolean;
    repair: boolean;
    uninstall: boolean;
  };
  defaultVersion?: InstalledVersion;
  installedVersions: InstalledVersion[];
  environmentStatus: HealthLevel;
  issues: DiagnosticIssue[];
  scannedAt: string;
}

export interface ToolDefinition {
  id: string;
  displayName: string;
  category: string;
  icon: string;
  capabilities: ToolInventory["capabilities"];
}

export interface EnvironmentScan {
  tools: ToolInventory[];
  issues: DiagnosticIssue[];
  versionManagers: VersionManagerInventory[];
  userPathEntries: number;
  scanStartedAt: string;
  scanFinishedAt: string;
}

export interface VersionManagerInventory {
  id: string;
  displayName: string;
  toolIds: string[];
  executable?: string;
  root?: string;
  currentVersion?: string;
  evidence: string;
}

export interface RemoteVersion {
  version: string;
  channel: string;
  publishedAt?: string;
  architecture: string;
  downloadUrl?: string;
  installUnavailableReason?: string | null;
  checksumAlgorithm?: "sha512" | "sha256" | "sha1";
  checksum?: string;
  notesUrl?: string;
}

export interface VersionCatalog {
  toolId: string;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  cached: boolean;
  versions: RemoteVersion[];
}

export interface BootstrapState {
  appVersion: string;
  dataRoot: string;
  configReady: boolean;
  platform: string;
  installationKind: "installed" | "portable";
}

export type CloseBehavior = "minimizeToTray" | "exit";
export type AppLanguage = "zh-CN" | "zh-TW" | "en-US" | "ja-JP" | "ko-KR" | "es-ES";

export interface AppPreferences {
  schemaVersion: number;
  closeBehavior: CloseBehavior;
  startMinimized: boolean;
  launchAtLogin: boolean;
  language: AppLanguage;
}

export type TrayAction =
  | { kind: "navigate"; view: "dashboard" | "tools" | "services" | "dependencies" | "diagnostics" | "settings" }
  | { kind: "scan" }
  | { kind: "openTool"; toolId: string }
  | { kind: "selectAiProvider"; providerId: string }
  | { kind: "previewSwitch"; toolId: string; installationPath: string }
  | { kind: "openDiagnostic"; issueCode: string }
  | { kind: "previewDiagnosticRepair"; issueCode: string };

export interface TerminalCommandStatus {
  directory: string;
  enabledInUserPath: boolean;
  scriptCount: number;
  expectedScriptCount: number;
}

export interface ToolRootPreferences {
  schemaVersion: number;
  roots: Record<string, string>;
  androidRoot?: string;
}

export type AiProtocol = "openai" | "anthropic" | "gemini";

export interface AiProviderConfig {
  id: string;
  displayName: string;
  protocol: AiProtocol;
  baseUrl: string;
  selectedModel?: string;
  apiKeyConfigured: boolean;
  builtin: boolean;
}

export interface AiSettings {
  schemaVersion: number;
  activeProviderId?: string;
  providers: AiProviderConfig[];
}

export interface AiProviderInput {
  id: string;
  displayName: string;
  protocol: AiProtocol;
  baseUrl: string;
  selectedModel?: string;
  apiKey?: string;
}

export interface AiModelInfo {
  id: string;
  displayName: string;
}

export interface AiDiagnosticAnalysis {
  providerId: string;
  providerName: string;
  model: string;
  issueCode: string;
  generatedAt: string;
  content: string;
}

export interface EnvironmentDiff {
  scope: "user" | "system";
  variable: string;
  before?: string;
  after?: string;
  added: string[];
  removed: string[];
}

export interface EnvironmentBackupSummary {
  id: string;
  createdAt: string;
  operationId: string;
  variableCount: number;
}

export interface OperationLogEntry {
  timestamp: string;
  operationId: string;
  level: string;
  event: string;
  path: string;
}

export interface OperationPlan {
  id: string;
  toolId: string;
  actionKind?:
    | "switch"
    | "install"
    | "repair"
    | "uninstall"
    | "restoreEnvironment"
    | "updateUserEnvironment"
    | "none";
  title: string;
  summary: string;
  createdAt: string;
  expiresAt: string;
  confirmationToken: string;
  requiresElevation: boolean;
  warnings: string[];
  conflicts: DiagnosticIssue[];
  environmentDiffs: EnvironmentDiff[];
  steps: Array<{
    kind: string;
    description: string;
    destructive: boolean;
  }>;
}

export interface OperationProgress {
  operationId: string;
  phase: string;
  message: string;
  receivedBytes: number;
  totalBytes?: number;
  percent?: number;
}

export interface ApplicationUpdateAsset {
  url: string;
  signature: string;
  sha256: string;
}

export interface PrepareApplicationUpdateRequest {
  version: string;
  installer: ApplicationUpdateAsset;
  portable: ApplicationUpdateAsset;
}

export interface PreparedApplicationUpdate {
  operationId: string;
  version: string;
  installKind: "installed" | "portable";
  message: string;
}

export interface ApplicationUpdateProgress {
  operationId: string;
  phase:
    | "preparing"
    | "downloading"
    | "retrying"
    | "verifying"
    | "ready";
  message: string;
  receivedBytes: number;
  totalBytes?: number;
  percent?: number;
  attempt: number;
  maxAttempts: number;
}

export interface OperationResult {
  operationId: string;
  status: string;
  message: string;
  installationPath?: string;
}

export type LocalServiceId = "memurai" | "postgresql";
export type LocalServiceStatusKind = "running" | "stopped" | "notInstalled" | "error";
export type LocalServiceControlMode = "windowsService" | "process";
export type LocalServiceAction = "start" | "stop" | "restart";

export interface LocalServiceConfig {
  serviceId: LocalServiceId;
  serviceName?: string;
  executablePath?: string;
  dataDir?: string;
  port: number;
}

export interface LocalServiceInfo {
  id: LocalServiceId;
  displayName: string;
  engineLabel: string;
  status: LocalServiceStatusKind;
  controlMode: LocalServiceControlMode;
  version?: string;
  port: number;
  host: string;
  serviceName?: string;
  executablePath?: string;
  dataDir?: string;
  pid?: number;
  connectionUri: string;
  cliCommand: string;
  statusDetail: string;
  lastCheckedAt: string;
  lastActionMessage?: string;
}

export interface LocalServiceProbeResult {
  serviceId: LocalServiceId;
  ok: boolean;
  latencyMs: number;
  summary: string;
  rawOutput: string;
  checkedAt: string;
}

export interface LocalServiceLogsResult {
  serviceId: LocalServiceId;
  sourcePath?: string;
  lines: string[];
  checkedAt: string;
}

export type LanguageEcosystemId = "go" | "node" | "python" | "rust";
export type DependencyItemKind = "module" | "globalBinary" | "package" | "crate";
export type DependencyActionKind =
  | "installGlobal"
  | "getPackage"
  | "updatePackage"
  | "updateAll"
  | "removePackage"
  | "tidy"
  | "cleanCache";

export interface LanguageEnvVar {
  name: string;
  value: string;
  description: string;
  exists: boolean;
}

export interface LanguageDependencyItem {
  name: string;
  version: string;
  latestVersion?: string;
  kind: DependencyItemKind;
  indirect: boolean;
  outdated: boolean;
  scope: string;
  binaryPath?: string;
  licenseOrSource?: string;
}

export interface LanguageDependenciesSnapshot {
  languageId: LanguageEcosystemId;
  displayName: string;
  runtimeVersion?: string;
  executablePath?: string;
  projectPath?: string;
  projectManifestFound: boolean;
  envVars: LanguageEnvVar[];
  dependencies: LanguageDependencyItem[];
  cacheSizeLabel?: string;
  inspectedAt: string;
  notes: string[];
}

export interface DependencyActionRequest {
  languageId: LanguageEcosystemId;
  action: DependencyActionKind;
  packageName?: string;
  version?: string;
  projectPath?: string;
}

export interface DependencyActionResult {
  success: boolean;
  command: string;
  output: string;
  snapshot: LanguageDependenciesSnapshot;
}
