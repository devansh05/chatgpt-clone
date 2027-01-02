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

| Feature                     | Description                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- |
| Real-Time Responses         | Read AI-generated answers as they are being written.                                |
| Context-Aware Conversations | Ask follow-up questions without repeating previous information.                     |
| Conversation History        | Revisit saved conversations and continue where you left off.                        |
| Conversation Management     | Create, rename and delete conversations to stay organised.                          |
| User Authentication         | Sign in to access your personal conversations.                                      |
| Rich Text Formatting        | Read structured responses with headings, tables, lists and syntax-highlighted code. |
| Light and Dark Themes       | Switch between themes based on your preference.                                     |
| Content Moderation          | Automatically screen incoming messages for potentially harmful content.             |
| Fair Usage Limits           | Limit excessive requests and manage daily usage per user.                           |
| AI Cost Management          | Track token usage and enforce daily and monthly spending limits.                    |
| Error Handling              | Receive helpful notifications when something goes wrong.                            |
| Loading and Retry States    | View loading indicators and retry failed conversation list requests.                |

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

## Production Safeguards and Engineering Decisions

Operating an AI application introduces challenges around API costs,
resource consumption, data privacy and service reliability.
The application addresses these through the following safeguards.

### Security and Access Control

| Mechanism              | Engineering Decision                                                           |
| ---------------------- | ------------------------------------------------------------------------------ |
| Authentication         | Protect application routes and API requests using Clerk.                       |
| Conversation Ownership | Verify conversation ownership before accessing or modifying conversation data. |
| Input Validation       | Validate incoming requests and enforce message length restrictions using Zod.  |
| Content Moderation     | Screen incoming prompts before AI response generation.                         |

### Usage and Cost Management

| Mechanism                    | Engineering Decision                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------- |
| Rate Limiting                | Restrict request frequency to reduce excessive API usage.                                     |
| Daily User Quotas            | Limit individual user consumption to distribute available resources fairly.                   |
| Global Spending Limits       | Enforce daily and monthly application-wide AI budgets.                                        |
| Budget Reservation           | Reserve spending capacity before initiating AI generation to account for concurrent requests. |
| Token-Based Cost Calculation | Calculate AI generation costs using reported token consumption and configured model pricing.  |
| Budget Settlement            | Reconcile reserved spending with calculated usage costs after generation.                     |
| Duplicate Request Protection | Prevent repeated budget reservations for the same user and message ID.                        |
| Context Management           | Limit conversation history sent to the AI model to control token consumption.                 |

### Reliability and Error Handling

| Mechanism           | Engineering Decision                                                             |
| ------------------- | -------------------------------------------------------------------------------- |
| Response Streaming  | Deliver responses incrementally to reduce perceived waiting time.                |
| Message Persistence | Store conversation messages in PostgreSQL to support conversation continuity.    |
| Graceful API Errors | Translate application failures into actionable, user-friendly messages.          |
| Error Boundaries    | Provide fallback interfaces for unexpected rendering failures.                   |
| Loading States      | Display skeletons and loading indicators during asynchronous operations.         |
| Selective Retries   | Allow failed conversation lists to be reloaded without triggering AI generation. |

### Low-Cost Architecture

The application uses Next.js, serverless PostgreSQL and managed
authentication to reduce infrastructure management overhead.

Usage quotas, spending limits and token-based cost tracking help
control operational expenses when exposing AI capabilities to users.

## System Architecture

The application follows a feature-based full-stack architecture
using Next.js, with server-side authentication, AI orchestration,
persistent storage and usage management.

```mermaid
flowchart TD
    A["User"] --> B["Next.js and React UI"]

    B --> C["Clerk Authentication"]
    B --> D["TanStack Query"]
    B --> E["Vercel AI SDK"]

    D --> F["Server Actions"]
    E --> G["Chat API"]

    F --> H["Conversation Management"]

    G --> I["Authentication and Ownership"]
    I --> J["Rate Limiting and Moderation"]
    J --> K["Quota and Budget Management"]
    K --> L["AI Response Generation"]

    L --> M["OpenAI"]
    M --> L
    L --> N["Response Streaming"]
    N --> B

    L --> O["Token Accounting and Budget Settlement"]

    H --> P["Prisma ORM"]
    K --> P
    O --> P
    L --> P

    P --> Q[("Neon PostgreSQL")]
```

## How a Chat Request Works

Every incoming chat request passes through a series of validation,
security and cost management checks before AI generation begins.

```mermaid
flowchart TD
    A["User submits a message"] --> B["Authenticate user"]
    B --> C["Validate request and conversation ownership"]
    C --> D{"Security checks passed?"}

    D -->|No| E["Return appropriate error"]
    D -->|Yes| F["Check rate limits and moderate content"]

    F --> G{"Request allowed?"}
    G -->|No| E
    G -->|Yes| H["Load conversation history and limit context"]

    H --> I["Check duplicate requests, quotas and budgets"]
    I --> J{"Budget reservation successful?"}

    J -->|No| E
    J -->|Yes| K["Save user message"]

    K --> L{"Message saved?"}
    L -->|No| M["Release unused reservation"]
    M --> E

    L -->|Yes| N["Generate AI response"]

    N --> O["Stream response to user"]
    N --> P["Calculate token costs and settle budget"]
    N --> Q["Save completed assistant response"]
```

### Request Processing Stages

| Stage                    | Description                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| 1. Authentication        | Verify the identity of the requesting user.                                                    |
| 2. Validation            | Validate the request structure, message length and conversation ownership.                     |
| 3. Rate Limiting         | Verify that the user is within the permitted request frequency.                                |
| 4. Content Moderation    | Screen the message for potentially harmful content.                                            |
| 5. Context Preparation   | Retrieve relevant conversation history and limit the context sent to the model.                |
| 6. Budget Reservation    | Check duplicate requests, daily user quotas and global spending limits before reserving funds. |
| 7. Message Persistence   | Save the incoming user message before initiating AI generation.                                |
| 8. AI Generation         | Generate and stream the response incrementally using OpenAI.                                   |
| 9. Cost Settlement       | Calculate token-based costs and reconcile the budget reservation.                              |
| 10. Response Persistence | Save the completed assistant response for future conversations.                                |

### Failure Handling

- Invalid or unauthorised requests are rejected before AI generation.
- Rate-limited requests receive retry timing information.
- Exhausted usage quotas and spending limits prevent further generation.
- Duplicate reservation requests are rejected.
- Unused budget reservations are released when user message persistence fails.
- Interrupted AI responses are handled without automatic client-side regeneration.
- Response persistence failures trigger a user-facing warning.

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

### 8. Verify Code Quality

Run TypeScript and ESLint checks to identify potential issues.

```bash
bunx tsc --noEmit
bun run lint
```

### 9. Create a Production Build

```bash
bun run build
```

Start the production server locally.

```bash
bun run start
```

Open http://localhost:3000 in your browser.

## Application Configuration

Usage restrictions and AI spending limits can be customised
through the following configuration files.

| Configuration                       | File                           |
| ----------------------------------- | ------------------------------ |
| Request Limits and Daily Quotas     | `features/ai/config/limits.ts` |
| AI Budgets and Model Pricing        | `features/ai/config/budget.ts` |
| AI Model Selection                  | `features/ai/config/model.ts`  |
| Error Messages and Recovery Actions | `features/ai/config/errors.ts` |

Review these settings before making the application publicly
accessible. AI generation and related services may incur costs.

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
