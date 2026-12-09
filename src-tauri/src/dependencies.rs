use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    time::Duration,
};

use chrono::Utc;
use serde::Deserialize;

use crate::{
    error::{AppError, AppResult},
    model::{
        DependencyActionRequest, DependencyActionResult, EnvironmentScan,
        LanguageDependenciesSnapshot, LanguageDependencyItem, LanguageEnvVar,
    },
    paths, process,
};

const PROBE_TIMEOUT: Duration = Duration::from_secs(12);

pub fn inspect_dependencies(
    language_id: &str,
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<LanguageDependenciesSnapshot> {
    let cleaned_project = project_path
        .map(|path| paths::simplify(path.to_path_buf()))
        .filter(|path| !path.as_os_str().is_empty());

    match language_id {
        "go" => Ok(inspect_go(cleaned_project.as_deref(), cached_scan)),
        "node" => Ok(inspect_node(cleaned_project.as_deref(), cached_scan)),
        "python" => Ok(inspect_python(cleaned_project.as_deref(), cached_scan)),
        "rust" => Ok(inspect_rust(cleaned_project.as_deref(), cached_scan)),
        _ => Err(AppError::Message(format!(
            "不支持的语言依赖生态：{language_id}"
        ))),
    }
}

pub fn run_action(
    request: DependencyActionRequest,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<DependencyActionResult> {
    let project_path = request
        .project_path
        .clone()
        .map(paths::simplify)
        .filter(|path| !path.as_os_str().is_empty());

    if let Some(dir) = project_path.as_deref()
        && !dir.is_dir()
    {
        return Err(AppError::Message(format!(
            "项目目录不存在：{}",
            dir.display()
        )));
    }

    let (command_label, output) = match request.language_id.as_str() {
        "go" => run_go_action(&request, project_path.as_deref(), cached_scan)?,
        "node" => run_node_action(&request, project_path.as_deref(), cached_scan)?,
        "python" => run_python_action(&request, project_path.as_deref(), cached_scan)?,
        "rust" => run_rust_action(&request, project_path.as_deref(), cached_scan)?,
        _ => {
            return Err(AppError::Message(format!(
                "不支持的语言依赖生态：{}",
                request.language_id
            )))
        }
    };

    let snapshot =
        inspect_dependencies(&request.language_id, project_path.as_deref(), cached_scan)?;
    Ok(DependencyActionResult {
        success: true,
        command: command_label,
        output,
        snapshot,
    })
}

pub fn validate_package_spec(spec: &str) -> AppResult<String> {
    let trimmed = spec.trim();
    if trimmed.is_empty() {
        return Err(AppError::Message("依赖包名称不能为空".to_string()));
    }
    if trimmed.len() > 220 || trimmed.starts_with('-') || trimmed.contains("..") {
        return Err(AppError::Message(
            "依赖包名称格式无效或包含不允许的前缀".to_string(),
        ));
    }
    if trimmed.chars().any(|ch| {
        ch.is_whitespace()
            || ch.is_control()
            || matches!(
                ch,
                '&' | '|' | ';' | '$' | '`' | '>' | '<' | '(' | ')' | '"' | '\'' | '\\'
            )
    }) {
        return Err(AppError::Message(
            "依赖包名称包含不安全字符或空白符".to_string(),
        ));
    }
    Ok(trimmed.to_string())
}

fn tool_executable(
    tool_id: &str,
    fallback_names: &[&str],
    cached_scan: Option<&EnvironmentScan>,
) -> Option<PathBuf> {
    if !tool_id.is_empty()
        && let Some(scan) = cached_scan
        && let Some(tool) = scan.tools.iter().find(|item| item.id == tool_id)
        && let Some(default_version) = &tool.default_version
        && let Some(executable) = &default_version.executable
        && executable.is_file()
    {
        return Some(executable.clone());
    }
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        for name in fallback_names {
            let candidate = dir.join(name);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

fn companion_binary(runtime_exe: &Path, binary_names: &[&str]) -> Option<PathBuf> {
    if let Some(parent) = runtime_exe.parent() {
        for name in binary_names {
            let sibling = parent.join(name);
            if sibling.is_file() {
                return Some(sibling);
            }
        }
    }
    tool_executable("", binary_names, None)
}

fn run_in_dir(program: &Path, args: &[&str], working_dir: Option<&Path>) -> AppResult<String> {
    process::initialize_error_mode();
    let mut command = Command::new(program);
    command.args(args).stdin(Stdio::null());
    if let Some(dir) = working_dir {
        command.current_dir(dir);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000);
    }
    let output = command.output().map_err(|error| {
        AppError::Message(format!("执行 {} 失败：{error}", program.display()))
    })?;
    let text = process::output_text(&output);
    if !output.status.success() {
        return Err(AppError::Message(if text.is_empty() {
            format!("{} 返回失败状态", program.display())
        } else {
            text
        }));
    }
    Ok(text)
}

fn inspect_go(
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> LanguageDependenciesSnapshot {
    let go_exe = tool_executable("go", &["go.exe", "go"], cached_scan);
    let mut env_vars = Vec::new();
    let mut dependencies = Vec::new();
    let mut notes = Vec::new();
    let mut runtime_version = None;
    let mut gopath = std::env::var("GOPATH").unwrap_or_default();
    let mut gobin = std::env::var("GOBIN").unwrap_or_default();

    if let Some(exe) = go_exe.as_deref() {
        if let Ok(output) = process::run_capture(exe, &["env", "-json"], PROBE_TIMEOUT)
            && output.status.success()
            && let Ok(parsed) = serde_json::from_slice::<BTreeMap<String, String>>(&output.stdout)
        {
            runtime_version = parsed.get("GOVERSION").cloned();
            gopath = parsed.get("GOPATH").cloned().unwrap_or(gopath);
            gobin = parsed.get("GOBIN").cloned().unwrap_or(gobin);
            let env_specs = [
                ("GOPATH", "Espacio de trabajo y binarios globales de Go"),
                ("GOMODCACHE", "Caché de módulos descargados (pkg/mod)"),
                (
                    "GOBIN",
                    "Carpeta de ejecutables instalados con go install",
                ),
                ("GOCACHE", "Caché de compilación incremental de Go"),
                ("GOPROXY", "Proxy utilizado para resolver módulos Go"),
            ];
            for (key, description) in env_specs {
                let value = parsed.get(key).cloned().unwrap_or_default();
                let exists = !value.is_empty() && (key == "GOPROXY" || Path::new(&value).exists());
                env_vars.push(LanguageEnvVar {
                    name: key.to_string(),
                    value,
                    description: description.to_string(),
                    exists,
                });
            }
        }

        let bin_dir = if !gobin.is_empty() {
            Some(PathBuf::from(&gobin))
        } else if !gopath.is_empty() {
            Some(PathBuf::from(&gopath).join("bin"))
        } else {
            None
        };
        if let Some(bin_dir) = bin_dir
            && bin_dir.is_dir()
            && let Ok(entries) = fs::read_dir(&bin_dir)
        {
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_file() {
                    continue;
                }
                let ext_ok = path
                    .extension()
                    .is_some_and(|ext| ext.eq_ignore_ascii_case("exe"))
                    || cfg!(not(windows));
                if !ext_ok {
                    continue;
                }
                let name = path
                    .file_stem()
                    .map(|stem| stem.to_string_lossy().to_string())
                    .unwrap_or_else(|| entry.file_name().to_string_lossy().to_string());
                let (mod_path, version) = probe_go_binary_module(exe, &path)
                    .unwrap_or_else(|| (name.clone(), "local".to_string()));
                dependencies.push(LanguageDependencyItem {
                    name: mod_path,
                    version,
                    latest_version: None,
                    kind: "globalBinary".to_string(),
                    indirect: false,
                    outdated: false,
                    scope: "GOBIN".to_string(),
                    binary_path: Some(paths::simplify(path)),
                    license_or_source: Some(name),
                });
            }
        }
    } else {
        notes.push("No se detectó go.exe en PATH ni en el último escaneo.".to_string());
    }

    let go_mod_path = project_path.map(|dir| dir.join("go.mod"));
    let project_manifest_found = go_mod_path.as_deref().is_some_and(Path::is_file);
    if project_manifest_found && let Some(dir) = project_path {
        let mut parsed_from_list = false;
        if let Some(exe) = go_exe.as_deref()
            && let Ok(text) = run_in_dir(exe, &["list", "-m", "-json", "all"], Some(dir))
        {
            let modules = parse_go_list_modules(&text);
            if !modules.is_empty() {
                dependencies.extend(modules);
                parsed_from_list = true;
            }
        }
        if !parsed_from_list
            && let Some(mod_file) = go_mod_path.as_deref()
            && let Ok(content) = fs::read_to_string(mod_file)
        {
            dependencies.extend(parse_go_mod_requires(&content));
        }
    } else if project_path.is_some() {
        notes.push("No se encontró go.mod en la carpeta de proyecto indicada.".to_string());
    }

    LanguageDependenciesSnapshot {
        language_id: "go".to_string(),
        display_name: "Go".to_string(),
        runtime_version,
        executable_path: go_exe.map(paths::simplify),
        project_path: project_path.map(Path::to_path_buf),
        project_manifest_found,
        env_vars,
        dependencies,
        cache_size_label: None,
        inspected_at: Utc::now(),
        notes,
    }
}

fn probe_go_binary_module(go_exe: &Path, binary_path: &Path) -> Option<(String, String)> {
    let bin_str = binary_path.to_string_lossy().to_string();
    let output = process::run_capture(go_exe, &["version", "-m", &bin_str], Duration::from_secs(4))
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let text = process::output_text(&output);
    let mut mod_path = None;
    let mut version = None;
    for line in text.lines() {
        let trimmed = line.trim();
        let parts: Vec<&str> = trimmed.split_whitespace().collect();
        if parts.first() == Some(&"mod") && parts.len() >= 3 {
            mod_path = Some(parts[1].to_string());
            version = Some(parts[2].to_string());
            break;
        }
        if parts.first() == Some(&"path") && parts.len() >= 2 && mod_path.is_none() {
            mod_path = Some(parts[1].to_string());
        }
    }
    Some((mod_path?, version.unwrap_or_else(|| "local".to_string())))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "PascalCase")]
struct GoListModule {
    path: String,
    #[serde(default)]
    version: Option<String>,
    #[serde(default)]
    main: bool,
    #[serde(default)]
    indirect: bool,
    #[serde(default)]
    update: Option<GoModuleUpdate>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "PascalCase")]
struct GoModuleUpdate {
    version: String,
}

pub fn parse_go_list_modules(raw: &str) -> Vec<LanguageDependencyItem> {
    let mut items = Vec::new();
    let stream = serde_json::Deserializer::from_str(raw).into_iter::<GoListModule>();
    for entry in stream.flatten() {
        if entry.main {
            continue;
        }
        let latest = entry.update.map(|u| u.version);
        let version = entry.version.unwrap_or_else(|| "local".to_string());
        let outdated = latest.as_ref().is_some_and(|next| next != &version);
        items.push(LanguageDependencyItem {
            name: entry.path,
            version,
            latest_version: latest,
            kind: "module".to_string(),
            indirect: entry.indirect,
            outdated,
            scope: "go.mod".to_string(),
            binary_path: None,
            license_or_source: None,
        });
    }
    items
}

pub fn parse_go_mod_requires(content: &str) -> Vec<LanguageDependencyItem> {
    let mut items = Vec::new();
    let mut in_require_block = false;
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with("//") {
            continue;
        }
        if trimmed.starts_with("require (") || trimmed == "require(" {
            in_require_block = true;
            continue;
        }
        if in_require_block && trimmed == ")" {
            in_require_block = false;
            continue;
        }
        let indirect = trimmed.contains("// indirect");
        let code_part = trimmed.split("//").next().unwrap_or("").trim();
        let target = if in_require_block {
            code_part
        } else if let Some(rest) = code_part.strip_prefix("require ") {
            rest.trim()
        } else {
            continue;
        };
        let mut parts = target.split_whitespace();
        if let (Some(name), Some(version)) = (parts.next(), parts.next()) {
            items.push(LanguageDependencyItem {
                name: name.to_string(),
                version: version.to_string(),
                latest_version: None,
                kind: "module".to_string(),
                indirect,
                outdated: false,
                scope: "go.mod".to_string(),
                binary_path: None,
                license_or_source: None,
            });
        }
    }
    items
}

fn inspect_node(
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> LanguageDependenciesSnapshot {
    let node_exe = tool_executable("node", &["node.exe", "node"], cached_scan);
    let npm_exe = find_node_manager_binary("npm", node_exe.as_deref(), cached_scan);
    let pkg_manager = detect_node_package_manager(project_path);
    let mgr_exe = find_node_manager_binary(pkg_manager, node_exe.as_deref(), cached_scan)
        .or_else(|| npm_exe.clone());
    let mut env_vars = Vec::new();
    let mut dependencies = Vec::new();
    let mut notes = Vec::new();

    let runtime_version = node_exe.as_deref().and_then(|exe| {
        process::run_capture(exe, &["--version"], PROBE_TIMEOUT)
            .ok()
            .filter(|out| out.status.success())
            .map(|out| process::output_text(&out))
    });

    env_vars.push(LanguageEnvVar {
        name: "NODE_PACKAGE_MANAGER".to_string(),
        value: pkg_manager.to_string(),
        description: "Gestor detectado en el proyecto (pnpm / yarn / npm)".to_string(),
        exists: mgr_exe.is_some(),
    });

    if let Some(npm) = npm_exe.as_deref() {
        if let Ok(out) = process::run_capture(npm, &["root", "-g"], PROBE_TIMEOUT)
            && out.status.success()
        {
            let val = process::output_text(&out);
            env_vars.push(LanguageEnvVar {
                name: "NPM_GLOBAL_ROOT".to_string(),
                exists: Path::new(&val).exists(),
                value: val,
                description: "Carpeta de paquetes globales de npm".to_string(),
            });
        }
        if let Ok(out) = process::run_capture(npm, &["config", "get", "cache"], PROBE_TIMEOUT)
            && out.status.success()
        {
            let val = process::output_text(&out);
            env_vars.push(LanguageEnvVar {
                name: "npm_config_cache".to_string(),
                exists: Path::new(&val).exists(),
                value: val,
                description: "Directorio de caché de npm".to_string(),
            });
        }
        if let Ok(out) =
            process::run_capture(npm, &["list", "-g", "--depth=0", "--json"], PROBE_TIMEOUT)
            && let Ok(parsed) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
            && let Some(deps) = parsed.get("dependencies").and_then(|v| v.as_object())
        {
            let global_outdated = process::run_capture(
                npm,
                &["outdated", "-g", "--depth=0", "--json"],
                Duration::from_secs(6),
            )
            .ok()
            .map(|res| parse_node_outdated_json(&res.stdout))
            .unwrap_or_default();
            for (name, meta) in deps {
                let version = meta
                    .get("version")
                    .and_then(|v| v.as_str())
                    .unwrap_or("unknown")
                    .to_string();
                let latest_version = global_outdated.get(name).cloned();
                let outdated = latest_version
                    .as_deref()
                    .is_some_and(|latest| latest != version);
                dependencies.push(LanguageDependencyItem {
                    name: name.clone(),
                    version,
                    latest_version,
                    kind: "package".to_string(),
                    indirect: false,
                    outdated,
                    scope: "global".to_string(),
                    binary_path: None,
                    license_or_source: Some("npm -g".to_string()),
                });
            }
        }
    } else {
        notes.push("No se detectó npm en PATH ni junto a Node.js.".to_string());
    }

    let pkg_json = project_path.map(|dir| dir.join("package.json"));
    let project_manifest_found = pkg_json.as_deref().is_some_and(Path::is_file);
    if project_manifest_found
        && let Some(dir) = project_path
        && let Some(file) = pkg_json.as_deref()
        && let Ok(bytes) = fs::read(file)
        && let Ok(parsed) = serde_json::from_slice::<serde_json::Value>(&bytes)
    {
        let project_outdated = mgr_exe
            .as_deref()
            .and_then(|exe| query_project_node_outdated(exe, pkg_manager, dir))
            .unwrap_or_default();
        for section in ["dependencies", "devDependencies"] {
            if let Some(map) = parsed.get(section).and_then(|v| v.as_object()) {
                for (name, ver) in map {
                    let version = ver.as_str().unwrap_or("*").to_string();
                    let latest_version = project_outdated.get(name).cloned();
                    let outdated = latest_version.is_some();
                    dependencies.push(LanguageDependencyItem {
                        name: name.clone(),
                        version,
                        latest_version,
                        kind: "package".to_string(),
                        indirect: section == "devDependencies",
                        outdated,
                        scope: "package.json".to_string(),
                        binary_path: None,
                        license_or_source: Some(format!("{pkg_manager} · {section}")),
                    });
                }
            }
        }
    }

    LanguageDependenciesSnapshot {
        language_id: "node".to_string(),
        display_name: "Node.js".to_string(),
        runtime_version,
        executable_path: node_exe.map(paths::simplify),
        project_path: project_path.map(Path::to_path_buf),
        project_manifest_found,
        env_vars,
        dependencies,
        cache_size_label: None,
        inspected_at: Utc::now(),
        notes,
    }
}

fn inspect_python(
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> LanguageDependenciesSnapshot {
    let py_exe = tool_executable("python", &["python.exe", "python3", "python"], cached_scan);
    let venv_py = find_python_project_venv(project_path);
    let effective_py = venv_py.clone().or(py_exe.clone());
    let mut env_vars = Vec::new();
    let mut dependencies = Vec::new();
    let mut notes = Vec::new();

    let runtime_version = effective_py.as_deref().and_then(|exe| {
        process::run_capture(exe, &["--version"], PROBE_TIMEOUT)
            .ok()
            .filter(|out| out.status.success())
            .map(|out| process::output_text(&out))
    });

    if let Some(exe) = py_exe.as_deref() {
        env_vars.push(LanguageEnvVar {
            name: "PYTHON_EXE".to_string(),
            value: exe.display().to_string(),
            description: "Intérprete global de Python".to_string(),
            exists: exe.is_file(),
        });
    }
    if project_path.is_some() {
        let venv_root = venv_py
            .as_deref()
            .and_then(Path::parent)
            .and_then(Path::parent)
            .map(|p| p.display().to_string());
        env_vars.push(LanguageEnvVar {
            name: "PROJECT_VENV".to_string(),
            value: venv_root.unwrap_or_else(|| "No detectado (.venv)".to_string()),
            description: "Entorno virtual (.venv / venv) del proyecto".to_string(),
            exists: venv_py.is_some(),
        });
    } else if let Ok(venv) = std::env::var("VIRTUAL_ENV") {
        env_vars.push(LanguageEnvVar {
            name: "VIRTUAL_ENV".to_string(),
            exists: Path::new(&venv).is_dir(),
            value: venv,
            description: "Entorno virtual activo en la sesión".to_string(),
        });
    }

    if let Some(exe) = effective_py.as_deref() {
        let scope_label = if venv_py.is_some() {
            ".venv"
        } else {
            "site-packages"
        };
        let outdated_map = process::run_capture(
            exe,
            &["-m", "pip", "list", "--outdated", "--format=json"],
            Duration::from_secs(6),
        )
        .ok()
        .filter(|out| out.status.success())
        .and_then(|out| serde_json::from_slice::<Vec<PipOutdatedItem>>(&out.stdout).ok())
        .map(|items| {
            items
                .into_iter()
                .map(|item| (item.name.to_ascii_lowercase(), item.latest_version))
                .collect::<BTreeMap<_, _>>()
        })
        .unwrap_or_default();

        if let Ok(out) = process::run_capture(
            exe,
            &["-m", "pip", "list", "--format=json"],
            PROBE_TIMEOUT,
        ) && out.status.success()
            && let Ok(list) = serde_json::from_slice::<Vec<PipListItem>>(&out.stdout)
        {
            for pkg in list {
                let latest_version = outdated_map.get(&pkg.name.to_ascii_lowercase()).cloned();
                let outdated = latest_version.is_some();
                dependencies.push(LanguageDependencyItem {
                    name: pkg.name,
                    version: pkg.version,
                    latest_version,
                    kind: "package".to_string(),
                    indirect: false,
                    outdated,
                    scope: scope_label.to_string(),
                    binary_path: None,
                    license_or_source: Some(if venv_py.is_some() {
                        "pip (.venv)".to_string()
                    } else {
                        "pip".to_string()
                    }),
                });
            }
        }
    } else {
        notes.push("No se detectó python.exe en PATH ni en el último escaneo.".to_string());
    }

    let req_found = project_path.is_some_and(|dir| {
        dir.join("requirements.txt").is_file() || dir.join("pyproject.toml").is_file()
    });
    let project_manifest_found = req_found || venv_py.is_some();
    LanguageDependenciesSnapshot {
        language_id: "python".to_string(),
        display_name: "Python".to_string(),
        runtime_version,
        executable_path: effective_py.map(paths::simplify),
        project_path: project_path.map(Path::to_path_buf),
        project_manifest_found,
        env_vars,
        dependencies,
        cache_size_label: None,
        inspected_at: Utc::now(),
        notes,
    }
}

#[derive(Debug, Deserialize)]
struct PipListItem {
    name: String,
    version: String,
}

#[derive(Debug, Deserialize)]
struct PipOutdatedItem {
    name: String,
    latest_version: String,
}

pub fn detect_node_package_manager(project_path: Option<&Path>) -> &'static str {
    let Some(dir) = project_path else {
        return "npm";
    };
    let pkg_json = dir.join("package.json");
    if let Ok(bytes) = fs::read(pkg_json)
        && let Ok(parsed) = serde_json::from_slice::<serde_json::Value>(&bytes)
        && let Some(mgr) = parsed.get("packageManager").and_then(|v| v.as_str())
    {
        let lower = mgr.to_ascii_lowercase();
        if lower.starts_with("pnpm@") || lower == "pnpm" {
            return "pnpm";
        }
        if lower.starts_with("yarn@") || lower == "yarn" {
            return "yarn";
        }
        if lower.starts_with("npm@") || lower == "npm" {
            return "npm";
        }
    }
    if dir.join("pnpm-lock.yaml").is_file() {
        return "pnpm";
    }
    if dir.join("yarn.lock").is_file() {
        return "yarn";
    }
    "npm"
}

pub fn find_python_project_venv(project_path: Option<&Path>) -> Option<PathBuf> {
    let dir = project_path?;
    for folder in [".venv", "venv", ".virtualenv"] {
        let base = dir.join(folder);
        for rel in [
            "Scripts/python.exe",
            "Scripts/python",
            "bin/python",
            "bin/python3",
        ] {
            let candidate = base.join(rel);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

fn find_node_manager_binary(
    manager: &str,
    node_exe: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> Option<PathBuf> {
    let names: &[&str] = match manager {
        "pnpm" => &["pnpm.cmd", "pnpm"],
        "yarn" => &["yarn.cmd", "yarn"],
        _ => &["npm.cmd", "npm"],
    };
    node_exe
        .and_then(|exe| companion_binary(exe, names))
        .or_else(|| tool_executable("", names, cached_scan))
}

fn query_project_node_outdated(
    exe: &Path,
    manager: &str,
    project_dir: &Path,
) -> Option<BTreeMap<String, String>> {
    let args: &[&str] = match manager {
        "pnpm" => &["outdated", "--format", "json"],
        _ => &["outdated", "--json"],
    };
    let mut cmd = Command::new(exe);
    cmd.args(args)
        .current_dir(project_dir)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let output = cmd.output().ok()?;
    Some(parse_node_outdated_json(&output.stdout))
}

pub fn parse_node_outdated_json(bytes: &[u8]) -> BTreeMap<String, String> {
    let mut result = BTreeMap::new();
    let Ok(parsed) = serde_json::from_slice::<serde_json::Value>(bytes) else {
        return result;
    };
    if let Some(map) = parsed.as_object() {
        for (name, meta) in map {
            if let Some(latest) = meta.get("latest").and_then(|v| v.as_str()) {
                result.insert(name.clone(), latest.to_string());
            }
        }
    } else if let Some(arr) = parsed.as_array() {
        for item in arr {
            if let (Some(name), Some(latest)) = (
                item.get("name").and_then(|v| v.as_str()),
                item.get("latest").and_then(|v| v.as_str()),
            ) {
                result.insert(name.to_string(), latest.to_string());
            }
        }
    }
    result
}

fn inspect_rust(
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> LanguageDependenciesSnapshot {
    let rustc_exe = tool_executable("rust", &["rustc.exe", "rustc"], cached_scan);
    let cargo_exe = rustc_exe
        .as_deref()
        .and_then(|exe| companion_binary(exe, &["cargo.exe", "cargo"]))
        .or_else(|| tool_executable("", &["cargo.exe", "cargo"], cached_scan));
    let mut env_vars = Vec::new();
    let mut dependencies = Vec::new();
    let mut notes = Vec::new();

    let runtime_version = rustc_exe.as_deref().and_then(|exe| {
        process::run_capture(exe, &["--version"], PROBE_TIMEOUT)
            .ok()
            .filter(|out| out.status.success())
            .map(|out| process::output_text(&out))
    });

    if let Ok(cargo_home) = std::env::var("CARGO_HOME") {
        env_vars.push(LanguageEnvVar {
            name: "CARGO_HOME".to_string(),
            exists: Path::new(&cargo_home).is_dir(),
            value: cargo_home,
            description: "Registro de crates y binarios globales de Cargo".to_string(),
        });
    }
    if let Ok(rustup_home) = std::env::var("RUSTUP_HOME") {
        env_vars.push(LanguageEnvVar {
            name: "RUSTUP_HOME".to_string(),
            exists: Path::new(&rustup_home).is_dir(),
            value: rustup_home,
            description: "Cadenas de compilación de Rustup".to_string(),
        });
    }

    if let Some(cargo) = cargo_exe.as_deref() {
        if let Ok(out) = process::run_capture(cargo, &["install", "--list"], PROBE_TIMEOUT)
            && out.status.success()
        {
            for line in process::output_text(&out).lines() {
                let trimmed = line.trim();
                if line.starts_with(' ') || trimmed.is_empty() {
                    continue;
                }
                if let Some((name, rest)) = trimmed.split_once(" v") {
                    let version = rest.trim_end_matches(':').to_string();
                    dependencies.push(LanguageDependencyItem {
                        name: name.to_string(),
                        version,
                        latest_version: None,
                        kind: "crate".to_string(),
                        indirect: false,
                        outdated: false,
                        scope: "cargo".to_string(),
                        binary_path: None,
                        license_or_source: Some("crates.io".to_string()),
                    });
                }
            }
        }
    } else {
        notes.push("No se detectó cargo en PATH ni junto a rustc.".to_string());
    }

    let cargo_toml = project_path.map(|dir| dir.join("Cargo.toml"));
    let project_manifest_found = cargo_toml.as_deref().is_some_and(Path::is_file);
    LanguageDependenciesSnapshot {
        language_id: "rust".to_string(),
        display_name: "Rust".to_string(),
        runtime_version,
        executable_path: cargo_exe.or(rustc_exe).map(paths::simplify),
        project_path: project_path.map(Path::to_path_buf),
        project_manifest_found,
        env_vars,
        dependencies,
        cache_size_label: None,
        inspected_at: Utc::now(),
        notes,
    }
}

fn run_go_action(
    request: &DependencyActionRequest,
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<(String, String)> {
    let go_exe = tool_executable("go", &["go.exe", "go"], cached_scan)
        .ok_or_else(|| AppError::Message("No se encontró go.exe en el sistema.".to_string()))?;
    match request.action.as_str() {
        "installGlobal" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = if spec.contains('@') {
                spec
            } else {
                let ver = request.version.as_deref().unwrap_or("latest").trim();
                format!("{spec}@{ver}")
            };
            let output = run_in_dir(&go_exe, &["install", &target], project_path)?;
            Ok((format!("go install {target}"), output))
        }
        "getPackage" | "updatePackage" => {
            let dir = project_path.ok_or_else(|| {
                AppError::Message(
                    "Debes indicar la carpeta del proyecto con go.mod.".to_string(),
                )
            })?;
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = if spec.contains('@') {
                spec
            } else {
                let ver = request.version.as_deref().unwrap_or("latest").trim();
                format!("{spec}@{ver}")
            };
            let output = run_in_dir(&go_exe, &["get", &target], Some(dir))?;
            Ok((format!("go get {target}"), output))
        }
        "updateAll" => {
            let snap = inspect_go(project_path, cached_scan);
            let outdated: Vec<_> = snap.dependencies.into_iter().filter(|d| d.outdated).collect();
            if outdated.is_empty() {
                return Ok((
                    "go get -u".to_string(),
                    "Todas las dependencias Go ya están actualizadas.".to_string(),
                ));
            }
            let mut logs = Vec::new();
            for item in &outdated {
                let spec = validate_package_spec(&item.name)?;
                let target = format!("{spec}@latest");
                if item.kind == "globalBinary" {
                    let out = run_in_dir(&go_exe, &["install", &target], project_path)?;
                    logs.push(format!("go install {target}: {out}"));
                } else if let Some(dir) = project_path {
                    let out = run_in_dir(&go_exe, &["get", &target], Some(dir))?;
                    logs.push(format!("go get {target}: {out}"));
                }
            }
            Ok((
                format!("Actualizar {} dependencias Go", outdated.len()),
                logs.join("\n"),
            ))
        }
        "tidy" => {
            let dir = project_path.ok_or_else(|| {
                AppError::Message("Debes indicar la carpeta del proyecto con go.mod.".to_string())
            })?;
            let output = run_in_dir(&go_exe, &["mod", "tidy"], Some(dir))?;
            Ok(("go mod tidy".to_string(), output))
        }
        "cleanCache" => {
            let output = run_in_dir(&go_exe, &["clean", "-modcache"], None)?;
            Ok(("go clean -modcache".to_string(), output))
        }
        "removePackage" => {
            let dir = project_path.ok_or_else(|| {
                AppError::Message(
                    "Para quitar un módulo de go.mod indica la carpeta del proyecto.".to_string(),
                )
            })?;
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = format!("{spec}@none");
            let output = run_in_dir(&go_exe, &["get", &target], Some(dir))?;
            Ok((format!("go get {target}"), output))
        }
        _ => Err(AppError::Message(format!(
            "Acción de Go no soportada：{}",
            request.action
        ))),
    }
}

fn project_has_npm_package(project_path: Option<&Path>, package_name: &str) -> bool {
    let Some(file) = project_path.map(|dir| dir.join("package.json")) else {
        return false;
    };
    let Ok(bytes) = fs::read(file) else {
        return false;
    };
    let Ok(parsed) = serde_json::from_slice::<serde_json::Value>(&bytes) else {
        return false;
    };
    ["dependencies", "devDependencies"].iter().any(|section| {
        parsed
            .get(*section)
            .and_then(|v| v.as_object())
            .is_some_and(|map| map.contains_key(package_name))
    })
}

fn format_node_spec(spec: &str, version: Option<&str>) -> String {
    if let Some(ver) = version.map(str::trim).filter(|v| !v.is_empty()) {
        format!("{spec}@{ver}")
    } else {
        spec.to_string()
    }
}

fn run_node_action(
    request: &DependencyActionRequest,
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<(String, String)> {
    let node_exe = tool_executable("node", &["node.exe", "node"], cached_scan);
    let npm_exe = find_node_manager_binary("npm", node_exe.as_deref(), cached_scan)
        .ok_or_else(|| AppError::Message("No se encontró npm en el sistema.".to_string()))?;
    let pkg_manager = detect_node_package_manager(project_path);
    let mgr_exe = find_node_manager_binary(pkg_manager, node_exe.as_deref(), cached_scan);

    match request.action.as_str() {
        "installGlobal" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = format_node_spec(&spec, request.version.as_deref());
            let output = run_in_dir(&npm_exe, &["install", "-g", &target], project_path)?;
            Ok((format!("npm install -g {target}"), output))
        }
        "getPackage" => {
            let dir = project_path.ok_or_else(|| {
                AppError::Message(
                    "Indica la carpeta del proyecto con package.json.".to_string(),
                )
            })?;
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = format_node_spec(&spec, request.version.as_deref());
            let (exe, used_mgr, subcmd) = match (pkg_manager, mgr_exe.as_deref()) {
                ("pnpm", Some(bin)) => (bin, "pnpm", "add"),
                ("yarn", Some(bin)) => (bin, "yarn", "add"),
                _ => (npm_exe.as_path(), "npm", "install"),
            };
            let output = run_in_dir(exe, &[subcmd, &target], Some(dir))?;
            Ok((format!("{used_mgr} {subcmd} {target}"), output))
        }
        "updatePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            if let Some(dir) = project_path
                && project_has_npm_package(Some(dir), &spec)
            {
                let (exe, used_mgr, args): (&Path, &str, Vec<&str>) =
                    match (pkg_manager, mgr_exe.as_deref()) {
                        ("pnpm", Some(bin)) => (bin, "pnpm", vec!["update", &spec, "--latest"]),
                        ("yarn", Some(bin)) => (bin, "yarn", vec!["upgrade", &spec]),
                        _ => (npm_exe.as_path(), "npm", vec!["update", &spec]),
                    };
                let output = run_in_dir(exe, &args, Some(dir))?;
                return Ok((format!("{used_mgr} {}", args.join(" ")), output));
            }
            let target = format!("{spec}@latest");
            let output = run_in_dir(&npm_exe, &["install", "-g", &target], project_path)?;
            Ok((format!("npm install -g {target}"), output))
        }
        "updateAll" => {
            let snap = inspect_node(project_path, cached_scan);
            let outdated: Vec<_> = snap.dependencies.into_iter().filter(|d| d.outdated).collect();
            if outdated.is_empty() {
                return Ok((
                    format!("{pkg_manager} update"),
                    "Todas las dependencias Node.js ya están actualizadas.".to_string(),
                ));
            }
            let mut cmds = Vec::new();
            let mut logs = Vec::new();
            let project_pkgs: Vec<String> = outdated
                .iter()
                .filter(|d| d.scope == "package.json")
                .map(|d| validate_package_spec(&d.name))
                .collect::<AppResult<Vec<_>>>()?;
            if !project_pkgs.is_empty()
                && let Some(dir) = project_path
            {
                let mut args: Vec<&str> = match (pkg_manager, mgr_exe.as_deref()) {
                    ("pnpm", Some(_)) => vec!["update", "--latest"],
                    ("yarn", Some(_)) => vec!["upgrade"],
                    _ => vec!["update"],
                };
                for pkg in &project_pkgs {
                    args.push(pkg.as_str());
                }
                let exe = mgr_exe.as_deref().unwrap_or(npm_exe.as_path());
                let used = if mgr_exe.is_some() { pkg_manager } else { "npm" };
                let out = run_in_dir(exe, &args, Some(dir))?;
                cmds.push(format!("{used} {}", args.join(" ")));
                logs.push(out);
            }
            for item in outdated.iter().filter(|d| d.scope == "global") {
                let spec = validate_package_spec(&item.name)?;
                let target = format!("{spec}@latest");
                let out = run_in_dir(&npm_exe, &["install", "-g", &target], project_path)?;
                cmds.push(format!("npm install -g {target}"));
                logs.push(out);
            }
            Ok((cmds.join(" && "), logs.join("\n")))
        }
        "removePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            if let Some(dir) = project_path
                && project_has_npm_package(Some(dir), &spec)
            {
                let (exe, used_mgr, subcmd) = match (pkg_manager, mgr_exe.as_deref()) {
                    ("pnpm", Some(bin)) => (bin, "pnpm", "remove"),
                    ("yarn", Some(bin)) => (bin, "yarn", "remove"),
                    _ => (npm_exe.as_path(), "npm", "uninstall"),
                };
                let output = run_in_dir(exe, &[subcmd, &spec], Some(dir))?;
                return Ok((format!("{used_mgr} {subcmd} {spec}"), output));
            }
            let output = run_in_dir(&npm_exe, &["uninstall", "-g", &spec], project_path)?;
            Ok((format!("npm uninstall -g {spec}"), output))
        }
        "cleanCache" => {
            let output = run_in_dir(&npm_exe, &["cache", "clean", "--force"], None)?;
            Ok(("npm cache clean --force".to_string(), output))
        }
        _ => Err(AppError::Message(format!(
            "Acción de npm no soportada：{}",
            request.action
        ))),
    }
}

fn run_python_action(
    request: &DependencyActionRequest,
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<(String, String)> {
    let venv_py = find_python_project_venv(project_path);
    let py_exe = venv_py
        .clone()
        .or_else(|| tool_executable("python", &["python.exe", "python3", "python"], cached_scan))
        .ok_or_else(|| AppError::Message("No se encontró python.exe en el sistema.".to_string()))?;
    let label = if venv_py.is_some() {
        ".venv/python"
    } else {
        "python"
    };
    match request.action.as_str() {
        "installGlobal" | "getPackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let target = match request.version.as_deref().map(str::trim) {
                Some(ver) if !ver.is_empty() && ver != "latest" => format!("{spec}=={ver}"),
                _ => spec,
            };
            let output = run_in_dir(&py_exe, &["-m", "pip", "install", &target], project_path)?;
            Ok((format!("{label} -m pip install {target}"), output))
        }
        "updatePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let output = run_in_dir(
                &py_exe,
                &["-m", "pip", "install", "--upgrade", &spec],
                project_path,
            )?;
            Ok((format!("{label} -m pip install --upgrade {spec}"), output))
        }
        "updateAll" => {
            let snap = inspect_python(project_path, cached_scan);
            let outdated: Vec<String> = snap
                .dependencies
                .into_iter()
                .filter(|d| d.outdated)
                .map(|d| validate_package_spec(&d.name))
                .collect::<AppResult<Vec<_>>>()?;
            if outdated.is_empty() {
                return Ok((
                    format!("{label} -m pip install --upgrade"),
                    "Todos los paquetes de Python ya están actualizados.".to_string(),
                ));
            }
            let mut args = vec!["-m", "pip", "install", "--upgrade"];
            for pkg in &outdated {
                args.push(pkg.as_str());
            }
            let output = run_in_dir(&py_exe, &args, project_path)?;
            Ok((
                format!("{label} -m pip install --upgrade {}", outdated.join(" ")),
                output,
            ))
        }
        "removePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let output = run_in_dir(
                &py_exe,
                &["-m", "pip", "uninstall", "-y", &spec],
                project_path,
            )?;
            Ok((format!("{label} -m pip uninstall -y {spec}"), output))
        }
        "cleanCache" => {
            let output = run_in_dir(&py_exe, &["-m", "pip", "cache", "purge"], None)?;
            Ok((format!("{label} -m pip cache purge"), output))
        }
        _ => Err(AppError::Message(format!(
            "Acción de pip no soportada：{}",
            request.action
        ))),
    }
}

fn run_rust_action(
    request: &DependencyActionRequest,
    project_path: Option<&Path>,
    cached_scan: Option<&EnvironmentScan>,
) -> AppResult<(String, String)> {
    let rustc_exe = tool_executable("rust", &["rustc.exe", "rustc"], cached_scan);
    let cargo_exe = rustc_exe
        .as_deref()
        .and_then(|exe| companion_binary(exe, &["cargo.exe", "cargo"]))
        .or_else(|| tool_executable("", &["cargo.exe", "cargo"], cached_scan))
        .ok_or_else(|| AppError::Message("No se encontró cargo en el sistema.".to_string()))?;
    match request.action.as_str() {
        "installGlobal" | "updatePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let output = run_in_dir(&cargo_exe, &["install", &spec], None)?;
            Ok((format!("cargo install {spec}"), output))
        }
        "updateAll" => {
            if let Some(dir) = project_path
                && dir.join("Cargo.toml").is_file()
            {
                let output = run_in_dir(&cargo_exe, &["update"], Some(dir))?;
                return Ok(("cargo update".to_string(), output));
            }
            let snap = inspect_rust(project_path, cached_scan);
            let outdated: Vec<String> = snap
                .dependencies
                .into_iter()
                .filter(|d| d.outdated)
                .map(|d| validate_package_spec(&d.name))
                .collect::<AppResult<Vec<_>>>()?;
            if outdated.is_empty() {
                return Ok((
                    "cargo update".to_string(),
                    "No hay crates pendientes por actualizar.".to_string(),
                ));
            }
            let mut outputs = Vec::new();
            for name in &outdated {
                let out = run_in_dir(&cargo_exe, &["install", name], None)?;
                outputs.push(format!("cargo install {name}: {out}"));
            }
            Ok((
                format!("Actualizar {} crates de Cargo", outdated.len()),
                outputs.join("\n"),
            ))
        }
        "removePackage" => {
            let spec = validate_package_spec(request.package_name.as_deref().unwrap_or(""))?;
            let output = run_in_dir(&cargo_exe, &["uninstall", &spec], None)?;
            Ok((format!("cargo uninstall {spec}"), output))
        }
        _ => Err(AppError::Message(format!(
            "Acción de cargo no soportada：{}",
            request.action
        ))),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_go_list_json_stream_with_updates_and_indirect_flags() {
        let stream = r#"
{"Path":"github.com/acme/app","Main":true}
{"Path":"github.com/gin-gonic/gin","Version":"v1.9.1","Update":{"Version":"v1.10.0"},"Indirect":false}
{"Path":"golang.org/x/sys","Version":"v0.20.0","Indirect":true}
"#;
        let parsed = parse_go_list_modules(stream);
        assert_eq!(parsed.len(), 2);
        assert_eq!(parsed[0].name, "github.com/gin-gonic/gin");
        assert!(parsed[0].outdated);
        assert_eq!(parsed[0].latest_version.as_deref(), Some("v1.10.0"));
        assert!(!parsed[0].indirect);
        assert!(parsed[1].indirect);
        assert!(!parsed[1].outdated);
    }

    #[test]
    fn parses_go_mod_requires_and_rejects_unsafe_specs() {
        let go_mod = r#"
module example.com/demo

go 1.24

require (
	github.com/jackc/pgx/v5 v5.7.2
	golang.org/x/crypto v0.32.0 // indirect
)
"#;
        let parsed = parse_go_mod_requires(go_mod);
        assert_eq!(parsed.len(), 2);
        assert_eq!(parsed[0].name, "github.com/jackc/pgx/v5");
        assert!(!parsed[0].indirect);
        assert!(parsed[1].indirect);

        assert!(validate_package_spec("golang.org/x/tools/gopls@latest").is_ok());
        assert!(validate_package_spec("--flag").is_err());
        assert!(validate_package_spec("pkg && calc").is_err());
    }

    #[test]
    fn detects_node_package_manager_and_outdated_json() {
        let temp = tempfile::tempdir().unwrap();
        assert_eq!(detect_node_package_manager(Some(temp.path())), "npm");

        fs::write(temp.path().join("pnpm-lock.yaml"), b"lockfileVersion: '9.0'\n").unwrap();
        assert_eq!(detect_node_package_manager(Some(temp.path())), "pnpm");

        fs::write(
            temp.path().join("package.json"),
            br#"{"name":"app","packageManager":"yarn@4.1.0"}"#,
        )
        .unwrap();
        assert_eq!(detect_node_package_manager(Some(temp.path())), "yarn");

        let parsed = parse_node_outdated_json(
            br#"{"vite":{"current":"5.4.0","latest":"6.0.1"},"typescript":{"current":"5.6.0","latest":"5.7.2"}}"#,
        );
        assert_eq!(parsed.get("vite").map(String::as_str), Some("6.0.1"));
        assert_eq!(parsed.get("typescript").map(String::as_str), Some("5.7.2"));
    }

    #[test]
    fn locates_python_project_venv_interpreter() {
        let temp = tempfile::tempdir().unwrap();
        let py = temp.path().join(".venv").join("Scripts").join("python.exe");
        fs::create_dir_all(py.parent().unwrap()).unwrap();
        fs::write(&py, b"stub").unwrap();
        assert_eq!(find_python_project_venv(Some(temp.path())), Some(py));
    }
}
