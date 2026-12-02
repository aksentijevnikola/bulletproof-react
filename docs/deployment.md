# Static SPA deployment contract

Run `pnpm build` to verify the shell's production artifact locally. Downstream applications use `dist/` for publication. The build checks the effective production environment and generated routes before writing the artifact. The artifact contains hashed JavaScript and CSS, HTML and public assets. Serve `startup.js` and `startup.css` with revalidation alongside HTML. They apply the saved theme and support the HTML recovery if the application entry cannot load. The asset check excludes the development mock worker and source-map files. Keep private diagnostic maps outside the public artifact. `VITE_*` values are public build inputs. Capture production diagnostics in the owning integration without exposing configuration, URLs, payloads or stack traces to users.

Keep the generated `dist/licenses.md` with the production files. Include the project [license](../LICENSE) and [third-party notices](../THIRD_PARTY_NOTICES.md) when redistributing the source or production files.

## Host and CDN

- Serve HTTPS for the app and its production API. Redirect HTTP and decide separately whether the deployment can enable HSTS for its domains.
- Serve `/index.html` for application document navigation, including direct links such as `/records/sample-1`. Keep `/api` (or the configured API path) and static asset requests outside the SPA fallback. Missing assets and missing API endpoints should return their appropriate status. The React router renders its own not-found page for unknown application URLs.
- Use accurate media types for HTML, JavaScript, CSS and SVG. Set hashed assets to `Cache-Control: public, max-age=31536000, immutable`. Revalidate HTML and unversioned assets so a new deployment can point to its new hashes. Keep old hashed assets available during transitions where clients may still request them.
- Set `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. Restrict unneeded capabilities with `Permissions-Policy: camera=(), microphone=(), geolocation=()` and adapt to the deployment's requirements.
- Configure CSP as an HTTP response header. Start with the same-origin policy below. The native shell controls work with same-origin stylesheets and scripts. Change `connect-src` to include any approved API origin. Adapt sources for the integrations you use and verify the policy on the deployed flows.

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'none'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; worker-src 'none'
```

Keep dev-server HMR and local network mocking on development origins. The dev server serves `mockServiceWorker.js` at the application base, so a browser that used that origin before may still have a registration after a deployment or preview switch. Test production on a separate origin or in a fresh browser context. When reusing a dev origin, remove only that development registration and reload the controlled tabs. For a deployed origin that previously registered a worker, plan a targeted migration for that script URL and scope. A missing worker asset alone does not immediately remove all existing registrations.

This shell assumes `/`. For a downstream prefix such as `/portal/`, align Vite `base`, TanStack Router `basepath` and the host fallback under that prefix. The same-origin API is rooted at `/api` unless `VITE_API_BASE_URL` explicitly supplies a service URL and prefix. Verify hashed assets, direct links and history behavior before publishing under a prefix.

## Service and verification

Run the local build and preview to verify the shell's artifact, startup, routing and same-origin CSP. Each downstream project owns its deployment-provider choice, TLS, HTTP headers, caching, fallback behavior, monitoring and verification on the actual host. The service owns authentication, authorization, validation, rate limits and its API contract. Cross-origin services configure CORS for approved frontend origins. The frontend parser validates build inputs and request construction. [Vite static deployment](https://vite.dev/guide/static-deploy.html) and [CSP Level 3](https://www.w3.org/TR/CSP3/).
