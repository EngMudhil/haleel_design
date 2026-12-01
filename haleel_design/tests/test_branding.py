# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

"""Branding: palette from two colours, text colours, warnings, logo
letters, typography, and Haleel Settings saving."""

import frappe
from frappe.tests import IntegrationTestCase, UnitTestCase

from haleel_design import branding as b


class TestColourHelpers(UnitTestCase):
	def test_normalize_hex(self):
		self.assertEqual(b.normalize_hex("#ABC"), "#aabbcc")
		self.assertEqual(b.normalize_hex("123c46"), "#123c46")
		self.assertIsNone(b.normalize_hex("nope"))
		self.assertIsNone(b.normalize_hex("<script>"))
		self.assertEqual(b.normalize_hex(None, "#000000"), "#000000")

	def test_readable_text_on_dark_and_light(self):
		self.assertEqual(b.readable_on(b.to_rgb("#123c46")), b.WHITE)
		self.assertEqual(b.readable_on(b.to_rgb("#ffe14d")), b.INK)

	def test_tile_icons_prefer_white(self):
		# Default teal is fine for large icons (>= 3:1) even though dark
		# text would score higher.
		self.assertEqual(b.readable_icon_on(b.to_rgb(b.DEFAULT_ACCENT)), b.WHITE)
		self.assertEqual(b.readable_icon_on(b.to_rgb("#fff3b0")), b.INK)


class TestPalette(UnitTestCase):
	def test_palette_has_light_dark_and_light_only(self):
		palette = b.build_palette("#1E3A8A", "#F97316")

		self.assertEqual(set(palette), {"light", "dark", "light_only"})
		self.assertEqual(palette["light"]["--haleel-brand"], "#1e3a8a")
		self.assertEqual(palette["light"]["--haleel-on-brand"], "#ffffff")
		self.assertIn("--haleel-accent-rgb", palette["light"])
		self.assertEqual(palette["light_only"], {})

	def test_text_colour_overrides(self):
		palette = b.build_palette(
			"#171717",
			"#ED66FF",
			{
				"heading": "#5b21b6",
				"text": "#1f2937",
				"navbar": "#fde68a",
				"on_accent": "#ffffff",
				"login_panel": "#111111",
			},
		)

		self.assertEqual(palette["light"]["--haleel-on-brand"], "#fde68a")
		self.assertEqual(palette["light"]["--haleel-on-accent"], "#ffffff")
		self.assertEqual(palette["dark"]["--haleel-on-accent"], "#ffffff")
		self.assertEqual(palette["light"]["--haleel-login-panel-text"], "#111111")

		# Heading/body text never leak into dark mode.
		self.assertEqual(palette["light_only"]["--haleel-heading-color"], "#5b21b6")
		self.assertEqual(palette["light_only"]["--haleel-text"], "#1f2937")
		self.assertNotIn("--haleel-heading-color", palette["dark"])
		self.assertNotIn("--haleel-text", palette["dark"])

	def test_text_overrides_ignore_invalid_values(self):
		self.assertEqual(
			b.text_overrides({"heading_color": "red", "navbar_text_color": "#FFF"}),
			{"navbar": "#ffffff"},
		)

	def test_readability_warnings(self):
		self.assertEqual(b.readability_warnings(b.DEFAULT_BRAND, b.DEFAULT_ACCENT), [])

		warnings = b.readability_warnings(
			"#171717", "#ED66FF", {"heading": "#f5f5f5", "navbar": "#222222"}
		)
		self.assertEqual(len(warnings), 2)

		self.assertTrue(b.readability_warnings(b.DEFAULT_BRAND, "#fff3b0"))


class TestMonogramAndTypography(UnitTestCase):
	def test_monogram_rules(self):
		self.assertEqual(b.monogram("ht", None, None), "HT")
		self.assertEqual(b.monogram("abcd", None, None), "ABC")
		self.assertEqual(b.monogram(None, "Acme", None), "A")
		self.assertEqual(b.monogram(None, "Haleel Technology Group", None), "HT")
		self.assertEqual(b.monogram(None, "", "HTX9"), "HTX")
		self.assertEqual(b.monogram(None, None, None), "H")

	def test_typography_defaults_are_none(self):
		self.assertIsNone(b.build_typography("Inter", "Default", "Bold"))
		self.assertIsNone(b.build_typography(None, None, None))
		# Unknown fonts fall back to Inter, i.e. defaults.
		self.assertIsNone(b.build_typography("Comic<script>", None, None))

	def test_typography_google_font(self):
		typography = b.build_typography("Poppins", "Large", "Semibold")

		self.assertTrue(typography["font_url"].startswith("https://fonts.googleapis.com/"))
		self.assertEqual(typography["vars"]["--haleel-scale"], "1.1")
		self.assertEqual(typography["vars"]["--haleel-heading-weight"], "600")
		self.assertIn("Poppins", typography["vars"]["--font-stack"])

	def test_system_font_needs_no_download(self):
		self.assertIsNone(b.build_typography("System Default", None, None)["font_url"])


class TestHaleelSettings(IntegrationTestCase):
	FIELDS = (
		"brand_name",
		"logo_letters",
		"brand_color",
		"accent_color",
		"heading_color",
		"login_page_sync",
		"font_family",
	)

	def setUp(self):
		frappe.set_user("Administrator")
		settings = frappe.get_single("Haleel Settings")
		self._original = {field: settings.get(field) for field in self.FIELDS}
		self.addCleanup(self._restore)

	def _restore(self):
		frappe.set_user("Administrator")
		settings = frappe.get_single("Haleel Settings")
		settings.update(self._original)
		settings.save()

	def _save(self, **values):
		settings = frappe.get_single("Haleel Settings")
		settings.update({"login_page_sync": 0, **values})
		settings.save()
		return settings

	def test_no_colours_keeps_theme_defaults(self):
		self._save(brand_color="", accent_color="", heading_color="")
		self.assertIsNone(b.get_branding()["palette"])

	def test_saving_normalizes_colours_and_refreshes_branding(self):
		b.get_branding()  # warm the cache
		settings = self._save(brand_color="1e3a8a", accent_color="#f97316", brand_name=" Acme ")

		self.assertEqual(settings.brand_color, "#1E3A8A")
		self.assertEqual(settings.brand_name, "Acme")

		branding = b.get_branding()
		self.assertEqual(branding["palette"]["light"]["--haleel-brand"], "#1e3a8a")
		self.assertEqual(branding["name"], "Acme")
		self.assertEqual(branding["monogram"], "A")

	def test_invalid_colour_is_rejected(self):
		with self.assertRaises(frappe.ValidationError):
			self._save(accent_color="not-a-colour")

	def test_saving_clears_cached_boot(self):
		frappe.cache.hset("bootinfo", "Administrator", {"stale": True})
		self._save(brand_name="Acme")
		self.assertIsNone(frappe.cache.hget("bootinfo", "Administrator"))

	def test_boot_carries_branding(self):
		bootinfo = frappe._dict()
		b.extend_bootinfo(bootinfo)
		self.assertIn("palette", bootinfo.haleel_branding)

	def test_preview_is_for_admins_only(self):
		with self.set_user("Guest"):
			with self.assertRaises(frappe.PermissionError):
				b.preview_palette("#000000", None)
