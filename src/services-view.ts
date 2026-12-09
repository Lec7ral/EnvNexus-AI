import { createElement, icons } from "lucide";
import { toolBrandIcon } from "./brand-icons";
import {
  formatProbeLatency,
  serviceActionAvailability,
  serviceStatusSummary,
  validateServiceConfigInput,
  type ServicesSummary,
} from "./services-deps-rules";
import type {
  LocalServiceAction,
  LocalServiceInfo,
  LocalServiceLogsResult,
  LocalServiceProbeResult,
  LocalServiceStatusKind,
} from "./types";

export {
  formatProbeLatency,
  serviceActionAvailability,
  serviceStatusSummary,
  validateServiceConfigInput,
  type ServicesSummary,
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

function serviceStatusLabel(status: LocalServiceStatusKind): string {
  switch (status) {
    case "running":
      return "En ejecución";
    case "stopped":
      return "Detenido";
    case "notInstalled":
      return "No detectado";
    case "error":
      return "Error";
  }
}

function serviceStatusClass(status: LocalServiceStatusKind): string {
  switch (status) {
    case "running":
      return "healthy";
    case "stopped":
      return "warning";
    case "error":
      return "error";
    case "notInstalled":
      return "unknown";
  }
}

export interface ServiceElevationPrompt {
  serviceId: string;
  action: LocalServiceAction;
  message: string;
}

export interface RenderServicesOptions {
  services: LocalServiceInfo[];
  loading: boolean;
  busyServiceId?: string;
  probingServiceId?: string;
  expandedConfigIds: Set<string>;
  probeResults?: Map<string, LocalServiceProbeResult>;
  expandedLogIds?: Set<string>;
  serviceLogs?: Map<string, LocalServiceLogsResult>;
  loadingLogIds?: Set<string>;
  elevationPrompt?: ServiceElevationPrompt;
}

export function renderServicesView(options: RenderServicesOptions): string {
  const {
    services,
    loading,
    busyServiceId,
    probingServiceId,
    expandedConfigIds,
    probeResults,
    expandedLogIds,
    serviceLogs,
    loadingLogIds,
    elevationPrompt,
  } = options;
  const summary = serviceStatusSummary(services);

  return `
    <div class="page-heading compact">
      <div>
        <p class="eyebrow">SERVICIOS LOCALES</p>
        <h1>Servicios locales</h1>
        <p>Supervisa, inicia o detén tus instancias instaladas manualmente de Memurai (Redis) y PostgreSQL sin modificar el sistema.</p>
      </div>
      <div class="services-header-actions">
        <button class="secondary-button" id="refresh-local-services" ${loading ? "disabled" : ""}>
          ${icon(loading ? "LoaderCircle" : "RefreshCw", 16)}
          <span>${loading ? "Comprobando…" : "Actualizar estado"}</span>
        </button>
      </div>
    </div>

    <section class="services-summary-strip panel" aria-label="Resumen de servicios locales">
      <div class="summary-stat">
        <span>Servicios configurados</span>
        <strong class="tabular-nums">${summary.total}</strong>
      </div>
      <div class="summary-stat">
        <span>En ejecución</span>
        <strong class="tabular-nums status-good-text">${summary.running}</strong>
      </div>
      <div class="summary-stat">
        <span>Detenidos</span>
        <strong class="tabular-nums">${summary.stopped}</strong>
      </div>
      <div class="summary-stat">
        <span>Sin detectar</span>
        <strong class="tabular-nums">${summary.notInstalled}</strong>
      </div>
    </section>

    <div class="services-grid">
      ${
        services.length === 0
          ? `<div class="empty-card panel">
               ${icon("Database", 28)}
               <strong>Cargando estado de servicios…</strong>
               <span>Consultando puertos locales, servicios de Windows y rutas configuradas.</span>
             </div>`
          : services
              .map((service) =>
                renderServiceCard(service, {
                  busy: busyServiceId === service.id,
                  probing: probingServiceId === service.id,
                  configExpanded: expandedConfigIds.has(service.id),
                  probeResult: probeResults?.get(service.id),
                  logExpanded: expandedLogIds?.has(service.id) ?? false,
                  logsResult: serviceLogs?.get(service.id),
                  logsLoading: loadingLogIds?.has(service.id) ?? false,
                  elevationAction:
                    elevationPrompt?.serviceId === service.id
                      ? elevationPrompt.action
                      : undefined,
                }),
              )
              .join("")
      }
    </div>
  `;
}

interface CardRenderState {
  busy: boolean;
  probing: boolean;
  configExpanded: boolean;
  probeResult?: LocalServiceProbeResult;
  logExpanded: boolean;
  logsResult?: LocalServiceLogsResult;
  logsLoading: boolean;
  elevationAction?: LocalServiceAction;
}

function renderServiceCard(
  service: LocalServiceInfo,
  cardState: CardRenderState,
): string {
  const {
    busy,
    probing,
    configExpanded,
    probeResult,
    logExpanded,
    logsResult,
    logsLoading,
    elevationAction,
  } = cardState;
  const availability = serviceActionAvailability(service.status);
  const statusCss = serviceStatusClass(service.status);
  const brandSvg = toolBrandIcon(service.id, 30);

  return `
    <article class="service-card panel" data-service-card="${escapeHtml(service.id)}" data-service-status="${escapeHtml(service.status)}">
      <header class="service-card-header">
        <div class="service-identity">
          <span class="tool-logo tool-${escapeHtml(service.id)}">${brandSvg || icon("Database", 24)}</span>
          <div>
            <h2>${escapeHtml(service.displayName)}</h2>
            <p class="service-subtitle">${escapeHtml(service.engineLabel)}${service.version ? ` · v${escapeHtml(service.version)}` : ""}</p>
          </div>
        </div>
        <span class="status ${statusCss}">
          ${icon(service.status === "running" ? "CircleCheck" : service.status === "stopped" ? "Square" : "CircleHelp", 13)}
          <span>${serviceStatusLabel(service.status)}</span>
        </span>
      </header>

      <div class="service-meta-grid">
        <div>
          <span>Puerto local</span>
          <strong class="tabular-nums">${escapeHtml(service.host)}:${service.port}</strong>
        </div>
        <div>
          <span>Modo de control</span>
          <strong>${service.controlMode === "windowsService" ? "Servicio Windows" : "Proceso local"}</strong>
        </div>
        <div>
          <span>${service.pid ? "PID activo" : "Servicio / Binario"}</span>
          <strong class="tabular-nums path-context">${
            service.pid
              ? `PID ${service.pid}`
              : escapeHtml(service.serviceName ?? (service.executablePath ? "Ejecutable directo" : "Sin asignar"))
          }</strong>
        </div>
      </div>

      <p class="service-status-detail">${escapeHtml(service.statusDetail)}</p>

      ${
        service.lastActionMessage
          ? `<div class="service-feedback">${icon("Info", 14)}<span>${escapeHtml(service.lastActionMessage)}</span></div>`
          : ""
      }

      ${
        elevationAction
          ? `<div class="service-elevation-banner" role="alert">
               <div class="service-elevation-copy">
                 ${icon("ShieldAlert", 15)}
                 <span>El servicio de Windows requiere confirmación de administrador (UAC) para esta operación.</span>
               </div>
               <button class="secondary-button" type="button" data-service-action="${escapeHtml(elevationAction)}" data-service-id="${escapeHtml(service.id)}" data-service-elevated="true" aria-label="Reintentar como administrador (UAC) en ${escapeHtml(service.displayName)}" ${busy ? "disabled" : ""}>
                 ${icon("ShieldCheck", 14)}
                 <span>Ejecutar como administrador (UAC)</span>
               </button>
             </div>`
          : ""
      }

      ${
        probeResult
          ? `<div class="service-probe-banner ${probeResult.ok ? "ok" : "fail"}" role="status" data-service-probe-result="${escapeHtml(service.id)}">
               <div class="service-probe-head">
                 <span class="service-probe-title">
                   ${icon(probeResult.ok ? "CheckCircle2" : "AlertTriangle", 14)}
                   <strong>${escapeHtml(probeResult.summary)}</strong>
                 </span>
                 <span class="service-probe-latency tabular-nums">${escapeHtml(formatProbeLatency(probeResult.latencyMs))}</span>
               </div>
               ${
                 probeResult.rawOutput
                   ? `<code class="path-text" lang="en-US" dir="ltr">${escapeHtml(probeResult.rawOutput)}</code>`
                   : ""
               }
             </div>`
          : ""
      }

      <div class="service-connection-rows">
        <div class="service-copy-row">
          <span>Conexión</span>
          <code class="path-text" lang="en-US" dir="ltr">${escapeHtml(service.connectionUri)}</code>
          <button class="text-button" type="button" data-copy-text="${escapeHtml(service.connectionUri)}" aria-label="Copiar URI de conexión de ${escapeHtml(service.displayName)}">
            ${icon("Copy", 14)} Copiar
          </button>
        </div>
        <div class="service-copy-row">
          <span>CLI</span>
          <code class="path-text" lang="en-US" dir="ltr">${escapeHtml(service.cliCommand)}</code>
          <button class="text-button" type="button" data-copy-text="${escapeHtml(service.cliCommand)}" aria-label="Copiar comando CLI de ${escapeHtml(service.displayName)}">
            ${icon("Copy", 14)} Copiar
          </button>
        </div>
      </div>

      <div class="service-controls-row">
        <div class="service-primary-actions">
          ${
            availability.canStart
              ? `<button class="primary-button" type="button" data-service-action="start" data-service-id="${escapeHtml(service.id)}" aria-label="Iniciar ${escapeHtml(service.displayName)}" ${busy ? "disabled" : ""}>
                   ${icon(busy ? "LoaderCircle" : "Play", 15)}
                   <span>${busy ? "Iniciando…" : "Iniciar"}</span>
                 </button>`
              : ""
          }
          ${
            availability.canStop
              ? `<button class="danger-button" type="button" data-service-action="stop" data-service-id="${escapeHtml(service.id)}" aria-label="Detener ${escapeHtml(service.displayName)}" ${busy ? "disabled" : ""}>
                   ${icon(busy ? "LoaderCircle" : "Square", 15)}
                   <span>${busy ? "Deteniendo…" : "Detener"}</span>
                 </button>`
              : ""
          }
          ${
            availability.canRestart
              ? `<button class="secondary-button" type="button" data-service-action="restart" data-service-id="${escapeHtml(service.id)}" aria-label="Reiniciar ${escapeHtml(service.displayName)}" ${busy ? "disabled" : ""}>
                   ${icon("RotateCw", 15)}
                   <span>Reiniciar</span>
                 </button>`
              : ""
          }
        </div>
        <div class="service-secondary-actions">
          <button class="secondary-button" type="button" data-probe-service="${escapeHtml(service.id)}" aria-label="Probar conexión de ${escapeHtml(service.displayName)}" ${probing || busy || service.status === "notInstalled" ? "disabled" : ""}>
            ${icon(probing ? "LoaderCircle" : "Activity", 15)}
            <span>${probing ? "Probando…" : "Probar conexión"}</span>
          </button>
          <button class="secondary-button" type="button" data-toggle-service-logs="${escapeHtml(service.id)}" aria-expanded="${logExpanded}" aria-label="${logExpanded ? "Ocultar logs de" : "Ver logs de"} ${escapeHtml(service.displayName)}">
            ${icon("ScrollText", 15)}
            <span>${logExpanded ? "Ocultar logs" : "Ver logs"}</span>
          </button>
          <button class="secondary-button" type="button" data-toggle-service-config="${escapeHtml(service.id)}" aria-expanded="${configExpanded}" aria-label="${configExpanded ? "Ocultar ajustes de" : "Configurar"} ${escapeHtml(service.displayName)}">
            ${icon("SlidersHorizontal", 15)}
            <span>${configExpanded ? "Ocultar ajustes" : "Configurar"}</span>
          </button>
        </div>
      </div>

      ${
        logExpanded
          ? renderServiceLogsDrawer(service, logsResult, logsLoading)
          : ""
      }

      ${
        configExpanded
          ? renderServiceConfigForm(service, busy)
          : ""
      }
    </article>
  `;
}

function renderServiceLogsDrawer(
  service: LocalServiceInfo,
  logsResult: LocalServiceLogsResult | undefined,
  loading: boolean,
): string {
  const hasLines = Boolean(logsResult?.lines.length);
  return `
    <div class="service-logs-drawer" data-service-logs-drawer="${escapeHtml(service.id)}">
      <div class="service-logs-header">
        <div class="service-logs-meta">
          <strong>Últimas líneas del registro</strong>
          <code class="path-text" lang="en-US" dir="ltr">${escapeHtml(logsResult?.sourcePath ?? "Sin archivo de log detectado aún")}</code>
        </div>
        <button class="text-button" type="button" data-refresh-service-logs="${escapeHtml(service.id)}" aria-label="Recargar logs de ${escapeHtml(service.displayName)}" ${loading ? "disabled" : ""}>
          ${icon(loading ? "LoaderCircle" : "RefreshCw", 14)}
          <span>${loading ? "Leyendo…" : "Recargar"}</span>
        </button>
      </div>
      ${
        loading && !logsResult
          ? `<div class="service-logs-empty">Leyendo registros del servicio…</div>`
          : hasLines
            ? `<pre class="service-logs-pre" lang="en-US" dir="ltr">${escapeHtml(logsResult!.lines.join("\n"))}</pre>`
            : `<div class="service-logs-empty">No se encontraron entradas de log recientes para ${escapeHtml(service.displayName)}. Al iniciar o reiniciar el servicio aparecerán aquí.</div>`
      }
    </div>
  `;
}

function renderServiceConfigForm(service: LocalServiceInfo, busy: boolean): string {
  const isPg = service.id === "postgresql";
  return `
    <form class="service-config-form" data-service-config-form="${escapeHtml(service.id)}">
      <div class="service-form-grid">
        <label>
          <span>Puerto TCP</span>
          <input class="path-input tabular-nums" type="number" min="1" max="65535" name="port" value="${service.port}" required />
        </label>
        <label>
          <span>Nombre de servicio Windows (opcional)</span>
          <input class="path-input" lang="en-US" dir="ltr" type="text" name="serviceName" value="${escapeHtml(service.serviceName ?? "")}" placeholder="${isPg ? "postgresql-x64-17" : "Memurai"}" spellcheck="false" />
        </label>
        <label class="span-full">
          <span>${isPg ? "Ruta de pg_ctl.exe" : "Ruta de memurai.exe"}</span>
          <input class="path-input" lang="en-US" dir="ltr" type="text" name="executablePath" value="${escapeHtml(service.executablePath ?? "")}" placeholder="${isPg ? "C:\\Program Files\\PostgreSQL\\17\\bin\\pg_ctl.exe" : "C:\\Program Files\\Memurai\\memurai.exe"}" spellcheck="false" />
        </label>
        <label class="span-full">
          <span>${isPg ? "Directorio de datos (PGDATA)" : "Archivo de configuración (memurai.conf)"}</span>
          <input class="path-input" lang="en-US" dir="ltr" type="text" name="dataDir" value="${escapeHtml(service.dataDir ?? "")}" placeholder="${isPg ? "C:\\Program Files\\PostgreSQL\\17\\data" : "C:\\Program Files\\Memurai\\memurai.conf"}" spellcheck="false" />
        </label>
      </div>
      <div class="service-config-footer">
        <small>Si instalaste ${escapeHtml(service.displayName)} manualmente en otra carpeta, indica aquí el ejecutable o nombre del servicio Windows.</small>
        <button class="primary-button" type="submit" ${busy ? "disabled" : ""}>
          ${icon("Save", 15)}
          <span>Guardar ajustes</span>
        </button>
      </div>
    </form>
  `;
}

export function renderDashboardServicesCard(services: LocalServiceInfo[]): string {
  const summary = serviceStatusSummary(services);
  return `
    <section class="dashboard-services-strip panel" aria-label="Control rápido de servicios">
      <div class="dashboard-services-header">
        <div>
          <p class="eyebrow">SERVICIOS LOCALES</p>
          <h2>Servicios locales (Redis / PostgreSQL)</h2>
        </div>
        <button class="text-button" type="button" data-nav="services">
          Administrar servicios ${icon("ArrowRight", 15)}
        </button>
      </div>
      <div class="dashboard-services-list">
        ${
          services.length
            ? services
                .map((service) => {
                  const availability = serviceActionAvailability(service.status);
                  const quickAction: LocalServiceAction = availability.canStop ? "stop" : "start";
                  return `
                    <article class="dashboard-service-row" data-dashboard-service="${escapeHtml(service.id)}">
                      <div class="dashboard-service-info">
                        <span class="tool-logo small tool-${escapeHtml(service.id)}">${toolBrandIcon(service.id, 22) || icon("Database", 18)}</span>
                        <div>
                          <strong>${escapeHtml(service.displayName)}</strong>
                          <span class="tabular-nums">${escapeHtml(service.host)}:${service.port} · ${serviceStatusLabel(service.status)}</span>
                        </div>
                      </div>
                      <div class="dashboard-service-actions">
                        ${
                          service.status === "notInstalled"
                            ? `<button class="secondary-button" type="button" data-nav="services" aria-label="Configurar ${escapeHtml(service.displayName)}">Configurar</button>`
                            : `<button class="${availability.canStop ? "danger-button" : "primary-button"}" type="button" data-service-action="${quickAction}" data-service-id="${escapeHtml(service.id)}" aria-label="${availability.canStop ? "Detener" : "Iniciar"} ${escapeHtml(service.displayName)}">
                                 ${icon(availability.canStop ? "Square" : "Play", 14)}
                                 <span>${availability.canStop ? "Detener" : "Iniciar"}</span>
                               </button>`
                        }
                      </div>
                    </article>
                  `;
                })
                .join("")
            : `<div class="dashboard-service-empty">Cargando servicios locales… (${summary.total} configurados)</div>`
        }
      </div>
    </section>
  `;
}
