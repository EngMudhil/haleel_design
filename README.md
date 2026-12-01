# Haleel Design

**A branded launcher, horizontal navigation and login page for Frappe 16 / ERPNext.**

Haleel Design, by **Haleel Technology**, replaces the Frappe Desk chrome
(header, sidebar, dock) with an application launcher and a horizontal
navbar. Forms, lists, reports, permissions, sign-in and notifications stay
native Frappe.

## Features

- **Launcher** — one card per application, with the user's photo, brand
  logo and a centred grid.
- **Horizontal navigation** — per-application navbar, first item opens
  automatically, Reports and custom dropdowns, a *More* menu when space runs out.
- **Access per user** — Nav Group / Nav Item define applications; Nav Access
  decides who sees which items. Frappe permissions still apply.
- **Clean URLs** — `/desk/item`, `/desk/journal-entry`, `/desk/account/view/tree`
  (no module segment); old links still work.
- **Branding without code** — *Haleel Settings*: brand name, logo, logo
  letters, brand and accent colours (derived palette with dark mode),
  text colours, font, text size, heading weight, all with a live preview.
- **Branded login page** — split brand panel with headline and tagline, or
  Frappe's default page.
- **Notifications** — Frappe's own notification centre as a header bell
  (live unread count, events, mark all read), plus Calendar and My ToDos.
- **Profile** — Frappe's Settings window (photo, name, password, email,
  appearance); desk settings and session defaults are admin-only.
- **Light and dark mode**, phones and tablets.

## Requirements

- Frappe **16** (Python 3.14, Node 24)
- ERPNext 16 is optional (used for the company abbreviation in logo letters)

## Installation

```bash
cd /path/to/frappe-bench
bench get-app https://github.com/EngMudhil/haleel_design.git --branch main
bench --site your-site install-app haleel_design
bench build --app haleel_design
bench --site your-site clear-cache
```

## Upgrading

```bash
cd apps/haleel_design && git pull && cd ../..
bench --site your-site migrate
bench build --app haleel_design
bench --site your-site clear-cache
```

## Setting up

See the **[admin guide](docs/admin-guide.md)**: applications (Nav Group,
Nav Item, Nav Access), Haleel Settings, notifications and what users can
change themselves.

## Documentation

| Document | For |
|---|---|
| [Admin guide](docs/admin-guide.md) | Setting up applications, access and branding |
| [Architecture](docs/architecture.md) | How Haleel works with Frappe; upgrade checklist |
| [QA checklist](docs/qa-checklist.md) | Manual release testing |
| [Changelog](CHANGELOG.md) | What changed in each version |

## Development

```bash
cd apps/haleel_design
pre-commit install
```

- Styling is plain CSS, no build step:
  `public/css/haleel_theme.css` (all colours, fonts, sizes; light and dark)
  and `public/css/haleel_desk.css` (layout, reads only theme variables).
- Run the tests **on a separate test site**, never on one with real data
  (ERPNext's test setup creates `_Test` records):

  ```bash
  bench --site your-test-site set-config allow_tests true
  bench --site your-test-site run-tests --app haleel_design
  ```

- CI (GitHub Actions) runs the tests on Frappe version-16 and the linters
  (Ruff, Semgrep, pip-audit) on pull requests.

## License

MIT — see [license.txt](license.txt).
