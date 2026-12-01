# Haleel Design — QA checklist

Manual checks before a release. Tick each box. Do them as **two users**:

- **Admin** — Administrator or a user with System Manager.
- **Normal user** — Desk User with a Nav Access record (one or two apps).

Before starting: hard-refresh (Ctrl+Shift+R) and run `bench --site <site> clear-cache` once.

Automated tests: `bench --site <test-site> run-tests --app haleel_design`
(**never on a site with real data** — ERPNext's test setup adds `_Test` records).

---

## 1. Login page

- [ ] `/login` in a private window shows the brand panel (logo or letters, name, headline, tagline, footer) and the sign-in card.
- [ ] Colours and font match Haleel Settings from the first paint (no default-colour flash).
- [ ] Sign in with email/username + password works.
- [ ] Wrong password shows Frappe's error.
- [ ] *Forgot password?* sends a reset email; *Login with Email Link* works.
- [ ] Phone width (≤ 900px): panel becomes a header above the form.
- [ ] Haleel Settings → Login Style = *Frappe Default* brings back Frappe's page.

## 2. Launcher

- [ ] After login the launcher shows: logo/letters, brand name, profile, Calendar · ToDo · Bell, welcome title.
- [ ] Only the user's apps (Nav Access) are shown; admin sees all active groups.
- [ ] One to three apps are centred; more apps fill rows from the left.
- [ ] App icons: Nav Group *Group Icon* is used when set, otherwise a matching icon.
- [ ] Profile menu: My Profile & Settings, Haleel Settings (admin only), Log Out.
- [ ] Phone width: Calendar and My ToDos move into the profile menu; bell stays.

## 3. Navigation

- [ ] Opening an app opens its **first** configured item.
- [ ] Navbar links follow the Nav Group row order.
- [ ] Reports are in **Reports ▾**; items with *Show Under Dropdown* form their own dropdown.
- [ ] Narrow the window: links that do not fit move into **More ▾** and come back when wider.
- [ ] Active link is highlighted on list, form and other views of the same DocType.
- [ ] H / logo returns to the launcher.
- [ ] Menus close on outside click and Escape.
- [ ] Switching apps updates the navbar.
- [ ] A page outside the user's apps (e.g. a Customer opened from a link field, My Profile) opens and keeps the navbar.
- [ ] A user cannot reach items/apps that are not granted (navbar and launcher), and Frappe still blocks DocTypes they have no permission for.

## 4. Routing (`/desk/...`)

- [ ] URLs have no module segment: `/desk/item`, `/desk/journal-entry`, `/desk/account/view/tree`, `/desk/query-report/<name>`.
- [ ] Old links with a module (`/desk/stock/item`) open and are rewritten to `/desk/item`.
- [ ] Query parameters are kept: `/desk/user?enabled=1`.
- [ ] Direct URL, browser refresh, Back and Forward all work and keep the right app.
- [ ] Ctrl/middle-click on a navbar link opens a new tab.
- [ ] List, Form, Tree, Report, Calendar views work.

## 5. Notifications, Events, Calendar, ToDo

- [ ] Bell shows only when the user's **Notifications** desk setting is on.
- [ ] Unread count is correct and shown as a number in the accent colour.
- [ ] A new notification (assign a document to the user, @mention them) increases the count **without refresh**, and the bell rings.
- [ ] Bell → *All*: click a notification → the document opens and it is marked read.
- [ ] *Mark all as read* clears the count on launcher and navbar.
- [ ] Bell → *Events* shows today's events; notification settings open.
- [ ] Calendar icon opens the Event calendar; event details open; creating/editing an event works.
- [ ] ToDo icon opens the user's open ToDos; its badge count is right and updates after a new assignment.
- [ ] Remind Me on a document arrives as a bell notification at the set time.
- [ ] Calendar / ToDo icons are hidden for users without read access to Event / ToDo.

## 6. Profile and Frappe Settings window

- [ ] My Profile & Settings opens Frappe's Settings window.
- [ ] Photo upload works; the avatar shows the photo in launcher and navbar.
- [ ] Normal user sees only Profile, Email, Appearance; admin sees all tabs.
- [ ] Normal user cannot change desk settings or Session Defaults (blocked on the server).
- [ ] Change Password (inside Profile) works.
- [ ] Phone/tablet (≤ 991px): tabs on top, nothing cut off.

## 7. Haleel Settings (admin)

- [ ] Fields on the left, one live preview on the right (also after several Saves).
- [ ] Preview: Launcher / App / Login, Light / Dark, Desktop / Phone.
- [ ] Colour, text colour, logo, letters, brand name, font, size, weight, login text — all change the preview immediately and nothing else until Save.
- [ ] Readability warnings appear for hard-to-read colours.
- [ ] Save applies branding to launcher, navbar, buttons, login page; other users see it after reload.
- [ ] Reset to Haleel Default + Save returns to the default look.

## 8. Theme

- [ ] Light and dark mode (Settings → Appearance): launcher, navbar, menus, bell, badges readable.
- [ ] Primary buttons (Save, Add, …) use the brand colour in forms and Frappe windows; danger buttons stay red.

## 9. ERPNext regression (native features unchanged)

- [ ] Sales Invoice: create → add items → save → submit → print/PDF.
- [ ] Purchase Order → Purchase Receipt.
- [ ] Stock Entry (Material Receipt), check Stock Ledger report.
- [ ] Journal Entry and Payment Entry.
- [ ] Chart of Accounts tree view (`/desk/account/view/tree`): expand, add child.
- [ ] A query report (e.g. General Ledger): filters, export.
- [ ] List view: filters, sort, group-by sidebar, bulk edit (admin), Report view.
- [ ] Data Import of a few rows.
- [ ] Awesomebar / Ctrl+K search opens results.
- [ ] Customize Form and a Print Format edit (admin).
- [ ] Email / comments / assignments on a document timeline.

## 10. Devices

- [ ] Desktop wide (≥ 1440px), laptop (1280px), iPad Pro, iPad Mini (768px), phone (360px).
- [ ] Chrome and Firefox (and Safari if available).

---

Result: ______ passed / ______ failed  Tested by: ________  Date: ________
