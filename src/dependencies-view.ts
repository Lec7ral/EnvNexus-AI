import { createElement, icons } from "lucide";
import { toolBrandIcon } from "./brand-icons";
import {
  SUPPORTED_ECOSYSTEMS,
  batchUpdateButtonLabel,
  filterDependencies,
  findEcosystemMeta,
  projectInstallButtonLabel,
  summarizeDependencies,
  supportsProjectPackageInstall,
  validateDependencyPackageInput,
  type DependenciesSummary,
  type DependencyFilterKind,
} from "./services-deps-rules";
import type {
  DependencyActionResult,
  LanguageDependenciesSnapshot,
  LanguageDependencyItem,
  LanguageEcosystemId,
} from "./types";

export {
  SUPPORTED_ECOSYSTEMS,
  batchUpdateButtonLabel,
  filterDependencies,
  projectInstallButtonLabel,
  summarizeDependencies,
  supportsProjectPackageInstall,
  validateDependencyPackageInput,
  type DependenciesSummary,
  type DependencyFilterKind,
};

function icon(name: keyof typeof icons, size = 16): string {
  const node = createElement(icons[name], {
    width: size,
    height: size,
    "stroke-width": 1.8,
    "aria-hidden": "true",
    focusable: "false",
  });
  return node.outerHTML;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export interface RenderDependenciesOptions {
  languageId: LanguageEcosystemId;
  snapshot?: LanguageDependenciesSnapshot;
  projectPathInput: string;
  searchQuery: string;
  filter: DependencyFilterKind;
  loading: boolean;
  busyAction: boolean;
  lastResult?: DependencyActionResult;
}

export function renderDependenciesView(options: RenderDependenciesOptions): string {
  const {
    languageId,
    snapshot,
    projectPathInput,
    searchQuery,
    filter,
    loading,
    busyAction,
    lastResult,
  } = options;
  const meta = findEcosystemMeta(languageId);
  const dependencies = snapshot?.dependencies ?? [];
  const summary = summarizeDependencies(dependencies);
  const filtered = filterDependencies(dependencies, searchQuery, filter);
  const detectedNodeManager =
    snapshot?.envVars.find((v) => v.name === "NODE_PACKAGE_MANAGER")?.value ?? "npm";
  const hasPythonVenv = Boolean(
    snapshot?.envVars.find((v) => v.name === "PROJECT_VENV")?.exists,
  );
  const showProjectInstall = supportsProjectPackageInstall(languageId);
  const projectHint =
    languageId === "go"
      ? "go.mod"
      : languageId === "node"
        ? `package.json · ${detectedNodeManager}`
        : languageId === "python"
          ? hasPythonVenv
            ? ".venv · requirements.txt"
            : "requirements.txt / .venv"
          : "Cargo.toml";

  return `
    <div class="page-heading compact">
      <div>
        <p class="eyebrow">DEPENDENCIAS DE LENGUAJE</p>
        <h1>Dependencias por lenguaje</h1>
        <p>Inspecciona lo que ya tienes instalado globalmente y en tu proyecto (${escapeHtml(meta.label)}), actualiza módulos o limpia cachés de compilación.</p>
      </div>
      <div class="deps-header-actions">
        ${
          summary.outdated > 0
            ? `<button class="primary-button" type="button" id="deps-update-all" aria-label="Actualizar todas las dependencias desactualizadas (${summary.outdated})" ${loading || busyAction ? "disabled" : ""}>
                 ${icon(busyAction ? "LoaderCircle" : "ArrowUpCircle", 16)}
                 <span>${escapeHtml(batchUpdateButtonLabel(summary.outdated))}</span>
               </button>`
            : ""
        }
        <button class="secondary-button" type="button" id="refresh-dependencies" ${loading || busyAction ? "disabled" : ""}>
          ${icon(loading ? "LoaderCircle" : "RefreshCw", 16)}
          <span>${loading ? "Inspeccionando…" : "Actualizar lista"}</span>
        </button>
      </div>
    </div>

    <div class="deps-ecosystem-tabs" role="tablist" aria-label="Ecosistema de lenguaje">
      ${SUPPORTED_ECOSYSTEMS.map(
        (eco) => `
          <button
            type="button"
            role="tab"
            aria-selected="${eco.id === languageId}"
            class="deps-eco-tab ${eco.id === languageId ? "active" : ""}"
            data-dep-lang="${eco.id}"
          >
            <span class="tool-logo tiny tool-${eco.id}">${toolBrandIcon(eco.id, 18)}</span>
            <span>${escapeHtml(eco.label)}</span>
          </button>
        `,
      ).join("")}
    </div>

    <section class="deps-context-panel panel">
      <div class="deps-runtime-row">
        <div class="deps-runtime-id">
          <span class="tool-logo tool-${languageId}">${toolBrandIcon(languageId, 28)}</span>
          <div>
            <strong>${escapeHtml(snapshot?.displayName ?? meta.label)}</strong>
            <span class="path-context">
              ${escapeHtml(snapshot?.runtimeVersion ?? "Versión sin detectar")}
              ${snapshot?.executablePath ? ` · ${escapeHtml(snapshot.executablePath)}` : ""}
            </span>
          </div>
        </div>
        <div class="deps-kpis">
          <div><span>Instaladas</span><strong class="tabular-nums">${summary.total}</strong></div>
          <div><span>Directas</span><strong class="tabular-nums">${summary.direct}</strong></div>
          <div><span>Desactualizadas</span><strong class="tabular-nums ${summary.outdated ? "status-warn-text" : ""}">${summary.outdated}</strong></div>
          <div><span>Caché</span><strong class="tabular-nums">${escapeHtml(snapshot?.cacheSizeLabel ?? "Local")}</strong></div>
        </div>
      </div>

      <div class="deps-project-bar">
        <label class="deps-project-input-wrap">
          <span>Carpeta del proyecto (${escapeHtml(projectHint)})</span>
          <input
            class="path-input"
            lang="en-US"
            dir="ltr"
            id="deps-project-path"
            value="${escapeHtml(projectPathInput)}"
            placeholder="Ej.: E:\\Workspace\\mi-servicio-go"
            spellcheck="false"
          />
        </label>
        <div class="deps-project-buttons">
          <button class="secondary-button" type="button" id="inspect-project-deps" ${loading || busyAction ? "disabled" : ""}>
            ${icon("FolderSearch", 15)}
            <span>Inspeccionar carpeta</span>
          </button>
          <button class="secondary-button" type="button" id="browse-project-deps" ${loading || busyAction ? "disabled" : ""}>
            ${icon("FolderOpen", 15)}
            <span>Explorar</span>
          </button>
          ${
            languageId === "go"
              ? `<button class="secondary-button" type="button" data-dep-action="tidy" ${busyAction ? "disabled" : ""}>
                   ${icon("Sparkles", 15)}
                   <span>go mod tidy</span>
                 </button>`
              : ""
          }
          <button class="secondary-button" type="button" data-dep-action="cleanCache" ${busyAction ? "disabled" : ""}>
            ${icon("Trash2", 15)}
            <span>Limpiar caché</span>
          </button>
        </div>
      </div>

      ${
        snapshot?.envVars.length
          ? `<div class="deps-env-grid">
               ${snapshot.envVars
                 .map(
                   (envVar) => `
                     <div class="deps-env-item">
                       <div class="deps-env-top">
                         <strong>${escapeHtml(envVar.name)}</strong>
                         <span class="deps-env-state ${envVar.exists ? "ok" : "unset"}">${envVar.exists ? "Disponible" : "Sin crear"}</span>
                       </div>
                       <code class="path-text" lang="en-US" dir="ltr" title="${escapeHtml(envVar.value)}">${escapeHtml(envVar.value || "—")}</code>
                       <small>${escapeHtml(envVar.description)}</small>
                     </div>
                   `,
                 )
                 .join("")}
             </div>`
          : ""
      }
    </section>

    <section class="deps-install-bar panel">
      <div class="deps-install-inputs">
        <label>
          <span>${escapeHtml(meta.installLabel)}</span>
          <input
            class="path-input"
            lang="en-US"
            dir="ltr"
            id="deps-install-spec"
            placeholder="${escapeHtml(meta.placeholder)}"
            spellcheck="false"
          />
        </label>
        <div class="deps-install-actions">
          <button class="primary-button" type="button" id="deps-install-global" ${busyAction ? "disabled" : ""}>
            ${icon(busyAction ? "LoaderCircle" : "Download", 15)}
            <span>${languageId === "go" ? "go install (Global)" : "Instalar global"}</span>
          </button>
          ${
            showProjectInstall
              ? `<button class="secondary-button" type="button" id="deps-install-project" ${busyAction ? "disabled" : ""}>
                   ${icon("PackagePlus", 15)}
                   <span>${escapeHtml(projectInstallButtonLabel(languageId, detectedNodeManager, hasPythonVenv))}</span>
                 </button>`
              : ""
          }
        </div>
      </div>
      ${
        lastResult
          ? `<div class="deps-action-result" role="status">
               ${icon("Terminal", 15)}
               <div>
                 <code>${escapeHtml(lastResult.command)}</code>
                 <span>${escapeHtml(lastResult.output)}</span>
               </div>
             </div>`
          : ""
      }
    </section>

    <section class="panel deps-list-panel">
      <div class="deps-toolbar">
        <label class="search-field">
          ${icon("Search", 16)}
          <input id="deps-search" placeholder="Buscar paquete, módulo o versión…" value="${escapeHtml(searchQuery)}" />
        </label>
        <div class="filter-pills" role="group" aria-label="Filtrar dependencias">
          ${(
            [
              ["all", "Todas"],
              ["direct", "Directas / Globales"],
              ["indirect", "Indirectas"],
              ["outdated", "Desactualizadas"],
            ] as const
          )
            .map(
              ([id, label]) => `
                <button type="button" class="${filter === id ? "active" : ""}" data-dep-filter="${id}">${label}</button>
              `,
            )
            .join("")}
        </div>
      </div>

      ${
        filtered.length
          ? `<div class="deps-table-wrap">
               <table class="deps-table">
                 <thead>
                   <tr>
                     <th>Paquete / Módulo</th>
                     <th>Ámbito</th>
                     <th>Versión instalada</th>
                     <th>Disponible</th>
                     <th class="align-right">Acciones</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${filtered
                     .map(
                       (item) => `
                         <tr data-dep-row="${escapeHtml(item.name)}">
                           <td>
                             <div class="deps-pkg-cell">
                               <strong class="path-text" lang="en-US" dir="ltr">${escapeHtml(item.name)}</strong>
                               <span class="deps-pkg-meta">
                                 ${escapeHtml(kindLabel(item.kind))}
                                 ${item.indirect ? " · indirecta" : ""}
                                 ${item.binaryPath ? ` · ${escapeHtml(item.binaryPath)}` : ""}
                               </span>
                             </div>
                           </td>
                           <td><code class="deps-scope">${escapeHtml(item.scope)}</code></td>
                           <td class="tabular-nums"><code>${escapeHtml(item.version)}</code></td>
                           <td class="tabular-nums">
                             ${
                               item.outdated && item.latestVersion
                                 ? `<span class="deps-update-available">${icon("ArrowUpCircle", 14)} ${escapeHtml(item.latestVersion)}</span>`
                                 : `<span class="deps-up-to-date">Al día</span>`
                             }
                           </td>
                           <td class="align-right">
                             <div class="deps-row-actions">
                               ${
                                 item.outdated
                                   ? `<button class="secondary-button" type="button" data-dep-update="${encodeURIComponent(item.name)}" aria-label="Actualizar ${escapeHtml(item.name)}" ${busyAction ? "disabled" : ""}>
                                        ${icon("ArrowUp", 14)} Actualizar
                                      </button>`
                                   : ""
                               }
                               <button class="danger-button" type="button" data-dep-remove="${encodeURIComponent(item.name)}" aria-label="Quitar ${escapeHtml(item.name)}" ${busyAction ? "disabled" : ""}>
                                 ${icon("Trash2", 14)} Quitar
                               </button>
                             </div>
                           </td>
                         </tr>
                       `,
                     )
                     .join("")}
                 </tbody>
               </table>
             </div>`
          : `<div class="drawer-empty">
               ${icon("Package", 26)}
               <span>${
                 dependencies.length
                   ? "No hay dependencias que coincidan con el filtro o búsqueda actual."
                   : "Aún no se detectaron dependencias para este lenguaje o carpeta."
               }</span>
               ${
                 dependencies.length
                   ? `<button class="text-button" type="button" id="deps-reset-filter">Limpiar filtros</button>`
                   : ""
               }
             </div>`
      }
    </section>
  `;
}

function kindLabel(kind: LanguageDependencyItem["kind"]): string {
  switch (kind) {
    case "globalBinary":
      return "Binario CLI";
    case "module":
      return "Módulo";
    case "crate":
      return "Crate";
    default:
      return "Paquete";
  }
}
