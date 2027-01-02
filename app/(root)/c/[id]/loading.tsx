import { Skeleton } from "@/components/ui/skeleton";

export default function ConversationLoading() {
  return (
    <div
      className="flex h-full min-h-0 flex-1 flex-col"
      role="status"
      aria-label="Loading conversation"
    >
      {/* Conversation header */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-3">
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="h-4 w-40 rounded-md" />
      </header>

      {/* Conversation messages */}
      <div className="flex-1 overflow-hidden">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
          {[1, 2].map((item) => (
            <div key={item} className="flex flex-col gap-6">
              {/* User message */}
              <Skeleton className="h-12 w-2/5 self-end rounded-3xl" />

              {/* Assistant response */}
              <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-5/6 rounded-md" />
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Message composer */}
      <div className="mx-auto w-full max-w-3xl px-4 pb-4 md:px-6">
        <Skeleton className="h-14 w-full rounded-3xl" />
      </div>
    </div>
  );
}
