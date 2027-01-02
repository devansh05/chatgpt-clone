"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useChat } from "@ai-sdk/react";
import { toast } from "sonner";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

import { CHAT_ERRORS } from "@/features/ai/config/errors";
import { parseChatError } from "@/features/ai/utils/parse-chat-error";

import { useListAllConversations as useConversations } from "../hooks/use-conversation";
import { queryKeys } from "../../utils/query-keys";

import { ChatEmpty } from "./chat-empty";
import { ChatMessages } from "./chat-messages";
import { ChatComposer } from "./chat-composer";

type ConversationViewProps = {
  conversationId: string;
  initialTitle: string;
  initialMessages: UIMessage[];
};

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Main chat view with conversation history,
 * AI streaming and error notifications.
 */
export const ConversationView = ({
  conversationId,
  initialTitle,
  initialMessages,
}: ConversationViewProps) => {
  const queryClient = useQueryClient();
  const { data: conversations } = useConversations();

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ id, messages }) => ({
          body: {
            id,
            message: messages.at(-1),
          },
        }),
      }),
    [],
  );

  const { messages, sendMessage, status } = useChat({
    id: conversationId,
    messages: initialMessages,
    transport,

    onFinish: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.conversations.all,
      });
    },

    // Handle API, streaming and network errors.
    onError: (error) => {
      const chatError = parseChatError(error);

      let description: string | undefined;

      if (chatError.action === "WAIT") {
        if (chatError.resetsAt) {
          const resetTime = new Intl.DateTimeFormat(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(chatError.resetsAt));

          description = `Available again on ${resetTime}.`;
        } else if (chatError.retryAfter) {
          description = `Please try again in ${chatError.retryAfter} seconds.`;
        }
      }

      toast.error(chatError.message, {
        description,
        duration: 5000,
      });
    },

    // Handle transient server notifications.
    onData: (part) => {
      if (
        part.type === "data-notification" &&
        typeof part.data === "object" &&
        part.data !== null &&
        "code" in part.data &&
        part.data.code === "RESPONSE_SAVE_FAILED"
      ) {
        toast.warning(CHAT_ERRORS.RESPONSE_SAVE_FAILED.message, {
          duration: 10000,
        });
      }
    },
  });

  const isHydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const title = isHydrated
    ? (conversations?.find((item) => item.id === conversationId)?.title ??
      initialTitle)
    : initialTitle;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
        <SidebarTrigger />

        <Separator orientation="vertical" className="mx-1 h-4" />

        <h1 className="truncate text-sm font-medium">{title}</h1>
      </header>

      {messages.length === 0 ? (
        <ChatEmpty />
      ) : (
        <ChatMessages messages={messages} status={status} />
      )}

      <ChatComposer
        onSend={(text) => {
          void sendMessage({ text });
        }}
        isSending={status === "submitted" || status === "streaming"}
        autoFocus
      />
    </div>
  );
};
