"""Haleel branding: logo, name and a colour palette built from two colours.

Haleel Settings stores a brand colour and an accent colour. Everything
else the theme needs (hover shades, borders, readable text colours and
the dark-mode versions) is worked out here, so admins only pick two
colours. The result is sent to the browser with the page data (boot)
and applied as CSS variables by public/js/haleel_branding.js, overriding
the defaults in public/css/haleel_theme.css.
"""

import re

import frappe
from frappe import _

DEFAULT_BRAND = "#123C46"
DEFAULT_ACCENT = "#0D9488"

CACHE_KEY = "haleel_branding"

WHITE = (255, 255, 255)
BLACK = (0, 0, 0)
INK = (15, 23, 42)  # dark text, matches --haleel-text

_HEX = re.compile(r"^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")


# ---------------------------------------------------------------------------
# Colour helpers
# ---------------------------------------------------------------------------


def normalize_hex(value, default=None):
	"""Return "#rrggbb" for a 3- or 6-digit hex colour, else default."""
	match = _HEX.match(str(value or "").strip())
	if not match:
		return default

	digits = match.group(1)
	if len(digits) == 3:
		digits = "".join(ch * 2 for ch in digits)

	return f"#{digits.lower()}"


def to_rgb(hex_color):
	hex_color = normalize_hex(hex_color)
	return tuple(int(hex_color[i : i + 2], 16) for i in (1, 3, 5))


def to_hex(rgb):
	return "#" + "".join(f"{max(0, min(255, round(c))):02x}" for c in rgb)


def mix(color, other, amount):
	"""Blend `amount` (0..1) of `other` into `color`."""
	return tuple(c + (o - c) * amount for c, o in zip(color, other, strict=True))


def luminance(rgb):
	"""WCAG relative luminance."""

	def channel(c):
		c = c / 255
		return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

	r, g, b = (channel(c) for c in rgb)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
	la, lb = sorted((luminance(a), luminance(b)), reverse=True)
	return (la + 0.05) / (lb + 0.05)


def readable_on(background):
	"""White or dark text, whichever reads better on `background`."""
	return WHITE if contrast(background, WHITE) >= contrast(background, INK) else INK


def readable_icon_on(background):
	"""White unless it is hard to see (< 3:1, the WCAG level for large
	graphics), e.g. on yellow. App tile icons and the avatar letter are large."""
	return WHITE if contrast(background, WHITE) >= 3 else INK


def rgb_triplet(rgb):
	return ", ".join(str(round(c)) for c in rgb)


# ---------------------------------------------------------------------------
# Palette
# ---------------------------------------------------------------------------


# Haleel Settings field -> key used by build_palette(text=...)
TEXT_COLOUR_FIELDS = {
	"heading_color": "heading",
	"text_color": "text",
	"navbar_text_color": "navbar",
	"accent_text_color": "on_accent",
	"login_panel_text_color": "login_panel",
}


def text_overrides(source):
	"""{key: "#rrggbb"} for the text colours set on `source` (doc or dict)."""
	overrides = {}
	for field, key in TEXT_COLOUR_FIELDS.items():
		value = normalize_hex(source.get(field) if source else None)
		if value:
			overrides[key] = value
	return overrides


def build_palette(brand_hex=None, accent_hex=None, text=None):
	"""CSS variables for light and dark mode from two colours.

	`text` holds optional text-colour overrides (see TEXT_COLOUR_FIELDS);
	without them text colours are chosen for readability.

	Returns {"light", "dark", "light_only"}: "light_only" holds heading
	and body text colours, which must not leak into dark mode. Variable
	names match haleel_theme.css.
	"""
	text = text or {}
	brand = to_rgb(normalize_hex(brand_hex, DEFAULT_BRAND))
	accent = to_rgb(normalize_hex(accent_hex, DEFAULT_ACCENT))

	on_brand = to_rgb(text["navbar"]) if text.get("navbar") else readable_on(brand)
	on_accent = to_rgb(text["on_accent"]) if text.get("on_accent") else readable_icon_on(accent)

	# Hover/active move towards the text colour on top: lighter on a
	# dark brand, darker on a light one.
	brand_hover = mix(brand, on_brand, 0.12)
	brand_border = mix(brand, on_brand, 0.28)
	on_brand_muted = mix(on_brand, brand, 0.22)

	accent_light = mix(accent, WHITE, 0.18)
	accent_strong = mix(accent, BLACK, 0.18)

	light = {
		"--haleel-brand": to_hex(brand),
		"--haleel-brand-hover": to_hex(brand_hover),
		"--haleel-brand-active-border": to_hex(brand_border),
		"--haleel-on-brand": to_hex(on_brand),
		"--haleel-on-brand-muted": to_hex(on_brand_muted),
		"--haleel-accent": to_hex(accent),
		"--haleel-accent-rgb": rgb_triplet(accent),
		"--haleel-accent-strong": to_hex(accent_strong),
		"--haleel-accent-soft": f"rgba({rgb_triplet(accent)}, 0.12)",
		"--haleel-accent-gradient": f"linear-gradient(145deg, {to_hex(accent_light)}, {to_hex(accent)})",
		"--haleel-on-accent": to_hex(on_accent),
		"--haleel-surface-active": to_hex(mix(accent, WHITE, 0.88)),
	}

	# Dark mode: a deeper brand so the navbar does not glow, and a
	# brighter accent so highlights stay visible on dark surfaces.
	dark_brand = mix(brand, BLACK, 0.25)
	dark_on_brand = to_rgb(text["navbar"]) if text.get("navbar") else readable_on(dark_brand)
	dark_accent = mix(accent, WHITE, 0.12)

	dark = {
		"--haleel-brand": to_hex(dark_brand),
		"--haleel-brand-hover": to_hex(mix(dark_brand, dark_on_brand, 0.12)),
		"--haleel-brand-active-border": to_hex(mix(dark_brand, dark_on_brand, 0.28)),
		"--haleel-on-brand": to_hex(dark_on_brand),
		"--haleel-on-brand-muted": to_hex(mix(dark_on_brand, dark_brand, 0.25)),
		"--haleel-accent": to_hex(dark_accent),
		"--haleel-accent-rgb": rgb_triplet(dark_accent),
		"--haleel-accent-strong": to_hex(mix(accent, WHITE, 0.3)),
		"--haleel-accent-soft": f"rgba({rgb_triplet(dark_accent)}, 0.16)",
		"--haleel-surface-active": to_hex(mix(accent, (20, 28, 32), 0.75)),
	}

	if text.get("on_accent"):
		dark["--haleel-on-accent"] = text["on_accent"]

	if text.get("login_panel"):
		light["--haleel-login-panel-text"] = text["login_panel"]
		dark["--haleel-login-panel-text"] = text["login_panel"]

	light_only = {}
	if text.get("heading"):
		light_only["--haleel-heading-color"] = text["heading"]
	if text.get("text"):
		light_only["--haleel-text"] = text["text"]
		light_only["--haleel-text-soft"] = text["text"]

	return {"light": light, "dark": dark, "light_only": light_only}


# ---------------------------------------------------------------------------
# Settings -> boot
# ---------------------------------------------------------------------------


def get_branding():
	"""Branding for the browser, cached until Haleel Settings changes."""
	cached = frappe.cache.get_value(CACHE_KEY)
	if cached is not None:
		return cached

	settings = frappe.get_cached_doc("Haleel Settings") if _settings_exist() else None

	brand = normalize_hex(settings and settings.brand_color, DEFAULT_BRAND)
	accent = normalize_hex(settings and settings.accent_color, DEFAULT_ACCENT)

	text = text_overrides(settings)
	customised = bool(settings and (settings.brand_color or settings.accent_color or text))
	company_abbr = default_company_abbr()

	branding = {
		"name": ((settings and settings.brand_name) or "").strip(),
		"logo": (settings and settings.logo) or "",
		"logo_dark": (settings and settings.logo_dark) or "",
		"company_abbr": company_abbr,
		"monogram": monogram(
			settings and settings.logo_letters,
			settings and settings.brand_name,
			company_abbr,
		),
		"brand_color": brand,
		"accent_color": accent,
		# No colours chosen: keep the hand-tuned defaults in haleel_theme.css.
		"palette": build_palette(brand, accent, text) if customised else None,
		"login": {
			"style": (settings and settings.login_style) or "Split Panel",
			"headline": ((settings and settings.login_headline) or "").strip(),
			"tagline": ((settings and settings.login_tagline) or "").strip(),
			"footer": ((settings and settings.login_footer) or "").strip(),
		},
		"typography": build_typography(
			settings and settings.font_family,
			settings and settings.text_size,
			settings and settings.heading_weight,
		),
	}

	frappe.cache.set_value(CACHE_KEY, branding)
	return branding


# ---------------------------------------------------------------------------
# Typography
# ---------------------------------------------------------------------------

SYSTEM_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

# Font name -> CSS family. Inter is bundled with Frappe; the rest (except
# System Default) are loaded from Google Fonts.
FONTS = {
	"Inter": '"Inter", "InterVariable", ' + SYSTEM_STACK,
	"System Default": SYSTEM_STACK,
	"Roboto": '"Roboto", ' + SYSTEM_STACK,
	"Open Sans": '"Open Sans", ' + SYSTEM_STACK,
	"Poppins": '"Poppins", ' + SYSTEM_STACK,
	"Nunito Sans": '"Nunito Sans", ' + SYSTEM_STACK,
	"Noto Sans": '"Noto Sans", ' + SYSTEM_STACK,
	"Cairo": '"Cairo", ' + SYSTEM_STACK,
}

LOCAL_FONTS = {"Inter", "System Default"}

TEXT_SCALES = {"Small": "0.92", "Default": "1", "Large": "1.1"}

HEADING_WEIGHTS = {"Regular": "400", "Medium": "500", "Semibold": "600", "Bold": "700", "Extra Bold": "800"}


def build_typography(font_family=None, text_size=None, heading_weight=None):
	"""CSS variables (and a font stylesheet URL) for the typography settings.

	Returns None when everything is at its default, so the theme applies.
	"""
	font = font_family if font_family in FONTS else "Inter"
	scale = TEXT_SCALES.get(text_size or "Default", "1")
	weight = HEADING_WEIGHTS.get(heading_weight or "Bold", "700")

	if font == "Inter" and scale == "1" and weight == "700":
		return None

	css_vars = {
		"--haleel-scale": scale,
		"--haleel-heading-weight": weight,
	}

	font_url = None
	if font != "Inter":
		# --font-stack is Frappe's own font variable: the whole Desk follows.
		css_vars["--haleel-font"] = FONTS[font]
		css_vars["--font-stack"] = FONTS[font]

		if font not in LOCAL_FONTS:
			family = font.replace(" ", "+")
			font_url = f"https://fonts.googleapis.com/css2?family={family}:wght@400;500;600;700;800&display=swap"

	return {"font": font, "font_url": font_url, "vars": css_vars}


def monogram(letters=None, brand_name=None, company_abbr=None):
	"""Letters for the logo tile when there is no logo.

	Logo Letters as typed, else initials of the brand name (one word:
	first letter; more: first two initials), else the company
	abbreviation, else "H". At most 3 characters, upper case.
	"""
	letters = re.sub(r"\s+", "", letters or "")
	if letters:
		return letters[:3].upper()

	words = re.findall(r"[^\W_]+", brand_name or "")
	if words:
		return "".join(word[0] for word in words[:2]).upper()

	abbr = re.sub(r"\s+", "", company_abbr or "")
	if abbr:
		return abbr[:3].upper()

	return "H"


def default_company_abbr():
	"""ERPNext default company's abbreviation, if ERPNext is installed."""
	if not frappe.db.exists("DocType", "Company"):
		return ""

	company = frappe.defaults.get_global_default("company") or frappe.db.get_single_value(
		"Global Defaults", "default_company"
	)
	if not company:
		return ""

	return frappe.db.get_value("Company", company, "abbr") or ""


def clear_branding_cache(*args, **kwargs):
	frappe.cache.delete_value(CACHE_KEY)


def _settings_exist():
	return bool(frappe.db.exists("DocType", "Haleel Settings"))


def extend_bootinfo(bootinfo):
	"""hooks.extend_bootinfo: send branding with the Desk page data."""
	try:
		bootinfo.haleel_branding = get_branding()
	except Exception:
		# Never block the Desk from loading over branding.
		frappe.log_error(title="Haleel branding could not be loaded")
		bootinfo.haleel_branding = None


@frappe.whitelist()
def get_current_branding():
	"""Saved branding, for refreshing the page without a reload."""
	return get_branding()


@frappe.whitelist()
def preview_palette(
	brand_color=None,
	accent_color=None,
	font_family=None,
	text_size=None,
	heading_weight=None,
	text_colors=None,
):
	"""Palette and readability warnings for colours not saved yet.

	Used by the Haleel Settings preview. "palette" is None when both
	colours are empty, meaning the theme defaults apply.
	"""
	frappe.only_for("System Manager")

	brand_hex = normalize_hex(brand_color)
	accent_hex = normalize_hex(accent_color)
	text = text_overrides(frappe.parse_json(text_colors) if text_colors else {})

	palette = build_palette(brand_hex, accent_hex, text) if (brand_hex or accent_hex or text) else None

	return {
		"palette": palette,
		"typography": build_typography(font_family, text_size, heading_weight),
		"warnings": readability_warnings(brand_hex or DEFAULT_BRAND, accent_hex or DEFAULT_ACCENT, text),
	}


def readability_warnings(brand_hex, accent_hex, text=None):
	"""Plain-language warnings when a colour will be hard to read."""
	warnings = []
	text = text or {}

	brand = to_rgb(brand_hex)
	accent = to_rgb(accent_hex)

	# Chosen text colours, checked against what they sit on.
	checks = [
		("heading", WHITE, 3, _("Heading colour is hard to read on the light background.")),
		("text", WHITE, 4.5, _("Text colour is hard to read on the light background.")),
		("navbar", brand, 4.5, _("Navbar text colour is hard to read on the brand colour.")),
		("on_accent", accent, 3, _("Text on accent is hard to see on the accent colour.")),
		("login_panel", accent, 3, _("Login panel text is hard to read on the accent colour.")),
	]
	for key, background, minimum, message in checks:
		if text.get(key) and contrast(to_rgb(text[key]), background) < minimum:
			warnings.append(message)

	# Navbar links are normal-size text: WCAG AA asks for 4.5:1.
	if not text.get("navbar") and contrast(brand, readable_on(brand)) < 4.5:
		warnings.append(
			_("Brand colour: navbar text and button labels may be hard to read. Try a darker or lighter shade.")
		)

	# App tile icons are large graphics: 3:1.
	if not text.get("on_accent") and contrast(accent, readable_icon_on(accent)) < 3:
		warnings.append(_("Accent colour: icons on the app tiles may be hard to see."))

	# Accent is also used for highlights on white menus.
	if contrast(accent, WHITE) < 1.6:
		warnings.append(_("Accent colour is very light: highlights will barely show on white."))

	return warnings
