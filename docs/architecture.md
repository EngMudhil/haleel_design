# Haleel Design — architecture

How Haleel sits on top of Frappe 16, and which Frappe internals it relies on
(check these first after a Frappe upgrade).

## Principle

Frappe stays in charge of routing, forms, lists, reports, permissions,
sign-in and notifications. Haleel replaces only the **chrome**: header,
sidebar and dock become a launcher and a horizontal navbar. No Frappe core
file is modified.

## Files

| Area | Files |
|---|---|
| Shell (launcher / workspace / loading views) | `public/js/haleel_shell.js` |
| Desk start-up and route events | `public/js/haleel_desk.js` |
| App ↔ route resolution, history | `public/js/haleel_navigation.js` |
| Navbar, dropdowns, More menu | `public/js/haleel_navbar.js` |
| Launcher | `public/js/haleel_launcher.js`, `templates/includes/haleel_launcher.html` |
| Clean `/desk/<destination>` URLs | `public/js/haleel_routing.js` |
| Branding (colours, logo, font) | `branding.py`, `public/js/haleel_branding.js`, DocType *Haleel Settings* |
| Login page | `login.py`, `public/css/haleel_login.css` |
| Profile / Settings window | `public/js/haleel_profile.js`, `overrides/user.py` |
| Bell, Calendar, ToDo | `public/js/haleel_notifications.js` |
| Navigation API + cache | `api/navigation.py` |
| Styles | `public/css/haleel_theme.css` (all variables, light + dark), `public/css/haleel_desk.css` |

## Flows

**Start-up.** `app_include_js` loads the Haleel files after Frappe's desk
bundle. `haleel_branding.js` applies the palette from
`frappe.boot.haleel_branding` (added by `extend_bootinfo`) before anything is
drawn. On `app_ready`, the shell wraps Frappe's `#body`, the launcher loads,
and route changes decide between launcher and workspace.

**Navigation.** `api/navigation.py` builds, per user, the active groups and
the items they may open (Nav Access + Frappe permissions), cached in Redis
(`haleel_navigation::<user>`, 5 min) and cleared by doc events on Nav
Access, Nav Group, User, Role, Custom DocPerm, Report, Page, and on
`clear_cache`.

**Routing.** Frappe 16 writes a sidebar "shell" segment into Desk URLs.
`haleel_routing.js` overrides `frappe.router.write_shell_into_url` and
`keep_shell_moved_into` so URLs are `/desk/<destination>`.

**Branding.** Two colours → full light/dark palette in `branding.py`
(contrast-checked text colours). Desk: CSS variables in a `<style>` appended
after the theme. Login: `update_website_context` adds the panel markup and a
`html:root` variable block in the head. Saving Haleel Settings clears the
branding cache and every user's cached boot.

**Notifications.** `frappe.ui.Notifications({popover: true})` — Frappe's own
notification centre — attached to one bell that moves between the launcher
header and the navbar. `desk_settings.notifications` is read at load and then
set to 0 so Frappe's hidden sidebar/dock do not create second counters.

## Frappe internals relied on (upgrade checklist)

| Internal | Used for |
|---|---|
| `.main-section`, `#body`, `.body-sidebar-container`, `#desk-dock` | Shell wraps / hides them |
| `frappe.router.write_shell_into_url`, `keep_shell_moved_into`, `drop_shell_from_url`, `current_shell` | Clean URLs |
| `frappe.router.current_route`, `get_sub_path`, `"change"` event, `page-change` event, `frappe.container.page._route` | Route handling, no-flash page switch |
| `frappe.ui.Notifications` popover mode, `.desktop-notification-icon`, `.notification-count`, realtime `"notification"` | Bell |
| `frappe.boot.desk_settings.notifications` read by sidebar/dock | Single counter |
| `frappe.ui.show_user_settings`, `frappe.ui.SettingsDialog`, `user_settings_dialog.bundle.js` | Settings window and tab filtering |
| `frappe.core.doctype.user.user.desk_properties` | Admin-only desk settings |
| `update_website_context` hook, login template classes (`.page-card`, `.app-logo`) | Login page |
| `es-button[data-variant="solid"]` | Brand-coloured primary buttons |

## Tests

`haleel_design/tests/` (branding, login page, user limits) and
`haleel_design/haleel_design/doctype/*/test_*.py` (navigation). CI:
`.github/workflows/ci.yml` (Frappe version-16, Python 3.14, Node 24).
