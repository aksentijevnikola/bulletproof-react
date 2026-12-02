# Frontend architecture

- Use the installed Feature-Sliced Design skill and [architecture reference](../../../docs/architecture.md).
- Keep App, Pages and Shared until a new layer earns independent ownership and demonstrated reuse. App composes providers and routes. Pages own route-specific UI and behavior. Shared owns neutral infrastructure.
- Imports descend from App through Pages to Shared. Route modules use page slice `index.ts` exports. Keep page slices independent and Shared entry points focused.
- Regenerate the router tree and Orval output with their tools. Keep the API façade and development mocks removable.
- Use Steiger for FSD rules and Rev-dep for dependency and private import rules.
