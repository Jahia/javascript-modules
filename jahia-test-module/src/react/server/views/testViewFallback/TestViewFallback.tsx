import { Area, jahiaComponent, Render } from "@jahia/javascript-modules-library";

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallback",
    name: "default",
    displayName: "test view fallback (react)",
    componentType: "view",
  },
  () => (
    <>
      <h2>Area that requests the fallbackTest view for its children</h2>
      <div data-testid="subNodesViewArea">
        <Area name="viewFallbackArea" parameters={{ subNodesView: "fallbackTest" }} />
      </div>

      <h2>Render with a view the node type does not declare</h2>
      <div data-testid="renderMissingView">
        <Render
          view="fallbackTest"
          content={{
            name: "missingView",
            nodeType: "javascriptExample:testViewFallbackDefaultOnly",
          }}
        />
      </div>

      <h2>Render with a view the node type does not declare, with no default view either</h2>
      <div data-testid="renderNoDefault">
        <Render
          view="missing"
          content={{ name: "noDefault", nodeType: "javascriptExample:testViewFallbackNoDefault" }}
        />
      </div>
      <div data-testid="renderNoDefaultControl">
        <Render
          view="other"
          content={{
            name: "noDefaultControl",
            nodeType: "javascriptExample:testViewFallbackNoDefault",
          }}
        />
      </div>

      <h2>Render a node whose j:view names a view its type does not declare</h2>
      <div data-testid="renderJView">
        <Render path="jViewItem" />
      </div>

      <h2>Render with a view that only a JSP of the default module declares</h2>
      <div data-testid="renderJspView">
        <Render path="linkItem" view="link" />
      </div>
    </>
  ),
);

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallbackItem",
    name: "default",
    displayName: "test view fallback item (default)",
    componentType: "view",
  },
  () => <div data-testid="viewFallbackItem-default">Item default view</div>,
);

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallbackItem",
    name: "fallbackTest",
    displayName: "test view fallback item (fallbackTest)",
    componentType: "view",
  },
  () => <div data-testid="viewFallbackItem-fallbackTest">Item fallbackTest view</div>,
);

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallbackItem",
    name: "default",
    componentType: "template",
  },
  () => (
    <html lang="en">
      <body>
        <div data-testid="viewFallbackItem-template">Item default template</div>
      </body>
    </html>
  ),
);

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallbackDefaultOnly",
    name: "default",
    displayName: "test view fallback, default view only",
    componentType: "view",
  },
  () => <div data-testid="viewFallbackDefaultOnly-default">Default only view</div>,
);

jahiaComponent(
  {
    nodeType: "javascriptExample:testViewFallbackNoDefault",
    name: "other",
    displayName: "test view fallback, no default view",
    componentType: "view",
  },
  () => <div data-testid="viewFallbackNoDefault-other">Other view</div>,
);
