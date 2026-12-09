import { translateText } from "./i18n";
import type {
  AiDiagnosticAnalysis,
  AiModelInfo,
  AiProviderConfig,
  AiProviderInput,
  AiSettings,
  AppLanguage,
  AppPreferences,
  BootstrapState,
  DiagnosticGuidance,
  DiagnosticIssue,
  EnvironmentBackupSummary,
  EnvironmentDiff,
  EnvironmentScan,
  InstalledVersion,
  OperationLogEntry,
  OperationPlan,
  OperationResult,
  PrepareApplicationUpdateRequest,
  PreparedApplicationUpdate,
  RemoteVersion,
  TerminalCommandStatus,
  ToolDefinition,
  ToolInventory,
  ToolRootPreferences,
  VersionCatalog,
  VersionManagerInventory,
} from "./types";

const STORAGE_KEY = "envnexus-ai.web-state.v1";

const ANDROID_WORKSPACE_TOOLS = new Set([
  "android-sdk",
  "android-ndk",
  "java",
  "gradle",
  "cmake",
  "adb",
]);

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in (window as unknown as Record<string, unknown>)
  );
}

export function getStoredWebLanguage(): AppLanguage {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WebState>;
      if (parsed.appPreferences?.language) {
        return parsed.appPreferences.language;
      }
    }
  } catch {
    // Ignore storage read errors.
  }
  return "es-ES";
}

const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    id: "python",
    displayName: "Python",
    category: "运行时",
    icon: "Py",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "java",
    displayName: "Java / JDK",
    category: "运行时",
    icon: "Jv",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "go",
    displayName: "Go",
    category: "编译工具链",
    icon: "Go",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "rust",
    displayName: "Rust",
    category: "编译工具链",
    icon: "Rs",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "node",
    displayName: "Node.js",
    category: "运行时",
    icon: "Js",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "git",
    displayName: "Git",
    category: "版本控制",
    icon: "Git",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "android-sdk",
    displayName: "Android SDK",
    category: "Android",
    icon: "Sdk",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "android-ndk",
    displayName: "Android NDK",
    category: "Android",
    icon: "Ndk",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "gradle",
    displayName: "Gradle",
    category: "构建工具",
    icon: "Gr",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "cmake",
    displayName: "CMake",
    category: "构建工具",
    icon: "Cm",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "adb",
    displayName: "ADB",
    category: "Android",
    icon: "Db",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "maven",
    displayName: "Apache Maven",
    category: "构建工具",
    icon: "Mv",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "dotnet",
    displayName: ".NET SDK",
    category: "运行时",
    icon: ".N",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "ruby",
    displayName: "Ruby",
    category: "运行时",
    icon: "Rb",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
  {
    id: "php",
    displayName: "PHP",
    category: "运行时",
    icon: "Php",
    capabilities: { install: true, switchDefault: true, repair: true, uninstall: true },
  },
];

const BUILTIN_AI_PROVIDERS: AiProviderConfig[] = [
  {
    id: "openai",
    displayName: "OpenAI",
    protocol: "openai",
    baseUrl: "https://api.openai.com/v1",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "anthropic",
    displayName: "Anthropic / Claude",
    protocol: "anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "kimi",
    displayName: "Kimi / Moonshot",
    protocol: "openai",
    baseUrl: "https://api.moonshot.cn/v1",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "deepseek",
    displayName: "DeepSeek",
    protocol: "openai",
    baseUrl: "https://api.deepseek.com",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "glm",
    displayName: "智谱 GLM",
    protocol: "openai",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "grok",
    displayName: "xAI / Grok",
    protocol: "openai",
    baseUrl: "https://api.x.ai/v1",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "qwen",
    displayName: "阿里云百炼 / Qwen",
    protocol: "openai",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "gemini",
    displayName: "Google Gemini",
    protocol: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    apiKeyConfigured: false,
    builtin: true,
  },
  {
    id: "custom",
    displayName: "第三方兼容服务",
    protocol: "openai",
    baseUrl: "https://",
    apiKeyConfigured: false,
    builtin: true,
  },
];

interface BackupSnapshot {
  summary: EnvironmentBackupSummary;
  userPathEntries: string[];
  defaultVersions: Record<string, string>;
  resolvedIssueCodes: string[];
  terminalEnabled: boolean;
}

interface StoredPlan {
  plan: OperationPlan;
  kind:
    | "switch"
    | "install"
    | "repair"
    | "uninstall"
    | "restoreEnvironment"
    | "enableTerminal"
    | "disableTerminal"
    | "diagnosticRepair";
  toolId?: string;
  version?: string;
  targetPath?: string;
  backupId?: string;
  issueCode?: string;
}

interface WebState {
  dataRoot: string;
  appPreferences: AppPreferences;
  toolRoots: ToolRootPreferences;
  terminalCommands: TerminalCommandStatus;
  scan: EnvironmentScan | null;
  aiSettings: AiSettings;
  aiKeys: Record<string, string>;
  backups: BackupSnapshot[];
  logs: OperationLogEntry[];
  catalogs: Record<string, VersionCatalog>;
  userPathEntries: string[];
  resolvedIssueCodes: string[];
}

const pendingPlans = new Map<string, StoredPlan>();

function defaultToolRoots(): ToolRootPreferences {
  const androidRoot = "E:\\Development\\Android";
  return {
    schemaVersion: 1,
    androidRoot,
    roots: {
      python: "E:\\Development\\Python",
      node: "E:\\Development\\Node",
      go: "E:\\Development\\Go",
      rust: "E:\\Development\\Rust",
      git: "E:\\Development\\Git",
      maven: "E:\\Development\\Maven",
      dotnet: "E:\\Development\\DotNet",
      ruby: "E:\\Development\\Ruby",
      php: "E:\\Development\\PHP",
      "android-sdk": androidRoot,
      "android-ndk": androidRoot,
      java: androidRoot,
      gradle: androidRoot,
      cmake: androidRoot,
      adb: androidRoot,
    },
  };
}

function defaultState(): WebState {
  return {
    dataRoot: "C:\\Users\\Developer\\AppData\\Roaming\\EnvNexusAI",
    appPreferences: {
      schemaVersion: 1,
      closeBehavior: "exit",
      startMinimized: false,
      launchAtLogin: false,
      language: "es-ES",
    },
    toolRoots: defaultToolRoots(),
    terminalCommands: {
      directory: "E:\\Environment\\EnvNexusAICommands",
      enabledInUserPath: false,
      scriptCount: 124,
      expectedScriptCount: 124,
    },
    scan: null,
    aiSettings: {
      schemaVersion: 1,
      providers: BUILTIN_AI_PROVIDERS.map((p) => ({ ...p })),
    },
    aiKeys: {},
    backups: [],
    logs: [],
    catalogs: {},
    userPathEntries: [
      "E:\\Development\\Python\\3.12.8",
      "E:\\Development\\Node\\22.12.0",
      "E:\\Development\\Node\\22.12.0",
      "E:\\Development\\Go\\1.23.4\\bin",
      "E:\\Development\\Rust\\.cargo\\bin",
      "E:\\Development\\Android\\jdk-21.0.5\\bin",
      "E:\\Development\\Git\\2.47.1\\cmd",
      "E:\\Development\\Gradle\\gradle-8.5-missing\\bin",
    ],
    resolvedIssueCodes: [],
  };
}

function loadState(): WebState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<WebState>;
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      appPreferences: { ...base.appPreferences, ...parsed.appPreferences },
      toolRoots: {
        ...base.toolRoots,
        ...parsed.toolRoots,
        roots: { ...base.toolRoots.roots, ...(parsed.toolRoots?.roots ?? {}) },
      },
      terminalCommands: { ...base.terminalCommands, ...parsed.terminalCommands },
      aiSettings: {
        schemaVersion: 1,
        activeProviderId: parsed.aiSettings?.activeProviderId,
        providers: BUILTIN_AI_PROVIDERS.map((builtin) => {
          const saved = parsed.aiSettings?.providers?.find((p) => p.id === builtin.id);
          return saved ? { ...builtin, ...saved } : { ...builtin };
        }),
      },
      aiKeys: parsed.aiKeys ?? {},
      backups: parsed.backups ?? [],
      logs: parsed.logs ?? [],
      catalogs: parsed.catalogs ?? {},
      userPathEntries: parsed.userPathEntries ?? base.userPathEntries,
      resolvedIssueCodes: parsed.resolvedIssueCodes ?? [],
    };
  } catch {
    return defaultState();
  }
}

function saveState(state: WebState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted sandboxes.
  }
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `plan-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function initialInstalledTools(state: WebState): ToolInventory[] {
  const now = new Date().toISOString();
  const presets: Record<string, InstalledVersion[]> = {
    python: [
      {
        version: "3.12.8",
        path: `${state.toolRoots.roots.python ?? "E:\\Development\\Python"}\\3.12.8`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "python.exe",
      },
      {
        version: "3.11.9",
        path: `${state.toolRoots.roots.python ?? "E:\\Development\\Python"}\\3.11.9`,
        source: "EnvNexus AI 受管",
        isDefault: false,
        managed: true,
        health: "healthy",
        executable: "python.exe",
      },
    ],
    java: [
      {
        version: "21.0.5+11",
        path: `${state.toolRoots.roots.java ?? "E:\\Development\\Android"}\\jdk-21.0.5`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: state.resolvedIssueCodes.includes("JAVA_HOME_DEFAULT_MISMATCH")
          ? "healthy"
          : "warning",
        executable: "java.exe",
      },
      {
        version: "17.0.13+11",
        path: `${state.toolRoots.roots.java ?? "E:\\Development\\Android"}\\jdk-17.0.13`,
        source: "系统检测",
        isDefault: false,
        managed: false,
        health: "healthy",
        executable: "java.exe",
      },
    ],
    go: [
      {
        version: "1.23.4",
        path: `${state.toolRoots.roots.go ?? "E:\\Development\\Go"}\\1.23.4`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "go.exe",
      },
    ],
    rust: [
      {
        version: "1.83.0",
        path: "C:\\Users\\Developer\\.rustup\\toolchains\\stable-x86_64-pc-windows-msvc",
        source: "rustup",
        isDefault: true,
        managed: false,
        health: "healthy",
        executable: "rustc.exe",
      },
    ],
    node: [
      {
        version: "22.12.0",
        path: `${state.toolRoots.roots.node ?? "E:\\Development\\Node"}\\22.12.0`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "node.exe",
      },
      {
        version: "20.18.1",
        path: `${state.toolRoots.roots.node ?? "E:\\Development\\Node"}\\20.18.1`,
        source: "EnvNexus AI 受管",
        isDefault: false,
        managed: true,
        health: "healthy",
        executable: "node.exe",
      },
    ],
    git: [
      {
        version: "2.47.1.windows.1",
        path: `${state.toolRoots.roots.git ?? "E:\\Development\\Git"}\\2.47.1`,
        source: "系统检测",
        isDefault: true,
        managed: false,
        health: "healthy",
        executable: "git.exe",
      },
    ],
    "android-sdk": [
      {
        version: "16.0 (12700392)",
        path: `${state.toolRoots.roots["android-sdk"] ?? "E:\\Development\\Android"}\\cmdline-tools\\latest`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "sdkmanager.bat",
      },
    ],
    "android-ndk": [
      {
        version: "r27c",
        path: `${state.toolRoots.roots["android-ndk"] ?? "E:\\Development\\Android"}\\ndk\\27.2.12479018`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "ndk-build.cmd",
      },
    ],
    gradle: [
      {
        version: "8.11.1",
        path: `${state.toolRoots.roots.gradle ?? "E:\\Development\\Android"}\\gradle-8.11.1`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "gradle.bat",
      },
    ],
    cmake: [
      {
        version: "3.31.2",
        path: `${state.toolRoots.roots.cmake ?? "E:\\Development\\Android"}\\cmake-3.31.2`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "cmake.exe",
      },
    ],
    adb: [
      {
        version: "35.0.2",
        path: `${state.toolRoots.roots.adb ?? "E:\\Development\\Android"}\\platform-tools`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "adb.exe",
      },
    ],
    maven: [
      {
        version: "3.9.9",
        path: `${state.toolRoots.roots.maven ?? "E:\\Development\\Maven"}\\apache-maven-3.9.9`,
        source: "EnvNexus AI 受管",
        isDefault: true,
        managed: true,
        health: "healthy",
        executable: "mvn.cmd",
      },
    ],
    dotnet: [
      {
        version: "9.0.101",
        path: "C:\\Program Files\\dotnet",
        source: "系统检测",
        isDefault: true,
        managed: false,
        health: "healthy",
        executable: "dotnet.exe",
      },
    ],
    ruby: [],
    php: [],
  };

  return TOOL_DEFINITIONS.map((def) => {
    const existing = state.scan?.tools.find((t) => t.id === def.id);
    const installedVersions = existing ? existing.installedVersions : (presets[def.id] ?? []);
    const defaultVersion = installedVersions.find((v) => v.isDefault);
    const issues: DiagnosticIssue[] = [];
    if (
      def.id === "java" &&
      !state.resolvedIssueCodes.includes("JAVA_HOME_DEFAULT_MISMATCH")
    ) {
      issues.push({
        code: "JAVA_HOME_DEFAULT_MISMATCH",
        level: "warning",
        title: "JAVA_HOME 与 PATH 中的默认 java.exe 不一致",
        detail:
          "当前用户变量 JAVA_HOME 指向旧版 JDK 目录，而 PATH 优先命中了 jdk-21.0.5\\bin。",
        evidence: "JAVA_HOME=E:\\Development\\Android\\jdk-17.0.13",
        repairable: true,
      });
    }
    const environmentStatus = issues.some((i) => i.level === "error")
      ? "error"
      : issues.some((i) => i.level === "warning")
        ? "warning"
        : installedVersions.length > 0
          ? "healthy"
          : "unknown";
    return {
      ...def,
      defaultVersion,
      installedVersions,
      environmentStatus,
      issues,
      scannedAt: now,
    };
  });
}

function buildDiagnostics(state: WebState): DiagnosticIssue[] {
  const issues: DiagnosticIssue[] = [];
  if (!state.resolvedIssueCodes.includes("PATH_DUPLICATE_用户_NODE")) {
    const seen = new Set<string>();
    let hasDup = false;
    for (const entry of state.userPathEntries) {
      const norm = entry.toLowerCase();
      if (seen.has(norm)) {
        hasDup = true;
        break;
      }
      seen.add(norm);
    }
    if (hasDup) {
      issues.push({
        code: "PATH_DUPLICATE_用户_NODE",
        level: "warning",
        title: "用户 PATH 中存在重复目录条目",
        detail: "检测到重复的 Node.js 目录项，建议保留首次出现的顺序并清理后续重复条目。",
        evidence: "E:\\Development\\Node\\22.12.0 (出现 2 次)",
        repairable: true,
      });
    }
  }
  if (!state.resolvedIssueCodes.includes("PATH_MISSING_用户_GRADLE")) {
    const missing = state.userPathEntries.find((e) => e.includes("missing"));
    if (missing) {
      issues.push({
        code: "PATH_MISSING_用户_GRADLE",
        level: "warning",
        title: "用户 PATH 中包含不存在的历史目录",
        detail: "已检测到失效的构建工具路径，保留它会导致终端解析命令变慢。",
        evidence: missing,
        repairable: true,
      });
    }
  }
  return issues;
}

function buildScan(state: WebState): EnvironmentScan {
  const startedAt = new Date().toISOString();
  const tools = initialInstalledTools(state);
  const issues = buildDiagnostics(state);
  const versionManagers: VersionManagerInventory[] = [
    {
      id: "rustup",
      displayName: "rustup",
      toolIds: ["rust"],
      executable: "C:\\Users\\Developer\\.cargo\\bin\\rustup.exe",
      root: "C:\\Users\\Developer\\.rustup",
      currentVersion: "1.83.0",
      evidence: "RUSTUP_HOME=C:\\Users\\Developer\\.rustup",
    },
    {
      id: "fnm",
      displayName: "fnm",
      toolIds: ["node"],
      executable: "C:\\Users\\Developer\\AppData\\Local\\fnm\\fnm.exe",
      currentVersion: "v22.12.0",
      evidence: "FNM_DIR=C:\\Users\\Developer\\AppData\\Roaming\\fnm",
    },
  ];
  return {
    tools,
    issues,
    versionManagers,
    userPathEntries: state.userPathEntries.length,
    scanStartedAt: startedAt,
    scanFinishedAt: new Date().toISOString(),
  };
}

function buildCatalog(toolId: string, cached: boolean): VersionCatalog {
  const fetchedAt = new Date().toISOString();
  const map: Record<
    string,
    { sourceName: string; sourceUrl: string; versions: RemoteVersion[] }
  > = {
    python: {
      sourceName: "Python.org Official Releases",
      sourceUrl: "https://www.python.org/downloads/windows/",
      versions: [
        {
          version: "3.13.1",
          channel: "stable",
          publishedAt: "2024-12-03T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://www.python.org/ftp/python/3.13.1/python-3.13.1-amd64.exe",
          checksumAlgorithm: "sha256",
          checksum: "7a4f8d2c19b3e4f501a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4",
          notesUrl: "https://www.python.org/downloads/release/python-3131/",
        },
        {
          version: "3.12.8",
          channel: "stable",
          publishedAt: "2024-12-03T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://www.python.org/ftp/python/3.12.8/python-3.12.8-amd64.exe",
          checksumAlgorithm: "sha256",
          checksum: "2b8c3f1d4e5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c",
          notesUrl: "https://www.python.org/downloads/release/python-3128/",
        },
        {
          version: "3.11.9",
          channel: "stable",
          publishedAt: "2024-04-02T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://www.python.org/ftp/python/3.11.9/python-3.11.9-amd64.exe",
          checksumAlgorithm: "sha256",
          checksum: "4c9d5e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d",
          notesUrl: "https://www.python.org/downloads/release/python-3119/",
        },
        {
          version: "3.14.0a3",
          channel: "preview",
          publishedAt: "2024-12-17T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://www.python.org/ftp/python/3.14.0/python-3.14.0a3-amd64.exe",
          notesUrl: "https://www.python.org/downloads/release/python-3140a3/",
        },
      ],
    },
    node: {
      sourceName: "Node.js Official Distribution",
      sourceUrl: "https://nodejs.org/dist/index.json",
      versions: [
        {
          version: "23.5.0",
          channel: "current",
          publishedAt: "2024-12-19T00:00:00Z",
          architecture: "win-x64",
          downloadUrl: "https://nodejs.org/dist/v23.5.0/node-v23.5.0-win-x64.zip",
          checksumAlgorithm: "sha256",
          checksum: "9f1e2d3c4b5a69788796a5b4c3d2e1f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6",
          notesUrl: "https://nodejs.org/en/blog/release/v23.5.0",
        },
        {
          version: "22.12.0",
          channel: "lts",
          publishedAt: "2024-12-03T00:00:00Z",
          architecture: "win-x64",
          downloadUrl: "https://nodejs.org/dist/v22.12.0/node-v22.12.0-win-x64.zip",
          checksumAlgorithm: "sha256",
          checksum: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
          notesUrl: "https://nodejs.org/en/blog/release/v22.12.0",
        },
        {
          version: "20.18.1",
          channel: "lts",
          publishedAt: "2024-11-20T00:00:00Z",
          architecture: "win-x64",
          downloadUrl: "https://nodejs.org/dist/v20.18.1/node-v20.18.1-win-x64.zip",
          checksumAlgorithm: "sha256",
          checksum: "3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d",
          notesUrl: "https://nodejs.org/en/blog/release/v20.18.1",
        },
      ],
    },
    java: {
      sourceName: "Eclipse Adoptium Temurin",
      sourceUrl: "https://api.adoptium.net/v3/info/available_releases",
      versions: [
        {
          version: "21.0.5+11",
          channel: "lts",
          publishedAt: "2024-10-16T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://api.adoptium.net/v3/binary/version/jdk-21.0.5+11/windows/x64/jdk/hotspot/normal/eclipse",
          checksumAlgorithm: "sha256",
          checksum: "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0",
          notesUrl: "https://adoptium.net/temurin/releases/?version=21",
        },
        {
          version: "23.0.1+11",
          channel: "stable",
          publishedAt: "2024-10-16T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://api.adoptium.net/v3/binary/version/jdk-23.0.1+11/windows/x64/jdk/hotspot/normal/eclipse",
          checksumAlgorithm: "sha256",
          checksum: "b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef012",
          notesUrl: "https://adoptium.net/temurin/releases/?version=23",
        },
        {
          version: "17.0.13+11",
          channel: "lts",
          publishedAt: "2024-10-16T00:00:00Z",
          architecture: "windows-x64",
          downloadUrl: "https://api.adoptium.net/v3/binary/version/jdk-17.0.13+11/windows/x64/jdk/hotspot/normal/eclipse",
          checksumAlgorithm: "sha256",
          checksum: "c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef01234",
          notesUrl: "https://adoptium.net/temurin/releases/?version=17",
        },
      ],
    },
    go: {
      sourceName: "Go Official Downloads",
      sourceUrl: "https://go.dev/dl/?mode=json",
      versions: [
        {
          version: "1.23.4",
          channel: "stable",
          publishedAt: "2024-12-03T00:00:00Z",
          architecture: "windows-amd64",
          downloadUrl: "https://go.dev/dl/go1.23.4.windows-amd64.zip",
          checksumAlgorithm: "sha256",
          checksum: "5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e",
          notesUrl: "https://go.dev/doc/devel/release#go1.23.minor",
        },
        {
          version: "1.22.10",
          channel: "archive",
          publishedAt: "2024-12-03T00:00:00Z",
          architecture: "windows-amd64",
          downloadUrl: "https://go.dev/dl/go1.22.10.windows-amd64.zip",
          checksumAlgorithm: "sha256",
          checksum: "6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f",
          notesUrl: "https://go.dev/doc/devel/release#go1.22.minor",
        },
      ],
    },
  };

  const fallback: { sourceName: string; sourceUrl: string; versions: RemoteVersion[] } = {
    sourceName: `${TOOL_DEFINITIONS.find((t) => t.id === toolId)?.displayName ?? toolId} Official Releases`,
    sourceUrl: "https://github.com/",
    versions: [
      {
        version:
          toolId === "rust"
            ? "1.83.0"
            : toolId === "git"
              ? "2.47.1.windows.1"
              : toolId === "maven"
                ? "3.9.9"
                : toolId === "gradle"
                  ? "8.11.1"
                  : toolId === "cmake"
                    ? "3.31.2"
                    : toolId === "dotnet"
                      ? "9.0.101"
                      : toolId === "ruby"
                        ? "3.3.6-1"
                        : toolId === "php"
                          ? "8.4.2"
                          : "1.0.0",
        channel: "stable",
        publishedAt: "2024-12-01T00:00:00Z",
        architecture: "windows-x64",
        downloadUrl: `https://releases.envnexus.local/${toolId}/latest.zip`,
        checksumAlgorithm: "sha256",
        checksum: "d4e5f6a7b8c90123456789abcdef0123456789abcdef0123456789abcdef0123",
      },
    ],
  };

  const entry = map[toolId] ?? fallback;
  return {
    toolId,
    sourceName: entry.sourceName,
    sourceUrl: entry.sourceUrl,
    fetchedAt,
    cached,
    versions: entry.versions,
  };
}

function createBackup(
  state: WebState,
  operationId: string,
): void {
  const defaultVersions: Record<string, string> = {};
  for (const tool of state.scan?.tools ?? []) {
    if (tool.defaultVersion) {
      defaultVersions[tool.id] = tool.defaultVersion.path;
    }
  }
  const summary: EnvironmentBackupSummary = {
    id: `backup-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    operationId,
    variableCount: 14,
  };
  state.backups.unshift({
    summary,
    userPathEntries: [...state.userPathEntries],
    defaultVersions,
    resolvedIssueCodes: [...state.resolvedIssueCodes],
    terminalEnabled: state.terminalCommands.enabledInUserPath,
  });
  state.backups = state.backups.slice(0, 20);
}

function appendLog(
  state: WebState,
  operationId: string,
  level: string,
  event: string,
  path: string,
): void {
  state.logs.unshift({
    timestamp: new Date().toISOString(),
    operationId,
    level,
    event,
    path,
  });
  state.logs = state.logs.slice(0, 100);
}

function createPlan(
  toolId: string,
  actionKind: OperationPlan["actionKind"],
  title: string,
  summary: string,
  environmentDiffs: EnvironmentDiff[],
  steps: OperationPlan["steps"],
  warnings: string[] = [
    "环境变量只影响新启动的终端和应用，已打开的进程不会被改写。",
  ],
): OperationPlan {
  const language = loadState().appPreferences.language;
  const now = Date.now();
  return {
    id: makeUuid(),
    toolId,
    actionKind,
    title: translateText(title, language),
    summary: translateText(summary, language),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
    confirmationToken: makeUuid(),
    requiresElevation: false,
    warnings: warnings.map((warning) => translateText(warning, language)),
    conflicts: [],
    environmentDiffs,
    steps: steps.map((step) => ({
      ...step,
      description: translateText(step.description, language),
    })),
  };
}

export const webBackend = {
  async bootstrap(): Promise<BootstrapState> {
    const state = loadState();
    const language = state.appPreferences.language;
    const t = (text: string) => translateText(text, language);
    return {
      appVersion: "0.1.9",
      dataRoot: state.dataRoot,
      configReady: true,
      platform: t("windows (Web 预览)"),
      installationKind: "portable",
    };
  },

  async appPreferences(): Promise<AppPreferences> {
    return loadState().appPreferences;
  },

  async saveAppPreferences(preferences: AppPreferences): Promise<AppPreferences> {
    const state = loadState();
    state.appPreferences = { ...preferences, schemaVersion: 1 };
    saveState(state);
    return state.appPreferences;
  },

  async hideToTray(): Promise<void> {
    // No OS tray in browser environment.
  },

  async trayReady(): Promise<boolean> {
    return false;
  },

  async toolDefinitions(): Promise<ToolDefinition[]> {
    return TOOL_DEFINITIONS;
  },

  async configureDataRoot(path: string): Promise<string> {
    const state = loadState();
    state.dataRoot = path.trim();
    saveState(state);
    return state.dataRoot;
  },

  async toolRootPreferences(): Promise<ToolRootPreferences> {
    return loadState().toolRoots;
  },

  async setToolRoot(toolId: string, path: string): Promise<ToolRootPreferences> {
    const state = loadState();
    const cleaned = path.trim();
    if (ANDROID_WORKSPACE_TOOLS.has(toolId)) {
      state.toolRoots.androidRoot = cleaned;
      for (const id of ANDROID_WORKSPACE_TOOLS) {
        state.toolRoots.roots[id] = cleaned;
      }
    } else {
      state.toolRoots.roots[toolId] = cleaned;
    }
    saveState(state);
    return state.toolRoots;
  },

  async setAndroidRoot(path: string): Promise<ToolRootPreferences> {
    const state = loadState();
    const cleaned = path.trim();
    state.toolRoots.androidRoot = cleaned;
    for (const id of ANDROID_WORKSPACE_TOOLS) {
      state.toolRoots.roots[id] = cleaned;
    }
    saveState(state);
    return state.toolRoots;
  },

  async terminalCommandsStatus(): Promise<TerminalCommandStatus> {
    return loadState().terminalCommands;
  },

  async prepareTerminalCommands(): Promise<TerminalCommandStatus> {
    const state = loadState();
    state.terminalCommands.scriptCount = state.terminalCommands.expectedScriptCount;
    saveState(state);
    return state.terminalCommands;
  },

  async saveTerminalCommandDirectory(directory: string): Promise<TerminalCommandStatus> {
    const state = loadState();
    state.terminalCommands.directory = directory.trim();
    saveState(state);
    return state.terminalCommands;
  },

  async previewEnableTerminalCommands(): Promise<OperationPlan> {
    const state = loadState();
    const dir = state.terminalCommands.directory;
    const plan = createPlan(
      "terminal-commands",
      "updateUserEnvironment",
      "生成并启用终端工具命令",
      `将 ${dir} 加入当前用户 PATH，并在该目录生成 ${state.terminalCommands.expectedScriptCount} 个工具命令脚本。`,
      [
        {
          scope: "user",
          variable: "PATH",
          added: [dir],
          removed: [],
        },
      ],
      [
        { kind: "backup", description: "备份当前用户级环境变量", destructive: false },
        { kind: "write", description: `生成命令行包装脚本到 ${dir}`, destructive: false },
        { kind: "environment", description: "将命令目录加入用户级 PATH", destructive: false },
      ],
    );
    pendingPlans.set(plan.id, { plan, kind: "enableTerminal" });
    return plan;
  },

  async previewDisableTerminalCommands(): Promise<OperationPlan> {
    const state = loadState();
    const dir = state.terminalCommands.directory;
    const plan = createPlan(
      "terminal-commands",
      "updateUserEnvironment",
      "从用户 PATH 停用终端工具命令",
      `从当前用户 PATH 移除 ${dir}（不会删除已有脚本文件）。`,
      [
        {
          scope: "user",
          variable: "PATH",
          added: [],
          removed: [dir],
        },
      ],
      [
        { kind: "backup", description: "备份当前用户级环境变量", destructive: false },
        { kind: "environment", description: "从用户级 PATH 移除命令目录", destructive: true },
      ],
    );
    pendingPlans.set(plan.id, { plan, kind: "disableTerminal" });
    return plan;
  },

  async scanEnvironment(): Promise<EnvironmentScan> {
    const state = loadState();
    state.scan = buildScan(state);
    saveState(state);
    return state.scan;
  },

  async refreshEnvironmentScan(): Promise<EnvironmentScan> {
    const state = loadState();
    state.scan = buildScan(state);
    saveState(state);
    return state.scan;
  },

  async cachedEnvironmentScan(): Promise<EnvironmentScan | null> {
    return loadState().scan;
  },

  async aiSettings(): Promise<AiSettings> {
    return loadState().aiSettings;
  },

  async saveAiProvider(input: AiProviderInput): Promise<AiSettings> {
    const state = loadState();
    const language = state.appPreferences.language;
    if (!input.baseUrl.startsWith("https://")) {
      throw new Error(translateText("AI API URL 必须使用 HTTPS，避免密钥明文传输", language));
    }
    const existing = state.aiSettings.providers.find((p) => p.id === input.id);
    if (input.apiKey?.trim()) {
      state.aiKeys[input.id] = input.apiKey.trim();
    }
    const updated: AiProviderConfig = {
      id: input.id,
      displayName: input.displayName.trim(),
      protocol: input.protocol,
      baseUrl: input.baseUrl.trim().replace(/\/+$/, ""),
      selectedModel: input.selectedModel ?? existing?.selectedModel,
      apiKeyConfigured: Boolean(state.aiKeys[input.id]),
      builtin: existing?.builtin ?? false,
    };
    const idx = state.aiSettings.providers.findIndex((p) => p.id === input.id);
    if (idx >= 0) {
      state.aiSettings.providers[idx] = updated;
    } else {
      state.aiSettings.providers.push(updated);
    }
    saveState(state);
    return state.aiSettings;
  },

  async clearAiApiKey(providerId: string): Promise<AiSettings> {
    const state = loadState();
    delete state.aiKeys[providerId];
    const provider = state.aiSettings.providers.find((p) => p.id === providerId);
    if (provider) provider.apiKeyConfigured = false;
    if (state.aiSettings.activeProviderId === providerId) {
      state.aiSettings.activeProviderId = undefined;
    }
    saveState(state);
    return state.aiSettings;
  },

  async selectAiModel(providerId: string, model: string): Promise<AiSettings> {
    const state = loadState();
    const provider = state.aiSettings.providers.find((p) => p.id === providerId);
    if (!provider) {
      throw new Error(translateText("AI 厂商配置不存在", state.appPreferences.language));
    }
    provider.selectedModel = model.trim();
    saveState(state);
    return state.aiSettings;
  },

  async activateAiProvider(providerId: string): Promise<AiSettings> {
    const state = loadState();
    const language = state.appPreferences.language;
    const provider = state.aiSettings.providers.find((p) => p.id === providerId);
    if (!provider) throw new Error(translateText("AI 厂商配置不存在", language));
    if (!provider.apiKeyConfigured || !provider.selectedModel) {
      throw new Error(translateText("请先保存 API Key 并选择模型后再激活", language));
    }
    state.aiSettings.activeProviderId = providerId;
    saveState(state);
    return state.aiSettings;
  },

  async fetchAiModels(providerId: string): Promise<AiModelInfo[]> {
    const state = loadState();
    const language = state.appPreferences.language;
    const provider = state.aiSettings.providers.find((p) => p.id === providerId);
    const apiKey = state.aiKeys[providerId];
    if (!provider || !apiKey) {
      throw new Error(translateText("请先填写并保存该厂商的 API Key", language));
    }
    const endpoint = `${provider.baseUrl.replace(/\/+$/, "")}/models`;
    const headers: Record<string, string> =
      provider.protocol === "anthropic"
        ? { "x-api-key": apiKey, "anthropic-version": "2023-06-01" }
        : provider.protocol === "gemini"
          ? { "x-goog-api-key": apiKey }
          : { Authorization: `Bearer ${apiKey}` };
    const response = await fetch(endpoint, { headers });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${response.statusText})`);
    }
    const json = (await response.json()) as {
      data?: Array<{ id?: string; display_name?: string }>;
      models?: Array<{
        name?: string;
        baseModelId?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    if (provider.protocol === "gemini") {
      const models = (json.models ?? [])
        .filter(
          (m) =>
            !m.supportedGenerationMethods ||
            m.supportedGenerationMethods.includes("generateContent"),
        )
        .map((m) => {
          const id = m.baseModelId ?? (m.name ?? "").replace(/^models\//, "");
          return { id, displayName: m.displayName ?? id };
        })
        .filter((m) => m.id);
      if (models.length === 0) throw new Error(translateText("未返回可用模型", language));
      return models;
    }
    const models = (json.data ?? [])
      .map((m) => ({ id: m.id ?? "", displayName: m.display_name ?? m.id ?? "" }))
      .filter((m) => m.id);
    if (models.length === 0) throw new Error(translateText("未返回可用模型", language));
    return models;
  },

  async analyzeDiagnosticWithAi(issueCode: string): Promise<AiDiagnosticAnalysis> {
    const state = loadState();
    const language = state.appPreferences.language;
    const activeId = state.aiSettings.activeProviderId;
    const provider = state.aiSettings.providers.find((p) => p.id === activeId);
    const apiKey = activeId ? state.aiKeys[activeId] : undefined;
    if (!provider || !provider.selectedModel || !apiKey) {
      throw new Error(translateText("请先在设置中配置并启用 AI 厂商与模型", language));
    }
    const guidance = await webBackend.diagnosticGuidance(issueCode);
    const prompt =
      language === "es-ES"
        ? `Analiza el siguiente problema de diagnóstico en un entorno de desarrollo de Windows y proporciona recomendaciones seguras y reversibles en español:\nCódigo: ${issueCode}\nResumen: ${guidance.summary}\nCausas probables: ${guidance.rootCauses.join("; ")}\nRecomendaciones: ${guidance.recommendations.join("; ")}`
        : language === "en-US"
          ? `Analyze the following Windows development environment diagnostic issue and provide safe, reversible recommendations in English:\nCode: ${issueCode}\nSummary: ${guidance.summary}\nRoot causes: ${guidance.rootCauses.join("; ")}\nRecommendations: ${guidance.recommendations.join("; ")}`
          : `请分析以下 Windows 开发环境诊断问题并给出安全、可回滚的中文建议：\n问题代码：${issueCode}\n摘要：${guidance.summary}\n根因：${guidance.rootCauses.join("；")}\n建议：${guidance.recommendations.join("；")}`;

    let content = "";
    const base = provider.baseUrl.replace(/\/+$/, "");
    if (provider.protocol === "gemini") {
      const model = provider.selectedModel.replace(/^models\//, "");
      const res = await fetch(`${base}/models/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      content = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } else if (provider.protocol === "anthropic") {
      const res = await fetch(`${base}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: provider.selectedModel,
          max_tokens: 1200,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      content = data.content?.find((c) => c.type === "text")?.text ?? "";
    } else {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: provider.selectedModel,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      content = data.choices?.[0]?.message?.content ?? "";
    }
    if (!content) throw new Error(translateText("AI 服务未返回文本内容", language));
    return {
      providerId: provider.id,
      providerName: provider.displayName,
      model: provider.selectedModel,
      issueCode,
      generatedAt: new Date().toISOString(),
      content,
    };
  },

  async diagnosticGuidance(issueCode: string): Promise<DiagnosticGuidance> {
    const state = loadState();
    const scan = state.scan;
    const allIssues = [
      ...(scan?.issues ?? []),
      ...(scan?.tools.flatMap((t) => t.issues) ?? []),
    ];
    const issue = allIssues.find((i) => i.code === issueCode);
    const isPathDup = issueCode.startsWith("PATH_DUPLICATE_用户");
    const isPathMissing = issueCode.startsWith("PATH_MISSING_用户");
    const isJavaMismatch = issueCode === "JAVA_HOME_DEFAULT_MISMATCH";

    const language = state.appPreferences.language;
    const t = (text: string) => translateText(text, language);
    return {
      issueCode,
      analysisSource: t("EnvNexus AI 本地规则引擎"),
      summary: t(issue?.title ?? `诊断项 ${issueCode}`),
      rootCauses: [
        t(issue?.detail ?? "检测到用户级环境变量配置存在潜在冲突或冗余条目。"),
        ...(issue?.evidence ? [t(`扫描证据：${t(issue.evidence)}`)] : []),
      ],
      machineFactors: [
        t(`用户 PATH 当前共 ${state.userPathEntries.length} 条目；数据目录位于 ${state.dataRoot}。`),
        t("系统级变量 (HKLM) 与版本管理器 shim 目录受安全边界保护，不会被自动覆盖。"),
      ],
      recommendations: (isPathDup
        ? [
            "保留首次出现的目录顺序，移除后续完全重复的用户 PATH 条目。",
            "执行后打开新终端运行 where node 确认命令解析顺序。",
          ]
        : isPathMissing
          ? [
              "移除磁盘上已不存在的陈旧用户 PATH 条目，减少命令查找延迟。",
              "若目录位于外接磁盘，请先挂载盘符后再决定是否清理。",
            ]
          : isJavaMismatch
            ? [
                "将用户变量 JAVA_HOME 与 PATH 中的首选 JDK 根目录保持一致。",
                "或在 Java / JDK 管理页选择目标 JDK 并点击“切换默认”以同步更新。",
              ]
            : ["核对相关工具的安装目录与当前用户 PATH 顺序。"]
      ).map(t),
      commands: [
        {
          label: t("查看当前用户 PATH 解析顺序"),
          shell: "PowerShell",
          command:
            "[Environment]::GetEnvironmentVariable('Path', 'User') -split ';'",
          changesEnvironment: false,
          requiresElevation: false,
        },
        ...(isJavaMismatch
          ? [
              {
                label: t("检查当前 JAVA_HOME 与 java.exe"),
                shell: "CMD",
                command: "echo %JAVA_HOME% && where java",
                changesEnvironment: false,
                requiresElevation: false,
              },
            ]
          : []),
      ],
      oneClickAvailable: Boolean(issue?.repairable),
      oneClickLabel: issue?.repairable ? t("预览并一键修复用户环境") : undefined,
      requiresElevation: issueCode.includes("_系统"),
    };
  },

  async exportDiagnosticReport(path: string): Promise<string> {
    const state = loadState();
    const report = {
      exportedAt: new Date().toISOString(),
      dataRoot: state.dataRoot,
      scan: state.scan,
      logs: state.logs,
      backups: state.backups.map((b) => b.summary),
    };
    if (typeof document !== "undefined") {
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = path.split(/[\\/]/).pop() || "envnexus-diagnostics.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    }
    return path;
  },

  async recentOperationLogs(): Promise<OperationLogEntry[]> {
    return loadState().logs;
  },

  async fetchVersions(toolId: string, refresh = false): Promise<VersionCatalog> {
    const state = loadState();
    const cached = state.catalogs[toolId];
    if (cached && !refresh) {
      return { ...cached, cached: true };
    }
    const fresh = buildCatalog(toolId, false);
    state.catalogs[toolId] = fresh;
    saveState(state);
    return fresh;
  },

  async previewSwitch(toolId: string, installationPath: string): Promise<OperationPlan> {
    const state = loadState();
    const def = TOOL_DEFINITIONS.find((t) => t.id === toolId);
    const tool = state.scan?.tools.find((t) => t.id === toolId);
    const currentPath = tool?.defaultVersion?.path;
    const plan = createPlan(
      toolId,
      "switch",
      `切换默认 ${def?.displayName ?? toolId}`,
      `将用户环境变量中的 ${def?.displayName ?? toolId} 默认版本切换到 ${installationPath}。`,
      [
        {
          scope: "user",
          variable: "PATH",
          added: [installationPath],
          removed: currentPath ? [currentPath] : [],
        },
        ...(toolId === "java"
          ? [
              {
                scope: "user" as const,
                variable: "JAVA_HOME",
                added: [installationPath],
                removed: currentPath ? [currentPath] : [],
              },
            ]
          : []),
      ],
      [
        { kind: "backup", description: "备份当前用户级环境变量", destructive: false },
        {
          kind: "environment",
          description: `更新用户 PATH 将 ${installationPath} 置为优先`,
          destructive: Boolean(currentPath),
        },
        { kind: "broadcast", description: "广播环境变量变更并校验", destructive: false },
      ],
    );
    pendingPlans.set(plan.id, {
      plan,
      kind: "switch",
      toolId,
      targetPath: installationPath,
    });
    return plan;
  },

  async previewInstall(
    toolId: string,
    version: string,
    root: string,
  ): Promise<OperationPlan> {
    const def = TOOL_DEFINITIONS.find((t) => t.id === toolId);
    const targetPath = `${root.replace(/[\\/]+$/, "")}\\${version}`;
    const plan = createPlan(
      toolId,
      "install",
      `安装 ${def?.displayName ?? toolId} ${version}`,
      `下载官方发布包并校验 SHA-256，解压安装到 ${targetPath}。`,
      [],
      [
        { kind: "download", description: `从官方源下载 ${def?.displayName ?? toolId} ${version}`, destructive: false },
        { kind: "verify", description: "校验官方 SHA-256 哈希值", destructive: false },
        { kind: "extract", description: `部署安装目录 ${targetPath}`, destructive: false },
      ],
    );
    pendingPlans.set(plan.id, {
      plan,
      kind: "install",
      toolId,
      version,
      targetPath,
    });
    return plan;
  },

  async previewRepair(toolId: string, installationPath: string): Promise<OperationPlan> {
    const def = TOOL_DEFINITIONS.find((t) => t.id === toolId);
    const plan = createPlan(
      toolId,
      "repair",
      `修复受管 ${def?.displayName ?? toolId}`,
      `重新校验并修复 ${installationPath} 的可执行文件与目录结构。`,
      [],
      [
        { kind: "verify", description: "检查安装清单与可执行文件完整性", destructive: false },
        { kind: "repair", description: `修复目录 ${installationPath}`, destructive: false },
      ],
    );
    pendingPlans.set(plan.id, {
      plan,
      kind: "repair",
      toolId,
      targetPath: installationPath,
    });
    return plan;
  },

  async previewUninstall(
    toolId: string,
    installationPath: string,
  ): Promise<OperationPlan> {
    const def = TOOL_DEFINITIONS.find((t) => t.id === toolId);
    const plan = createPlan(
      toolId,
      "uninstall",
      `卸载受管 ${def?.displayName ?? toolId}`,
      `移除 ${installationPath} 并清理对应的用户 PATH 引用。`,
      [
        {
          scope: "user",
          variable: "PATH",
          added: [],
          removed: [installationPath],
        },
      ],
      [
        { kind: "backup", description: "备份当前用户级环境变量", destructive: false },
        { kind: "remove", description: `删除受管安装目录 ${installationPath}`, destructive: true },
      ],
    );
    pendingPlans.set(plan.id, {
      plan,
      kind: "uninstall",
      toolId,
      targetPath: installationPath,
    });
    return plan;
  },

  async listEnvironmentBackups(): Promise<EnvironmentBackupSummary[]> {
    return loadState().backups.map((b) => b.summary);
  },

  async previewRestoreEnvironment(backupId: string): Promise<OperationPlan> {
    const state = loadState();
    const target = state.backups.find((b) => b.summary.id === backupId);
    if (!target) {
      throw new Error(translateText("未找到指定环境备份", state.appPreferences.language));
    }
    const removed = state.userPathEntries.filter(
      (entry) => !target.userPathEntries.includes(entry),
    );
    const added = target.userPathEntries.filter(
      (entry) => !state.userPathEntries.includes(entry),
    );
    const plan = createPlan(
      "environment",
      "restoreEnvironment",
      "恢复环境备份",
      `恢复到 ${new Date(target.summary.createdAt).toLocaleString(state.appPreferences.language)} 的用户环境变量快照。`,
      [
        {
          scope: "user",
          variable: "PATH",
          added,
          removed,
        },
      ],
      [
        { kind: "backup", description: "恢复前先备份当前用户级环境变量", destructive: false },
        { kind: "restore", description: "写回备份快照中的用户变量", destructive: true },
      ],
    );
    pendingPlans.set(plan.id, { plan, kind: "restoreEnvironment", backupId });
    return plan;
  },

  async previewDiagnosticRepair(issueCode: string): Promise<OperationPlan> {
    let diffs: EnvironmentDiff[] = [];
    if (issueCode.startsWith("PATH_DUPLICATE_用户")) {
      diffs = [
        {
          scope: "user",
          variable: "PATH",
          added: [],
          removed: ["E:\\Development\\Node\\22.12.0 (重复项)"],
        },
      ];
    } else if (issueCode.startsWith("PATH_MISSING_用户")) {
      diffs = [
        {
          scope: "user",
          variable: "PATH",
          added: [],
          removed: ["E:\\Development\\Gradle\\gradle-8.5-missing\\bin"],
        },
      ];
    }
    const plan = createPlan(
      "diagnostics",
      "updateUserEnvironment",
      `修复诊断项 ${issueCode}`,
      "仅清理已验证的冗余/失效用户级环境变量，不修改系统级 PATH。",
      diffs,
      [
        { kind: "backup", description: "备份当前用户级环境变量", destructive: false },
        { kind: "environment", description: "应用最小风险用户环境修复", destructive: true },
      ],
    );
    pendingPlans.set(plan.id, { plan, kind: "diagnosticRepair", issueCode });
    return plan;
  },

  async applyPlan(
    planId: string,
    confirmationToken: string,
  ): Promise<OperationResult> {
    const stored = pendingPlans.get(planId);
    if (!stored || stored.plan.confirmationToken !== confirmationToken) {
      throw new Error(
        translateText("操作计划不存在或确认令牌无效", loadState().appPreferences.language),
      );
    }
    pendingPlans.delete(planId);
    const state = loadState();
    createBackup(state, planId);

    let message = "操作已安全应用。";
    let installationPath = stored.targetPath;

    if (stored.kind === "install" && stored.toolId && stored.version && stored.targetPath) {
      if (!state.scan) state.scan = buildScan(state);
      const tool = state.scan.tools.find((t) => t.id === stored.toolId);
      if (tool) {
        const already = tool.installedVersions.some(
          (v) => v.path === stored.targetPath,
        );
        if (!already) {
          tool.installedVersions.unshift({
            version: stored.version,
            path: stored.targetPath,
            source: "EnvNexus AI 受管",
            isDefault: tool.installedVersions.length === 0,
            managed: true,
            health: "healthy",
          });
          tool.defaultVersion = tool.installedVersions.find((v) => v.isDefault);
          tool.environmentStatus = "healthy";
        }
      }
      message = `${stored.toolId} ${stored.version} 已安装到 ${stored.targetPath}。`;
    } else if (stored.kind === "switch" && stored.toolId && stored.targetPath) {
      if (!state.scan) state.scan = buildScan(state);
      const tool = state.scan.tools.find((t) => t.id === stored.toolId);
      if (tool) {
        for (const item of tool.installedVersions) {
          item.isDefault = item.path === stored.targetPath;
        }
        tool.defaultVersion = tool.installedVersions.find((v) => v.isDefault);
        if (stored.toolId === "java" && !state.resolvedIssueCodes.includes("JAVA_HOME_DEFAULT_MISMATCH")) {
          state.resolvedIssueCodes.push("JAVA_HOME_DEFAULT_MISMATCH");
        }
      }
      message = `已切换 ${stored.toolId} 默认版本为 ${stored.targetPath}。`;
    } else if (stored.kind === "uninstall" && stored.toolId && stored.targetPath) {
      if (!state.scan) state.scan = buildScan(state);
      const tool = state.scan.tools.find((t) => t.id === stored.toolId);
      if (tool) {
        tool.installedVersions = tool.installedVersions.filter(
          (v) => v.path !== stored.targetPath,
        );
        if (tool.defaultVersion?.path === stored.targetPath) {
          if (tool.installedVersions[0]) tool.installedVersions[0].isDefault = true;
          tool.defaultVersion = tool.installedVersions[0];
        }
      }
      message = `已卸载 ${stored.targetPath}。`;
    } else if (stored.kind === "repair" && stored.targetPath) {
      message = `已修复并校验 ${stored.targetPath}。`;
    } else if (stored.kind === "enableTerminal") {
      state.terminalCommands.enabledInUserPath = true;
      state.terminalCommands.scriptCount = state.terminalCommands.expectedScriptCount;
      message = `已在用户 PATH 启用命令行工具目录 ${state.terminalCommands.directory}。`;
    } else if (stored.kind === "disableTerminal") {
      state.terminalCommands.enabledInUserPath = false;
      message = `已从用户 PATH 停用命令行工具目录 ${state.terminalCommands.directory}。`;
    } else if (stored.kind === "diagnosticRepair" && stored.issueCode) {
      if (!state.resolvedIssueCodes.includes(stored.issueCode)) {
        state.resolvedIssueCodes.push(stored.issueCode);
      }
      if (stored.issueCode.startsWith("PATH_DUPLICATE_用户")) {
        const deduped: string[] = [];
        const seen = new Set<string>();
        for (const entry of state.userPathEntries) {
          const key = entry.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            deduped.push(entry);
          }
        }
        state.userPathEntries = deduped;
      } else if (stored.issueCode.startsWith("PATH_MISSING_用户")) {
        state.userPathEntries = state.userPathEntries.filter(
          (entry) => !entry.includes("missing"),
        );
      }
      if (state.scan) state.scan = buildScan(state);
      message = `诊断项 ${stored.issueCode} 已完成安全修复。`;
    } else if (stored.kind === "restoreEnvironment" && stored.backupId) {
      const backup = state.backups.find((b) => b.summary.id === stored.backupId);
      if (backup) {
        state.userPathEntries = [...backup.userPathEntries];
        state.resolvedIssueCodes = [...backup.resolvedIssueCodes];
        state.terminalCommands.enabledInUserPath = backup.terminalEnabled;
        if (state.scan) {
          for (const tool of state.scan.tools) {
            const target = backup.defaultVersions[tool.id];
            if (target) {
              for (const v of tool.installedVersions) {
                v.isDefault = v.path === target;
              }
              tool.defaultVersion = tool.installedVersions.find((v) => v.isDefault);
            }
          }
          state.scan = buildScan(state);
        }
      }
      message = "已从备份快照恢复用户级环境变量。";
    }

    const localizedMessage = translateText(message, state.appPreferences.language);
    appendLog(state, planId, "INFO", localizedMessage, installationPath ?? state.dataRoot);
    saveState(state);
    return {
      operationId: planId,
      status: "completed",
      message: localizedMessage,
      installationPath,
    };
  },

  async prepareApplicationUpdate(
    request: PrepareApplicationUpdateRequest,
  ): Promise<PreparedApplicationUpdate> {
    const language = loadState().appPreferences.language;
    return {
      operationId: makeUuid(),
      version: request.version,
      installKind: "portable",
      message: translateText("Web 预览模式下无需下载原生安装包。", language),
    };
  },

  async launchApplicationUpdate(_operationId: string): Promise<void> {
    // No-op in web mode.
  },

  async confirmApplicationUpdateStarted(): Promise<boolean> {
    return false;
  },
};
