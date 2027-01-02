import { createConversations } from "@/features/conversations/actions/conversation-actions";

/** Creates a new conversation and returns its ID. */
export const initiateConversation = async () => {
    const conversation = await createConversations();

    return conversation.id;
};