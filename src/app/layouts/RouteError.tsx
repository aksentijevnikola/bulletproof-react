import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { ErrorState } from "@/shared/ui/ErrorState";

export function RouteError({
  title = "This page could not load",
}: ErrorComponentProps & { title?: string }) {
  const router = useRouter();
  return (
    <ErrorState
      title={title}
      headingLevel={1}
      description="Reload the page if the problem continues."
      onRetry={() => void router.invalidate()}
    />
  );
}
