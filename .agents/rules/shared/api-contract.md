# Frontend and service contract boundary

- Base real integrations on an approved OpenAPI contract. Follow the [API workflow](../../../docs/initialization.md#connect-an-api).
- Import from `@/shared/api` in application consumers. Only the operation façade and generator-owned modules import generated code. Rev-dep restricts direct access to generated modules and the Fetch adapter.
- Validate documented status and media type before decoding a success body. Validate the decoded value once using the generated Zod schema. Keep native cancellation and pass raw IDs to the façade.
- The local development server and Browser Mode use separate MSW lifecycles. Development handlers follow the configured API origin and path. Follow the [testing guide](../../../docs/testing.md) for Node and browser contracts. Test a downstream service with mocks off.
- Treat `VITE_*` values as public. Authentication and authorization belong to the service.
