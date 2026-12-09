use std::{
    fs,
    net::{SocketAddr, TcpStream},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    time::{Duration, Instant},
};

use chrono::Utc;
use serde::{Deserialize, Serialize};

use crate::{
    error::{AppError, AppResult},
    model::{
        LocalServiceAction, LocalServiceConfig, LocalServiceControlMode, LocalServiceInfo,
        LocalServiceLogsResult, LocalServiceProbeResult, LocalServiceStatusKind,
    },
    paths, process,
};

const SERVICES_CONFIG_FILE: &str = "local-services.json";
const DEFAULT_MEMURAI_PORT: u16 = 6379;
const DEFAULT_POSTGRES_PORT: u16 = 5432;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredServicesConfig {
    #[serde(default = "default_schema_version")]
    schema_version: u32,
    #[serde(default)]
    services: Vec<LocalServiceConfig>,
}

struct WindowsServiceState {
    running: bool,
    pid: Option<u32>,
}

fn default_schema_version() -> u32 {
    1
}

fn config_path(data_root: &Path) -> PathBuf {
    data_root.join("config").join(SERVICES_CONFIG_FILE)
}

fn read_configs(data_root: &Path) -> AppResult<Vec<LocalServiceConfig>> {
    let path = config_path(data_root);
    if !path.is_file() {
        return Ok(Vec::new());
    }
    let bytes = fs::read(path)?;
    let parsed: StoredServicesConfig = serde_json::from_slice(&bytes)?;
    Ok(parsed.services)
}

fn write_configs(data_root: &Path, services: &[LocalServiceConfig]) -> AppResult<()> {
    let path = config_path(data_root);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let payload = StoredServicesConfig {
        schema_version: 1,
        services: services.to_vec(),
    };
    let bytes = serde_json::to_vec_pretty(&payload)?;
    let temp = path.with_extension("json.tmp");
    fs::write(&temp, bytes)?;
    fs::rename(&temp, &path)?;
    Ok(())
}

pub fn list_services(data_root: &Path) -> AppResult<Vec<LocalServiceInfo>> {
    let saved = read_configs(data_root)?;
    let memurai_cfg = saved.iter().find(|item| item.service_id == "memurai");
    let postgres_cfg = saved.iter().find(|item| item.service_id == "postgresql");
    Ok(vec![
        inspect_memurai(memurai_cfg, None),
        inspect_postgresql(postgres_cfg, None),
    ])
}

pub fn save_config(
    data_root: &Path,
    mut config: LocalServiceConfig,
) -> AppResult<Vec<LocalServiceInfo>> {
    if config.service_id != "memurai" && config.service_id != "postgresql" {
        return Err(AppError::Message(format!(
            "不支持的本地服务：{}",
            config.service_id
        )));
    }
    if config.port == 0 {
        return Err(AppError::Message(
            "端口号必须在 1 到 65535 之间".to_string(),
        ));
    }
    if let Some(name) = config.service_name.as_deref() {
        let trimmed = name.trim();
        if trimmed.is_empty() {
            config.service_name = None;
        } else if !is_safe_service_name(trimmed) {
            return Err(AppError::Message(
                "Windows 服务名只能包含字母、数字、连字符、下划线或点号".to_string(),
            ));
        } else {
            config.service_name = Some(trimmed.to_string());
        }
    }
    config.executable_path = config
        .executable_path
        .map(paths::simplify)
        .filter(|path| !path.as_os_str().is_empty());
    config.data_dir = config
        .data_dir
        .map(paths::simplify)
        .filter(|path| !path.as_os_str().is_empty());

    let mut saved = read_configs(data_root)?;
    saved.retain(|item| item.service_id != config.service_id);
    saved.push(config);
    write_configs(data_root, &saved)?;
    list_services(data_root)
}

pub fn control_service(
    data_root: &Path,
    service_id: &str,
    action: LocalServiceAction,
    elevated: bool,
) -> AppResult<Vec<LocalServiceInfo>> {
    if service_id != "memurai" && service_id != "postgresql" {
        return Err(AppError::Message(format!(
            "不支持的本地服务：{service_id}"
        )));
    }
    let saved = read_configs(data_root)?;
    let cfg = saved.iter().find(|item| item.service_id == service_id);
    let current = if service_id == "memurai" {
        inspect_memurai(cfg, None)
    } else {
        inspect_postgresql(cfg, None)
    };
    let action_message = execute_service_action(&current, action, data_root, elevated)?;
    if service_id == "memurai" {
        Ok(vec![
            inspect_memurai(cfg, Some(action_message)),
            inspect_postgresql(saved.iter().find(|item| item.service_id == "postgresql"), None),
        ])
    } else {
        Ok(vec![
            inspect_memurai(saved.iter().find(|item| item.service_id == "memurai"), None),
            inspect_postgresql(cfg, Some(action_message)),
        ])
    }
}

pub fn probe_service_connection(
    data_root: &Path,
    service_id: &str,
) -> AppResult<LocalServiceProbeResult> {
    let saved = read_configs(data_root)?;
    let cfg = saved.iter().find(|item| item.service_id == service_id);
    let service = match service_id {
        "memurai" => inspect_memurai(cfg, None),
        "postgresql" => inspect_postgresql(cfg, None),
        _ => {
            return Err(AppError::Message(format!(
                "不支持的本地服务：{service_id}"
            )));
        }
    };
    let port_str = service.port.to_string();
    let started = Instant::now();

    if service_id == "memurai" {
        let cli_bin = service
            .executable_path
            .as_deref()
            .and_then(Path::parent)
            .map(|dir| dir.join("memurai-cli.exe"))
            .filter(|path| path.is_file())
            .or_else(|| find_on_path("memurai-cli.exe"))
            .or_else(|| find_on_path("redis-cli.exe"))
            .or_else(|| find_on_path("redis-cli"));
        if let Some(cli) = cli_bin
            && let Ok(output) = process::run_capture(
                &cli,
                &["-h", "127.0.0.1", "-p", &port_str, "ping"],
                Duration::from_secs(3),
            )
        {
            let elapsed = started.elapsed().as_millis() as u64;
            let raw = process::output_text(&output);
            let ok = output.status.success() && raw.to_ascii_uppercase().contains("PONG");
            let summary = if ok {
                format!("PONG · 127.0.0.1:{} responde correctamente", service.port)
            } else {
                format!(
                    "Sin respuesta PONG en 127.0.0.1:{}",
                    service.port
                )
            };
            return Ok(LocalServiceProbeResult {
                service_id: service.id,
                ok,
                latency_ms: elapsed.max(1),
                summary,
                raw_output: raw,
                checked_at: Utc::now(),
            });
        }
    } else {
        let pg_isready = service
            .executable_path
            .as_deref()
            .and_then(Path::parent)
            .map(|dir| dir.join("pg_isready.exe"))
            .filter(|path| path.is_file())
            .or_else(|| find_on_path("pg_isready.exe"))
            .or_else(|| find_on_path("pg_isready"));
        if let Some(cli) = pg_isready
            && let Ok(output) = process::run_capture(
                &cli,
                &["-h", "127.0.0.1", "-p", &port_str, "-U", "postgres"],
                Duration::from_secs(3),
            )
        {
            let elapsed = started.elapsed().as_millis() as u64;
            let raw = process::output_text(&output);
            let ok = output.status.success();
            let summary = if ok {
                format!(
                    "PostgreSQL acepta conexiones en 127.0.0.1:{}",
                    service.port
                )
            } else {
                format!(
                    "PostgreSQL no acepta conexiones en 127.0.0.1:{}",
                    service.port
                )
            };
            return Ok(LocalServiceProbeResult {
                service_id: service.id,
                ok,
                latency_ms: elapsed.max(1),
                summary,
                raw_output: raw,
                checked_at: Utc::now(),
            });
        }
    }

    let addr = SocketAddr::from(([127, 0, 0, 1], service.port));
    match TcpStream::connect_timeout(&addr, Duration::from_secs(2)) {
        Ok(_) => {
            let elapsed = started.elapsed().as_millis() as u64;
            Ok(LocalServiceProbeResult {
                service_id: service.id,
                ok: true,
                latency_ms: elapsed.max(1),
                summary: format!("Puerto TCP 127.0.0.1:{} abierto", service.port),
                raw_output: format!("TCP connect 127.0.0.1:{} OK", service.port),
                checked_at: Utc::now(),
            })
        }
        Err(error) => {
            let elapsed = started.elapsed().as_millis() as u64;
            Ok(LocalServiceProbeResult {
                service_id: service.id,
                ok: false,
                latency_ms: elapsed.max(1),
                summary: format!("No hay respuesta en 127.0.0.1:{}", service.port),
                raw_output: error.to_string(),
                checked_at: Utc::now(),
            })
        }
    }
}

pub fn read_service_logs(
    data_root: &Path,
    service_id: &str,
    max_lines: Option<usize>,
) -> AppResult<LocalServiceLogsResult> {
    let saved = read_configs(data_root)?;
    let cfg = saved.iter().find(|item| item.service_id == service_id);
    let service = match service_id {
        "memurai" => inspect_memurai(cfg, None),
        "postgresql" => inspect_postgresql(cfg, None),
        _ => {
            return Err(AppError::Message(format!(
                "不支持的本地服务：{service_id}"
            )));
        }
    };
    let limit = max_lines.unwrap_or(80).clamp(10, 400);
    let log_path = locate_service_log_file(&service, data_root);
    let (source_path, lines) = match log_path {
        Some(path) => (
            Some(path.to_string_lossy().into_owned()),
            read_tail_lines(&path, limit),
        ),
        None => (None, Vec::new()),
    };
    Ok(LocalServiceLogsResult {
        service_id: service.id,
        source_path,
        lines,
        checked_at: Utc::now(),
    })
}

pub fn is_safe_service_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 128
        && name
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_' | '.' | '$'))
}

fn port_is_listening(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(180)).is_ok()
}

fn inspect_memurai(
    config: Option<&LocalServiceConfig>,
    last_action_message: Option<String>,
) -> LocalServiceInfo {
    let port = config.map_or(DEFAULT_MEMURAI_PORT, |item| item.port);
    let configured_service = config.and_then(|item| item.service_name.clone());
    let configured_exe = config.and_then(|item| item.executable_path.clone());
    let detected_service = configured_service.or_else(|| {
        if configured_exe.is_some() {
            None
        } else {
            find_windows_service(&["Memurai"])
        }
    });
    let executable = configured_exe.or_else(find_memurai_executable);
    let data_dir = config.and_then(|item| item.data_dir.clone()).or_else(|| {
        executable
            .as_deref()
            .and_then(Path::parent)
            .map(|dir| dir.join("memurai.conf"))
            .filter(|candidate| candidate.is_file())
    });

    let win_status = detected_service.as_deref().and_then(query_windows_service);
    let listening = port_is_listening(port);
    let status = if win_status.as_ref().is_some_and(|state| state.running) || listening {
        LocalServiceStatusKind::Running
    } else if detected_service.is_some() || executable.is_some() {
        LocalServiceStatusKind::Stopped
    } else {
        LocalServiceStatusKind::NotInstalled
    };

    let control_mode = if detected_service.is_some() {
        LocalServiceControlMode::WindowsService
    } else {
        LocalServiceControlMode::Process
    };

    let pid = win_status.as_ref().and_then(|state| state.pid);
    let version = executable.as_deref().and_then(probe_memurai_version);
    let status_detail = match status {
        LocalServiceStatusKind::Running => {
            if let Some(svc) = &detected_service {
                format!("服务 {svc} 正在监听 127.0.0.1:{port}")
            } else {
                format!("已在端口 127.0.0.1:{port} 检测到 Redis / Memurai 实例")
            }
        }
        LocalServiceStatusKind::Stopped => {
            if let Some(svc) = &detected_service {
                format!("已检测到服务 {svc}（当前已停止）")
            } else {
                "已检测到 Memurai 可执行文件，当前未运行".to_string()
            }
        }
        LocalServiceStatusKind::NotInstalled => {
            "未自动检测到 Memurai 服务或 memurai.exe；可手动安装并配置路径或服务名".to_string()
        }
        LocalServiceStatusKind::Error => "无法获取 Memurai 服务状态".to_string(),
    };

    LocalServiceInfo {
        id: "memurai".to_string(),
        display_name: "Memurai (Redis)".to_string(),
        engine_label: "Redis compatible · Caché y colas".to_string(),
        status,
        control_mode,
        version,
        port,
        host: "127.0.0.1".to_string(),
        service_name: detected_service,
        executable_path: executable,
        data_dir,
        pid,
        connection_uri: format!("redis://127.0.0.1:{port}"),
        cli_command: format!("memurai-cli -h 127.0.0.1 -p {port} ping"),
        status_detail,
        last_checked_at: Utc::now(),
        last_action_message,
    }
}

fn inspect_postgresql(
    config: Option<&LocalServiceConfig>,
    last_action_message: Option<String>,
) -> LocalServiceInfo {
    let port = config.map_or(DEFAULT_POSTGRES_PORT, |item| item.port);
    let configured_service = config.and_then(|item| item.service_name.clone());
    let configured_exe = config.and_then(|item| item.executable_path.clone());
    let detected_service = configured_service.or_else(|| {
        if configured_exe.is_some() {
            None
        } else {
            find_windows_service(&["postgresql", "postgres"])
        }
    });
    let executable = configured_exe.or_else(find_pg_ctl_executable);
    let data_dir = config
        .and_then(|item| item.data_dir.clone())
        .or_else(|| std::env::var_os("PGDATA").map(PathBuf::from))
        .or_else(|| {
            executable
                .as_deref()
                .and_then(Path::parent)
                .and_then(Path::parent)
                .map(|root| root.join("data"))
                .filter(|candidate| candidate.join("PG_VERSION").is_file())
        });

    let win_status = detected_service.as_deref().and_then(query_windows_service);
    let pg_ctl_pid = query_pg_ctl_pid(executable.as_deref(), data_dir.as_deref());
    let listening = port_is_listening(port);
    let status = if win_status.as_ref().is_some_and(|state| state.running)
        || pg_ctl_pid.is_some()
        || listening
    {
        LocalServiceStatusKind::Running
    } else if detected_service.is_some()
        || executable.is_some()
        || data_dir.as_deref().is_some_and(Path::is_dir)
    {
        LocalServiceStatusKind::Stopped
    } else {
        LocalServiceStatusKind::NotInstalled
    };

    let control_mode = if executable.is_some() && data_dir.is_some() && detected_service.is_none() {
        LocalServiceControlMode::Process
    } else if detected_service.is_some() {
        LocalServiceControlMode::WindowsService
    } else {
        LocalServiceControlMode::Process
    };

    let pid = pg_ctl_pid.or_else(|| win_status.as_ref().and_then(|state| state.pid));
    let version = executable.as_deref().and_then(probe_pg_version);
    let status_detail = match status {
        LocalServiceStatusKind::Running => {
            if let Some(svc) = &detected_service {
                format!("服务 {svc} 正在监听 127.0.0.1:{port}")
            } else {
                format!("PostgreSQL 实例正在运行（127.0.0.1:{port}）")
            }
        }
        LocalServiceStatusKind::Stopped => {
            if let Some(svc) = &detected_service {
                format!("已检测到服务 {svc}（当前已停止）")
            } else {
                "已检测到 pg_ctl / 数据目录，当前未运行".to_string()
            }
        }
        LocalServiceStatusKind::NotInstalled => {
            "未自动检测到 PostgreSQL 服务或 pg_ctl.exe；可手动安装并配置路径与 PGDATA".to_string()
        }
        LocalServiceStatusKind::Error => "无法获取 PostgreSQL 服务状态".to_string(),
    };

    LocalServiceInfo {
        id: "postgresql".to_string(),
        display_name: "PostgreSQL".to_string(),
        engine_label: "SQL · Base de datos relacional".to_string(),
        status,
        control_mode,
        version,
        port,
        host: "127.0.0.1".to_string(),
        service_name: detected_service,
        executable_path: executable,
        data_dir,
        pid,
        connection_uri: format!("postgresql://postgres@127.0.0.1:{port}/postgres"),
        cli_command: format!("psql -h 127.0.0.1 -p {port} -U postgres"),
        status_detail,
        last_checked_at: Utc::now(),
        last_action_message,
    }
}

fn execute_service_action(
    service: &LocalServiceInfo,
    action: LocalServiceAction,
    data_root: &Path,
    elevated: bool,
) -> AppResult<String> {
    if service.status == LocalServiceStatusKind::NotInstalled {
        return Err(AppError::Message(format!(
            "{} 尚未检测到安装；请先手动安装或填写可执行文件路径与数据目录。",
            service.display_name
        )));
    }

    if let Some(service_name) = service.service_name.as_deref()
        && service.control_mode == LocalServiceControlMode::WindowsService
    {
        return control_windows_service(service_name, action, elevated);
    }

    match service.id.as_str() {
        "postgresql" => control_pg_ctl(service, action, data_root),
        "memurai" => control_memurai_process(service, action),
        _ => Err(AppError::Message(format!("未知服务：{}", service.id))),
    }
}

fn control_windows_service(
    service_name: &str,
    action: LocalServiceAction,
    elevated: bool,
) -> AppResult<String> {
    if !is_safe_service_name(service_name) {
        return Err(AppError::Message("无效的 Windows 服务名".to_string()));
    }
    #[cfg(windows)]
    {
        if elevated {
            return control_windows_service_elevated(service_name, action);
        }
        match action {
            LocalServiceAction::Start => {
                run_sc_command(&["start", service_name], "启动服务")?;
                Ok(format!("已发送启动指令到服务 {service_name}"))
            }
            LocalServiceAction::Stop => {
                run_sc_command(&["stop", service_name], "停止服务")?;
                Ok(format!("已发送停止指令到服务 {service_name}"))
            }
            LocalServiceAction::Restart => {
                let _ = run_sc_command(&["stop", service_name], "停止服务");
                std::thread::sleep(Duration::from_millis(800));
                run_sc_command(&["start", service_name], "启动服务")?;
                Ok(format!("已重启服务 {service_name}"))
            }
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (service_name, action, elevated);
        Err(AppError::Message(
            "Windows 服务控制在非 Windows 平台不可用".to_string(),
        ))
    }
}

#[cfg(windows)]
fn control_windows_service_elevated(
    service_name: &str,
    action: LocalServiceAction,
) -> AppResult<String> {
    let ps_cmd = match action {
        LocalServiceAction::Start => format!(
            "Start-Process -FilePath 'sc.exe' -ArgumentList 'start','{service_name}' \
             -Verb RunAs -Wait -WindowStyle Hidden"
        ),
        LocalServiceAction::Stop => format!(
            "Start-Process -FilePath 'sc.exe' -ArgumentList 'stop','{service_name}' \
             -Verb RunAs -Wait -WindowStyle Hidden"
        ),
        LocalServiceAction::Restart => format!(
            "Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile',\
             '-ExecutionPolicy','Bypass','-Command',\"sc.exe stop '{service_name}'; \
             Start-Sleep -Milliseconds 800; sc.exe start '{service_name}'\" \
             -Verb RunAs -Wait -WindowStyle Hidden"
        ),
    };
    let output = process::run_capture(
        Path::new("powershell.exe"),
        &["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", &ps_cmd],
        Duration::from_secs(30),
    )?;
    if !output.status.success() {
        return Err(AppError::Message(format!(
            "管理员提权执行失败或已取消：{}",
            process::output_text(&output)
        )));
    }
    Ok(match action {
        LocalServiceAction::Start => format!("已通过管理员权限启动服务 {service_name}"),
        LocalServiceAction::Stop => format!("已通过管理员权限停止服务 {service_name}"),
        LocalServiceAction::Restart => format!("已通过管理员权限重启服务 {service_name}"),
    })
}

#[cfg(windows)]
fn run_sc_command(args: &[&str], verb: &str) -> AppResult<()> {
    let output = process::run_capture(Path::new("sc.exe"), args, Duration::from_secs(15))?;
    if output.status.success() {
        return Ok(());
    }
    let text = process::output_text(&output);
    let lower = text.to_ascii_lowercase();
    if lower.contains("access is denied")
        || lower.contains("acceso denegado")
        || lower.contains("error 5")
        || lower.contains("error del sistema 5")
        || text.contains("拒绝访问")
    {
        return Err(AppError::Message(format!(
            "[ELEVATION_REQUIRED] {verb}被拒绝访问（Windows 系统服务需要管理员权限，或改用用户目录进程方式）：{text}"
        )));
    }
    Err(AppError::Message(format!("{verb}失败：{text}")))
}

fn control_pg_ctl(
    service: &LocalServiceInfo,
    action: LocalServiceAction,
    data_root: &Path,
) -> AppResult<String> {
    let pg_ctl = service.executable_path.as_deref().ok_or_else(|| {
        AppError::Message("未配置 pg_ctl.exe 路径，请在服务配置中指定。".to_string())
    })?;
    let data_dir = service.data_dir.as_deref().ok_or_else(|| {
        AppError::Message("未配置 PostgreSQL 数据目录 (PGDATA)，请在服务配置中指定。".to_string())
    })?;
    let log_dir = data_root.join("logs");
    let _ = fs::create_dir_all(&log_dir);
    let log_file = log_dir.join("postgresql-service.log");
    let data_str = data_dir.to_string_lossy().to_string();
    let log_str = log_file.to_string_lossy().to_string();
    let options = format!("-p {}", service.port);

    let args: Vec<&str> = match action {
        LocalServiceAction::Start => {
            vec!["start", "-D", &data_str, "-l", &log_str, "-o", &options, "-w"]
        }
        LocalServiceAction::Stop => vec!["stop", "-D", &data_str, "-m", "fast", "-w"],
        LocalServiceAction::Restart => {
            vec!["restart", "-D", &data_str, "-l", &log_str, "-o", &options, "-w"]
        }
    };
    let output = process::run_capture(pg_ctl, &args, Duration::from_secs(20))?;
    if !output.status.success() {
        return Err(AppError::Message(format!(
            "pg_ctl 执行失败：{}",
            process::output_text(&output)
        )));
    }
    Ok(match action {
        LocalServiceAction::Start => {
            format!("PostgreSQL 已通过 pg_ctl 启动（端口 {}）", service.port)
        }
        LocalServiceAction::Stop => "PostgreSQL 已停止".to_string(),
        LocalServiceAction::Restart => format!("PostgreSQL 已重启（端口 {}）", service.port),
    })
}

fn control_memurai_process(
    service: &LocalServiceInfo,
    action: LocalServiceAction,
) -> AppResult<String> {
    let exe = service.executable_path.as_deref().ok_or_else(|| {
        AppError::Message("未配置 memurai.exe 路径，也未检测到 Windows 服务。".to_string())
    })?;
    let cli_path = exe.parent().map(|dir| dir.join("memurai-cli.exe"));
    let port_str = service.port.to_string();

    if matches!(action, LocalServiceAction::Stop | LocalServiceAction::Restart) {
        if let Some(cli) = cli_path.as_deref().filter(|path| path.is_file()) {
            let _ = process::run_capture(
                cli,
                &["-h", "127.0.0.1", "-p", &port_str, "shutdown"],
                Duration::from_secs(6),
            );
        }
        if action == LocalServiceAction::Stop {
            return Ok("已发送关闭指令到 Memurai".to_string());
        }
        std::thread::sleep(Duration::from_millis(500));
    }

    if matches!(
        action,
        LocalServiceAction::Start | LocalServiceAction::Restart
    ) {
        let mut command = Command::new(exe);
        if let Some(conf) = service.data_dir.as_deref().filter(|path| path.is_file()) {
            command.arg(conf);
        }
        command
            .args(["--port", &port_str])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x0800_0000);
        }
        command.spawn()?;
        std::thread::sleep(Duration::from_millis(400));
        return Ok(format!("Memurai 已在端口 {} 启动", service.port));
    }

    Ok("Memurai 操作已执行".to_string())
}

fn find_windows_service(prefixes: &[&str]) -> Option<String> {
    #[cfg(windows)]
    {
        let output = process::run_capture(
            Path::new("sc.exe"),
            &["queryex", "type=", "service", "state=", "all"],
            Duration::from_secs(8),
        )
        .ok()?;
        let text = process::output_text(&output);
        parse_sc_service_name(&text, prefixes)
    }
    #[cfg(not(windows))]
    {
        let _ = prefixes;
        None
    }
}

pub fn parse_sc_service_name(output: &str, prefixes: &[&str]) -> Option<String> {
    for line in output.lines() {
        let trimmed = line.trim();
        let Some((_, raw_name)) = trimmed.split_once(':') else {
            continue;
        };
        if !trimmed.to_ascii_uppercase().starts_with("SERVICE_NAME") {
            continue;
        }
        let candidate = raw_name.trim();
        let lower = candidate.to_ascii_lowercase();
        if prefixes
            .iter()
            .any(|prefix| lower.starts_with(&prefix.to_ascii_lowercase()))
        {
            return Some(candidate.to_string());
        }
    }
    None
}

fn query_windows_service(service_name: &str) -> Option<WindowsServiceState> {
    #[cfg(windows)]
    {
        let output = process::run_capture(
            Path::new("sc.exe"),
            &["queryex", service_name],
            Duration::from_secs(6),
        )
        .ok()?;
        if !output.status.success() {
            return None;
        }
        let text = process::output_text(&output);
        Some(parse_sc_queryex(&text))
    }
    #[cfg(not(windows))]
    {
        let _ = service_name;
        None
    }
}

pub fn parse_sc_queryex(output: &str) -> WindowsServiceState {
    let running = output
        .lines()
        .any(|line| line.to_ascii_uppercase().contains("RUNNING"));
    let pid = output.lines().find_map(|line| {
        let upper = line.to_ascii_uppercase();
        if upper.contains("PID") {
            line.split_once(':')
                .and_then(|(_, right)| right.trim().parse::<u32>().ok())
                .filter(|value| *value > 0)
        } else {
            None
        }
    });
    WindowsServiceState { running, pid }
}

fn query_pg_ctl_pid(executable: Option<&Path>, data_dir: Option<&Path>) -> Option<u32> {
    let exe = executable?;
    let data = data_dir?;
    if !exe.is_file() || !data.is_dir() {
        return None;
    }
    let data_str = data.to_string_lossy().to_string();
    let output = process::run_capture(
        exe,
        &["status", "-D", &data_str],
        Duration::from_secs(4),
    )
    .ok()?;
    if !output.status.success() {
        return None;
    }
    let text = process::output_text(&output);
    text.split(|ch: char| !ch.is_ascii_digit())
        .filter(|part| !part.is_empty())
        .find_map(|digits| digits.parse::<u32>().ok())
}

fn find_memurai_executable() -> Option<PathBuf> {
    let candidates = [
        PathBuf::from(r"C:\Program Files\Memurai\memurai.exe"),
        PathBuf::from(r"C:\Program Files\Memurai-Developer\memurai.exe"),
    ];
    candidates
        .into_iter()
        .find(|path| path.is_file())
        .or_else(|| find_on_path("memurai.exe"))
}

fn find_pg_ctl_executable() -> Option<PathBuf> {
    if let Some(found) = find_on_path("pg_ctl.exe") {
        return Some(found);
    }
    let base = Path::new(r"C:\Program Files\PostgreSQL");
    let entries = fs::read_dir(base).ok()?;
    let mut versions: Vec<PathBuf> = entries
        .flatten()
        .map(|entry| entry.path().join("bin").join("pg_ctl.exe"))
        .filter(|path| path.is_file())
        .collect();
    versions.sort();
    versions.pop()
}

fn find_on_path(binary_name: &str) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    std::env::split_paths(&path_var)
        .map(|dir| dir.join(binary_name))
        .find(|candidate| candidate.is_file())
}

fn probe_memurai_version(executable: &Path) -> Option<String> {
    let output = process::run_capture(executable, &["--version"], Duration::from_secs(4)).ok()?;
    let text = process::output_text(&output);
    text.split_whitespace()
        .find(|token| {
            token.starts_with('v') || token.chars().next().is_some_and(|c| c.is_ascii_digit())
        })
        .map(|token| token.trim_start_matches("v=").to_string())
}

fn probe_pg_version(pg_ctl: &Path) -> Option<String> {
    let output = process::run_capture(pg_ctl, &["--version"], Duration::from_secs(4)).ok()?;
    let text = process::output_text(&output);
    text.split_whitespace()
        .last()
        .map(str::to_string)
}

fn locate_service_log_file(service: &LocalServiceInfo, data_root: &Path) -> Option<PathBuf> {
    if service.id == "postgresql" {
        let managed_log = data_root.join("logs").join("postgresql-service.log");
        if managed_log.is_file() {
            return Some(managed_log);
        }
        if let Some(data_dir) = service.data_dir.as_deref() {
            for folder in ["log", "pg_log"] {
                if let Some(newest) = newest_log_in_dir(&data_dir.join(folder)) {
                    return Some(newest);
                }
            }
        }
        return None;
    }

    if let Some(conf_path) = service.data_dir.as_deref().filter(|path| path.is_file())
        && let Some(conf_log) = parse_memurai_conf_logfile(conf_path)
        && conf_log.is_file()
    {
        return Some(conf_log);
    }
    if let Some(exe_dir) = service.executable_path.as_deref().and_then(Path::parent) {
        if let Some(newest) = newest_log_in_dir(&exe_dir.join("logs")) {
            return Some(newest);
        }
        let inline_log = exe_dir.join("memurai.log");
        if inline_log.is_file() {
            return Some(inline_log);
        }
    }
    let managed_log = data_root.join("logs").join("memurai-service.log");
    managed_log.is_file().then_some(managed_log)
}

fn parse_memurai_conf_logfile(conf_path: &Path) -> Option<PathBuf> {
    let raw = fs::read_to_string(conf_path).ok()?;
    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some(rest) = trimmed.strip_prefix("logfile") {
            let value = rest.trim().trim_matches('"').trim_matches('\'');
            if !value.is_empty() {
                let candidate = PathBuf::from(value);
                if candidate.is_absolute() {
                    return Some(candidate);
                }
                if let Some(parent) = conf_path.parent() {
                    return Some(parent.join(candidate));
                }
            }
        }
    }
    None
}

fn newest_log_in_dir(dir: &Path) -> Option<PathBuf> {
    let entries = fs::read_dir(dir).ok()?;
    entries
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.is_file()
                && path
                    .extension()
                    .and_then(|ext| ext.to_str())
                    .is_some_and(|ext| ext.eq_ignore_ascii_case("log"))
        })
        .max_by_key(|path| {
            fs::metadata(path)
                .and_then(|meta| meta.modified())
                .unwrap_or(std::time::SystemTime::UNIX_EPOCH)
        })
}

pub fn read_tail_lines(path: &Path, max_lines: usize) -> Vec<String> {
    let Ok(bytes) = fs::read(path) else {
        return Vec::new();
    };
    let text = String::from_utf8_lossy(&bytes);
    let mut lines: Vec<String> = text.lines().map(str::to_string).collect();
    if lines.len() > max_lines {
        let start = lines.len() - max_lines;
        lines.drain(..start);
    }
    lines
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_windows_service_query_output() {
        let raw = r"
SERVICE_NAME: Memurai
        TYPE               : 10  WIN32_OWN_PROCESS
        STATE              : 4  RUNNING
                                (STOPPABLE, NOT_PAUSABLE, ACCEPTS_SHUTDOWN)
        PID                : 14820
";
        let state = parse_sc_queryex(raw);
        assert!(state.running);
        assert_eq!(state.pid, Some(14820));
        assert_eq!(
            parse_sc_service_name(raw, &["Memurai"]).as_deref(),
            Some("Memurai")
        );
    }

    #[test]
    fn validates_service_config_inputs() {
        let temp = tempfile::tempdir().unwrap();
        let bad = save_config(
            temp.path(),
            LocalServiceConfig {
                service_id: "postgresql".to_string(),
                service_name: Some("pg & calc.exe".to_string()),
                executable_path: None,
                data_dir: None,
                port: 5432,
            },
        );
        assert!(bad.is_err());

        let saved = save_config(
            temp.path(),
            LocalServiceConfig {
                service_id: "postgresql".to_string(),
                service_name: Some("postgresql-x64-17".to_string()),
                executable_path: None,
                data_dir: None,
                port: 5433,
            },
        )
        .unwrap();
        let pg = saved.iter().find(|s| s.id == "postgresql").unwrap();
        assert_eq!(pg.port, 5433);
        assert_eq!(pg.service_name.as_deref(), Some("postgresql-x64-17"));
    }

    #[test]
    fn reads_tail_lines_from_service_logs() {
        let temp = tempfile::tempdir().unwrap();
        let log_dir = temp.path().join("logs");
        fs::create_dir_all(&log_dir).unwrap();
        let log_file = log_dir.join("postgresql-service.log");
        let content = (1..=25)
            .map(|n| format!("2026-12-09 LOG line {n}"))
            .collect::<Vec<_>>()
            .join("\n");
        fs::write(&log_file, content).unwrap();

        let tail = read_tail_lines(&log_file, 10);
        assert_eq!(tail.len(), 10);
        assert_eq!(tail[0], "2026-12-09 LOG line 16");
        assert_eq!(tail[9], "2026-12-09 LOG line 25");

        let logs_result = read_service_logs(temp.path(), "postgresql", Some(12)).unwrap();
        assert_eq!(logs_result.lines.len(), 12);
        assert!(logs_result.source_path.is_some());
    }
}
