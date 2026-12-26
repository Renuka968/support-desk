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
    <section className="workspace">
      <header className="workspace-header">
        <div>
          <p className="eyebrow">Support Desk</p>
          <h1>{agent ? "All tickets" : "Your support"}</h1>
          <p>{agent ? "Review and answer open tickets." : "Raise a ticket and view its reply history."}</p>
        </div>
        <form action={logout}><button type="submit" className="secondary">Log out</button></form>
      </header>
      {!agent && (
        <section className="create-panel">
          <div>
            <p className="eyebrow">New request</p>
            <h2>How can we help?</h2>
            <p>Share the details below and receive a considered response from our AI support assistant.</p>
          </div>
          <form action={createTicket}>
            <input name="title" placeholder="What is the problem?" aria-label="Ticket title" maxLength={150} required />
            <textarea name="body" placeholder="Describe the issue in detail..." aria-label="Ticket details" rows={4} maxLength={4000} required />
            <button>Create ticket</button>
          </form>
        </section>
      )}
      {rows.length === 0 && <p className="empty-state">No tickets yet. Your support history will appear here.</p>}
      {rows.length > 0 && (
        <div className="history-heading">
          <h2>{agent ? "Ticket history" : "Your ticket history"}</h2>
          <p>{rows.length} {rows.length === 1 ? "ticket" : "tickets"}</p>
        </div>
      )}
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
    </section>
  );
}
