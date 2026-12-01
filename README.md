# Haleel Design

**Custom Desk interface and navigation system for Frappe Framework.**

Haleel Design is a custom design system developed by **Haleel Technology** to provide a branded and organized workspace for Frappe applications.

It introduces a custom launcher and configurable application navigation while preserving Frappe's native functionality, including forms, lists, reports, routing, authentication, and permissions.

## Features

- **Custom Launcher:** A branded workspace for accessing applications.
- **Application Navigation:** Navigate between application groups using a custom navigation bar.
- **Configurable Navigation:** Organize application navigation through custom configuration DocTypes.
- **Navigation Access:** Configure navigation access using Nav Access and Nav Access Item.
- **Navigation Groups:** Organize navigation using Nav Group and Nav Item.
- **Custom Branding:** Apply Haleel's visual identity through custom CSS and theme components.
- **Native Frappe Integration:** Retain native Frappe forms, lists, reports, routing, authentication, and permissions.
- **Reports Dropdown:** Access report navigation through the custom interface.

## Technology Stack

| Technology | Purpose |
|---|---|
| Frappe Framework | Application framework |
| Python | Backend development |
| JavaScript | Frontend behavior and navigation |
| CSS (theme variables) | Styling |
| Lucide | Icon assets |
| Phosphor | Additional icon assets |

## Installation

Haleel Design is installed using the Frappe Bench CLI.

### 1. Get the application

Navigate to your Frappe Bench directory:

```bash
cd /path/to/your/frappe-bench
```

Download Haleel Design:

```bash
bench get-app https://github.com/EngMudhil/haleel_design.git --branch main
```

### 2. Install the application

```bash
bench --site your-site-name install-app haleel_design
```

Replace `your-site-name` with your actual Frappe site name.

### 3. Build assets

```bash
bench build --app haleel_design
```

### 4. Clear cache

```bash
bench --site your-site-name clear-cache
```

## Configuration

Haleel Design uses custom DocTypes to organize application navigation.

### Navigation DocTypes

| DocType | Purpose |
|---|---|
| Nav Access | Navigation access configuration |
| Nav Access Item | Individual navigation access entries |
| Nav Group | Application navigation groups |
| Nav Item | Navigation item configuration |

The application also includes a custom **Haleel Launcher** page.

## Project Structure

```text
haleel_design/
├── haleel_design/
│   ├── api/
│   │   └── navigation.py
│   ├── doctype/
│   │   ├── nav_access/
│   │   ├── nav_access_item/
│   │   ├── nav_group/
│   │   └── nav_item/
│   ├── page/
│   │   └── haleel_launcher/
│   ├── public/
│   │   ├── css/
│   │   ├── icons/
│   │   ├── js/
│   │   └── vendor/
│   └── templates/
│       └── includes/
├── license.txt
├── package.json
├── pyproject.toml
└── README.md
```

## Development

### Prerequisites

- Frappe Bench
- Python 3.10 or later
- Node.js
- Yarn

### Install development hooks

From the Frappe Bench directory:

```bash
cd apps/haleel_design
pre-commit install
```

### Styling

Plain CSS, no build step:

- `haleel_design/public/css/haleel_theme.css` — every colour, font, size and shadow (light and dark mode).
- `haleel_design/public/css/haleel_desk.css` — layout and components; reads only the theme variables.

After editing, hard-refresh the browser (Ctrl+Shift+R).

### Code Quality Tools

The project uses:

- Ruff
- ESLint
- Prettier
- PyUpgrade
- Pre-commit

## Continuous Integration

GitHub Actions workflows are configured for:

- Application installation and unit tests.
- Code quality and linting checks.
- Security checks.

## License

Haleel Design is licensed under the MIT License.

See [license.txt](license.txt) for details.