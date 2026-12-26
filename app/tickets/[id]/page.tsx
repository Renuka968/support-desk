import { redirect } from "next/navigation";
import { db } from "../../../lib/db";
import { requireUser } from "../../../lib/auth";
import { draftReply, followUp, sendReply } from "../../actions";

export default async function TicketDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticketId = Number(id);
  const user = await requireUser();
  if (!Number.isInteger(ticketId)) redirect("/tickets");

  const { rows } = await db.query(
    "SELECT * FROM tickets WHERE id=$1 AND (user_id=$2 OR $3)",
    [ticketId, user.id, user.role === "agent"]);
  if (!rows[0]) redirect("/tickets");

  const ticket = rows[0];
  const messagesResult = await db.query(
    "SELECT role, content FROM ticket_messages WHERE ticket_id=$1 ORDER BY created_at ASC",
    [ticketId]);
  const messages = messagesResult.rows;
  const agent = user.role === "agent";

  return (
    <section className="workspace ticket-detail">
      <div className="ticket-detail-header">
        <div>
          <a href="/tickets">&larr; Back to tickets</a>
          <p className="eyebrow">Ticket conversation</p>
          <h1>{ticket.title}</h1>
          <p>{ticket.body}</p>
        </div>
        <span className={`status ${ticket.status}`}>{ticket.status}</span>
      </div>

      {agent && ticket.status === "open" && (
        <div className="agent-tools">
          <form action={draftReply}>
            <input type="hidden" name="id" value={ticketId} />
            <button>Suggest reply</button>
          </form>
          <form action={sendReply}>
            <input type="hidden" name="id" value={ticketId} />
            <textarea key={ticket.reply} name="reply" defaultValue={ticket.reply ?? ""} rows={5} required />
            <button>Send reply</button>
          </form>
        </div>
      )}

      {!agent && ticket.status === "answered" && (
        <form action={followUp} className="follow-up">
          <input type="hidden" name="ticket_id" value={ticketId} />
          <textarea name="message" placeholder="Continue this ticket..." rows={3} required />
          <button>Send follow-up</button>
        </form>
      )}

      <section className="conversation" aria-label="Ticket conversation">
        <h2>Conversation history</h2>
        {messages.length === 0 && ticket.reply && (
          <p className="assistant"><strong>Assistant:</strong> {ticket.reply}</p>
        )}
        {messages.map((message, index) => (
          <p key={index} className={message.role}>
            <strong>{message.role === "user" ? "You" : "Assistant"}:</strong> {message.content}
          </p>
        ))}
      </section>
    </section>
  );
}
