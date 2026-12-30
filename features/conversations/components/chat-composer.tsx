"use client";

import * as React from "react";
import { ArrowUpIcon } from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { AI_LIMITS } from "@/features/ai/config/limits";
import { cn } from "@/lib/utils";

type ChatComposerProps = {
  onSend: (content: string) => Promise<void> | void;
  isSending?: boolean;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
};

/**
 * Message composer with input validation and character limits.
 * Enter sends a message. Shift+Enter inserts a new line.
 */
export function ChatComposer({
  onSend,
  isSending = false,
  placeholder = "Ask anything…",
  className,
  autoFocus = false,
}: ChatComposerProps) {
  const [value, setValue] = React.useState("");

  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const counterId = React.useId();

  const characterCount = value.length;

  const isNearLimit = characterCount >= AI_LIMITS.INPUT_WARNING_THRESHOLD;

  const isAtLimit = characterCount >= AI_LIMITS.MAX_INPUT_CHARACTERS;

  const canSend =
    value.trim().length > 0 &&
    characterCount <= AI_LIMITS.MAX_INPUT_CHARACTERS &&
    !isSending;

  React.useEffect(() => {
    if (autoFocus && !isSending) {
      textareaRef.current?.focus();
    }
  }, [autoFocus, isSending]);

  async function handleSubmit(event?: React.FormEvent) {
    event?.preventDefault();

    if (!canSend) return;

    const content = value.trim();

    setValue("");

    await onSend(content);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className={cn("mx-auto w-full max-w-3xl px-4 pb-4 md:px-6", className)}
    >
      <InputGroup className="h-auto min-h-14 rounded-3xl border-border/80 bg-background shadow-sm dark:bg-input/40">
        <InputGroupTextarea
          ref={textareaRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isSending}
          maxLength={AI_LIMITS.MAX_INPUT_CHARACTERS}
          aria-label="Message AI Chat Assistant"
          aria-describedby={counterId}
          rows={1}
          className="max-h-48 min-h-12 py-3.5 pl-4 text-[15px] leading-relaxed"
        />

        <InputGroupAddon align="inline-end" className="self-end pr-2 pb-2">
          <InputGroupButton
            type="submit"
            size="icon-sm"
            variant="default"
            disabled={!canSend}
            className="size-9 rounded-full"
            aria-label="Send message"
          >
            {isSending ? <Spinner /> : <ArrowUpIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      <div className="mt-2 flex items-start justify-between gap-3 px-2 text-xs">
        <p className="text-muted-foreground">
          AI can make mistakes. Verify important information.
        </p>

        <span
          id={counterId}
          className={cn(
            "shrink-0 tabular-nums",
            isAtLimit
              ? "font-medium text-destructive"
              : isNearLimit
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted-foreground",
          )}
        >
          {characterCount}/{AI_LIMITS.MAX_INPUT_CHARACTERS}
        </span>
      </div>

      {isAtLimit && (
        <p role="status" className="mt-1 px-2 text-xs text-destructive">
          Character limit reached.
        </p>
      )}
    </form>
  );
}
