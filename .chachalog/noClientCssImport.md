---
# Allowed version bumps: patch, minor, major
javascript-modules: patch
---

`@jahia/vite-plugin` no longer fails with `Cannot create proxy with a non-object as target or handler` when a module has no client files and its CSS uses `@import`. ([#849](https://github.com/Jahia/javascript-modules/pull/849))
