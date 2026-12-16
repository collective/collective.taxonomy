from collective.taxonomy.testing import INTEGRATION_TESTING
from collective.taxonomy.widget import TaxonomySelectFieldWidget
from zope import schema

import unittest


class TestTaxonomySelectWidget(unittest.TestCase):
    layer = INTEGRATION_TESTING

    def setUp(self):
        self.request = self.layer["request"]
        field = schema.List(
            __name__="taxonomy_test",
            value_type=schema.Choice(vocabulary="collective.taxonomy.test"),
            required=False,
        )
        self.widget = TaxonomySelectFieldWidget(field, self.request)
        self.widget.context = self.layer["portal"]
        self.widget.ignoreContext = True

    def test_update_without_a_value(self):
        self.widget.update()
        self.assertTrue(self.widget.items)
        self.assertEqual(list(self.widget.selectedItems), [])
        self.assertEqual(len(self.widget.notselectedItems), len(self.widget.items))

    def test_update_lists_the_selection(self):
        self.widget.update()
        token = self.widget.items[0]["value"]
        self.request.form[self.widget.name] = [token]
        self.widget.ignoreRequest = False
        self.widget.update()
        selected = [item["value"] for item in self.widget.selectedItems]
        not_selected = [item["value"] for item in self.widget.notselectedItems]
        self.assertEqual(selected, [token])
        self.assertNotIn(token, not_selected)
