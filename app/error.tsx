"use client";

import Link from "next/link";

import {
  RiErrorWarningLine,
  RiRefreshLine,
  RiChat3Line,
} from "@remixicon/react";

import { Button, buttonVariants } from "@/components/ui/button";

type ErrorPageProps = Readonly<{
  error: Error & {
    digest?: string;
  };
  retry: () => void;
}>;

export default function ErrorPage({ retry }: ErrorPageProps) {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-muted">
          <RiErrorWarningLine
            className="size-8 text-muted-foreground"
            aria-hidden="true"
          />
        </div>

        <div role="alert" className="space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            Something went wrong
          </h1>

          <p className="text-sm leading-6 text-muted-foreground">
            We couldn&apos;t load this page. Please try again or return to the
            chat.
          </p>
        </div>

        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={() => retry()}
            className="min-h-11 w-full sm:w-auto"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            Try again
          </Button>

          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 w-full sm:w-auto",
            })}
          >
            <RiChat3Line className="size-4" aria-hidden="true" />
            Back to chat
          </Link>
        </div>
      </div>
    </main>
  );
}
