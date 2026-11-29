
/**
 * Haleel Design
 * Application Navigation Controller
 *
 * Frappe remains responsible for native page routing.
 * Haleel controls only the application shell and navigation.
 *
 * History management:
 * - Stores application context in browser history state.
 * - Uses localStorage as a refresh fallback.
 * - Supports multiple applications sharing the same DocType.
 * - Restores the correct application on Back and Forward.
 */

frappe.provide("frappe.haleel");

frappe.haleel.navigation = {

    initialized: false,
    activeApplication: null,
    navigationData: null,
    currentRoute: [],
    loading: false,
    routeRequest: 0,
    applicationCache: {},

    // Application history management
    pendingApplication: null,

    historyKey: "__haleel_application_context",

    storageKey: "haleel_active_application",

    // =========================================
    // INITIALIZATION
    // =========================================

    initialize() {
        if (this.initialized) return;

        if (!frappe.haleel.shell || !frappe.router) {
            console.error("[Haleel] Shell or router unavailable.");
            return;
        }

        this.currentRoute = Array.isArray(frappe.router.current_route)
            ? [...frappe.router.current_route]
            : [];

        this.initialized = true;

        console.info("[Haleel] Navigation controller initialized.");
    },

    // =========================================
    // OPEN APPLICATION
    // =========================================

    openGroup(application) {
        if (!application?.name || this.loading) return;

        this.loading = true;

        // Invalidate outstanding route-to-application lookups.
        this.routeRequest++;

        frappe.call({
            method: "haleel_design.api.navigation.get_application_navigation",

            args: {
                application: application.name
            },

            callback: (response) => {
                this.loading = false;

                const data = response.message;

                if (
                    !data ||
                    !data.application ||
                    !Array.isArray(data.navigation)
                ) {
                    frappe.msgprint(
                        "Unable to load application navigation."
                    );
                    return;
                }

                const previousApplication = this.activeApplication;

                // Cache application navigation.
                this.applicationCache[data.application] = data;

                const currentRoute = Array.isArray(
                    frappe.router?.current_route
                )
                    ? [...frappe.router.current_route]
                    : [];

                // Destination already open.
                if (
                    Array.isArray(data.landing_route) &&
                    data.landing_route.length &&
                    this.routesEqual(currentRoute, data.landing_route)
                ) {
                    const switchingApplication =
                        previousApplication !== data.application;

                    this.activateApplication(data);

                    // Create a distinct history entry when switching
                    // applications without changing the URL.
                    this.saveApplicationContext(
                        data.application,
                        switchingApplication
                    );

                    this.updateActiveRoute(currentRoute);

                    return;
                }

                // No landing route configured.
                if (
                    !Array.isArray(data.landing_route) ||
                    !data.landing_route.length
                ) {
                    this.activateApplication(data);

                    this.saveApplicationContext(data.application);

                    return;
                }

                // Keep native content hidden during route transition.
                frappe.haleel.shell.showLoading();

                // Tell the route handler which application was selected.
                this.pendingApplication = data.application;

                frappe.set_route(...data.landing_route);
            },

            error: (error) => {
                this.loading = false;

                console.error(
                    "[Haleel] Application loading failed:",
                    error
                );

                frappe.msgprint(
                    "Unable to open this application."
                );
            }
        });
    },

    // =========================================
    // ACTIVATE APPLICATION
    // =========================================

    activateApplication(data) {
        this.activeApplication = data.application;
        this.navigationData = data;

        this.applicationCache[data.application] = data;

        this.showWorkspace();
        this.renderNavigation();
    },

    // =========================================
    // RENDER NAVIGATION
    // =========================================

    renderNavigation() {
        if (!this.navigationData) return;

        if (frappe.haleel.navbar?.render) {
            frappe.haleel.navbar.render(this.navigationData);
        }
    },

    // =========================================
    // WORKSPACE
    // =========================================

    showWorkspace() {
        frappe.haleel.shell.showWorkspace();
    },

    showLauncher() {
        const currentRoute = Array.isArray(
            frappe.router?.current_route
        )
            ? frappe.router.current_route
            : [];

        if (currentRoute.length) {
            frappe.set_route("");
            return;
        }

        this.displayLauncher();
    },

    displayLauncher() {
        this.activeApplication = null;
        this.navigationData = null;
        this.pendingApplication = null;

        frappe.haleel.shell.showLauncher();

        console.info("[Haleel] Haleel launcher displayed.");
    },

    // =========================================
    // HISTORY CONTEXT
    // =========================================

    saveApplicationContext(application, push = false) {
        if (!application) return;

        const currentState =
            history.state && typeof history.state === "object"
                ? history.state
                : {};

        const newState = {
            ...currentState,
            [this.historyKey]: application
        };

        if (push) {
            // Create a separate history entry even if
            // two applications share exactly the same URL.
            history.pushState(
                newState,
                "",
                window.location.href
            );
        } else {
            // Preserve Frappe's existing history state.
            history.replaceState(
                newState,
                "",
                window.location.href
            );
        }

        try {
            localStorage.setItem(
                this.storageKey,
                application
            );
        } catch (error) {
            console.warn(
                "[Haleel] Unable to save application fallback:",
                error
            );
        }
    },

    restoreApplicationContext(application, route) {
        if (!application) return;

        const cached = this.applicationCache[application];

        // Restore directly from cache.
        if (cached) {
            this.activateApplication(cached);
            this.updateActiveRoute(route);
            return;
        }

        // Load application navigation if not cached.
        const requestId = ++this.routeRequest;
        const routeSnapshot = JSON.stringify(route);

        frappe.call({
            method: "haleel_design.api.navigation.get_application_navigation",

            args: {
                application
            },

            callback: (response) => {
                if (requestId !== this.routeRequest) return;

                const latestRoute = Array.isArray(
                    frappe.router?.current_route
                )
                    ? frappe.router.current_route
                    : [];

                if (
                    JSON.stringify(latestRoute) !== routeSnapshot
                ) {
                    return;
                }

                const data = response.message;

                if (
                    !data ||
                    !data.application ||
                    !Array.isArray(data.navigation)
                ) {
                    console.warn(
                        "[Haleel] Unable to restore application:",
                        application
                    );

                    this.loadApplicationForRoute(route);
                    return;
                }

                this.applicationCache[data.application] = data;

                this.activateApplication(data);
                this.updateActiveRoute(route);
            },

            error: (error) => {
                if (requestId !== this.routeRequest) return;

                console.error(
                    "[Haleel] Application restoration failed:",
                    error
                );
            }
        });
    },

    // =========================================
    // FIND APPLICATION FOR ROUTE
    // =========================================

    findApplicationForRoute(route) {
        for (const data of Object.values(this.applicationCache)) {
            if (this.routeBelongsToApplication(route, data)) {
                return data;
            }
        }

        return null;
    },

    routeBelongsToApplication(route, data) {
        if (!Array.isArray(route) || !route.length || !data) {
            return false;
        }

        const routeType = String(route[0]).toLowerCase();

        let itemType;
        let destination;

        if (
            (
                routeType === "list" ||
                routeType === "form" ||
                routeType === "tree"
            ) &&
            route.length >= 2
        ) {
            itemType = "doctype";
            destination = route[1];

        } else if (
            routeType === "query-report" &&
            route.length >= 2
        ) {
            itemType = "report";
            destination = route[1];

        } else {
            itemType = "page";
            destination = route[0];
        }

        const matches = (items) => {
            for (const item of items || []) {

                if (
                    item.type === itemType &&
                    item.destination === destination
                ) {
                    return true;
                }

                if (
                    item.type === "dropdown" &&
                    matches(item.items)
                ) {
                    return true;
                }
            }

            return false;
        };

        return matches(data.navigation);
    },

    // =========================================
    // LOAD APPLICATION FOR ROUTE
    // =========================================

    loadApplicationForRoute(route) {
        const requestId = ++this.routeRequest;
        const routeSnapshot = JSON.stringify(route);

        frappe.call({
            method: "haleel_design.api.navigation.get_application_for_route",

            args: {
                route: JSON.stringify(route)
            },

            callback: (response) => {
                if (requestId !== this.routeRequest) return;

                const latestRoute = Array.isArray(
                    frappe.router?.current_route
                )
                    ? frappe.router.current_route
                    : [];

                if (
                    JSON.stringify(latestRoute) !== routeSnapshot
                ) {
                    return;
                }

                const data = response.message;

                if (
                    !data ||
                    !data.application ||
                    !Array.isArray(data.navigation)
                ) {
                    console.warn(
                        "[Haleel] No authorized application matches route:",
                        route
                    );

                    this.displayLauncher();
                    return;
                }

                this.activateApplication(data);

                // Save the resolved application context.
                this.saveApplicationContext(data.application);

                this.updateActiveRoute(route);
            },

            error: (error) => {
                if (requestId !== this.routeRequest) return;

                console.error(
                    "[Haleel] Unable to restore application:",
                    error
                );

                this.displayLauncher();
            }
        });
    },

    // =========================================
    // ACTIVE ROUTE
    // =========================================

    updateActiveRoute(route) {
        if (frappe.haleel.navbar?.setActiveRoute) {
            frappe.haleel.navbar.setActiveRoute(route);
        }
    },

    // =========================================
    // ROUTE COMPARISON
    // =========================================

    routesEqual(first, second) {
        if (
            !Array.isArray(first) ||
            !Array.isArray(second)
        ) {
            return false;
        }

        return (
            first.length === second.length &&
            first.every(
                (part, index) =>
                    String(part) === String(second[index])
            )
        );
    },

    // =========================================
    // ROUTE CHANGE HANDLER
    // =========================================

    handleRouteChange(router) {
        if (!router) return;

        const route = Array.isArray(router.current_route)
            ? [...router.current_route]
            : [];

        this.currentRoute = route;

        // Desk root displays the Haleel launcher.
        if (!route.length) {
            this.routeRequest++;
            this.pendingApplication = null;

            this.displayLauncher();
            return;
        }

        // 1. An application was explicitly selected.
        if (this.pendingApplication) {
            const application = this.pendingApplication;

            this.pendingApplication = null;

            const data = this.applicationCache[application];

            if (data) {
                this.activateApplication(data);

                this.saveApplicationContext(application);

                this.updateActiveRoute(route);

                return;
            }
        }

        // 2. Restore the application belonging to
        // this exact browser-history entry.
        const historyApplication =
            history.state?.[this.historyKey];

        if (historyApplication) {
            this.restoreApplicationContext(
                historyApplication,
                route
            );

            return;
        }

        // 3. Reuse current application if the route
        // belongs to its navigation.
        if (
            this.activeApplication &&
            this.navigationData &&
            this.routeBelongsToApplication(
                route,
                this.navigationData
            )
        ) {
            this.saveApplicationContext(
                this.activeApplication
            );

            this.updateActiveRoute(route);

            return;
        }

        // 4. Use localStorage as a refresh fallback.
        let storedApplication = null;

        try {
            storedApplication = localStorage.getItem(
                this.storageKey
            );
        } catch (error) {
            console.warn(
                "[Haleel] Unable to read application fallback:",
                error
            );
        }

        if (
            storedApplication &&
            this.applicationCache[storedApplication] &&
            this.routeBelongsToApplication(
                route,
                this.applicationCache[storedApplication]
            )
        ) {
            this.restoreApplicationContext(
                storedApplication,
                route
            );

            return;
        }

        // 5. Resolve application through backend.
        frappe.haleel.shell.showLoading();

        this.loadApplicationForRoute(route);
    }
};
