import { Link } from "@tanstack/react-router";

export function HomePage() {
  return (
    <section className="max-w-3xl py-10 sm:py-16">
      <h1 tabIndex={-1} className="text-4xl font-semibold tracking-tight wrap-anywhere sm:text-5xl">
        Build from a solid foundation
      </h1>
      <p className="text-muted-foreground mt-4 max-w-xl text-lg">
        Start a React application with typed routes and tested defaults.
      </p>
      <Link to="/records" className="text-primary mt-6 inline-block py-1 font-medium underline">
        Explore sample records
      </Link>
    </section>
  );
}
