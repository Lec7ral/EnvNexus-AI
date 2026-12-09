import type { AppLanguage } from "./types";

type Dictionary = Record<string, string>;
type PatternEntry = [RegExp, (...args: string[]) => string];

const traditionalChinese: Dictionary = {
  总览: "總覽",
  工具链: "工具鏈",
  本地服务: "本機服務",
  语言依赖: "語言相依",
  变更中心: "變更中心",
  诊断与日志: "診斷與日誌",
  命令说明: "命令說明",
  设置: "設定",
  开发环境控制台: "開發環境控制台",
  安全模式已开启: "安全模式已開啟",
  仅允许用户级变更: "僅允許使用者層級變更",
  数据目录: "資料目錄",
  工作区: "工作區",
  开始扫描: "開始掃描",
  重新扫描: "重新掃描",
  正在扫描: "正在掃描",
  "开发环境，一目了然": "開發環境，一目了然",
  "检测冲突、安全切换版本，并让每一次变更都可预览、可恢复。":
    "偵測衝突、安全切換版本，並讓每一次變更都可預覽、可還原。",
  环境健康度: "環境健康度",
  快捷操作: "快速操作",
  安装新工具链: "安裝新工具鏈",
  运行环境诊断: "執行環境診斷",
  恢复环境备份: "還原環境備份",
  默认工具链: "預設工具鏈",
  管理全部: "管理全部",
  尚无扫描结果: "尚無掃描結果",
  查看诊断报告: "查看診斷報告",
  工具链总览: "工具鏈總覽",
  常用开发工具: "常用開發工具",
  "Android 构建工具链": "Android 建置工具鏈",
  全部: "全部",
  已安装: "已安裝",
  有问题: "有問題",
  当前默认: "目前預設",
  本机版本: "本機版本",
  未扫描: "未掃描",
  未安装: "未安裝",
  未设置安装目录: "未設定安裝目錄",
  进入独立管理页: "進入獨立管理頁",
  返回工具链: "返回工具鏈",
  环境状态: "環境狀態",
  已安装版本: "已安裝版本",
  本机已安装版本: "本機已安裝版本",
  当前默认版本: "目前預設版本",
  切换默认: "切換預設",
  修复: "修復",
  卸载: "解除安裝",
  查询官方源: "查詢官方來源",
  刷新版本: "重新整理版本",
  保存路径: "儲存路徑",
  浏览: "瀏覽",
  应用与启动: "應用程式與啟動",
  "应用行为、外观与安全边界均保存在 App 数据目录。":
    "應用程式行為、外觀與安全邊界都儲存在 App 資料目錄。",
  "集中设置关闭、启动、语言和托盘行为。": "集中設定關閉、啟動、語言和系統匣行為。",
  "Windows 托盘 · 已就绪": "Windows 系統匣 · 已就緒",
  "Windows 托盘 · 正在初始化": "Windows 系統匣 · 正在初始化",
  "双击打开，右键管理工具链、版本和诊断": "雙擊開啟，右鍵管理工具鏈、版本和診斷",
  点击窗口关闭按钮时: "點擊視窗關閉按鈕時",
  "关闭窗口后驻留系统托盘（不退出）": "關閉視窗後駐留系統匣（不結束）",
  直接退出程序: "直接結束程式",
  界面与托盘语言: "介面與系統匣語言",
  "登录 Windows 后自动启动": "登入 Windows 後自動啟動",
  "写入当前用户的启动项，不需要管理员权限。":
    "寫入目前使用者的啟動項目，不需要系統管理員權限。",
  启动后隐藏到托盘: "啟動後隱藏到系統匣",
  "下次启动生效，不会触发扫描或 AI 请求。": "下次啟動生效，不會觸發掃描或 AI 請求。",
  隐藏到托盘: "隱藏到系統匣",
  保存设置: "儲存設定",
  界面主题: "介面主題",
  数据根目录: "資料根目錄",
  应用更新: "應用程式更新",
  当前版本: "目前版本",
  检查更新: "檢查更新",
  "正在检查…": "正在檢查…",
  确认并更新: "確認並更新",
  发布说明: "發行說明",
  "AI 分析与修复建议": "AI 分析與修復建議",
  现代科技: "現代科技",
  赛博朋克: "賽博龐克",
  日系轻量: "日系輕量",
  "游戏 HUD": "遊戲 HUD",
  专业极简: "專業極簡",
};

const english: Dictionary = {
  总览: "Overview",
  工具链: "Toolchains",
  本地服务: "Local services",
  语言依赖: "Dependencies",
  变更中心: "Changes",
  诊断与日志: "Diagnostics & logs",
  命令说明: "Command reference",
  设置: "Settings",
  开发环境控制台: "Development environment console",
  安全模式已开启: "Safe mode enabled",
  仅允许用户级变更: "User-level changes only",
  数据目录: "Data directory",
  工作区: "Workspace",
  开始扫描: "Start scan",
  重新扫描: "Scan again",
  正在扫描: "Scanning",
  "开发环境，一目了然": "Your development environment at a glance",
  "检测冲突、安全切换版本，并让每一次变更都可预览、可恢复。":
    "Detect conflicts, switch versions safely, and preview or restore every change.",
  环境健康度: "Environment health",
  整体状态良好: "Overall status is healthy",
  发现可优化项: "Improvements found",
  等待首次扫描: "Waiting for the first scan",
  查看诊断报告: "View diagnostic report",
  已识别工具: "Detected tools",
  环境冲突: "Environment conflicts",
  待处理变更: "Pending changes",
  快捷操作: "Quick actions",
  安装新工具链: "Install a toolchain",
  从官方源选择版本: "Choose a version from an official source",
  运行环境诊断: "Run diagnostics",
  "只读扫描，不做修改": "Read-only scan; no changes",
  恢复环境备份: "Restore environment backup",
  预览后再应用: "Preview before applying",
  默认工具链: "Default toolchains",
  管理全部: "Manage all",
  尚无扫描结果: "No scan results",
  "启动只读扫描后，这里会显示真实的本机工具链。":
    "Run a read-only scan to show the toolchains installed on this computer.",
  工具链总览: "Toolchain overview",
  "无需扫描即可进入每个工具的独立管理页、填写安装目录和查询官方版本；扫描只负责读取本机状态。":
    "Open any tool manager, choose its install directory, and query official releases without scanning. Scans only read local state.",
  扫描本机状态: "Scan local state",
  "搜索工具…": "Search tools…",
  全部: "All",
  已安装: "Installed",
  有问题: "Issues",
  常用开发工具: "Common development tools",
  "语言运行时、编译工具链和版本控制": "Language runtimes, compilers, and version control",
  "Android 构建工具链": "Android build toolchain",
  其他工具: "Other tools",
  当前默认: "Current default",
  本机版本: "Local versions",
  未扫描: "Not scanned",
  未安装: "Not installed",
  未设置安装目录: "Install directory not set",
  进入独立管理页: "Open tool manager",
  返回工具链: "Back to toolchains",
  环境状态: "Environment status",
  已安装版本: "Installed versions",
  本机已安装版本: "Installed versions",
  当前默认版本: "Current default",
  切换默认: "Set as default",
  "EnvNexus AI 受管": "Managed by EnvNexus AI",
  修复: "Repair",
  卸载: "Uninstall",
  查询官方源: "Query official source",
  刷新版本: "Refresh releases",
  保存路径: "Save path",
  浏览: "Browse",
  正常: "Healthy",
  需关注: "Attention",
  异常: "Error",
  未检测: "Unknown",
  应用与启动: "Application & startup",
  "应用行为、外观与安全边界均保存在 App 数据目录。":
    "Application behavior, appearance, and safety settings are stored in the app data directory.",
  "集中设置关闭、启动、语言和托盘行为。":
    "Configure closing, startup, language, and tray behavior in one compact panel.",
  "Windows 托盘 · 已就绪": "Windows tray · Ready",
  "Windows 托盘 · 正在初始化": "Windows tray · Initializing",
  "双击打开，右键管理工具链、版本和诊断":
    "Double-click to open; right-click to manage tools, versions, and diagnostics",
  点击窗口关闭按钮时: "When the close button is clicked",
  "关闭窗口后驻留系统托盘（不退出）":
    "Keep running in the system tray after closing the window",
  直接退出程序: "Exit the application",
  界面与托盘语言: "Interface and tray language",
  "登录 Windows 后自动启动": "Start after Windows sign-in",
  "写入当前用户的启动项，不需要管理员权限。":
    "Adds a startup entry for the current user; administrator rights are not required.",
  启动后隐藏到托盘: "Start hidden in the tray",
  "下次启动生效，不会触发扫描或 AI 请求。":
    "Takes effect on the next launch and does not trigger scanning or AI requests.",
  隐藏到托盘: "Hide to tray",
  保存设置: "Save settings",
  界面主题: "Interface theme",
  "切换仅影响显示，不影响工具或环境配置。":
    "Themes affect appearance only, not tool or environment settings.",
  数据根目录: "Data root",
  "配置、缓存、日志、备份和下载包统一存放。":
    "Stores configuration, cache, logs, backups, and downloads.",
  更改: "Change",
  应用更新: "Application updates",
  当前版本: "Current version",
  检查更新: "Check for updates",
  "正在检查…": "Checking…",
  确认并更新: "Confirm and update",
  发布说明: "Release notes",
  "AI 分析与修复建议": "AI analysis & repair suggestions",
  现代科技: "Modern Tech",
  赛博朋克: "Cyberpunk",
  日系轻量: "Japanese Light",
  "游戏 HUD": "Game HUD",
  专业极简: "Professional Minimal",
  "Go 全局二进制目录 (GOBIN) 未加入 PATH": "Go global binary directory (GOBIN) is not in PATH",
  "已检测到 Go 与 GOBIN 目录，但该目录不在用户 PATH 中；通过 go install 安装的工具可能无法直接执行。":
    "Go and GOBIN were detected outside User PATH; tools installed via go install may not be runnable directly.",
  "已检测到 Go 与 GOBIN / GOPATH\\bin 目录，但该目录不在用户或系统 PATH 中；通过 go install 安装的工具可能无法直接执行。":
    "Go and GOBIN / GOPATH\\bin were detected outside User/System PATH; tools installed via go install may not be runnable directly.",
  "npm 全局命令目录未加入 PATH": "Global npm bin directory is not in PATH",
  "已检测到 Node.js，但 npm 全局目录不在用户 PATH 中；通过 npm install -g 安装的命令可能无法识别。":
    "Node.js was detected, but the global npm directory is missing from User PATH; global commands from npm install -g may not be recognized.",
  "已检测到 Node.js，但 npm 全局目录不在用户或系统 PATH 中；通过 npm install -g 安装的全局命令（如 pnpm、tsc）可能无法识别。":
    "Node.js was detected, but the global npm directory is missing from User/System PATH; global commands from npm install -g may not be recognized.",
  "预览并将 GOBIN 加入用户 PATH": "Preview adding GOBIN to User PATH",
  "预览并将 npm 全局目录加入用户 PATH": "Preview adding global npm dir to User PATH",
  "将 GOBIN（或 GOPATH\\bin）加入用户级 PATH，使 go install 安装的二进制可直接在终端运行。":
    "Add GOBIN (or GOPATH\\bin) to User PATH so go install binaries can run directly from terminals.",
  "执行后打开新终端运行 where gopls 或 go env GOBIN 验证。":
    "After applying, open a new terminal and run where gopls or go env GOBIN to verify.",
  "查看 Go GOPATH 与 GOBIN": "Check Go GOPATH and GOBIN",
  "将 npm 全局目录（AppData\\Roaming\\npm 或 NPM_CONFIG_PREFIX）加入用户级 PATH。":
    "Add the global npm prefix directory (AppData\\Roaming\\npm or NPM_CONFIG_PREFIX) to User PATH.",
  "执行后打开新终端运行 npm prefix -g 与 where pnpm 验证。":
    "After applying, open a new terminal and run npm prefix -g and where pnpm to verify.",
  "查看 npm 全局前缀": "Check global npm prefix",
};

const japanese: Dictionary = {
  总览: "概要",
  工具链: "ツールチェーン",
  本地服务: "ローカルサービス",
  语言依赖: "言語の依存関係",
  变更中心: "変更センター",
  诊断与日志: "診断とログ",
  命令说明: "コマンド説明",
  设置: "設定",
  开发环境控制台: "開発環境コンソール",
  安全模式已开启: "セーフモード有効",
  仅允许用户级变更: "ユーザー単位の変更のみ",
  数据目录: "データディレクトリ",
  工作区: "ワークスペース",
  开始扫描: "スキャン開始",
  重新扫描: "再スキャン",
  正在扫描: "スキャン中",
  工具链总览: "ツールチェーン一覧",
  全部: "すべて",
  已安装: "インストール済み",
  有问题: "問題あり",
  当前默认: "現在の既定",
  本机版本: "ローカルバージョン",
  未扫描: "未スキャン",
  未安装: "未インストール",
  进入独立管理页: "管理画面を開く",
  返回工具链: "ツールチェーンに戻る",
  环境状态: "環境状態",
  已安装版本: "インストール済みバージョン",
  本机已安装版本: "インストール済みバージョン",
  切换默认: "既定に設定",
  修复: "修復",
  卸载: "アンインストール",
  查询官方源: "公式ソースを照会",
  刷新版本: "バージョン更新",
  保存路径: "パスを保存",
  浏览: "参照",
  应用与启动: "アプリと起動",
  "应用行为、外观与安全边界均保存在 App 数据目录。":
    "アプリの動作、外観、安全設定は App データディレクトリに保存されます。",
  "集中设置关闭、启动、语言和托盘行为。": "終了、起動、言語、トレイ動作をまとめて設定します。",
  "Windows 托盘 · 已就绪": "Windows トレイ · 準備完了",
  "Windows 托盘 · 正在初始化": "Windows トレイ · 初期化中",
  "双击打开，右键管理工具链、版本和诊断":
    "ダブルクリックで開き、右クリックでツール、バージョン、診断を管理",
  点击窗口关闭按钮时: "閉じるボタンを押したとき",
  "关闭窗口后驻留系统托盘（不退出）":
    "ウィンドウを閉じても終了せずシステムトレイに常駐",
  直接退出程序: "アプリを終了",
  界面与托盘语言: "画面とトレイの言語",
  "登录 Windows 后自动启动": "Windows サインイン後に自動起動",
  "写入当前用户的启动项，不需要管理员权限。":
    "現在のユーザーのスタートアップに登録します。管理者権限は不要です。",
  启动后隐藏到托盘: "起動後トレイに隠す",
  "下次启动生效，不会触发扫描或 AI 请求。": "次回起動時に有効になります。スキャンや AI 要求は実行しません。",
  隐藏到托盘: "トレイに隠す",
  保存设置: "設定を保存",
  界面主题: "画面テーマ",
  数据根目录: "データルート",
  应用更新: "アプリ更新",
  当前版本: "現在のバージョン",
  检查更新: "更新を確認",
  "正在检查…": "確認中…",
  确认并更新: "確認して更新",
  发布说明: "リリースノート",
  "AI 分析与修复建议": "AI 分析と修復提案",
};

const korean: Dictionary = {
  总览: "개요",
  工具链: "도구 체인",
  本地服务: "로컬 서비스",
  语言依赖: "언어 종속성",
  变更中心: "변경 센터",
  诊断与日志: "진단 및 로그",
  命令说明: "명령 안내",
  设置: "설정",
  开发环境控制台: "개발 환경 콘솔",
  安全模式已开启: "안전 모드 사용 중",
  仅允许用户级变更: "사용자 수준 변경만 허용",
  数据目录: "데이터 디렉터리",
  工作区: "작업 영역",
  开始扫描: "스캔 시작",
  重新扫描: "다시 스캔",
  正在扫描: "스캔 중",
  工具链总览: "도구 체인 개요",
  全部: "전체",
  已安装: "설치됨",
  有问题: "문제 있음",
  当前默认: "현재 기본값",
  本机版本: "로컬 버전",
  未扫描: "스캔 안 됨",
  未安装: "설치 안 됨",
  进入独立管理页: "관리 화면 열기",
  返回工具链: "도구 체인으로 돌아가기",
  环境状态: "환경 상태",
  已安装版本: "설치된 버전",
  本机已安装版本: "설치된 버전",
  切换默认: "기본값으로 설정",
  修复: "복구",
  卸载: "제거",
  查询官方源: "공식 소스 조회",
  刷新版本: "버전 새로 고침",
  保存路径: "경로 저장",
  浏览: "찾아보기",
  应用与启动: "앱 및 시작",
  "应用行为、外观与安全边界均保存在 App 数据目录。":
    "앱 동작, 모양 및 안전 설정은 앱 데이터 디렉터리에 저장됩니다.",
  "集中设置关闭、启动、语言和托盘行为。": "종료, 시작, 언어 및 트레이 동작을 한곳에서 설정합니다.",
  "Windows 托盘 · 已就绪": "Windows 트레이 · 준비됨",
  "Windows 托盘 · 正在初始化": "Windows 트레이 · 초기화 중",
  "双击打开，右键管理工具链、版本和诊断":
    "두 번 클릭하여 열고, 마우스 오른쪽 버튼으로 도구, 버전 및 진단 관리",
  点击窗口关闭按钮时: "창 닫기 버튼을 클릭할 때",
  "关闭窗口后驻留系统托盘（不退出）":
    "창을 닫아도 종료하지 않고 시스템 트레이에서 계속 실행",
  直接退出程序: "애플리케이션 종료",
  界面与托盘语言: "인터페이스 및 트레이 언어",
  "登录 Windows 后自动启动": "Windows 로그인 후 자동 시작",
  "写入当前用户的启动项，不需要管理员权限。":
    "현재 사용자의 시작 항목에 추가하며 관리자 권한이 필요하지 않습니다.",
  启动后隐藏到托盘: "시작 후 트레이에 숨기기",
  "下次启动生效，不会触发扫描或 AI 请求。": "다음 실행부터 적용되며 스캔 또는 AI 요청을 실행하지 않습니다.",
  隐藏到托盘: "트레이로 숨기기",
  保存设置: "설정 저장",
  界面主题: "인터페이스 테마",
  数据根目录: "데이터 루트",
  应用更新: "앱 업데이트",
  当前版本: "현재 버전",
  检查更新: "업데이트 확인",
  "正在检查…": "확인 중…",
  确认并更新: "확인 후 업데이트",
  发布说明: "릴리스 노트",
  "AI 分析与修复建议": "AI 분석 및 복구 제안",
};

const spanish: Dictionary = {
  // Navigation & Shell
  总览: "Resumen",
  工具链: "Herramientas",
  本地服务: "Servicios",
  语言依赖: "Dependencias",
  变更中心: "Centro de cambios",
  诊断与日志: "Diagnóstico y registros",
  命令说明: "Comandos de terminal",
  设置: "Configuración",
  开发环境控制台: "Consola de entorno de desarrollo",
  安全模式已开启: "Modo seguro activado",
  仅允许用户级变更: "Solo cambios a nivel de usuario",
  数据目录: "Directorio de datos",
  "正在读取…": "Cargando…",
  工作区: "Espacio de trabajo",
  开始扫描: "Iniciar análisis",
  重新扫描: "Analizar de nuevo",
  正在扫描: "Analizando",
  等待版本检查: "Esperando comprobación de versión",
  当前已是最新版本: "Ya estás en la última versión",
  "当前已是最新版本（Web 预览模式）": "Ya estás en la última versión (vista previa web)",
  正在检查新版本: "Buscando nuevas versiones",
  版本检查失败: "Error al comprobar actualizaciones",
  正在准备更新: "Preparando actualización",
  "更新事务正在后台运行，点击查看详情。":
    "La actualización se ejecuta en segundo plano; haz clic para ver los detalles.",

  // Eyebrows & Section Headings (English eyebrows kept or localized cleanly if needed)
  "ENVIRONMENT OVERVIEW": "RESUMEN DEL ENTORNO",
  "QUICK ACTIONS": "ACCIONES RÁPIDAS",
  TOOLCHAINS: "CADENAS DE HERRAMIENTAS",
  ATTENTION: "REQUIERE ATENCIÓN",
  "TOOLCHAIN LIBRARY": "BIBLIOTECA DE HERRAMIENTAS",
  "DEVELOPMENT TOOLS": "HERRAMIENTAS DE DESARROLLO",
  "ANDROID STACK": "PILA DE ANDROID",
  "SHARED ANDROID ROOT": "RAÍZ COMPARTIDA DE ANDROID",
  "DEFAULT INSTALL ROOT": "RAÍZ DE INSTALACIÓN PREDETERMINADA",
  "INSTALLED VERSIONS": "VERSIONES INSTALADAS",
  "OFFICIAL RELEASES": "VERSIONES OFICIALES",
  "CHANGE CENTER": "CENTRO DE CAMBIOS",
  BACKUPS: "COPIAS DE SEGURIDAD",
  DIAGNOSTICS: "DIAGNÓSTICO",
  "VERSION MANAGERS": "GESTORES DE VERSIONES",
  FINDINGS: "HALLAZGOS",
  "OPERATION LOG": "REGISTRO DE OPERACIONES",
  "TERMINAL COMMANDS": "COMANDOS DE TERMINAL",
  "COMMAND DIRECTORY": "DIRECTORIO DE COMANDOS",
  GLOBAL: "COMANDOS GLOBALES",
  PREFERENCES: "PREFERENCIAS",
  "APP BEHAVIOR": "COMPORTAMIENTO DE LA APLICACIÓN",
  APPEARANCE: "APARIENCIA",
  STORAGE: "ALMACENAMIENTO",
  "APPLICATION UPDATE": "ACTUALIZACIÓN DE LA APLICACIÓN",
  "AI ASSIST": "ASISTENCIA CON IA",
  "BACKGROUND TASK": "TAREA EN SEGUNDO PLANO",
  "LOCAL DIAGNOSTIC ENGINE": "MOTOR DE DIAGNÓSTICO LOCAL",
  "ROOT CAUSES": "CAUSAS PROBABLES",
  "THIS COMPUTER": "ESTE EQUIPO",
  RECOMMENDATIONS: "RECOMENDACIONES",
  "COPYABLE COMMANDS": "COMANDOS COPIABLES",
  "AI DIAGNOSTIC ANALYSIS": "ANÁLISIS DE DIAGNÓSTICO CON IA",
  "CONFIRM OPERATION": "CONFIRMAR OPERACIÓN",
  STEPS: "PASOS",
  "ENVIRONMENT DIFF": "DIFERENCIA DEL ENTORNO",

  // Dashboard
  "开发环境，一目了然": "Tu entorno de desarrollo, de un vistazo",
  "检测冲突、安全切换版本，并让每一次变更都可预览、可恢复。":
    "Detecta conflictos, cambia de versión con seguridad y previsualiza o revierte cada cambio.",
  "尚未扫描；EnvNexus AI 不会在启动时自动扫描":
    "Aún no analizado; EnvNexus AI no analiza automáticamente al iniciar",
  环境健康度: "Salud del entorno",
  整体状态良好: "Estado general saludable",
  发现可优化项: "Mejoras detectadas",
  等待首次扫描: "Esperando el primer análisis",
  "点击“开始扫描”读取本机实际环境；启动 App 不会自动扫描。":
    "Haz clic en «Iniciar análisis» para leer el entorno real del equipo; no se analiza automáticamente al iniciar.",
  查看诊断报告: "Ver informe de diagnóstico",
  已识别工具: "Herramientas detectadas",
  环境冲突: "Conflictos de entorno",
  待处理变更: "Cambios pendientes",
  快捷操作: "Acciones rápidas",
  安装新工具链: "Instalar nueva herramienta",
  从官方源选择版本: "Elegir versión desde fuente oficial",
  运行环境诊断: "Ejecutar diagnóstico del entorno",
  "只读扫描，不做修改": "Análisis de solo lectura, sin cambios",
  恢复环境备份: "Restaurar copia de seguridad",
  预览后再应用: "Previsualizar antes de aplicar",
  默认工具链: "Herramientas predeterminadas",
  管理全部: "Gestionar todo",
  尚无扫描结果: "Sin resultados de análisis",
  "启动只读扫描后，这里会显示真实的本机工具链。":
    "Tras iniciar un análisis de solo lectura, aquí aparecerán las herramientas detectadas.",
  需要关注: "Requiere atención",
  全部问题: "Todos los problemas",
  查看: "Ver",

  // Tool cards & categories & health
  正常: "Saludable",
  需关注: "Atención",
  异常: "Error",
  未检测: "Sin analizar",
  运行时: "Entorno de ejecución",
  编译工具链: "Compilación",
  版本控制: "Control de versiones",
  构建工具: "Compilación",
  默认版本: "Versión predeterminada",
  未安装: "No instalada",
  未发现路径: "Ruta no detectada",
  打开详情: "Abrir detalles",
  系统检测: "Detección del sistema",
  "EnvNexus AI 受管": "Gestionado por EnvNexus AI",

  // Tools library
  "扫描会遍历所有本地固定磁盘，验证工具版本并归入对应分类；首次扫描建立索引，后续安装和切换会增量刷新。":
    "El análisis inspecciona los discos locales, verifica versiones y las clasifica; el primer análisis crea el índice y los cambios posteriores lo actualizan de forma incremental.",
  "正在全机扫描…": "Analizando el equipo…",
  扫描整台电脑: "Analizar todo el equipo",
  "搜索工具…": "Buscar herramientas…",
  全部: "Todas",
  已安装: "Instaladas",
  有问题: "Con problemas",
  常用开发工具: "Herramientas de desarrollo comunes",
  "语言运行时、编译工具链和版本控制":
    "Entornos de ejecución, compiladores y control de versiones",
  "Android 构建工具链": "Cadena de compilación Android",
  "SDK、NDK、JDK、Gradle、CMake 与 ADB 共用一个根目录":
    "SDK, NDK, JDK, Gradle, CMake y ADB comparten un directorio raíz",
  其他工具: "Otras herramientas",
  已注册的扩展工具: "Herramientas extendidas registradas",
  "正在读取内置工具目录…": "Cargando catálogo integrado de herramientas…",
  "Android 统一安装根目录": "Directorio raíz unificado de instalación Android",
  "可直接填写或浏览选择；保存后同步到 SDK、NDK、JDK、Gradle、CMake、ADB。":
    "Puedes escribirlo o seleccionarlo; al guardar se sincroniza con SDK, NDK, JDK, Gradle, CMake y ADB.",
  "例如 E:\\Development\\Android": "Ej. E:\\Development\\Android",
  保存路径: "Guardar ruta",
  浏览: "Examinar",
  当前默认: "Predeterminada",
  本机版本: "Versiones locales",
  未扫描: "Sin analizar",
  未设置安装目录: "Directorio de instalación sin configurar",
  进入独立管理页: "Abrir panel de herramienta",
  工具链总览: "Biblioteca de herramientas",
  扫描本机状态: "Analizar estado local",

  // Tool detail
  返回工具链: "Volver a herramientas",
  工具信息不可用: "Información de herramienta no disponible",
  "内置工具目录尚未加载，请稍后返回工具链重试。":
    "El catálogo integrado aún no se ha cargado; vuelve a herramientas e inténtalo de nuevo.",
  环境状态: "Estado del entorno",
  已安装版本: "Versiones instaladas",
  "Android 共用安装根目录": "Directorio raíz compartido de Android",
  "该目录同时用于 SDK、NDK、JDK、Gradle、CMake 与 ADB，修改后会同步到整个 Android 分组。":
    "Este directorio se usa para SDK, NDK, JDK, Gradle, CMake y ADB; modificarlo actualiza todo el grupo Android.",
  "选择结果保存在 EnvNexus AI 数据目录中；以后安装该工具的新版本会自动使用此根目录。":
    "La ruta se guarda en el directorio de datos de EnvNexus AI; las futuras instalaciones usarán esta raíz.",
  "Maven 运行需要 JDK。安装前会检查可用的 Java 环境。":
    "Maven requiere un JDK para ejecutarse. Antes de instalar se comprobará el entorno Java disponible.",
  "管理 Java / JDK": "Gestionar Java / JDK",
  本机已安装版本: "Versiones instaladas en el equipo",
  当前默认版本: "Versión predeterminada",
  切换默认: "Establecer predeterminada",
  修复: "Reparar",
  卸载: "Desinstalar",
  "本次扫描没有发现该工具的已安装版本。":
    "No se encontraron versiones instaladas de esta herramienta en el último análisis.",
  "尚未扫描本机状态；仍可在上方设置目录并在右侧查询官方版本。":
    "Aún no se ha analizado el estado local; puedes configurar el directorio arriba y consultar versiones oficiales a la derecha.",
  官方发布版本: "Versiones oficiales",
  "查询中…": "Consultando…",
  刷新版本: "Actualizar lista",
  查询官方源: "Consultar fuente oficial",
  "默认展示全部发布版本；每个版本会注明安装支持情况。安装完成后仍需确认默认版本计划以配置环境变量。":
    "Se muestran todas las versiones publicadas con su compatibilidad de instalación. Tras instalar, deberás confirmar el plan de activación para configurar las variables de entorno.",
  "点击“查询官方源”获取实时版本；安装前请先设置页面上方的默认安装目录。":
    "Haz clic en «Consultar fuente oficial» para obtener versiones; configura antes el directorio de instalación arriba.",
  版本关键词: "Filtro de versión",
  "搜索版本、通道或架构…": "Buscar versión, canal o arquitectura…",
  发布类型: "Canal",
  稳定版: "Estable",
  预览版: "Preliminar",
  历史归档: "Archivo histórico",
  排序: "Ordenar",
  "版本：新到旧": "Versión: más reciente primero",
  "版本：旧到新": "Versión: más antigua primero",
  "发布日期：新到旧": "Fecha: más reciente primero",
  "发布日期：旧到新": "Fecha: más antigua primero",
  仅可安装: "Solo instalables",
  "没有符合条件的版本，请调整关键词或筛选。":
    "No hay versiones que coincidan; ajusta la búsqueda o los filtros.",
  重置筛选: "Restablecer filtros",
  发布日期未知: "Fecha de publicación desconocida",
  生成安装计划: "Generar plan de instalación",
  请先在页面上方设置安装目录: "Configura primero el directorio de instalación arriba",
  安装前获取校验值: "El checksum se obtiene antes de instalar",
  官方未提供校验值: "Sin checksum oficial",
  暂不可安装: "No instalable",
  安装: "Instalar",
  先设置目录: "Configurar ruta",
  官方发布页: "Notas de la versión",
  当前发行包尚不支持自动安装:
    "Este paquete no admite instalación automática todavía",
  "无 Windows 安装包": "Sin instalador para Windows",

  // Change center
  "所有持久化操作都先生成差异，再由你明确确认。":
    "Toda operación persistente genera primero una vista previa de diferencias para tu confirmación.",
  当前没有待确认变更: "No hay cambios pendientes de confirmación",
  "安装、切换版本或修复环境时，PATH 和环境变量差异会出现在这里。":
    "Al instalar, cambiar de versión o reparar el entorno, las diferencias en PATH y variables aparecerán aquí.",
  生成计划: "Generar plan",
  差异预览: "Vista previa",
  备份: "Copia de seguridad",
  执行与验证: "Ejecutar y verificar",
  环境备份: "Copias de seguridad",
  刷新: "Actualizar",
  每次用户环境写入前自动创建:
    "Se crea automáticamente antes de modificar el entorno de usuario",
  预览恢复: "Previsualizar restauración",
  "尚无环境备份；未执行过持久化修改是正常状态。":
    "Aún no hay copias de seguridad; es normal si no se han aplicado cambios persistentes.",

  // Diagnostics & logs
  "本地规则引擎始终分析版本、PATH、环境变量和版本管理器；配置 AI 后可在本地安全结论之上增强分析。":
    "El motor de reglas local analiza versiones, PATH, variables y gestores; al configurar una IA puedes ampliar el análisis sobre esa base segura.",
  导出完整报告: "Exportar informe completo",
  版本管理器感知: "Detección de gestores de versiones",
  "本次扫描未发现 pyenv、NVM、fnm、Volta、rustup、Jabba 或 goenv。":
    "No se detectaron pyenv, NVM, fnm, Volta, rustup, Jabba ni goenv en este análisis.",
  "尚未手动扫描，暂时没有版本管理器信息。":
    "Aún no se ha realizado un análisis manual; no hay información de gestores de versiones.",
  "EnvNexus AI 本地规则引擎": "Motor de reglas local de EnvNexus AI",
  尚无诊断结果: "Aún no hay resultados de diagnóstico.",
  操作记录: "Registro de operaciones",
  尚未记录持久化操作: "Aún no se han registrado operaciones persistentes",
  本地分析与建议: "Análisis y consejos locales",
  生成修复计划: "Generar plan de reparación",
  打开工具详情: "Abrir detalle de herramienta",
  "系统级，仅提供处理方案": "Nivel de sistema; solo guía manual",
  需要人工判断: "Requiere revisión manual",
  分析中: "Analizando",
  "AI 增强分析": "Análisis con IA",
  "配置 AI": "Configurar IA",

  // Commands page
  工具命令说明: "Referencia de comandos de terminal",
  "安装一次命令脚本后，可在任意新开的 CMD 或 PowerShell 中直接管理各工具。":
    "Tras habilitar los scripts una vez, podrás gestionar cada herramienta directamente desde cualquier nueva ventana de CMD o PowerShell.",
  "用户 PATH 已启用": "Habilitado en PATH de usuario",
  "尚未加入用户 PATH": "Aún no añadido al PATH de usuario",
  命令脚本目录: "Directorio de scripts de comandos",
  "脚本调用同一个 EnvNexus AI 主程序。PATH 变更会先显示差异、备份与确认计划。":
    "Los scripts invocan el mismo ejecutable principal de EnvNexus AI. Los cambios en PATH muestran diferencias, copia de seguridad y confirmación previa.",
  "例如 E:\\Environment\\EnvNexusAICommands":
    "Ej. E:\\Environment\\EnvNexusAICommands",
  保存目录: "Guardar directorio",
  正在检查命令状态: "Comprobando estado de comandos",
  "如需更换目录，请先从用户 PATH 停用当前目录，避免新旧命令同时生效。":
    "Para cambiar de directorio, desactiva primero el actual del PATH de usuario para evitar conflictos entre comandos.",
  "重新生成 / 修复脚本": "Regenerar / reparar scripts",
  "从用户 PATH 停用": "Desactivar del PATH de usuario",
  生成并启用命令: "Generar y habilitar comandos",
  "启用后请关闭并重新打开终端。":
    "Cierra y vuelve a abrir la terminal después de habilitarlos.",
  全局命令: "Comandos globales",
  列出全部支持工具和当前保存的安装目录:
    "Lista todas las herramientas compatibles y sus directorios configurados",
  "手动扫描 PATH、版本管理器和已保存的工具目录，并保存快照":
    "Analiza manualmente PATH, gestores y directorios configurados y guarda una instantánea",
  读取上次快照中的诊断: "Lee los diagnósticos de la última instantánea",
  "预览诊断修复；追加": "Previsualiza la reparación; añade",
  后确认执行: "para confirmar y ejecutar",
  "命令脚本不保存工具目录。之后修改目录时，":
    "Los scripts no guardan los directorios de herramientas. Si cambias un directorio,",
  和: "y",
  "会读取最新设置；": "leerán la configuración actual;",
  "读取上次扫描快照，如目录内容有变化请手动执行":
    "lee la última instantánea; si cambia el contenido del directorio, ejecuta",
  "。": ".",
  已安装版本与当前默认版本: "Versiones instaladas y versión predeterminada actual",
  查询官方可安装版本: "Consulta versiones oficiales instalables",
  查看管理目录: "Muestra el directorio gestionado",
  设置管理目录: "Establece el directorio gestionado",
  "预览安装；加": "Previsualiza la instalación; añade",
  执行: "para ejecutar",
  预览默认版本切换: "Previsualiza el cambio de versión predeterminada",
  预览受管版本修复: "Previsualiza la reparación de la versión gestionada",
  预览受管版本卸载: "Previsualiza la desinstalación de la versión gestionada",
  "执行规则：": "Regla de ejecución:",
  "list/versions/diagnose 不修改环境；install/use/repair/uninstall 默认只显示计划，必须追加":
    "list/versions/diagnose no modifican el entorno; install/use/repair/uninstall solo muestran el plan por defecto y requieren",
  "才执行。系统级 PATH 与 HKLM 始终不在命令脚本的写入范围。":
    "para ejecutarse. El PATH del sistema y HKLM quedan siempre fuera de alcance.",

  // Settings
  "应用行为、外观与安全边界均保存在 App 数据目录。":
    "El comportamiento, la apariencia y los límites de seguridad se guardan en el directorio de datos de la aplicación.",
  应用与启动: "Aplicación e inicio",
  "集中设置关闭、启动、语言和托盘行为。":
    "Configura el cierre, inicio automático, idioma y comportamiento de la bandeja.",
  "Windows 托盘 · 已就绪": "Bandeja de Windows · Lista",
  "Windows 托盘 · 正在初始化": "Bandeja de Windows · Inicializando",
  "双击打开，右键管理工具链、版本和诊断":
    "Doble clic para abrir; clic derecho para gestionar herramientas, versiones y diagnósticos",
  点击窗口关闭按钮时: "Al hacer clic en el botón de cerrar",
  "关闭窗口后驻留系统托盘（不退出）":
    "Mantener en la bandeja del sistema al cerrar la ventana (sin salir)",
  直接退出程序: "Salir de la aplicación directamente",
  界面与托盘语言: "Idioma de interfaz y bandeja",
  "登录 Windows 后自动启动": "Iniciar automáticamente al iniciar sesión en Windows",
  "写入当前用户的启动项，不需要管理员权限。":
    "Se registra en el inicio del usuario actual; no requiere permisos de administrador.",
  启动后隐藏到托盘: "Iniciar minimizado en la bandeja",
  "下次启动生效，不会触发扫描或 AI 请求。":
    "Se aplica en el próximo inicio; no dispara análisis ni peticiones a la IA.",
  隐藏到托盘: "Minimizar a la bandeja",
  保存设置: "Guardar configuración",
  界面主题: "Tema de interfaz",
  "切换仅影响显示，不影响工具或环境配置。":
    "El cambio solo afecta a la apariencia visual, no a las herramientas ni al entorno.",
  现代科技: "Tecnología moderna",
  "薄荷青 HUD 与数据仪表": "HUD cian menta y panel de telemetría",
  赛博朋克: "Cyberpunk",
  "霓虹紫、扫描线与锐角": "Neón violeta, líneas de escaneo y ángulos definidos",
  日系轻量: "Ligero japonés",
  "雾白与朱砂红": "Blanco niebla y rojo bermellón",
  "游戏 HUD": "HUD de juego",
  "黑橙霓虹、蜂窝与六边形战术框": "Neón negro-naranja, panal y marcos tácticos",
  专业极简: "Minimalista profesional",
  "中性灰与克制蓝": "Gris neutro y azul sobrio",
  数据根目录: "Directorio raíz de datos",
  "配置、缓存、日志、备份和下载包统一存放。":
    "Almacena configuración, caché, registros, copias de seguridad y descargas.",
  更改: "Cambiar",

  // App updater
  应用更新: "Actualización de la aplicación",
  "程序启动时自动连接 GitHub Releases 检查版本；点击更新后会自动续传下载、校验签名、安全替换并重启，失败时恢复旧版本。":
    "Al iniciar busca versiones en GitHub Releases; al actualizar descarga con reanudación, verifica la firma, reemplaza de forma segura y reinicia con reversión ante fallos.",
  检查更新: "Buscar actualizaciones",
  "正在检查…": "Buscando…",
  自动更新: "Actualizar automáticamente",
  "正在等待启动检查；更新元数据来自 GitHub Releases，安装前由内置公钥验证签名。":
    "Esperando comprobación inicial; los metadatos proceden de GitHub Releases y la firma se valida con la clave pública integrada.",
  "安装版会静默覆盖原安装目录；便携版会在原路径自替换。更新包校验失败不会安装，启动失败会自动恢复旧主程序。":
    "La versión instalada sobrescribe silenciosamente el directorio original; la portátil se reemplaza en su ruta. Si falla la verificación o el arranque, se restaura la versión anterior.",
  "当前已经是最新版本。": "Ya estás ejecutando la última versión.",
  "当前已经是最新版本（Web 预览模式）。":
    "Ya estás ejecutando la última versión (modo de vista previa web).",
  "正在启动检查 GitHub Releases…": "Comprobando GitHub Releases al iniciar…",
  "正在连接 GitHub Releases…": "Conectando con GitHub Releases…",
  准备事务: "Preparando transacción",
  下载更新包: "Descargando paquete",
  自动续传: "Reanudando descarga",
  "SHA-256 与签名校验": "Verificando SHA-256 y firma",
  安全替换已就绪: "Reemplazo seguro listo",
  退出并替换: "Cerrando y reemplazando",
  等待: "En espera",
  处理中: "Procesando",

  // AI Settings
  "AI 分析与修复建议": "Análisis con IA y sugerencias de reparación",
  "支持 OpenAI、Claude、Kimi、DeepSeek、GLM、Grok、Qwen、Gemini 和第三方兼容服务。AI 只分析用户主动发送的单条诊断，不直接修改环境。":
    "Compatible con OpenAI, Claude, Kimi, DeepSeek, GLM, Grok, Qwen, Gemini y servicios compatibles. La IA solo analiza el diagnóstico que envíes manualmente y nunca modifica el entorno.",
  "正在读取 AI 厂商配置…": "Cargando configuración de proveedores de IA…",
  "密钥已保存 · 未选择模型": "Clave guardada · Sin modelo",
  未配置: "Sin configurar",
  "此处只编辑并保存该厂商自己的 URL、协议、密钥和模型。":
    "Aquí solo se edita y guarda la URL, protocolo, clave y modelo de este proveedor.",
  当前使用中: "Activo actualmente",
  配置有效: "Configuración válida",
  配置未完成: "Configuración incompleta",
  显示名称: "Nombre visible",
  "API 协议": "Protocolo API",
  "API 基础 URL": "URL base de la API",
  "API Key": "Clave API",
  "已使用 Windows DPAPI 加密保存；留空表示不更换":
    "Guardada y cifrada; déjalo vacío para mantener la actual",
  "输入 API Key": "Introduce la clave API",
  保存连接: "Guardar conexión",
  保存并远程获取模型: "Guardar y obtener modelos",
  "设为当前 AI": "Usar como IA activa",
  删除密钥: "Eliminar clave",
  "密钥由当前 Windows 用户的 DPAPI 加密，前端不会读回明文。":
    "La clave se protege localmente y el frontend no la vuelve a leer en texto plano.",
  "保存后才会连接厂商；EnvNexus AI 不会在启动时请求 AI。":
    "Solo se conecta tras guardar; EnvNexus AI nunca envía peticiones de IA al iniciar.",
  用于诊断的模型: "Modelo para diagnóstico",
  请先保存连接并远程获取模型: "Guarda la conexión y obtén los modelos primero",
  "手动模型 ID（厂商未提供模型列表接口时使用）":
    "ID de modelo manual (si el proveedor no ofrece listado)",
  "例如 qwen-plus、glm-4.6、第三方部署 ID":
    "Ej. qwen-plus, glm-4.6 o ID de despliegue personalizado",
  "保存模型 ID": "Guardar ID de modelo",
  "发送边界": "Límite de envío",
  "：只有点击某条诊断的“AI 分析”并再次确认后，标题、描述、证据路径和已识别版本管理器才会发送到所选服务。API Key 不会包含在提示词中。":
    ": solo tras hacer clic en «Análisis con IA» y confirmar se enviarán título, descripción, rutas de evidencia y gestores detectados. La clave API nunca se incluye.",
  "智谱 GLM": "Zhipu GLM",
  "阿里云百炼 / Qwen": "Alibaba Bailian / Qwen",
  第三方兼容服务: "Servicio compatible de terceros",

  // Overlays & Modals
  "正在后台启动任务…": "Iniciando tarea en segundo plano…",
  查看进度: "Ver progreso",
  "本地规则始终可用；只有可唯一判断、仅修改用户环境且能备份回滚的项目才提供一键修复。":
    "Las reglas locales están siempre disponibles; solo se ofrece reparación rápida en elementos inequívocos, de nivel usuario y reversibles.",
  没有额外项目: "No hay elementos adicionales.",
  "没有额外项目。": "No hay elementos adicionales.",
  复制: "Copiar",
  预览并一键修复用户环境: "Previsualizar y reparar entorno de usuario",
  预览一键修复: "Previsualizar reparación rápida",
  "涉及系统级配置，EnvNexus AI 不会直接执行":
    "Implica configuración del sistema; EnvNexus AI no la ejecutará directamente",
  任何写入仍需差异预览与确认:
    "Cualquier cambio requiere vista previa y confirmación",
  关闭: "Cerrar",
  "AI 输出仅作为处理建议；可执行修复仍必须使用 EnvNexus AI 的本地差异计划。":
    "La salida de la IA es solo orientativa; cualquier reparación ejecutable debe usar el plan de diferencias local de EnvNexus AI.",
  "AI 未执行任何环境变更": "La IA no ha aplicado ningún cambio al entorno",
  "安装已完成。确认本计划后配置 PATH 和相关环境变量；选择“仅保留安装”可稍后配置。":
    "Instalación completada. Confirma este plan para configurar PATH y variables de entorno, o elige «Conservar solo instalación» para hacerlo más tarde.",
  当前计划被安全边界阻止: "Plan bloqueado por los límites de seguridad",
  "系统 PATH 会遮蔽用户版本；本版本不擅自修改系统级配置。":
    "El PATH del sistema oculta la versión de usuario; esta versión no modifica ajustes del sistema sin permiso.",
  不修改环境变量: "Sin cambios en las variables de entorno",
  用户级: "Usuario",
  系统级: "Sistema",
  仅保留安装: "Conservar solo instalación",
  取消: "Cancelar",
  确认并执行: "Confirmar y ejecutar",
  "可继续使用应用或最小化到托盘；退出应用会中止任务":
    "Puedes seguir usando la app o minimizarla; cerrarla cancelará la tarea",
  后台运行: "Ejecutar en segundo plano",

  // Interactive prompts, alerts, validation errors & notices
  "请输入命令脚本保存目录。":
    "Introduce el directorio para guardar los scripts de comandos.",
  "请输入模型 ID。": "Introduce un ID de modelo.",
  "删除该厂商由 Windows DPAPI 加密保存的 API Key？":
    "¿Eliminar la clave API cifrada guardada para este proveedor?",
  "AI API Key 已删除。": "Clave API de IA eliminada.",
  "命令已复制到剪贴板。": "Comando copiado al portapapeles.",
  "请复制下面的命令：": "Copia el comando siguiente:",
  "请先保存 AI URL 与 API Key，远程获取并选择模型。":
    "Guarda primero la URL de la API, la clave API y selecciona un modelo.",
  "请输入 Android 工具链根目录。":
    "Introduce el directorio raíz de herramientas Android.",
  "请输入该工具的默认安装根目录。":
    "Introduce el directorio raíz de instalación predeterminado de la herramienta.",
  "请先在工具详情页上方设置默认安装目录。":
    "Configura primero el directorio de instalación predeterminado en la parte superior.",
  "版本信息已失效，请刷新官方版本列表。":
    "La información de la versión ha caducado; actualiza la lista oficial.",
  "安装已完成；尚未应用环境变量。需要启用时，请在已安装版本中点击“切换默认”。":
    "Instalación completada; aún no se han aplicado variables de entorno. Haz clic en «Establecer predeterminada» cuando quieras activarla.",
  "设置已保存：关闭窗口后应用会驻留系统托盘，不会退出。":
    "Configuración guardada: al cerrar la ventana la aplicación permanecerá en la bandeja del sistema.",
  "应用与启动设置已保存，界面和托盘菜单已刷新。":
    "Preferencias guardadas; la interfaz y el menú se han actualizado.",
  "EnvNexus AI 正在后台运行；双击或右键托盘图标可以恢复。":
    "EnvNexus AI se ejecuta en segundo plano; haz doble clic o clic derecho en el icono de la bandeja para restaurar.",
  "操作已完成，正在刷新本机状态并准备后续计划…":
    "Operación completada; actualizando el estado local y preparando el plan siguiente…",
  "新版本已成功启动，旧版本备份和更新安装包正在自动清理。":
    "Nueva versión iniciada correctamente; se están limpiando las copias y el instalador anterior.",
  "请输入 EnvNexus AI 命令脚本保存目录：":
    "Introduce el directorio para los scripts de comandos de EnvNexus AI:",
  "选择 EnvNexus AI 命令脚本保存目录":
    "Seleccionar directorio de scripts de comandos de EnvNexus AI",
  "请输入统一 Android 开发环境根目录：":
    "Introduce el directorio raíz unificado del entorno Android:",
  "选择统一 Android 开发环境根目录":
    "Seleccionar directorio raíz unificado del entorno Android",
  "请输入 Android 工具链共用根目录：":
    "Introduce el directorio raíz compartido de herramientas Android:",
  "选择 Android 工具链共用根目录":
    "Seleccionar directorio raíz compartido de herramientas Android",
  "请输入该工具的默认安装根目录：":
    "Introduce el directorio raíz de instalación predeterminado:",
  "选择该工具的默认安装根目录":
    "Seleccionar directorio raíz de instalación predeterminado",
  "导出 EnvNexus AI 诊断报告": "Exportar informe de diagnóstico de EnvNexus AI",
  "请输入 EnvNexus AI 数据根目录：":
    "Introduce el directorio raíz de datos de EnvNexus AI:",
  "选择 EnvNexus AI 数据根目录":
    "Seleccionar directorio raíz de datos de EnvNexus AI",

  // Backend & diagnostics common strings
  "windows (Web 预览)": "Windows (Vista previa web)",
  "环境变量只影响新启动的终端和应用，已打开的进程不会被改写。":
    "Las variables de entorno solo afectan a nuevas terminales y aplicaciones; los procesos ya abiertos no cambian.",
  "备份当前用户级环境变量": "Hacer copia de seguridad de las variables de usuario actuales",
  "广播 Windows 环境已变更并回读验证":
    "Notificar cambio de entorno en Windows y verificar lectura",
  "广播环境变量变更并校验": "Notificar cambio de entorno y verificar",
  "检查安装清单与可执行文件完整性":
    "Comprobar manifiesto e integridad de los ejecutables",
  "从用户级 PATH 移除命令目录":
    "Eliminar el directorio de comandos del PATH de usuario",
  "将命令目录加入用户级 PATH":
    "Añadir el directorio de comandos al PATH de usuario",
  "恢复前先备份当前用户级环境变量":
    "Respaldar las variables de usuario actuales antes de restaurar",
  "写回备份快照中的用户变量":
    "Restaurar las variables de usuario desde la copia de seguridad",
  "应用最小风险用户环境修复":
    "Aplicar reparación de entorno de usuario de mínimo riesgo",
  "仅清理已验证的冗余/失效用户级环境变量，不修改系统级 PATH。":
    "Limpia únicamente entradas duplicadas o inválidas verificadas en el entorno de usuario, sin tocar el PATH del sistema.",
  "校验官方 SHA-256 哈希值": "Verificar hash SHA-256 oficial",
  "操作已安全应用。": "Operación aplicada de forma segura.",
  "已从备份快照恢复用户级环境变量。":
    "Variables de entorno de usuario restauradas desde la copia de seguridad.",
  "Web 预览模式下无需下载原生安装包。":
    "En el modo de vista previa web no es necesario descargar el instalador nativo.",
  "JAVA_HOME 与 PATH 中的默认 java.exe 不一致":
    "JAVA_HOME no coincide con el java.exe predeterminado en PATH",
  "当前用户变量 JAVA_HOME 指向旧版 JDK 目录，而 PATH 优先命中了 jdk-21.0.5\\bin。":
    "La variable de usuario JAVA_HOME apunta a un JDK antiguo, mientras que PATH resuelve primero jdk-21.0.5\\bin.",
  "用户 PATH 中存在重复目录条目":
    "Entradas duplicadas detectadas en el PATH de usuario",
  "检测到重复的 Node.js 目录项，建议保留首次出现的顺序并清理后续重复条目。":
    "Se detectó una ruta duplicada de Node.js; se recomienda conservar la primera aparición y limpiar las repeticiones.",
  "用户 PATH 中包含不存在的历史目录":
    "El PATH de usuario contiene un directorio obsoleto inexistente",
  "已检测到失效的构建工具路径，保留它会导致终端解析命令变慢。":
    "Se detectó una ruta de herramienta de compilación inexistente; conservarla ralentiza la resolución de comandos.",
  "保留首次出现的目录顺序，移除后续重复的用户 PATH 条目。":
    "Conserva la primera aparición en orden y elimina las entradas repetidas en el PATH de usuario.",
  "保留首次出现的目录顺序，移除后续完全重复的用户 PATH 条目。":
    "Conserva la primera aparición en orden y elimina las entradas repetidas en el PATH de usuario.",
  "执行后打开新终端运行 where node 确认命令解析顺序。":
    "Tras aplicarlo, abre una terminal nueva y ejecuta «where node» para confirmar el orden de resolución.",
  "移除磁盘上已不存在的陈旧用户 PATH 条目，减少命令查找延迟。":
    "Elimina las entradas obsoletas del PATH de usuario que ya no existen en disco.",
  "若目录位于外接磁盘，请先挂载盘符后再决定是否清理。":
    "Si el directorio pertenece a una unidad externa, móntala antes de decidir si limpiarlo.",
  "将用户变量 JAVA_HOME 与 PATH 中的首选 JDK 根目录保持一致。":
    "Alinea la variable de usuario JAVA_HOME con el directorio raíz del JDK preferido en PATH.",
  "或在 Java / JDK 管理页选择目标 JDK 并点击“切换默认”以同步更新。":
    "También puedes seleccionar el JDK deseado en «Java / JDK» y pulsar «Establecer predeterminada».",
  "核对相关工具的安装目录与当前用户 PATH 顺序。":
    "Verifica el directorio de instalación de la herramienta y el orden actual del PATH de usuario.",
  "查看当前用户 PATH 解析顺序": "Ver el orden actual del PATH de usuario",
  "检查当前 JAVA_HOME 与 java.exe": "Comprobar JAVA_HOME y java.exe actuales",
  "系统级变量 (HKLM) 与版本管理器 shim 目录受安全边界保护，不会被自动覆盖。":
    "Las variables del sistema (HKLM) y los shims de gestores de versiones están protegidos y no se sobrescriben automáticamente.",
  "AI 厂商配置不存在": "El proveedor de IA no existe",
  "请先保存 API Key 并选择模型后再激活":
    "Guarda primero la clave API y selecciona un modelo antes de activarlo",
  "请先填写并保存该厂商的 API Key":
    "Introduce y guarda primero la clave API de este proveedor",
  "AI API URL 必须使用 HTTPS，避免密钥明文传输":
    "La URL de la API de IA debe usar HTTPS para proteger la clave",
  "请先在设置中配置并启用 AI 厂商与模型":
    "Configura y activa un proveedor de IA y un modelo en Configuración",
  "未返回可用模型": "No se devolvieron modelos disponibles",
  "AI 服务未返回文本内容": "El servicio de IA no devolvió contenido de texto",
  "未找到指定环境备份": "No se encontró la copia de seguridad indicada",
  "操作计划不存在或确认令牌无效":
    "El plan de operación no existe o el token de confirmación no es válido",
  "校验完成，正在退出并执行静默覆盖安装…":
    "Verificación completada; cerrando y ejecutando instalación silenciosa…",
  "校验完成，正在退出并原路径替换便携版…":
    "Verificación completada; cerrando y reemplazando la versión portátil…",
  "检测到用户级环境变量配置存在潜在冲突或冗余条目。":
    "Se detectaron posibles conflictos o entradas redundantes en las variables de entorno de usuario.",
  "Python.org Official Releases": "Versiones oficiales de Python.org",
  "Node.js Official Distribution": "Distribución oficial de Node.js",
  "Go Official Downloads": "Descargas oficiales de Go",
  "Go 全局二进制目录 (GOBIN) 未加入 PATH":
    "El directorio binario global de Go (GOBIN) no está en PATH",
  "已检测到 Go 与 GOBIN 目录，但该目录不在用户 PATH 中；通过 go install 安装的工具可能无法直接执行。":
    "Se detectaron Go y GOBIN, pero la carpeta no está en el PATH de usuario; las herramientas instaladas con «go install» podrían no ejecutarse directamente.",
  "已检测到 Go 与 GOBIN / GOPATH\\bin 目录，但该目录不在用户或系统 PATH 中；通过 go install 安装的工具可能无法直接执行。":
    "Se detectaron Go y GOBIN / GOPATH\\bin, pero la carpeta no está en el PATH de usuario ni del sistema; las herramientas instaladas con «go install» podrían no ejecutarse directamente.",
  "npm 全局命令目录未加入 PATH":
    "El directorio global de comandos npm no está en PATH",
  "已检测到 Node.js，但 npm 全局目录不在用户 PATH 中；通过 npm install -g 安装的命令可能无法识别。":
    "Se detectó Node.js, pero el directorio global de npm no está en el PATH de usuario; los comandos globales instalados con «npm install -g» podrían no reconocerse.",
  "已检测到 Node.js，但 npm 全局目录不在用户或系统 PATH 中；通过 npm install -g 安装的全局命令（如 pnpm、tsc）可能无法识别。":
    "Se detectó Node.js, pero el directorio global de npm no está en el PATH de usuario ni del sistema; los comandos globales instalados con «npm install -g» podrían no reconocerse.",
  "预览并将 GOBIN 加入用户 PATH":
    "Previsualizar y añadir GOBIN al PATH de usuario",
  "预览并将 npm 全局目录加入用户 PATH":
    "Previsualizar y añadir el directorio global npm al PATH",
  "将 GOBIN（或 GOPATH\\bin）加入用户级 PATH，使 go install 安装的二进制可直接在终端运行。":
    "Añade GOBIN (o GOPATH\\bin) al PATH de usuario para ejecutar directamente los binarios instalados con «go install».",
  "执行后打开新终端运行 where gopls 或 go env GOBIN 验证。":
    "Tras aplicarlo, abre una terminal nueva y ejecuta «where gopls» o «go env GOBIN» para comprobarlo.",
  "查看 Go GOPATH 与 GOBIN": "Comprobar GOPATH y GOBIN de Go",
  "将 npm 全局目录（AppData\\Roaming\\npm 或 NPM_CONFIG_PREFIX）加入用户级 PATH。":
    "Añade el directorio global de npm (AppData\\Roaming\\npm o NPM_CONFIG_PREFIX) al PATH de usuario.",
  "执行后打开新终端运行 npm prefix -g 与 where pnpm 验证。":
    "Tras aplicarlo, abre una terminal nueva y ejecuta «npm prefix -g» y «where pnpm» para comprobarlo.",
  "查看 npm 全局前缀": "Comprobar prefijo global de npm",
};

const spanishPatterns: PatternEntry[] = [
  [/^发现新版本\s+(.+)$/, (v) => `Nueva versión disponible: ${v}`],
  [
    /^当前版本\s+(.+?)，点击进入设置更新。$/,
    (v) => `Versión actual ${v}; haz clic para ir a Configuración y actualizar.`,
  ],
  [
    /^更新进度\s+(.+?)%，点击查看详情。$/,
    (p) => `Progreso de actualización ${p}%; haz clic para ver los detalles.`,
  ],
  [
    /^当前版本\s+(.+?)，正在连接 GitHub Releases。$/,
    (v) => `Versión actual ${v}; conectando con GitHub Releases.`,
  ],
  [
    /^当前版本\s+(.+?)，点击进入设置重试。$/,
    (v) => `Versión actual ${v}; haz clic para ir a Configuración y reintentar.`,
  ],
  [
    /^上次扫描\s+(.+?)\s+·\s+环境已变更，等待手动重扫$/,
    (d) =>
      `Último análisis ${d} · El entorno cambió; esperando reanálisis manual`,
  ],
  [/^上次扫描\s+(.+)$/, (d) => `Último análisis ${d}`],
  [
    /^(\d+)\s+个问题需要确认，未对系统执行任何修改。$/,
    (n) =>
      `${n} problema(s) por revisar; no se ha realizado ningún cambio en el sistema.`,
  ],
  [/^(\d+)\s+个已安装版本$/, (n) => `${n} versión(es) instalada(s)`],
  [/^(\d+)\s+个工具$/, (n) => `${n} herramienta(s)`],
  [
    /^(.+?)\s+·\s+独立工具管理页$/,
    (cat) =>
      `${spanish[cat] ?? cat} · Página de gestión de herramienta`,
  ],
  [
    /^(.+?)\s+默认安装根目录$/,
    (name) => `Directorio raíz de instalación predeterminado de ${name}`,
  ],
  [/^例如\s+(.+)$/, (p) => `Ej. ${p}`],
  [
    /^显示\s+(\d+)\s+\/\s+共\s+(\d+)\s+个版本\s+·\s+(\d+)\s+个可安装$/,
    (f, t, i) => `Mostrando ${f} de ${t} versiones · ${i} instalables`,
  ],
  [
    /^(.+?)\s+·\s+本地缓存，过期后后台更新$/,
    (src) =>
      `${spanish[src] ?? src.replace(/\s+Official Releases$/, " (Versiones oficiales)")} · Caché local; se actualiza en segundo plano al expirar`,
  ],
  [/^(.+?)\s+Official Releases$/, (name) => `Versiones oficiales de ${name}`],
  [/^校验值[:：]\s*(.+)$/, (h) => `Checksum: ${h}`],
  [/^校验值\s+(.+)$/, (h) => `Checksum ${h}`],
  [/^([+-]\s+)?(.+?)\s+\(重复项\)$/, (prefix = "", p) => `${prefix}${p} (duplicado)`],
  [/^(.+?)\s+\(出现\s+(\d+)\s+次\)$/, (p, n) => `${p} (aparece ${n} veces)`],
  [/^(\d+)\s+个用户变量$/, (n) => `${n} variables de usuario`],
  [/^(\d+)\s+个已识别$/, (n) => `${n} detectado(s)`],
  [
    /^管理\s+(.+?)\s+·\s+当前\s+(.+)$/,
    (tools, ver) => `Gestiona ${tools} · Actual ${ver}`,
  ],
  [/^管理\s+(.+)$/, (tools) => `Gestiona ${tools}`],
  [
    /^本地规则\s+\+\s+(.+?)\s+\/\s+(.+)$/,
    (name, model) => `Reglas locales + ${name} / ${model}`,
  ],
  [/^(\d+)\s+项发现$/, (n) => `${n} hallazgo(s)`],
  [
    /^(\d+)\/(\d+)\s+个脚本已生成\s+·\s+脚本完整$/,
    (a, b) => `${a}/${b} scripts generados · Scripts completos`,
  ],
  [/^(\d+)\/(\d+)\s+个脚本已生成$/, (a, b) => `${a}/${b} scripts generados`],
  [/^当前版本\s+·\s+安装版$/, () => "Versión actual · Instalador"],
  [/^当前版本\s+·\s+便携版$/, () => "Versión actual · Portátil"],
  [/^发现 EnvNexus AI\s+(.+)$/, (v) => `Se encontró EnvNexus AI ${v}`],
  [/^当前使用\s+·\s+(.+)$/, (m) => `En uso · ${m}`],
  [/^可切换\s+·\s+(.+)$/, (m) => `Listo · ${m}`],
  [/^(.+?)（已保存）$/, (m) => `${m} (guardado)`],
  [/^自动重试\s+(\d+)\/(\d+)$/, (a, b) => `Reintento automático ${a}/${b}`],
  [/^(.+?)\s+·\s+需要管理员权限$/, (s) => `${s} · Requiere administrador`],
  [
    /^(.+?)\s+·\s+会修改用户环境$/,
    (s) => `${s} · Modifica entorno de usuario`,
  ],
  [/^(.+?)\s+·\s+只读$/, (s) => `${s} · Solo lectura`],
  [/^计划将在\s+(.+?)\s+过期$/, (t) => `El plan caduca a las ${t}`],
  [
    /^保存应用行为设置失败：(.+)$/,
    (e) => `Error al guardar las preferencias de la aplicación: ${e}`,
  ],
  [/^最小化到托盘失败：(.+)$/, (e) => `Error al minimizar a la bandeja: ${e}`],
  [
    /^命令脚本目录已保存为\s+(.+?)。$/,
    (d) => `Directorio de scripts de comandos guardado en ${d}.`,
  ],
  [
    /^保存命令脚本目录失败：(.+)$/,
    (e) => `Error al guardar el directorio de scripts de comandos: ${e}`,
  ],
  [
    /^无法生成命令启用计划：(.+)$/,
    (e) => `No se pudo generar el plan para habilitar comandos: ${e}`,
  ],
  [
    /^已重新生成\s+(\d+)\s+个工具命令脚本。$/,
    (n) => `Se regeneraron ${n} scripts de comandos de herramientas.`,
  ],
  [
    /^修复命令脚本失败：(.+)$/,
    (e) => `Error al reparar los scripts de comandos: ${e}`,
  ],
  [
    /^无法生成命令停用计划：(.+)$/,
    (e) => `No se pudo generar el plan para deshabilitar comandos: ${e}`,
  ],
  [
    /^(.+?)\s+的独立 AI 连接设置已保存；其他厂商配置没有改变。$/,
    (name) =>
      `Configuración de conexión de IA de ${name} guardada; los demás proveedores no han cambiado.`,
  ],
  [
    /^保存 AI 设置失败：(.+)$/,
    (e) => `Error al guardar la configuración de IA: ${e}`,
  ],
  [
    /^已从\s+(.+?)\s+获取\s+(\d+)\s+个模型，请在下拉框选择。$/,
    (name, n) =>
      `Se obtuvieron ${n} modelos de ${name}; selecciónalo en el desplegable.`,
  ],
  [
    /^获取 AI 模型失败：(.+?)。如果该厂商未提供模型列表接口，请在下方手动填写官方模型 ID。$/,
    (e) =>
      `Error al obtener modelos de IA: ${e}. Si el proveedor no ofrece lista de modelos, introduce el ID oficial manualmente abajo.`,
  ],
  [
    /^(.+?)\s+的模型已保存为\s+(.+?)；当前使用厂商不会自动改变。$/,
    (id, m) =>
      `Modelo de ${id} guardado como ${m}; el proveedor activo no cambia automáticamente.`,
  ],
  [
    /^保存 AI 模型失败：(.+)$/,
    (e) => `Error al guardar el modelo de IA: ${e}`,
  ],
  [
    /^当前诊断 AI 已切换为\s+(.+?)\s+\/\s+(.+?)。$/,
    (name, m) => `La IA de diagnóstico activa se cambió a ${name} / ${m}.`,
  ],
  [
    /^切换 AI 厂商失败：(.+)$/,
    (e) => `Error al cambiar de proveedor de IA: ${e}`,
  ],
  [
    /^删除 AI API Key 失败：(.+)$/,
    (e) => `Error al eliminar la clave API de IA: ${e}`,
  ],
  [
    /^生成本地诊断建议失败：(.+)$/,
    (e) => `Error al generar sugerencias de diagnóstico local: ${e}`,
  ],
  [
    /^无法生成诊断修复计划：(.+)$/,
    (e) => `No se pudo generar el plan de reparación del diagnóstico: ${e}`,
  ],
  [
    /^无法生成一键修复计划：(.+)$/,
    (e) => `No se pudo generar el plan de reparación rápida: ${e}`,
  ],
  [/^AI 诊断失败：(.+)$/, (e) => `Error en el diagnóstico con IA: ${e}`],
  [
    /^将诊断证据、本机架构、相关工具版本、保存目录和版本管理器信息发送到\s+(.+?)\s+\/\s+(.+?)。\n\nAPI Key 不会包含在提示词中。是否继续？$/,
    (name, model) =>
      `Se enviarán las evidencias del diagnóstico, arquitectura, versiones de herramientas, directorio guardado y gestores detectados a ${name} / ${model}.\n\nLa clave API no se incluirá en el prompt. ¿Deseas continuar?`,
  ],
  [
    /^将以下内容发送到\s+(.+?)\s+\/\s+(.+?)：\n\n诊断标题、描述、证据路径，以及已识别的版本管理器信息。\n\nAPI Key 不会包含在提示词中。是否继续？$/,
    (name, model) =>
      `Se enviará a ${name} / ${model}:\n\nTítulo del diagnóstico, descripción, rutas de evidencia y gestores de versiones detectados.\n\nLa clave API no se incluirá en el prompt. ¿Deseas continuar?`,
  ],
  [
    /^Android 工具链根目录已保存为\s+(.+?)；现有组件不会自动迁移。$/,
    (p) =>
      `Directorio raíz de Android guardado en ${p}; los componentes existentes no se migrarán automáticamente.`,
  ],
  [
    /^Android 工具链根目录已保存为\s+(.+?)；现有 SDK 不会自动迁移。$/,
    (p) =>
      `Directorio raíz de Android guardado en ${p}; los SDK existentes no se migrarán automáticamente.`,
  ],
  [
    /^保存 Android 根目录失败：(.+)$/,
    (e) => `Error al guardar el directorio raíz de Android: ${e}`,
  ],
  [
    /^Android 工具链根目录已同步为\s+(.+?)。$/,
    (p) => `Directorio raíz de Android sincronizado en ${p}.`,
  ],
  [
    /^该工具的默认安装目录已保存为\s+(.+?)。$/,
    (p) => `Directorio raíz de instalación predeterminado guardado en ${p}.`,
  ],
  [
    /^保存工具安装目录失败：(.+)$/,
    (e) => `Error al guardar el directorio de instalación de la herramienta: ${e}`,
  ],
  [/^诊断报告已导出到\s+(.+)$/, (p) => `Informe de diagnóstico exportado a ${p}`],
  [
    /^导出诊断报告失败：(.+)$/,
    (e) => `Error al exportar el informe de diagnóstico: ${e}`,
  ],
  [
    /^官方版本查询失败：(.+)$/,
    (e) => `Error al consultar las versiones oficiales: ${e}`,
  ],
  [/^无法生成切换计划：(.+)$/, (e) => `No se pudo generar el plan de cambio: ${e}`],
  [
    /^无法生成卸载计划：(.+)$/,
    (e) => `No se pudo generar el plan de desinstalación: ${e}`,
  ],
  [
    /^无法生成修复计划：(.+)$/,
    (e) => `No se pudo generar el plan de reparación: ${e}`,
  ],
  [
    /^无法生成安装计划：(.+)$/,
    (e) => `No se pudo generar el plan de instalación: ${e}`,
  ],
  [
    /^下一次启动后，配置、缓存、日志、备份和下载将写入：\n(.+?)\n\n现有数据不会自动迁移，是否保存？$/,
    (p) =>
      `A partir del próximo inicio, la configuración, caché, registros, copias y descargas se escribirán en:\n${p}\n\nLos datos existentes no se migrarán automáticamente. ¿Guardar?`,
  ],
  [
    /^数据目录已保存为\s+(.+?)，重启 EnvNexus AI 后生效；现有数据未迁移。$/,
    (p) =>
      `Directorio de datos guardado en ${p}; tendrá efecto al reiniciar EnvNexus AI. Los datos existentes no se han migrado.`,
  ],
  [
    /^保存数据目录失败：(.+)$/,
    (e) => `Error al guardar el directorio de datos: ${e}`,
  ],
  [
    /^无法生成恢复计划：(.+)$/,
    (e) => `No se pudo generar el plan de restauración: ${e}`,
  ],
  [
    /^当前版本\s+(.+?)，可更新到\s+(.+?)。$/,
    (cur, ver) => `Versión actual ${cur}; actualización disponible a ${ver}.`,
  ],
  [/^检查更新失败：(.+)$/, (e) => `Error al buscar actualizaciones: ${e}`],
  [
    /^EnvNexus AI\s+(.+?)\s+→\s+(.+?)\n\n([\s\S]*?)更新包将自动下载并验证签名，随后关闭当前 App 完成安全替换。更新失败会恢复旧版本，是否继续？$/,
    (cur, ver, notes) => {
      const translatedNotes = notes.replace(/^发布说明：\n/, "Notas de la versión:\n");
      return `EnvNexus AI ${cur} → ${ver}\n\n${translatedNotes}El paquete se descargará y verificará su firma automáticamente; después se cerrará la app para completar el reemplazo seguro. Si falla, se restaurará la versión anterior. ¿Continuar?`;
    },
  ],
  [
    /^正在准备 EnvNexus AI\s+(.+?)\s+更新事务…$/,
    (v) => `Preparando la transacción de actualización a EnvNexus AI ${v}…`,
  ],
  [/^更新失败：(.+)$/, (e) => `Error de actualización: ${e}`],
  [/^(.+?)更新元数据不完整或不安全$/, (l) => `Metadatos de actualización (${l}) incompletos o inseguros`],
  [
    /^读取环境备份失败：(.+)$/,
    (e) => `Error al cargar las copias de seguridad del entorno: ${e}`,
  ],
  [
    /^读取操作日志失败：(.+)$/,
    (e) => `Error al cargar los registros de operaciones: ${e}`,
  ],
  [/^操作失败：(.+)$/, (e) => `Error en la operación: ${e}`],
  [
    /^读取终端命令状态失败：(.+)$/,
    (e) => `Error al cargar el estado de comandos de terminal: ${e}`,
  ],
  [/^环境扫描失败：(.+)$/, (e) => `Error al analizar el entorno: ${e}`],
  [
    /^托盘已将当前诊断 AI 切换为\s+(.+?)\s+\/\s+(.+?)。$/,
    (name, m) => `La bandeja cambió la IA activa a ${name} / ${m}.`,
  ],
  [
    /^无法同步托盘 AI 厂商切换：(.+)$/,
    (e) => `No se pudo sincronizar el cambio de IA desde la bandeja: ${e}`,
  ],
  [/^无法读取工具目录：(.+)$/, (e) => `No se pudo leer el catálogo de herramientas: ${e}`],
  [/^无法打开诊断详情：(.+)$/, (e) => `No se pudo abrir el detalle del diagnóstico: ${e}`],
  [
    /^无法连接 EnvNexus AI 后端：(.+)$/,
    (e) => `No se pudo conectar con el backend de EnvNexus AI: ${e}`,
  ],

  // Follow-up & web backend patterns
  [
    /^(.+?)；未返回安装路径，环境尚未配置。请在已安装版本中点击“切换默认”。$/,
    (m) =>
      `${m}; no se devolvió ruta de instalación y el entorno no se ha configurado. Haz clic en «Establecer predeterminada» en versiones instaladas.`,
  ],
  [
    /^(.+?)；请确认默认版本计划以配置 PATH 和相关环境变量，或选择“仅保留安装”。$/,
    (m) =>
      `${m}; confirma el plan de versión predeterminada para configurar PATH y variables de entorno, o elige «Conservar solo instalación».`,
  ],
  [
    /^(.+?)；环境尚未配置，生成默认版本计划失败：(.+?)。请在已安装版本中重试“切换默认”。$/,
    (m, e) =>
      `${m}; el entorno no se ha configurado y falló la generación del plan: ${e}. Reintenta «Establecer predeterminada» en versiones instaladas.`,
  ],
  [
    /^将\s+(.+?)\s+加入当前用户 PATH，并在该目录生成\s+(\d+)\s+个工具命令脚本。$/,
    (dir, count) =>
      `Añade ${dir} al PATH de usuario actual y genera ${count} scripts de comandos de herramientas.`,
  ],
  [
    /^生成命令行包装脚本到\s+(.+)$/,
    (dir) => `Generar scripts de comandos en ${dir}`,
  ],
  [
    /^从当前用户 PATH 移除\s+(.+?)（不会删除已有脚本文件）。$/,
    (dir) =>
      `Elimina ${dir} del PATH de usuario actual (sin borrar los scripts existentes).`,
  ],
  [/^切换默认\s+(.+)$/, (name) => `Cambiar predeterminada: ${name}`],
  [
    /^将用户环境变量中的\s+(.+?)\s+默认版本切换到\s+(.+?)。$/,
    (name, p) =>
      `Cambia la versión predeterminada de ${name} en las variables de usuario a ${p}.`,
  ],
  [
    /^更新用户 PATH 将\s+(.+?)\s+置为优先$/,
    (p) => `Actualizar el PATH de usuario para priorizar ${p}`,
  ],
  [/^安装\s+(.+?)\s+(.+)$/, (name, ver) => `Instalar ${name} ${ver}`],
  [
    /^下载官方发布包并校验 SHA-256，解压安装到\s+(.+?)。$/,
    (p) =>
      `Descarga el paquete oficial, verifica su SHA-256 y lo instala en ${p}.`,
  ],
  [
    /^从官方源下载\s+(.+?)\s+(.+)$/,
    (name, ver) => `Descargar ${name} ${ver} desde la fuente oficial`,
  ],
  [/^部署安装目录\s+(.+)$/, (p) => `Desplegar directorio de instalación ${p}`],
  [/^修复受管\s+(.+)$/, (name) => `Reparar ${name} gestionado`],
  [
    /^重新校验并修复\s+(.+?)\s+的可执行文件与目录结构。$/,
    (p) => `Reverifica y repara los ejecutables y estructura de ${p}.`,
  ],
  [/^修复目录\s+(.+)$/, (p) => `Reparar directorio ${p}`],
  [/^卸载受管\s+(.+)$/, (name) => `Desinstalar ${name} gestionado`],
  [
    /^移除\s+(.+?)\s+并清理对应的用户 PATH 引用。$/,
    (p) => `Elimina ${p} y limpia sus referencias en el PATH de usuario.`,
  ],
  [
    /^删除受管安装目录\s+(.+)$/,
    (p) => `Eliminar directorio de instalación gestionado ${p}`,
  ],
  [
    /^恢复到\s+(.+?)\s+的用户环境变量快照。$/,
    (date) =>
      `Restaura las variables de entorno de usuario desde la instantánea de ${date}.`,
  ],
  [/^修复诊断项\s+(.+)$/, (code) => `Reparar diagnóstico ${code}`],
  [/^诊断项\s+(.+)$/, (code) => `Diagnóstico ${code}`],
  [/^扫描证据：(.+)$/, (ev) => `Evidencia del análisis: ${ev}`],
  [
    /^用户 PATH 当前共\s+(\d+)\s+条目；数据目录位于\s+(.+?)。$/,
    (n, dir) =>
      `El PATH de usuario tiene actualmente ${n} entradas; el directorio de datos está en ${dir}.`,
  ],
  [
    /^(.+?)\s+已安装到\s+(.+?)。$/,
    (what, p) => `${what} instalado en ${p}.`,
  ],
  [
    /^已切换\s+(.+?)\s+默认版本为\s+(.+?)。$/,
    (id, p) => `Versión predeterminada de ${id} cambiada a ${p}.`,
  ],
  [/^已卸载\s+(.+?)。$/, (p) => `Se ha desinstalado ${p}.`],
  [/^已修复并校验\s+(.+?)。$/, (p) => `Se ha reparado y verificado ${p}.`],
  [
    /^已在用户 PATH 启用命令行工具目录\s+(.+?)。$/,
    (dir) =>
      `Directorio de comandos de terminal habilitado en el PATH de usuario: ${dir}.`,
  ],
  [
    /^已从用户 PATH 停用命令行工具目录\s+(.+?)。$/,
    (dir) =>
      `Directorio de comandos de terminal desactivado del PATH de usuario: ${dir}.`,
  ],
  [
    /^诊断项\s+(.+?)\s+已完成安全修复。$/,
    (code) => `El diagnóstico ${code} se ha reparado de forma segura.`,
  ],
];

const dictionaries: Record<AppLanguage, Dictionary> = {
  "zh-CN": {},
  "zh-TW": traditionalChinese,
  "en-US": english,
  "ja-JP": japanese,
  "ko-KR": korean,
  "es-ES": spanish,
};

export function translateText(text: string, language: AppLanguage): string {
  const dictionary = dictionaries[language];
  if (!dictionary || !Object.keys(dictionary).length) return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  const exact = dictionary[trimmed];
  if (exact) return text.replace(trimmed, exact);

  if (language === "es-ES") {
    for (const [pattern, formatter] of spanishPatterns) {
      const match = trimmed.match(pattern);
      if (match) {
        const replaced = formatter(...match.slice(1));
        return text.replace(trimmed, replaced);
      }
    }
  }
  return text;
}

export function localizeUi(root: HTMLElement, language: AppLanguage): void {
  document.documentElement.lang = language;
  if (language === "es-ES") {
    const metaDesc = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (metaDesc) {
      metaDesc.content =
        "EnvNexus AI — Gestor de entornos de desarrollo para Windows asistido por IA, seguro y reversible";
    }
  }
  const dictionary = dictionaries[language];
  if (!Object.keys(dictionary).length) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const raw = node.nodeValue ?? "";
    const translated = translateText(raw, language);
    if (translated !== raw) {
      node.nodeValue = translated;
    }
    node = walker.nextNode();
  }

  root.querySelectorAll<HTMLInputElement>("[placeholder]").forEach((input) => {
    const translated = translateText(input.placeholder, language);
    if (translated !== input.placeholder) input.placeholder = translated;
  });

  root.querySelectorAll<HTMLElement>("[title]").forEach((element) => {
    const title = element.getAttribute("title");
    if (!title) return;
    const translated = translateText(title, language);
    if (translated !== title) element.setAttribute("title", translated);
  });

  root.querySelectorAll<HTMLElement>("[aria-label]").forEach((element) => {
    const label = element.getAttribute("aria-label");
    if (!label) return;
    const translated = translateText(label, language);
    if (translated !== label) element.setAttribute("aria-label", translated);
  });
}
