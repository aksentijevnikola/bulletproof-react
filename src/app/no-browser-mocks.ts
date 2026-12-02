export function startBrowserMocks(): Promise<never> {
  return Promise.reject(new Error("Browser mocks require the local development server"));
}
