from collective.taxonomy.widget import TaxonomySelectFieldWidget
from tests import TAXONOMY_NAME
from zope import schema

import pytest


class TestTaxonomySelectWidget:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, http_request, taxonomy):
        self.portal = portal
        self.request = http_request
        field = schema.List(
            __name__="taxonomy_test",
            value_type=schema.Choice(vocabulary=TAXONOMY_NAME),
            required=False,
        )
        self.widget = TaxonomySelectFieldWidget(field, self.request)
        self.widget.context = portal
        self.widget.ignoreContext = True

    def _tokens(self):
        return [item["value"] for item in self.widget.items]

    def test_update_without_a_value(self):
        self.widget.update()
        assert self.widget.items
        assert list(self.widget.selectedItems) == []
        assert len(self.widget.notselectedItems) == len(self.widget.items)

    def test_update_lists_the_selection(self):
        self.widget.update()
        token = self._tokens()[0]
        self.request.form[self.widget.name] = [token]
        self.widget.ignoreRequest = False
        self.widget.update()
        assert [item["value"] for item in self.widget.selectedItems] == [token]
        assert token not in [item["value"] for item in self.widget.notselectedItems]
