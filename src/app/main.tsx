async function start() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Root element is missing");

  const { mountApplication } = await import("./mount-application");
  await mountApplication(root);
  document.getElementById("startup-failure")?.setAttribute("hidden", "");
}

void start().catch((error: unknown) => {
  if (__LOCAL_DEV_SERVER__ && import.meta.env.DEV)
    console.error("Application startup failed", error);
  else console.error("Application startup failed");

  document.dispatchEvent(new Event("application-startup-failed"));
});
