# Copyright (c) 2026, Haleel Technology and Contributors
# See license.txt

from frappe.tests import UnitTestCase

from haleel_design.api.navigation import _build_navigation, _landing_route


def _item(label, item_type="doctype", group_label=""):
	return {
		"name": label,
		"label": label,
		"type": item_type,
		"destination": label,
		"route": ["List", label],
		"group_label": group_label,
	}


class TestBuildNavigation(UnitTestCase):
	def test_direct_links_keep_row_order(self):
		nav = _build_navigation([_item("B"), _item("A"), _item("C")])
		self.assertEqual([n["label"] for n in nav], ["B", "A", "C"])

	def test_reports_go_to_reports_dropdown_at_end(self):
		nav = _build_navigation([
			_item("R1", "report"),
			_item("A"),
			_item("R2", "report"),
		])
		self.assertEqual([n["label"] for n in nav], ["A", "Reports"])
		self.assertEqual([i["label"] for i in nav[-1]["items"]], ["R1", "R2"])

	def test_custom_dropdown_placed_at_first_item(self):
		nav = _build_navigation([
			_item("A"),
			_item("S1", group_label="Setup"),
			_item("B"),
			_item("S2", group_label="setup"),
		])
		self.assertEqual([n["label"] for n in nav], ["A", "Setup", "B"])
		self.assertEqual(nav[1]["type"], "dropdown")
		self.assertEqual([i["label"] for i in nav[1]["items"]], ["S1", "S2"])

	def test_report_with_group_label_uses_that_dropdown(self):
		nav = _build_navigation([
			_item("A"),
			_item("R1", "report", group_label="Analytics"),
		])
		self.assertEqual([n["label"] for n in nav], ["A", "Analytics"])

	def test_landing_is_first_configured_item(self):
		items = [_item("R1", "report"), _item("A")]
		items[0]["route"] = ["query-report", "R1"]
		self.assertEqual(_landing_route(items), ["query-report", "R1"])
		self.assertIsNone(_landing_route([]))
