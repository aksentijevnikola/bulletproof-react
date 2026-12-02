import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/records")({ codeSplitGroupings: [], component: Outlet });
