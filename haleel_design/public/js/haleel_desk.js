
/**
 * Haleel Design
 * Frappe Desk Integration
 *
 * Responsibilities:
 * - Initialize the Haleel Desk shell.
 * - Listen to native Frappe route changes.
 * - Detect browser Back and Forward navigation.
 * - Restore application context when history entries
 *   have identical URLs.
 *
 * Frappe remains responsible for native routing.
 */

frappe.provide("frappe.haleel");

frappe.haleel.desk = {

    initialized: false,
    currentRoute: [],

    // =========================================
    // INITIALIZATION
    // =========================================

    initialize() {
        if (this.initialized) return;

        if (!frappe.boot || !frappe.router) {
            console.error("[Haleel] Frappe Desk is not ready.");
            return;
        }

        // A new site runs Frappe's Setup Wizard first. There are no apps to
        // launch yet, so Haleel stays out of the way and lets the wizard use
        // the whole page; it takes over on the next load after setup.
        const setupComplete =
            frappe.boot.setup_complete ?? frappe.boot.sysdefaults?.setup_complete;

        if (!setupComplete) {
            document.documentElement.classList.add("haleel-setup-pending");
            console.info("[Haleel] Setup not complete: Haleel shell disabled.");
            return;
        }

        if (!frappe.haleel.shell?.initialize()) {
            console.error("[Haleel] Unable to initialize shell.");
            return;
        }

        frappe.haleel.shell.showLoading();

        if (!frappe.haleel.navigation?.initialize) {
            console.error("[Haleel] Navigation module unavailable.");
            return;
        }

        frappe.haleel.navigation.initialize();

        if (!frappe.haleel.launcher?.initialize) {
            console.error("[Haleel] Launcher module unavailable.");
            return;
        }

        frappe.haleel.launcher.initialize();

        if (frappe.haleel.navbar?.initialize) {
            frappe.haleel.navbar.initialize();
        }

        // Listen to Frappe's native route changes.
        frappe.router.on("change", (router) => {
            this.handleRouteChange(router);
        });

        // Listen to browser Back and Forward.
        window.addEventListener("popstate", () => {
            window.setTimeout(() => {
                this.handleHistoryChange();
            }, 0);
        });

        this.initialized = true;

        console.info("[Haleel] Desk integration initialized.");

        // Resolve the route already active during refresh.
        this.handleRouteChange(frappe.router);
    },

    // =========================================
    // FRAPPE ROUTE CHANGE
    // =========================================

    handleRouteChange(router) {
        if (!router) return;

        this.currentRoute = Array.isArray(router.current_route)
            ? [...router.current_route]
            : [];

        frappe.haleel.navigation?.handleRouteChange(router);

        console.info(
            "[Haleel] Current route:",
            this.currentRoute
        );
    },

    // =========================================
    // BROWSER HISTORY CHANGE
    // =========================================

    handleHistoryChange() {
        const navigation = frappe.haleel.navigation;

        if (!navigation || !frappe.router) return;

        const route = Array.isArray(frappe.router.current_route)
            ? [...frappe.router.current_route]
            : [];

        const historyApplication =
            history.state?.[navigation.historyKey];

        const routeChanged = !navigation.routesEqual(
            route,
            navigation.currentRoute
        );

        const applicationChanged =
            historyApplication &&
            historyApplication !== navigation.activeApplication;

        // Frappe may not emit a route-change event when
        // two history entries have the same URL.
        if (routeChanged || applicationChanged) {
            console.info(
                "[Haleel] Restoring browser history context:",
                historyApplication
            );

            this.handleRouteChange(frappe.router);
        }
    }
};


// =========================================
// INITIALIZE WHEN FRAPPE DESK IS READY
// =========================================

$(document).one("app_ready", function () {
    frappe.haleel.desk.initialize();
});


// =========================================
// FALLBACK INITIALIZATION
// =========================================

if (frappe.app && frappe.boot && frappe.router) {
    frappe.haleel.desk.initialize();
}
