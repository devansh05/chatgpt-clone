"use client";

import { useEffect } from "react";

import "./globals.css";

type GlobalErrorProps = Readonly<{
  error: Error & {
    digest?: string;
  };
  retry: () => void;
}>;

export default function GlobalError({ retry }: GlobalErrorProps) {
  useEffect(() => {
    const systemDarkMode = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      let theme: string | null = null;

      try {
        theme = localStorage.getItem("theme");
      } catch {
        // Fall back to the system theme if storage is unavailable.
      }

      const isDark =
        theme === "dark" || (theme !== "light" && systemDarkMode.matches);

      document.documentElement.classList.toggle("dark", isDark);
    };

    applyTheme();

    systemDarkMode.addEventListener("change", applyTheme);

    return () => {
      systemDarkMode.removeEventListener("change", applyTheme);
    };
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Something went wrong | AI Chat Assistant</title>
      </head>

      <body
        className="min-h-dvh bg-background text-foreground antialiased"
        style={{ fontFamily: "system-ui, sans-serif" }}
      >
        <main className="flex min-h-dvh items-center justify-center px-6 py-12">
          <div className="flex w-full max-w-md flex-col items-center text-center">
            <div
              className="mb-6 flex size-16 items-center justify-center rounded-full bg-muted"
              aria-hidden="true"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-muted-foreground"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6" />
                <path d="M12 17h.01" />
              </svg>
            </div>

            <div role="alert" className="space-y-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                Something went wrong
              </h1>

              <p className="text-sm leading-6 text-muted-foreground">
                We couldn&apos;t load the application. Please try again or
                reload the page.
              </p>
            </div>

            <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => retry()}
                className="
                  min-h-11 w-full cursor-pointer rounded-lg
                  bg-primary px-5 py-2.5 text-sm font-medium
                  text-primary-foreground transition-colors
                  hover:bg-primary/90
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-ring
                  sm:w-auto
                "
              >
                Try again
              </button>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="
                  min-h-11 w-full cursor-pointer rounded-lg
                  border border-border bg-background
                  px-5 py-2.5 text-sm font-medium
                  text-foreground transition-colors
                  hover:bg-muted
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-ring
                  sm:w-auto
                "
              >
                Reload page
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
