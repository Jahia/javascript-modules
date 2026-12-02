import { addNode } from "@jahia/cypress";
import { addSimplePage } from "../../utils/helpers";
import { GENERIC_SITE_KEY } from "../../support/constants";

describe("A missing view falls back to the default view", () => {
  const pageName = "testViewFallback";
  const areaPath = `/sites/${GENERIC_SITE_KEY}/home/${pageName}/viewFallbackArea`;

  before("Create test page and contents", () => {
    addSimplePage(`/sites/${GENERIC_SITE_KEY}/home`, pageName, pageName, "en", "simple", [
      { name: "pagecontent", primaryNodeType: "jnt:contentList" },
      { name: "viewFallbackArea", primaryNodeType: "jnt:contentList" },
    ]).then(() => {
      addNode({
        parentPathOrId: `/sites/${GENERIC_SITE_KEY}/home/${pageName}/pagecontent`,
        name: "test",
        primaryNodeType: "javascriptExample:testViewFallback",
      });
      // Rendered with the link view, which the default module declares in JSP on nt:base
      addNode({
        parentPathOrId: `/sites/${GENERIC_SITE_KEY}/home/${pageName}/pagecontent/test`,
        name: "linkItem",
        primaryNodeType: "javascriptExample:testViewFallbackItem",
      });
      // Declares the requested view
      addNode({
        parentPathOrId: areaPath,
        name: "withView",
        primaryNodeType: "javascriptExample:testViewFallbackItem",
      });
      // JS component with a default view only
      addNode({
        parentPathOrId: areaPath,
        name: "withoutView",
        primaryNodeType: "javascriptExample:simpleText",
        properties: [{ name: "text", value: "JS component without the view", language: "en" }],
      });
      // JSP component with a default view only
      addNode({
        parentPathOrId: areaPath,
        name: "jspText",
        primaryNodeType: "jnt:text",
        properties: [{ name: "text", value: "JSP component without the view", language: "en" }],
      });
    });
  });

  beforeEach("Login", () => cy.login());
  afterEach("Logout", () => cy.logout());

  it(`${pageName}: renders every child of an area with subNodesView in preview`, () => {
    cy.visit(`/cms/render/default/en/sites/${GENERIC_SITE_KEY}/home/${pageName}.html`);
    cy.get('div[data-testid="subNodesViewArea"]').within(() => {
      cy.get('div[data-testid="viewFallbackItem-fallbackTest"]').should("exist");
      cy.get('div[data-testid="viewFallbackItem-default"]').should("not.exist");
      cy.get("div.simple-text").should("contain", "JS component without the view");
      cy.contains("JSP component without the view").should("exist");
    });
  });

  it(`${pageName}: renders a JSON node with a missing view in preview`, () => {
    cy.visit(`/cms/render/default/en/sites/${GENERIC_SITE_KEY}/home/${pageName}.html`);
    cy.get('div[data-testid="renderMissingView"] div.simple-text').should(
      "contain",
      "Rendered with the default view",
    );
  });

  it(`${pageName}: keeps a JSP view of the requested name over the JS default view`, () => {
    cy.visit(`/cms/render/default/en/sites/${GENERIC_SITE_KEY}/home/${pageName}.html`);
    cy.get('div[data-testid="renderJspView"]').within(() => {
      cy.get('a[href$="/linkItem.html"]').should("contain", "linkItem");
      cy.get('div[data-testid="viewFallbackItem-default"]').should("not.exist");
    });
  });

  it(`${pageName}: renders every child of an area with subNodesView in Page Builder`, () => {
    cy.visit(`/jahia/jcontent/${GENERIC_SITE_KEY}/en/pages/home/${pageName}`);
    cy.iframe('[data-sel-role="page-builder-frame-active"]', { timeout: 90000 }).within(() => {
      cy.get('div[data-testid="subNodesViewArea"]').within(() => {
        cy.get("div.simple-text").should("contain", "JS component without the view");
        cy.contains("No rendering set for node").should("not.exist");
      });
    });
  });
});
