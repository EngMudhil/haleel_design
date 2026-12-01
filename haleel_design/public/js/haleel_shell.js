/**
 * Haleel Design
 * Persistent Desk Shell
 */

frappe.provide("frappe.haleel");

/**
 * Lucide icon from /assets/haleel_design/icons, coloured with the
 * text colour (see .haleel-icon in haleel_desk.css).
 */
frappe.haleel.icon = function (name, className = "") {
    const element = document.createElement("span");

    element.className = `haleel-icon ${className}`.trim();
    element.setAttribute("aria-hidden", "true");
    element.style.setProperty(
        "--haleel-icon",
        `url("/assets/haleel_design/icons/${name}.svg")`
    );

    return element;
};

frappe.haleel.shell = {
    initialized: false,
    elements: {},

    initialize() {
        if (this.initialized) return true;

        const mainSection = document.querySelector(".main-section");
        const body = document.querySelector("#body");

        if (!mainSection || !body) {
            console.error("[Haleel] Main Desk containers not found.");
            return false;
        }

        const shell = document.createElement("div");
        shell.id = "haleel-shell";
        shell.className = "haleel-shell";
        shell.dataset.view = "loading";

        const launcher = document.createElement("div");
        launcher.id = "haleel-launcher";
        launcher.className = "haleel-launcher";
        launcher.hidden = true;

        const workspace = document.createElement("div");
        workspace.id = "haleel-workspace";
        workspace.className = "haleel-workspace";
        workspace.hidden = true;

        const navigation = document.createElement("div");
        navigation.id = "haleel-navigation";
        navigation.className = "haleel-navigation";

        const content = document.createElement("div");
        content.id = "haleel-content";
        content.className = "haleel-content";

        workspace.append(navigation, content);
        shell.append(launcher, workspace);

        mainSection.insertBefore(shell, body);
        content.appendChild(body);

        this.elements = {
            shell,
            launcher,
            workspace,
            navigation,
            content,
            body
        };

        // A new page was put on screen by Frappe: content is current.
        $(document).on("page-change", () => {
            this.contentReady();
        });

        this.initialized = true;

        console.info("[Haleel] Persistent shell created.");

        return true;
    },

    showLoading() {
        const { shell, launcher, workspace } = this.elements;

        if (!shell) return;

        shell.dataset.view = "loading";
        launcher.hidden = true;
        workspace.hidden = true;
    },

    showLauncher() {
        const { shell, launcher, workspace } = this.elements;

        if (!shell) return;

        shell.dataset.view = "launcher";
        launcher.hidden = false;
        workspace.hidden = true;
    },

    showWorkspace() {
        const { shell, launcher, workspace } = this.elements;

        if (!shell) return;

        const comingFromLauncher = shell.dataset.view !== "workspace";

        shell.dataset.view = "workspace";
        launcher.hidden = true;
        workspace.hidden = false;

        // Leaving the launcher while Frappe is still loading the new
        // page (e.g. a form fetching its document): the page on screen
        // is still Frappe's own home page, hidden behind the launcher.
        // Keep it invisible until Frappe shows the new page.
        if (comingFromLauncher && this.isShowingStalePage()) {
            this.awaitContent();
        }
    },

    isShowingStalePage() {
        const page = frappe.container?.page;

        if (!page) return true;

        try {
            return page._route !== frappe.router.get_sub_path();
        } catch (error) {
            return false;
        }
    },

    awaitContent() {
        const { shell } = this.elements;

        shell.dataset.awaiting = "page";

        // Never stay blank: a route Frappe cannot render
        // ("Page not found") does not change the page.
        clearTimeout(this.awaitTimer);
        this.awaitTimer = setTimeout(() => this.contentReady(), 4000);
    },

    contentReady() {
        const { shell } = this.elements;

        if (!shell) return;

        clearTimeout(this.awaitTimer);
        delete shell.dataset.awaiting;
    }
};