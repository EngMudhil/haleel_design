"""Haleel login page: brand panel + launcher-style background.

Frappe's own login template stays in charge of signing in (password,
email link, two-factor, reset). Through the update_website_context hook
Haleel only adds, on /login:

- the brand palette and font as CSS variables (head),
- the brand panel markup (end of body),
- the "haleel-login" body class that public/css/haleel_login.css styles.
"""

import re

import frappe
from frappe.utils import escape_html

from haleel_design.branding import get_branding

LOGIN_PATHS = {"login"}


def _current_path(context):
	path = getattr(frappe.local, "path", None) or context.get("path") or ""
	return str(path).strip("/").lower()


def _css_vars(variables):
	"""Same filtering as haleel_branding.js: Haleel variables and Frappe's
	--font-stack only, values stripped of characters that end a rule."""
	lines = []
	for name, value in (variables or {}).items():
		if re.fullmatch(r"--(haleel-[a-z0-9-]+|font-stack)", name):
			lines.append(f"{name}: {re.sub(r'[;{}<>]', '', str(value))};")
	return " ".join(lines)


def _panel_html(branding):
	login = branding.get("login") or {}
	name = branding.get("name") or ""

	# The panel is the accent colour: prefer the logo made for dark/colour backgrounds.
	logo = branding.get("logo_dark") or branding.get("logo")
	letters = branding.get("monogram") or "H"

	if logo:
		mark = f'<img class="haleel-login-logo" src="{escape_html(logo)}" alt="{escape_html(name)}">'
	else:
		mark = f'<span class="haleel-login-mark" data-letters="{len(letters)}">{escape_html(letters)}</span>'

	name_html = f'<span class="haleel-login-name">{escape_html(name)}</span>' if name and not logo else ""

	headline = login.get("headline")
	tagline = login.get("tagline")
	footer = login.get("footer") or (f"© {name}" if name else "")

	copy = ""
	if headline:
		copy += f'<h2 class="haleel-login-headline">{escape_html(headline)}</h2>'
	if tagline:
		copy += f'<p class="haleel-login-tagline">{escape_html(tagline)}</p>'

	return f"""
<aside class="haleel-login-panel">
	<span class="haleel-login-shape haleel-login-shape-top"></span>
	<span class="haleel-login-shape haleel-login-shape-bottom"></span>
	<div class="haleel-login-brand">{mark}{name_html}</div>
	<div class="haleel-login-copy">{copy}</div>
	<div class="haleel-login-footer">{escape_html(footer)}</div>
</aside>"""


def update_website_context(context):
	"""hooks.update_website_context: brand the /login page."""
	if _current_path(context) not in LOGIN_PATHS:
		return None

	try:
		branding = get_branding()
	except Exception:
		frappe.log_error(title="Haleel login branding could not be loaded")
		return None

	if (branding.get("login") or {}).get("style") == "Frappe Default":
		return None

	palette = branding.get("palette") or {}
	typography = branding.get("typography") or {}

	head = []

	# In the head, so the very first paint already has the brand colours.
	# Frappe writes head_html *before* the web_include_css stylesheets, so
	# the selector is html:root, which outranks haleel_theme.css's :root
	# defaults whatever the order.
	variables = {
		**(palette.get("light") or {}),
		**(palette.get("light_only") or {}),  # the login page is always light
		**(typography.get("vars") or {}),
	}
	if variables:
		head.append(f"<style>html:root {{ {_css_vars(variables)} }}</style>")

	font_url = typography.get("font_url")
	if font_url and font_url.startswith("https://fonts.googleapis.com/"):
		head.append(f'<link rel="stylesheet" href="{escape_html(font_url)}">')

	return {
		"head_html": (context.get("head_html") or "") + "".join(head),
		"body_include": (context.get("body_include") or "") + _panel_html(branding),
		"body_class": f"{context.get('body_class') or ''} haleel-login".strip(),
	}
