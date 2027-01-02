import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";

import { getUserConversations } from "@/features/conversations/actions/conversation-actions";
import { loadChatMessages } from "@/features/ai/actions/chat-store";
import { ConversationView } from "@/features/conversations/components/conversation-view";

type ConversationProps = {
  params: Promise<{ id: string }>;
};

const NewConversationScreen = async ({ params }: ConversationProps) => {
  await auth.protect();

  const { id } = await params;

  const conversation = await getUserConversations(id).catch((error) => {
    if (error instanceof Error && error.message === "Conversation not found") {
      notFound();
    }

    throw error;
  });

  if (!conversation) {
    notFound();
  }

  const initialMessages = await loadChatMessages(id, conversation.userId);

  return (
    <ConversationView
      key={id}
      conversationId={id}
      initialTitle={conversation.title}
      initialMessages={initialMessages}
    />
  );
};

export default NewConversationScreen;
