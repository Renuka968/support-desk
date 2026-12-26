# Support Desk

An AI-powered support desk built with Next.js. Users can create an account, sign in, raise support tickets, and continue each ticket in a separate conversation with an AI assistant.

## Features

- Account creation and sign-in
- Password hashing and secure session cookies
- Separate support ticket conversations
- Automatic AI response when a ticket is created
- Follow-up messages with conversation context
- Ticket list with the latest assistant response
- PostgreSQL-backed users, tickets, and messages
- Agent workflow for suggesting and sending replies

## User flow

1. Create an account.
2. Sign in with the account.
3. Open the ticket section.
4. Raise a ticket with a title and details.
5. View the automatic AI response in the ticket conversation.
6. Add follow-up details and receive another AI response in the same ticket.

Each ticket has its own conversation history, so AI responses from one ticket do not appear in another ticket.

## Technologies

- **Next.js 15** - React framework and server actions
- **React 19** - User interface
- **TypeScript** - Typed application code
- **PostgreSQL** - Persistent users, tickets, and messages
- **Node.js** - Runtime environment
- **CSS** - Application styling
- **bcryptjs** - Password hashing
- **jose** - Signed session tokens
- **Google Generative Language API** - AI support replies
- **GitHub CLI / Git** - Version control and repository publishing

## Project structure

```text
app/
  actions.ts                 Server actions for authentication and tickets
  page.tsx                   Create-account and sign-in page
  tickets/
    page.tsx                 Ticket list and ticket creation
    [id]/page.tsx            Individual ticket conversation
lib/
  ai.ts                      AI request and response handling
  auth.ts                    Session and authorization helpers
  db.ts                      PostgreSQL connection pool
schema.sql                  Database schema
faq.md                      FAQ context supplied to the AI
```

## Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL 16 or newer
- A Google Generative Language API key

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example`:

   ```bash
   cp .env.example .env.local
   ```

3. Add your database, session, and AI settings:

   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/supportdesk
   SESSION_SECRET=replace-with-a-long-random-string-of-32-plus-characters
   LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta
   LLM_API_KEY=your-api-key
   LLM_MODEL=your-generative-language-model
   ```

4. Create the database and apply the schema:

   ```bash
   psql -U postgres -d supportdesk -f schema.sql
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000`.

## Available scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm run start    # Run the production build
```

## Database schema

The database contains:

- `users` - account details, password hashes, and roles
- `tickets` - ticket title, details, status, and latest reply
- `ticket_messages` - separate user and assistant messages for each ticket

The schema is defined in `schema.sql`.

## Security notes

- Do not commit `.env.local` or API keys.
- Use a strong random `SESSION_SECRET` with at least 32 characters.
- Use a dedicated database user and strong database password in production.
- Keep the AI API key private.

## License

This project is currently provided without an explicit license.
