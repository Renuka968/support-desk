import { db } from "../../lib/db";
import { requireUser } from "../../lib/auth";
import { createTicket, logout } from "../actions";

export default async function Tickets() {
  const user = await requireUser();
  const agent = user.role === "agent";
  const { rows } = await db.query(
    "SELECT * FROM tickets WHERE $1 OR user_id=$2 ORDER BY created_at DESC", [agent, user.id]);
  const ticketIds = rows.map((ticket) => ticket.id);
  const messagesResult = ticketIds.length
    ? await db.query(
      "SELECT ticket_id, role, content, created_at FROM ticket_messages WHERE ticket_id=ANY($1::int[]) ORDER BY created_at ASC",
      [ticketIds])
    : { rows: [] };
  const messagesByTicket = new Map<number, Array<{ role: string; content: string }>>();
  for (const message of messagesResult.rows) {
    const messages = messagesByTicket.get(message.ticket_id) ?? [];
    messages.push({ role: message.role, content: message.content });
    messagesByTicket.set(message.ticket_id, messages);
  }
  return (
    <>
      <header className="page-header">
        <div>
          <h1>{agent ? "All tickets" : "Ticket"}</h1>
          <p>{agent ? "Review and answer open tickets." : "Raise a ticket and view its reply history."}</p>
        </div>
        <form action={logout}><button type="submit" className="secondary">Log out</button></form>
      </header>
      {!agent && (
        <form action={createTicket}>
          <input name="title" placeholder="What is the problem?" maxLength={150} required />
          <textarea name="body" placeholder="Details" rows={4} maxLength={4000} required />
          <button>Create ticket</button>
        </form>
      )}
      {rows.length === 0 && <p>No tickets yet.</p>}
      {rows.length > 0 && <h2>{agent ? "Ticket history" : "Your ticket history"}</h2>}
      <div className="ticket-list">
        {rows.map((t) => {
          const messages = messagesByTicket.get(t.id) ?? [];
          const latest = messages[messages.length - 1];
          const preview = latest?.content ?? t.reply ?? "No reply yet";
          return (
            <article key={t.id} className="ticket-card">
              <a href={`/tickets/${t.id}`} aria-label={`Open ticket: ${t.title}`}>
                <span className="ticket-card-top">
                  <strong>{t.title}</strong>
                  <span className={`status ${t.status}`}>{t.status}</span>
                </span>
                <span className="ticket-issue">{t.body}</span>
                <span className="ticket-preview">
                  {latest ? `${latest.role === "user" ? "You" : "Assistant"}: ` : "Reply: "}
                  {preview}
                </span>
              </a>
            </article>
          );
        })}
      </div>
    </>
  );
}
