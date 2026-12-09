import { invoke } from "@tauri-apps/api/core";
import { isTauriRuntime, webBackend } from "./web-backend";
import type {
  AiDiagnosticAnalysis,
  AiModelInfo,
  AiProviderInput,
  AiSettings,
  AppPreferences,
  BootstrapState,
  DependencyActionRequest,
  DependencyActionResult,
  DiagnosticGuidance,
  EnvironmentBackupSummary,
  EnvironmentScan,
  LanguageDependenciesSnapshot,
  LanguageEcosystemId,
  LocalServiceAction,
  LocalServiceConfig,
  LocalServiceId,
  LocalServiceInfo,
  LocalServiceLogsResult,
  LocalServiceProbeResult,
  OperationPlan,
  OperationLogEntry,
  OperationResult,
  PrepareApplicationUpdateRequest,
  PreparedApplicationUpdate,
  ToolRootPreferences,
  ToolDefinition,
  TerminalCommandStatus,
  VersionCatalog,
} from "./types";

export const backend = {
  bootstrap(): Promise<BootstrapState> {
    return isTauriRuntime() ? invoke("bootstrap") : webBackend.bootstrap();
  },

  appPreferences(): Promise<AppPreferences> {
    return isTauriRuntime() ? invoke("app_preferences") : webBackend.appPreferences();
  },

  saveAppPreferences(preferences: AppPreferences): Promise<AppPreferences> {
    return isTauriRuntime()
      ? invoke("save_app_preferences", { preferences })
      : webBackend.saveAppPreferences(preferences);
  },

  hideToTray(): Promise<void> {
    return isTauriRuntime() ? invoke("hide_to_tray") : webBackend.hideToTray();
  },

  trayReady(): Promise<boolean> {
    return isTauriRuntime() ? invoke("tray_ready") : webBackend.trayReady();
  },

  toolDefinitions(): Promise<ToolDefinition[]> {
    return isTauriRuntime() ? invoke("tool_definitions") : webBackend.toolDefinitions();
  },

  configureDataRoot(path: string): Promise<string> {
    return isTauriRuntime()
      ? invoke("configure_data_root", { path })
      : webBackend.configureDataRoot(path);
  },

  toolRootPreferences(): Promise<ToolRootPreferences> {
    return isTauriRuntime()
      ? invoke("tool_root_preferences")
      : webBackend.toolRootPreferences();
  },

  setToolRoot(toolId: string, path: string): Promise<ToolRootPreferences> {
    return isTauriRuntime()
      ? invoke("set_tool_root", { toolId, path })
      : webBackend.setToolRoot(toolId, path);
  },

  setAndroidRoot(path: string): Promise<ToolRootPreferences> {
    return isTauriRuntime()
      ? invoke("set_android_root", { path })
      : webBackend.setAndroidRoot(path);
  },

  terminalCommandsStatus(): Promise<TerminalCommandStatus> {
    return isTauriRuntime()
      ? invoke("terminal_commands_status")
      : webBackend.terminalCommandsStatus();
  },

  prepareTerminalCommands(): Promise<TerminalCommandStatus> {
    return isTauriRuntime()
      ? invoke("prepare_terminal_commands")
      : webBackend.prepareTerminalCommands();
  },

  saveTerminalCommandDirectory(directory: string): Promise<TerminalCommandStatus> {
    return isTauriRuntime()
      ? invoke("save_terminal_command_directory", { directory })
      : webBackend.saveTerminalCommandDirectory(directory);
  },

  previewEnableTerminalCommands(): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_enable_terminal_commands")
      : webBackend.previewEnableTerminalCommands();
  },

  previewDisableTerminalCommands(): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_disable_terminal_commands")
      : webBackend.previewDisableTerminalCommands();
  },

  scanEnvironment(): Promise<EnvironmentScan> {
    return isTauriRuntime() ? invoke("scan_environment") : webBackend.scanEnvironment();
  },

  refreshEnvironmentScan(): Promise<EnvironmentScan> {
    return isTauriRuntime()
      ? invoke("refresh_environment_scan")
      : webBackend.refreshEnvironmentScan();
  },

  cachedEnvironmentScan(): Promise<EnvironmentScan | null> {
    return isTauriRuntime()
      ? invoke("cached_environment_scan")
      : webBackend.cachedEnvironmentScan();
  },

  aiSettings(): Promise<AiSettings> {
    return isTauriRuntime() ? invoke("ai_settings") : webBackend.aiSettings();
  },

  saveAiProvider(input: AiProviderInput): Promise<AiSettings> {
    return isTauriRuntime()
      ? invoke("save_ai_provider", { input })
      : webBackend.saveAiProvider(input);
  },

  clearAiApiKey(providerId: string): Promise<AiSettings> {
    return isTauriRuntime()
      ? invoke("clear_ai_api_key", { providerId })
      : webBackend.clearAiApiKey(providerId);
  },

  selectAiModel(providerId: string, model: string): Promise<AiSettings> {
    return isTauriRuntime()
      ? invoke("select_ai_model", { providerId, model })
      : webBackend.selectAiModel(providerId, model);
  },

  activateAiProvider(providerId: string): Promise<AiSettings> {
    return isTauriRuntime()
      ? invoke("activate_ai_provider", { providerId })
      : webBackend.activateAiProvider(providerId);
  },

  fetchAiModels(providerId: string): Promise<AiModelInfo[]> {
    return isTauriRuntime()
      ? invoke("fetch_ai_models", { providerId })
      : webBackend.fetchAiModels(providerId);
  },

  analyzeDiagnosticWithAi(issueCode: string): Promise<AiDiagnosticAnalysis> {
    return isTauriRuntime()
      ? invoke("analyze_diagnostic_with_ai", { issueCode })
      : webBackend.analyzeDiagnosticWithAi(issueCode);
  },

  diagnosticGuidance(issueCode: string): Promise<DiagnosticGuidance> {
    return isTauriRuntime()
      ? invoke("diagnostic_guidance", { issueCode })
      : webBackend.diagnosticGuidance(issueCode);
  },

  exportDiagnosticReport(path: string): Promise<string> {
    return isTauriRuntime()
      ? invoke("export_diagnostic_report", { path })
      : webBackend.exportDiagnosticReport(path);
  },

  recentOperationLogs(): Promise<OperationLogEntry[]> {
    return isTauriRuntime()
      ? invoke("recent_operation_logs")
      : webBackend.recentOperationLogs();
  },

  fetchVersions(toolId: string, refresh = false): Promise<VersionCatalog> {
    return isTauriRuntime()
      ? invoke("fetch_versions", { toolId, refresh })
      : webBackend.fetchVersions(toolId, refresh);
  },

  previewSwitch(toolId: string, installationPath: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_switch", { toolId, installationPath })
      : webBackend.previewSwitch(toolId, installationPath);
  },

  previewInstall(toolId: string, version: string, root: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_install", { toolId, version, root })
      : webBackend.previewInstall(toolId, version, root);
  },

  previewRepair(toolId: string, installationPath: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_repair", { toolId, installationPath })
      : webBackend.previewRepair(toolId, installationPath);
  },

  previewUninstall(toolId: string, installationPath: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_uninstall", { toolId, installationPath })
      : webBackend.previewUninstall(toolId, installationPath);
  },

  listEnvironmentBackups(): Promise<EnvironmentBackupSummary[]> {
    return isTauriRuntime()
      ? invoke("list_environment_backups")
      : webBackend.listEnvironmentBackups();
  },

  previewRestoreEnvironment(backupId: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_restore_environment", { backupId })
      : webBackend.previewRestoreEnvironment(backupId);
  },

  previewDiagnosticRepair(issueCode: string): Promise<OperationPlan> {
    return isTauriRuntime()
      ? invoke("preview_diagnostic_repair", { issueCode })
      : webBackend.previewDiagnosticRepair(issueCode);
  },

  applyPlan(planId: string, confirmationToken: string): Promise<OperationResult> {
    return isTauriRuntime()
      ? invoke("apply_plan", { planId, confirmationToken })
      : webBackend.applyPlan(planId, confirmationToken);
  },

  prepareApplicationUpdate(
    request: PrepareApplicationUpdateRequest,
  ): Promise<PreparedApplicationUpdate> {
    return isTauriRuntime()
      ? invoke("prepare_application_update", { request })
      : webBackend.prepareApplicationUpdate(request);
  },

  launchApplicationUpdate(operationId: string): Promise<void> {
    return isTauriRuntime()
      ? invoke("launch_application_update", { operationId })
      : webBackend.launchApplicationUpdate(operationId);
  },

  confirmApplicationUpdateStarted(): Promise<boolean> {
    return isTauriRuntime()
      ? invoke("confirm_application_update_started")
      : webBackend.confirmApplicationUpdateStarted();
  },

  listLocalServices(): Promise<LocalServiceInfo[]> {
    return isTauriRuntime()
      ? invoke("list_local_services")
      : webBackend.listLocalServices();
  },

  refreshLocalServices(): Promise<LocalServiceInfo[]> {
    return isTauriRuntime()
      ? invoke("refresh_local_services")
      : webBackend.refreshLocalServices();
  },

  saveLocalServiceConfig(config: LocalServiceConfig): Promise<LocalServiceInfo[]> {
    return isTauriRuntime()
      ? invoke("save_local_service_config", { config })
      : webBackend.saveLocalServiceConfig(config);
  },

  controlLocalService(
    serviceId: LocalServiceId,
    action: LocalServiceAction,
    elevated?: boolean,
  ): Promise<LocalServiceInfo[]> {
    return isTauriRuntime()
      ? invoke("control_local_service", { serviceId, action, elevated })
      : webBackend.controlLocalService(serviceId, action, elevated);
  },

  probeLocalService(serviceId: LocalServiceId): Promise<LocalServiceProbeResult> {
    return isTauriRuntime()
      ? invoke("probe_local_service", { serviceId })
      : webBackend.probeLocalService(serviceId);
  },

  readLocalServiceLogs(
    serviceId: LocalServiceId,
    maxLines?: number,
  ): Promise<LocalServiceLogsResult> {
    return isTauriRuntime()
      ? invoke("read_local_service_logs", { serviceId, maxLines })
      : webBackend.readLocalServiceLogs(serviceId, maxLines);
  },

  inspectLanguageDependencies(
    languageId: LanguageEcosystemId,
    projectPath?: string,
  ): Promise<LanguageDependenciesSnapshot> {
    return isTauriRuntime()
      ? invoke("inspect_language_dependencies", { languageId, projectPath })
      : webBackend.inspectLanguageDependencies(languageId, projectPath);
  },

  runDependencyAction(
    request: DependencyActionRequest,
  ): Promise<DependencyActionResult> {
    return isTauriRuntime()
      ? invoke("run_dependency_action", { request })
      : webBackend.runDependencyAction(request);
  },
};
