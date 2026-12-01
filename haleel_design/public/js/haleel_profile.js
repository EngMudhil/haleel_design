/**
 * Haleel Design
 * User profile helpers
 *
 * - openSettings(): opens Frappe's own Settings window (profile photo,
 *   name, password, email, language, display preferences). Frappe
 *   normally opens it from the sidebar that Haleel hides.
 * - renderAvatar(): fills a Haleel avatar circle with the user's photo,
 *   or their initial when there is no photo.
 */

frappe.provide("frappe.haleel");

frappe.haleel.profile = {

    // Frappe's Settings window lives in its own bundle, loaded on demand.
    settingsBundle: "user_settings_dialog.bundle.js",

    // Tabs a user without System Manager sees. Admins see every tab.
    // The server also refuses the admin-only values
    // (haleel_design/overrides/user.py), so this is not only cosmetic.
    userTabs: ["profile", "email", "appearance"],

    // Set while Haleel opens the window, so only that window is shaped.
    shapingSettings: false,

    isAdmin() {
        return (
            frappe.session?.user === "Administrator" ||
            !!frappe.user?.has_role?.("System Manager")
        );
    },

    /**
     * Frappe builds the Settings window inside show_user_settings()
     * with no option to choose tabs, so Haleel shapes the options
     * the window is created with.
     */
    patchSettingsDialog() {
        const Base = frappe.ui.SettingsDialog;

        if (!Base || Base.__haleelPatched) return;

        const helper = this;

        const Shaped = class extends Base {
            constructor(opts) {
                super(helper.shapingSettings ? helper.shapeTabs(opts) : opts);
            }
        };

        Shaped.__haleelPatched = true;
        frappe.ui.SettingsDialog = Shaped;
    },

    shapeTabs(opts) {
        if (!opts || !Array.isArray(opts.tabs)) return opts;

        const admin = this.isAdmin();
        const allowed = (item) => admin || this.userTabs.includes(item.id);

        const tabs = opts.tabs
            .map((group) => ({
                ...group,
                items: (group.items || [])
                    .filter(allowed)
                    .map((item) => this.shapeTab(item))
            }))
            .filter((group) => group.items.length);

        const defaultTab = tabs.some((group) =>
            group.items.some((item) => item.id === opts.default_tab)
        )
            ? opts.default_tab
            : "profile";

        return { ...opts, tabs, default_tab: defaultTab };
    },

    /**
     * Appearance: drop the "Dock" section. Haleel hides Frappe's dock,
     * so the choice does nothing here.
     */
    shapeTab(item) {
        if (item.id !== "appearance" || typeof item.render !== "function") {
            return item;
        }

        const render = item.render;

        return {
            ...item,
            render(panel) {
                const result = render.call(this, panel);
                const dockTitle = __("Dock");

                $(panel.body)
                    .find(".settings-dialog-section-heading")
                    .each(function () {
                        const title = $(this)
                            .find(".settings-dialog-section-title")
                            .text()
                            .trim();

                        if (title === dockTitle) {
                            // The heading, then the dock cards after it.
                            $(this).nextAll().remove();
                            $(this).remove();
                        }
                    });

                return result;
            }
        };
    },

    openSettings(tab = "profile") {
        frappe
            .require(this.settingsBundle)
            .then(() => {
                if (typeof frappe.ui.show_user_settings !== "function") {
                    throw new Error("frappe.ui.show_user_settings is unavailable");
                }

                this.patchSettingsDialog();
                this.shapingSettings = true;

                return Promise.resolve(
                    frappe.ui.show_user_settings(tab)
                ).finally(() => {
                    this.shapingSettings = false;
                });
            })
            .then(() => {
                // A new photo is uploaded inside the window: refresh
                // the Haleel avatars when it closes.
                const dialog = frappe.ui._user_settings_dialog;

                dialog?.$wrapper?.one("hidden.bs.modal", () => {
                    this.refreshAvatars();
                });
            })
            .catch((error) => {
                console.error("[Haleel] Unable to open Frappe settings:", error);

                // Fallback: the user's own User form.
                const user = frappe.session?.user;

                if (user) {
                    frappe.set_route("Form", "User", user);
                }
            });
    },

    getUser() {
        const user = frappe.session?.user;
        const info = (frappe.user_info && user) ? frappe.user_info(user) : {};

        const fullName =
            info?.fullname ||
            frappe.boot?.user?.full_name ||
            frappe.session?.user_fullname ||
            user ||
            "User";

        return {
            fullName,
            image: info?.image || frappe.boot?.user?.user_image || ""
        };
    },

    /**
     * Fill an avatar element with the photo or the initial.
     */
    renderAvatar(element) {
        if (!element) return;

        const { fullName, image } = this.getUser();
        const initial = String(fullName).trim().charAt(0).toUpperCase();

        element.replaceChildren();
        element.classList.toggle("has-image", !!image);

        if (!image) {
            element.textContent = initial;
            return;
        }

        const img = document.createElement("img");

        img.src = image;
        img.alt = "";
        img.className = "haleel-profile-avatar-image";

        // Broken image URL: fall back to the initial.
        img.onerror = () => {
            element.classList.remove("has-image");
            element.replaceChildren();
            element.textContent = initial;
        };

        element.appendChild(img);
    },

    refreshAvatars() {
        document
            .querySelectorAll(".haleel-profile-avatar")
            .forEach((element) => this.renderAvatar(element));
    }
};
