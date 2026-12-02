interface ErrorStateProps {
  title?: string;
  headingLevel?: 1 | 2;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  headingLevel = 2,
  description,
  onRetry,
}: ErrorStateProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <section role="alert" className="border-border my-10 rounded-xl border p-8 text-center">
      <Heading tabIndex={headingLevel === 1 ? -1 : undefined} className="text-xl font-semibold">
        {title}
      </Heading>
      {description && <p className="text-muted-foreground mt-2">{description}</p>}
      {onRetry && (
        <button
          className="bg-primary text-primary-foreground mt-5 rounded-md px-4 py-2 font-medium"
          onClick={onRetry}
          type="button"
        >
          Try again
        </button>
      )}
    </section>
  );
}
