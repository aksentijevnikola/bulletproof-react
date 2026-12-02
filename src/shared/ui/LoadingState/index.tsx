export function LoadingState({ label = "Loading content" }: { label?: string }) {
  return (
    <output aria-label={label} className="text-muted-foreground block py-8">
      {label}…
    </output>
  );
}
