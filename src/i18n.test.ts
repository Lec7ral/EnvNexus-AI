import { describe, expect, it } from "vitest";
import { localizeUi, translateText } from "./i18n";
import { webBackend } from "./web-backend";

describe("interface localization", () => {
  it("translates navigation and application settings without changing data attributes", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <button data-nav="settings"><span>设置</span></button>
      <label><span>点击窗口关闭按钮时</span></label>
      <button id="save-app-preferences">保存设置</button>
    `;

    localizeUi(root, "en-US");

    expect(document.documentElement.lang).toBe("en-US");
    expect(root.querySelector("[data-nav='settings']")?.textContent).toBe("Settings");
    expect(root.textContent).toContain("When the close button is clicked");
    expect(root.querySelector("#save-app-preferences")?.textContent).toBe("Save settings");
    expect(root.querySelector("[data-nav='settings']")?.getAttribute("data-nav")).toBe(
      "settings",
    );
  });

  it("translates UI text nodes, attributes, and dynamic messages into Spanish (es-ES)", () => {
    const root = document.createElement("div");
    root.innerHTML = `
      <button data-nav="tools"><span>工具链</span></button>
      <button data-nav="diagnostics"><span>诊断与日志</span></button>
      <input id="tool-search" placeholder="搜索工具…" />
      <button class="icon-button" aria-label="打开详情" title="生成安装计划">安装</button>
      <p class="command-cache-note">命令脚本不保存工具目录。之后修改目录时，<code>*-root</code> 和 <code>*-install</code> 会读取最新设置；<code>*-list</code> 读取上次扫描快照，如目录内容有变化请手动执行 <code>env-scan</code>。</p>
      <span id="catalog-count">显示 3 / 共 4 个版本 · 4 个可安装</span>
    `;

    localizeUi(root, "es-ES");

    expect(document.documentElement.lang).toBe("es-ES");
    expect(root.querySelector("[data-nav='tools']")?.textContent).toBe("Herramientas");
    expect(root.querySelector("[data-nav='diagnostics']")?.textContent).toBe(
      "Diagnóstico y registros",
    );
    expect(root.querySelector<HTMLInputElement>("#tool-search")?.placeholder).toBe(
      "Buscar herramientas…",
    );
    expect(root.querySelector(".icon-button")?.getAttribute("aria-label")).toBe(
      "Abrir detalles",
    );
    expect(root.querySelector(".icon-button")?.getAttribute("title")).toBe(
      "Generar plan de instalación",
    );
    expect(root.querySelector(".icon-button")?.textContent).toBe("Instalar");
    expect(root.querySelector(".command-cache-note")?.textContent).toContain(
      "Los scripts no guardan los directorios de herramientas.",
    );
    expect(root.querySelector("#catalog-count")?.textContent).toBe(
      "Mostrando 3 de 4 versiones · 4 instalables",
    );
    expect(translateText("发现新版本 0.2.0", "es-ES")).toBe(
      "Nueva versión disponible: 0.2.0",
    );
    expect(
      translateText("Node.js Official Distribution · 本地缓存，过期后后台更新", "es-ES"),
    ).toBe(
      "Distribución oficial de Node.js · Caché local; se actualiza en segundo plano al expirar",
    );
    expect(translateText("- E:\\Development\\Node\\22.12.0 (重复项)", "es-ES")).toBe(
      "- E:\\Development\\Node\\22.12.0 (duplicado)",
    );
  });

  it("defaults web backend to es-ES and generates Spanish diagnostic guidance", async () => {
    window.localStorage.clear();
    const prefs = await webBackend.appPreferences();
    expect(prefs.language).toBe("es-ES");

    await webBackend.scanEnvironment();
    const guidance = await webBackend.diagnosticGuidance("JAVA_HOME_DEFAULT_MISMATCH");
    expect(guidance.analysisSource).toBe("Motor de reglas local de EnvNexus AI");
    expect(guidance.summary).toBe("JAVA_HOME no coincide con el java.exe predeterminado en PATH");
    expect(guidance.oneClickLabel).toBe("Previsualizar y reparar entorno de usuario");
  });
});

