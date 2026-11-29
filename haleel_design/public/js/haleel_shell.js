/**
 * Haleel Design
 * Persistent Desk Shell
 */

frappe.provide("frappe.haleel");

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

        shell.dataset.view = "workspace";
        launcher.hidden = true;
        workspace.hidden = false;
    }
};