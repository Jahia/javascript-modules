---
# Allowed version bumps: patch, minor, major
javascript-modules: patch
---

Fixed JavaScript components missing from pages when an area or a render asks for a view they do not declare. They now render with their default view, as JSP components do.
