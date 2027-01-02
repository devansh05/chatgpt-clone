# AI Chat Assistant

An AI-powered conversational assistant that helps people find answers, understand complex topics, generate ideas and accomplish everyday tasks through natural conversations.

Ask a question, receive an answer in real time, ask follow-up questions and revisit previous conversations whenever you need them.

Built by **[Devansh Bataan](https://devanshbataan.dev/) — AI Full Stack Engineer**.

## What can you do with it?

Whether you are a student, working professional, recruiter or software engineer, you can use this application to simplify everyday tasks.

| Use Case         | Example                                                     |
| ---------------- | ----------------------------------------------------------- |
| Learning         | Explain artificial intelligence in simple words.            |
| Recruitment      | Prepare interview questions for a senior software engineer. |
| Communication    | Write a professional email requesting leave.                |
| Travel           | Plan a three-day family vacation to Goa.                    |
| Productivity     | Create a weekly work schedule.                              |
| Programming      | Explain how an e-commerce application works.                |
| Creative Writing | Generate ideas for a technology blog.                       |

## Application Preview

Ask questions, receive AI-generated responses in real time
and continue conversations with contextual understanding.

![AI Chat Assistant generating a travel itinerary](documentation/screenshots/chat-conversation.jpg)

<details>
<summary><strong>Explore more screenshots</strong></summary>

### Start a Conversation

Begin a new conversation and ask questions in natural language.

![AI Chat Assistant generating a travel itinerary](documentation/screenshots/chat-conversation.jpg)

### Context-Aware Conversations

Ask follow-up questions without repeating previous information.

![New conversation](documentation/screenshots/new-conversation.png)

![Context-aware AI conversation](documentation/screenshots/context-aware-chat.jpg)

### Dark Mode and Code Generation

Generate and explore code with syntax highlighting and
dark mode support.

![Dark mode with JavaScript code generation](documentation/screenshots/dark-mode.jpg)

</details>

## How does it work?

Imagine you are preparing to interview a software engineer and want to understand artificial intelligence.

**You:** What is artificial intelligence? Explain it in simple words.

**AI Assistant:** Artificial intelligence allows computers to perform tasks that normally require human intelligence, such as understanding language, recognising patterns and answering questions.

**You:** Can you give me an everyday example?

**AI Assistant:** When Netflix recommends movies based on your viewing history, it uses AI to understand your preferences and suggest content you might enjoy.

The assistant remembers the context of the current conversation, allowing you to ask follow-up questions without repeating yourself.

_The conversation above is an illustrative example. Actual responses may vary._

## Key Features

### Real-Time Conversations

Read responses as they are generated, without waiting for the complete answer.

### Context-Aware Responses

Ask follow-up questions naturally. The assistant uses previous messages from the conversation to understand your questions better.

### Conversation History

Access previous conversations and continue where you left off.

### Multiple Conversations

Create separate conversations for different topics and keep your discussions organised.

### User Authentication

Sign in to access your personal conversation history.

### Formatted Responses

View structured answers with headings, lists and formatted programming examples.

## How to Use

1. Open the application.
2. Sign in to your account.
3. Start a new conversation.
4. Type your question and send it.
5. Read the AI-generated response.
6. Ask follow-up questions or start another conversation.

You can revisit your saved conversations whenever you return.

## About This Project

This project explores how modern conversational AI applications are designed and developed from the ground up.

It brings together artificial intelligence, real-time communication, user authentication and persistent data storage within a single full-stack application.

The project focuses on several real-world engineering challenges:

- Maintaining context across multiple messages.
- Delivering AI-generated responses in real time.
- Managing individual user conversations.
- Storing and retrieving conversation history.
- Integrating large language models into web applications.
- Building a maintainable full-stack application architecture.

---

# Technical Documentation

The following sections are intended for software engineers and developers interested in understanding or running the application locally.

## Technology Stack

| Category                | Technology             |
| ----------------------- | ---------------------- |
| Framework               | Next.js (App Router)   |
| Programming Language    | TypeScript             |
| Frontend                | React                  |
| Styling                 | Tailwind CSS           |
| UI Components           | shadcn/ui              |
| Backend                 | Next.js Route Handlers |
| Artificial Intelligence | OpenAI                 |
| AI Integration          | Vercel AI SDK          |
| Database                | PostgreSQL (Neon)      |
| ORM                     | Prisma                 |
| Authentication          | Clerk                  |
| Server State Management | TanStack Query         |
| Package Manager         | Bun                    |

## System Architecture

```mermaid
flowchart TD
    A["User"] --> B["Next.js Frontend"]
    B --> C["Clerk Authentication"]
    B --> D["Next.js Backend"]
    D --> E["Vercel AI SDK"]
    E --> F["OpenAI"]
    D --> G["Prisma ORM"]
    G --> H["Neon PostgreSQL"]
    F --> I["Streaming Response"]
    I --> B
```

## How a Chat Request Works

1. The user submits a message through the chat interface.
2. The backend verifies the authenticated user.
3. The application retrieves the relevant conversation history.
4. The new message is stored in the database.
5. The conversation context is passed to the AI model.
6. The AI-generated response is streamed to the frontend.
7. The completed response is saved for future conversations.

## Project Structure

```text
├── app/                Application pages and API routes
├── components/         Reusable UI components
├── documentation/      Project documentation
├── features/           Feature-specific functionality
├── hooks/              Reusable React hooks
├── lib/                Shared utilities and integrations
├── prisma/             Database schema and migrations
├── public/             Static assets
├── prisma.config.ts    Prisma configuration
├── proxy.ts            Request middleware
└── package.json        Dependencies and scripts
```

## Getting Started

### Prerequisites

Before running the application locally, you will need:

- [Node.js](https://nodejs.org/)
- [Bun](https://bun.sh/)
- [OpenAI API Key](https://platform.openai.com/)
- [Neon PostgreSQL Database](https://neon.tech/)
- [Clerk Account](https://clerk.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/devansh05/chatgpt-clone.git
```

### 2. Navigate to the Project

```bash
cd chatgpt-clone
```

### 3. Install Dependencies

```bash
bun install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and configure the required credentials.

```env
DATABASE_URL=your_postgresql_connection_string

OPENAI_API_KEY=your_openai_api_key

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
```

Ensure that the environment variable names match the application's configuration.

Never commit actual API keys, database credentials or secret keys to version control.

### 5. Generate Prisma Client

```bash
bunx prisma generate
```

### 6. Apply Database Migrations

Ensure that your database connection points to your development database.

```bash
bunx prisma migrate deploy
```

### 7. Start the Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Privacy and Responsible Usage

- Conversations are stored to provide conversation history.
- Conversation context is shared with OpenAI to generate responses.
- Avoid sharing passwords, financial information or confidential business data.
- AI-generated responses may contain inaccuracies. Verify important information independently.
- OpenAI API usage may incur charges for the application operator.

## Author

**Devansh Bataan**

AI Full Stack Engineer

Building intelligent applications, AI agents, RAG pipelines and automation systems that solve real-world problems.

- [Portfolio](https://devanshbataan.dev/)
- [LinkedIn](https://www.linkedin.com/in/devansh-bataan-488453189/)
- [GitHub](https://github.com/devansh05)

---

This is an independently developed portfolio project inspired by conversational AI applications. It is not affiliated with or endorsed by OpenAI.
