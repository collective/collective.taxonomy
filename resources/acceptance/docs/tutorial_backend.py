"""Backend for the tutorial screenshots: an empty site with the add-on and the
``portfolio`` view that docs/tutorial.md describes.

Run it with ``make docs-backend-start``. The view and ``portfolio.pt`` are the
code of the tutorial; keep them in sync.
"""

from pathlib import Path
from plone import api
from plone.app.contenttypes.interfaces import IFolder
from plone.app.robotframework.testing import REMOTE_LIBRARY_BUNDLE_FIXTURE
from plone.app.testing import applyProfile
from plone.app.testing import FunctionalTesting
from plone.app.testing import PLONE_FIXTURE
from plone.app.testing import PloneSandboxLayer
from plone.testing.zope import WSGI_SERVER_FIXTURE
from Products.Five.browser import BrowserView
from zope.component import queryUtility
from zope.configuration import xmlconfig
from zope.schema.interfaces import IVocabularyFactory

import collective.taxonomy


class Portfolio(BrowserView):
    """Portfolio view."""

    def _setup(self):
        self.filter_id = self.request.form.get("filter-id", None)
        vocabulary = queryUtility(
            IVocabularyFactory,
            name="collective.taxonomy.category",
        )
        language = vocabulary.getCurrentLanguage(self.request)
        self.data = vocabulary.data[language]

    def filters(self):
        return [
            {
                "id": k,
                "level": k.count("␟"),
                "title": k.rsplit("␟", 1)[1],
                "class": "selected" if k == self.filter_id else None,
            }
            for k in dict(self.data)
            if (self.filter_id is None and k.count("␟") == 1)
            or self.filter_id == k.rsplit("␟", 1)[0]
        ]

    def results(self):
        query = {
            "object_provides": "collective.taxonomy.generated.category",
        }
        if self.filter_id is not None:
            query["taxonomy_category"] = self.data[self.filter_id]
        return api.content.find(**query)

    def __call__(self):
        self._setup()
        return self.index()


PORTFOLIO_ZCML = f"""
<configure xmlns:browser="http://namespaces.zope.org/browser"
           i18n_domain="collective.taxonomy">
  <browser:page
      name="portfolio"
      for="{IFolder.__identifier__}"
      class="{__name__}.Portfolio"
      template="{Path(__file__).parent / "portfolio.pt"}"
      permission="zope2.View"
      />
  <browser:menuItems
      for="{IFolder.__identifier__}"
      menu="plone_displayviews">
    <browser:menuItem
        title="Portfolio"
        action="portfolio"
        description="Portfolio view"
        />
  </browser:menuItems>
</configure>
"""


class TutorialLayer(PloneSandboxLayer):
    defaultBases = (PLONE_FIXTURE,)

    def setUpZope(self, app, configurationContext):
        import plone.app.dexterity

        self.loadZCML(package=plone.app.dexterity)
        self.loadZCML(package=collective.taxonomy)
        xmlconfig.string(PORTFOLIO_ZCML, context=configurationContext)

    def setUpPloneSite(self, portal):
        applyProfile(portal, "collective.taxonomy:default")
        portal.portal_workflow.setDefaultChain("simple_publication_workflow")


TUTORIAL = FunctionalTesting(
    bases=(TutorialLayer(), REMOTE_LIBRARY_BUNDLE_FIXTURE, WSGI_SERVER_FIXTURE),
    name="CollectiveTaxonomy:Tutorial",
)
