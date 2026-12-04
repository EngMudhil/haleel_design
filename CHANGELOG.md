# Changelog

## Unreleased

- Applications (Nav Group) and App Access (Nav Access) keep a change history: each form shows who changed what and the old value.

## 2.0.1 — 2026-12

- New sites start with ready-made applications (Selling, Buying, Stock, Accounting, Point of Sale, Settings); admins can add them from the empty launcher on existing sites.
- Empty launcher explains what to do (admins: add defaults or create your own).
- Haleel stays out of the way during Frappe's Setup Wizard on a new site.
- Faster navigation: application navbars are prefetched, Back/Forward in the same app no longer redraws the navbar, lighter permission checks.

## 2.0.0 — 2026-12

A rebuild of the Haleel Desk experience on Frappe 16.

### Navigation and routing
- Clean Desk URLs without the module segment (`/desk/item`); old links are rewritten.
- Pages outside the user's applications (linked documents, My Profile) open with the current navbar instead of falling back to the launcher.
- The first configured item opens when an application opens; links follow the Nav Group row order.
- New Nav Item field **Show Under Dropdown** for custom navbar dropdowns; reports stay under **Reports**.
- **More ▾** menu for links that do not fit; menus close on outside click and Escape.
- Active link stays highlighted on list, form and other views of a DocType.
- Per-user navigation cache, cleared when navigation, users, roles or permissions change.
- Nav Access drops rows whose item is not part of the selected group.
- Navbar links are real links (hover shows the URL, Ctrl/middle-click opens a new tab).

### Launcher and theme
- One theme file with every colour, font and size, plus dark mode.
- Launcher grid: short lists centred, longer lists fill rows from the left; tighter header; refined typography.
- Nav Group *Group Icon* is used on the launcher card.
- Phones and tablets: responsive launcher and navbar; Frappe's Settings window fits small screens.

### Branding (new: Haleel Settings)
- Brand name, logo, dark-background logo, logo letters (initials when there is no logo).
- Brand and accent colours with a derived palette (hover, dark mode, readable text), optional text colours.
- Typography: font for the whole Desk, text size, heading weight.
- WordPress-style live preview (launcher, app, login; light/dark; desktop/phone) with readability warnings.
- Primary buttons, including Frappe's own windows, use the brand colour.

### Login page
- Split brand panel (logo, headline, tagline, footer) with a launcher-style sign-in card, or Frappe's default page.
- Optional sync of logo and name to Frappe's App Logo / App Name.

### Notifications, calendar and ToDo
- Frappe's notification centre as a header bell on launcher and navbar: live unread count, events, mark all read, short ring on new notifications.
- Calendar and My ToDos (with open count) next to the bell; on phones they move into the profile menu.
- Follows each user's Notifications desk setting; one unread counter only.

### Profile and permissions
- My Profile & Settings opens Frappe's Settings window; avatars show the user's photo.
- Normal users see only Profile, Email and Appearance; desk settings and Session Defaults are admin-only on the server.
- Change Password removed from the Haleel profile menu (still in My Profile).

### Maintenance
- Removed: old launcher Desk page (patch deletes it), backups, unused Phosphor fonts, Tailwind, broken `www/index`.
- Launcher template escapes user and application names.
- Tests for navigation, branding, login page and user limits; CI updated for Frappe 16 (Python 3.14, Node 24).
- Docs: admin guide, architecture, QA checklist.
