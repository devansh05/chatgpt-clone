import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";

import { ChatShell } from "@/features/conversations/components/chat-shell";

type RootGroupLayoutProps = {
  children: ReactNode;
};

export default async function RootGroupLayout({
  children,
}: RootGroupLayoutProps) {
  await auth.protect();

  return (
    <ChatShell>
      <div>{children}</div>
    </ChatShell>
  );
}
