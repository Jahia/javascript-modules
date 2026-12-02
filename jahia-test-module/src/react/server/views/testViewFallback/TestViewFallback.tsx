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
            nodeType: "javascriptExample:simpleText",
            properties: { text: "Rendered with the default view" },
          }}
        />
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
