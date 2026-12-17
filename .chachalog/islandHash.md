---
# Allowed version bumps: patch, minor, major
javascript-modules: minor
---

`@jahia/vite-plugin` now adds a content hash to the island scripts in production builds (e.g. `dist/client/Foo.client-BXpcgTSj.js`). Watch mode is unaffected. ([#849](https://github.com/Jahia/javascript-modules/pull/849))

This ensures the cache no longer serves an old island script with a new module version. (Issue: [#821](https://github.com/Jahia/javascript-modules/issues/821))
