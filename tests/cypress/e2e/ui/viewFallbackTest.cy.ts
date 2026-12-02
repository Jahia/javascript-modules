import { addNode, deleteNode, publishAndWaitJobEnding } from "@jahia/cypress";
import { addSimplePage } from "../../utils/helpers";
import { GENERIC_SITE_KEY } from "../../support/constants";

describe("A missing view falls back to the default view", () => {
  const pageName = "testViewFallback";
  const pagePath = `/sites/${GENERIC_SITE_KEY}/home/${pageName}`;
  const componentPath = `${pagePath}/pagecontent/test`;
  const areaPath = `${pagePath}/viewFallbackArea`;
  const templateMarker = 'data-testid="viewFallbackItem-template"';

  before("Create and publish the test page and contents", () => {
    addSimplePage(`/sites/${GENERIC_SITE_KEY}/home`, pageName, pageName, "en", "simple", [
      { name: "pagecontent", primaryNodeType: "jnt:contentList" },
      { name: "viewFallbackArea", primaryNodeType: "jnt:contentList" },
    ]).then(() => {
      addNode({
        parentPathOrId: `${pagePath}/pagecontent`,
        name: "test",
        primaryNodeType: "javascriptExample:testViewFallback",
      });
      // Rendered with the link view, which the default module declares in JSP on nt:base
      addNode({
        parentPathOrId: componentPath,
        name: "linkItem",
        primaryNodeType: "javascriptExample:testViewFallbackItem",
      });
      addNode({
        parentPathOrId: componentPath,
        name: "jViewItem",
        primaryNodeType: "javascriptExample:testViewFallbackDefaultOnly",
        mixins: ["jmix:renderable"],
        properties: [{ name: "j:view", value: "missing" }],
      });
      addNode({
        parentPathOrId: areaPath,
        name: "itemWithView",
        primaryNodeType: "javascriptExample:testViewFallbackItem",
      });
      addNode({
        parentPathOrId: areaPath,
        name: "jsDefaultOnly",
        primaryNodeType: "javascriptExample:testViewFallbackDefaultOnly",
      });
      addNode({
        parentPathOrId: areaPath,
        name: "jspText",
        primaryNodeType: "jnt:text",
        properties: [{ name: "text", value: "JSP component without the view", language: "en" }],
      });
    });
    publishAndWaitJobEnding(`/sites/${GENERIC_SITE_KEY}`);
  });

  after("Delete the test page", () => {
    deleteNode(pagePath);
    publishAndWaitJobEnding(`/sites/${GENERIC_SITE_KEY}`);
  });

  beforeEach("Login", () => cy.login());
  afterEach("Logout", () => cy.logout());

  const checkSubNodesViewArea = () => {
    cy.get('div[data-testid="subNodesViewArea"]').within(() => {
      cy.get('div[data-testid="viewFallbackItem-fallbackTest"]').should("exist");
      cy.get('div[data-testid="viewFallbackItem-default"]').should("not.exist");
      cy.get('div[data-testid="viewFallbackDefaultOnly-default"]').should("exist");
      cy.contains("JSP component without the view").should("exist");
    });
  };

  it(`${pageName}: renders every child of an area with subNodesView in preview`, () => {
    cy.visit(`/cms/render/default/en${pagePath}.html`);
    checkSubNodesViewArea();
  });

  it(`${pageName}: renders every child of an area with subNodesView in live`, () => {
    cy.visit(`/cms/render/live/en${pagePath}.html`);
    checkSubNodesViewArea();
  });

  it(`${pageName}: renders a JSON node with a missing view in preview`, () => {
    cy.visit(`/cms/render/default/en${pagePath}.html`);
    cy.get(
      'div[data-testid="renderMissingView"] div[data-testid="viewFallbackDefaultOnly-default"]',
    ).should("exist");
  });

  it(`${pageName}: renders a node whose j:view is missing with its default view`, () => {
    cy.visit(`/cms/render/default/en${pagePath}.html`);
    cy.get(
      'div[data-testid="renderJView"] div[data-testid="viewFallbackDefaultOnly-default"]',
    ).should("exist");
  });

  it(`${pageName}: renders no other view when the node type has no default view`, () => {
    cy.visit(`/cms/render/default/en${pagePath}.html`);
    cy.get(
      'div[data-testid="renderNoDefaultControl"] div[data-testid="viewFallbackNoDefault-other"]',
    ).should("exist");
    cy.get('div[data-testid="renderNoDefault"]').should("exist");
    cy.get(
      'div[data-testid="renderNoDefault"] div[data-testid="viewFallbackNoDefault-other"]',
    ).should("not.exist");
  });

  it(`${pageName}: keeps a JSP view of the requested name over the JS default view`, () => {
    cy.visit(`/cms/render/default/en${pagePath}.html`);
    cy.get('div[data-testid="renderJspView"]').within(() => {
      cy.get('a[href$="/linkItem.html"]').should("contain", "linkItem");
      cy.get('div[data-testid="viewFallbackItem-default"]').should("not.exist");
    });
  });

  it(`${pageName}: never falls back to the default template of a content page`, () => {
    cy.request(`/cms/render/default/en${componentPath}/linkItem.html`)
      .its("body")
      .should("contain", templateMarker);
    cy.request({
      url: `/cms/render/default/en${componentPath}/linkItem.missing.html`,
      failOnStatusCode: false,
    })
      .its("body")
      .should("not.contain", templateMarker);
  });

  it(`${pageName}: renders every child of an area with subNodesView in Page Builder`, () => {
    cy.visit(`/jahia/jcontent/${GENERIC_SITE_KEY}/en/pages/home/${pageName}`);
    cy.iframe('[data-sel-role="page-builder-frame-active"]', { timeout: 90000 }).within(() => {
      cy.get('div[data-testid="subNodesViewArea"]').within(() => {
        cy.get('div[data-testid="viewFallbackDefaultOnly-default"]').should("exist");
        cy.contains("No rendering set for node").should("not.exist");
      });
    });
  });
});
