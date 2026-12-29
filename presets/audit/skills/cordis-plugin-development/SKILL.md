---
name: cordis-plugin-development
description: Create, inspect, test, repair, or extend a DSH Cordis plugin or model-facing tool when Audit mode needs a missing capability.
---

# Develop DSH Cordis plugins

Use this only when the current task genuinely needs a DSH capability that the mounted profile does not provide.

1. Inspect the live Host and Client interfaces with the Cordis inspect tools before writing code. Do not infer service methods, event payloads, slot props, or theme tokens.
2. Choose the owning plane: files, processes, sessions, and cross-session state belong on Host; page layout and visual state belong on Client. A feature spanning both uses a small private bridge.
3. Inspect the installed package and use `plugin_manager` list operations to obtain exact bundle and entry identifiers. Author an ordinary workspace bundle with a unique package name and `dsh.bundle.patch`; do not use the removed dynamic define/run/undefine API.
4. Register every effect through the Cordis lifecycle and retain the disposer. Keep optional services optional with `ctx.get()`; declare `inject` only for hard dependencies.
5. Client code registers its package factory through `window.__ModuleLoader__.load` and can use `React.createElement`. Query the exact current slot contract; session-local projections use `useProjection`, not the global session summary.
6. Check syntax and package metadata, then use `plugin_manager` with `action: install_bundle` and the absolute package directory. Inspect application and activation results, then verify the behavior that motivated the change. Pass `approvedBuilds` only after explicit user approval for the reported scripts.
7. Plugin Manager changes persist across every session in this profile. Stay within the accepted remediation scope; keep a rollback copy and disable a faulty bundle through `set_bundle`. Remove a bundle only when deletion is within the user-approved scope.

For Audit extensions, keep the top-level model tool fixed as `audit_capability`. Register new behavior behind the Audit service capability registry so the early prompt and tool catalog do not change. Never expose raw or unaccepted audit feedback through this bridge. An accepted remediation is a bounded tail message owned by the approval service, not a general feedback API.
