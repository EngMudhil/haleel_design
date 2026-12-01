# Haleel Design — admin guide

For System Managers setting up Haleel for a company. Everything here is
done from the Desk; no code changes.

## 1. Applications (launcher and navbar)

Haleel shows **applications** on the launcher. Each application has its
own horizontal navbar.

### Nav Group — one application

`/desk/nav-group` → New.

| Field | Meaning |
|---|---|
| Group Title | Name on the launcher card, e.g. *Selling* |
| Group Icon | Optional [Lucide](https://lucide.dev/icons) icon name, e.g. `shopping-cart`. Empty = picked from the title |
| Is Active | Inactive groups are hidden for everyone |
| Navigation Items | The navbar, in this order (see below) |

Each **Nav Item** row:

| Field | Meaning |
|---|---|
| Name | Label in the navbar |
| Item Type | DocType, Report or Page |
| Destination | The DocType / Report / Page to open |
| Show Under Dropdown | Optional. Rows with the same text form one dropdown (e.g. *Setup*). Reports without a value go under **Reports** |
| Is Visible | Unticked rows are hidden |

- The **first row opens** when the application is opened.
- Tree DocTypes (e.g. Account) open in tree view automatically.
- Items a user has no permission for are hidden automatically.

### Nav Access — who sees what

`/desk/nav-access` → New, one record per user.

1. Pick the **User**, tick **Is Active**, save.
2. **Configure Navigation Items** → choose a Nav Group → tick items, or tick
   nothing to give **all visible items** of that group. Repeat per group.

Administrator always sees every active group. Rows pointing to items that
are not in their group are removed on save (they never gave access).

## 2. Haleel Settings — branding

Profile menu → **Haleel Settings** (admins only), or `/desk/haleel-settings`.
The right side is a **live preview**; nothing changes for users until **Save**.
Other users see changes after reloading.

| Section | Fields |
|---|---|
| Brand | Brand Name; *Use on Login Page* (also sets Frappe's App Logo/App Name) |
| Logo | Logo (light backgrounds), Logo for Dark Backgrounds, Logo Letters (shown when there is no logo; empty = brand initials, then company abbreviation, then H) |
| Colours | Brand Colour (navbar, primary buttons), Accent Colour (tiles, avatar, highlights). Hover, dark mode and text colours are derived automatically |
| Text Colours | Optional overrides: heading, text (light mode only), navbar text, text on accent, login panel text |
| Typography | Font (whole Desk), Text Size, Heading Weight |
| Login Page | Style (Split Panel / Frappe Default), Headline, Tagline, Footer Text |

- The preview warns when a colour is hard to read.
- **Reset to Haleel Default** clears everything (press Save to apply).
- Fonts other than Inter and System Default load from Google Fonts.

## 3. Notifications, Calendar, ToDo

- The bell appears for users whose **Notifications** desk setting is on:
  User → Settings → Desk Settings, or for everyone with a role:
  Role → Desk Settings → Notifications.
- Calendar / ToDo icons appear for users who can read Event / ToDo.
- Notification rules are Frappe's own (`/desk/notification`); Haleel only
  shows them.

## 4. What users can change themselves

My Profile & Settings opens Frappe's Settings window.

- **Normal users:** Profile (photo, name, password), Email, Appearance.
- **Admins:** every tab, including Lists/Forms/Reports desk switches and
  Session Defaults. These are refused on the server for normal users too.

## 5. After updating the app

```bash
bench --site <site> migrate
bench build --app haleel_design
bench --site <site> clear-cache
```
