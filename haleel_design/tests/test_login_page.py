# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

"""Login page branding (login.update_website_context)."""

import frappe
from frappe.tests import IntegrationTestCase

from haleel_design import branding as b
from haleel_design.login import update_website_context


class TestLoginPage(IntegrationTestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		settings = frappe.get_single("Haleel Settings")
		self._original = {
			field: settings.get(field)
			for field in ("brand_name", "login_style", "login_headline", "login_page_sync", "brand_color")
		}
		self._path = getattr(frappe.local, "path", None)
		self.addCleanup(self._restore)

	def _restore(self):
		frappe.local.path = self._path
		settings = frappe.get_single("Haleel Settings")
		settings.update(self._original)
		settings.save()

	def _settings(self, **values):
		settings = frappe.get_single("Haleel Settings")
		settings.update({"login_page_sync": 0, **values})
		settings.save()

	def _render(self, path):
		frappe.local.path = path
		return update_website_context(frappe._dict())

	def test_only_the_login_page_is_changed(self):
		self._settings(login_style="Split Panel")

		self.assertIsNone(self._render("about"))
		self.assertIsNone(self._render("desk"))
		self.assertIsNotNone(self._render("login"))

	def test_split_panel_adds_panel_class_and_colours(self):
		self._settings(login_style="Split Panel", brand_name="Acme", brand_color="#1E3A8A")

		context = self._render("login")

		self.assertIn("haleel-login", context["body_class"])
		self.assertIn('class="haleel-login-panel"', context["body_include"])
		self.assertIn("Acme", context["body_include"])
		# Colours are in the head, with a selector that beats the theme defaults.
		self.assertIn("html:root", context["head_html"])
		self.assertIn("#1e3a8a", context["head_html"])

	def test_frappe_default_leaves_the_page_alone(self):
		self._settings(login_style="Frappe Default")
		self.assertIsNone(self._render("login"))

	def test_no_html_gets_through(self):
		# Frappe already strips unsafe HTML from text fields on save; whatever
		# is left is escaped by login.py, so no tag reaches the page.
		self._settings(
			login_style="Split Panel",
			brand_name="<script>alert(1)</script>",
			login_headline="<img src=x onerror=alert(1)>",
		)

		html = self._render("login")["body_include"]

		self.assertNotIn("<script", html)
		self.assertNotIn("<img", html)
		self.assertNotIn("onerror", html)

	def test_login_text_is_escaped(self):
		# Called directly, bypassing Frappe's save-time cleaning.
		from haleel_design.login import _panel_html

		html = _panel_html(
			{
				"name": "A & B <i>",
				"monogram": "AB",
				"login": {"headline": "<b>Hi</b>", "tagline": "x<y", "footer": ""},
			}
		)

		self.assertIn("A &amp; B &lt;i&gt;", html)
		self.assertIn("&lt;b&gt;Hi&lt;/b&gt;", html)
		self.assertIn("x&lt;y", html)
		self.assertNotIn("<b>", html)

	def test_keeps_existing_head_and_body_includes(self):
		self._settings(login_style="Split Panel", brand_color="#1E3A8A")
		frappe.local.path = "login"

		context = update_website_context(
			frappe._dict(head_html="<meta name=x>", body_include="<div id=y></div>")
		)

		self.assertTrue(context["head_html"].startswith("<meta name=x>"))
		self.assertTrue(context["body_include"].startswith("<div id=y></div>"))

	def test_monogram_when_no_logo(self):
		self._settings(login_style="Split Panel", brand_name="Haleel Technology")
		b.clear_branding_cache()

		html = self._render("login")["body_include"]
		self.assertIn(">HT</span>", html)
