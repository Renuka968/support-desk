"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../lib/db";
import { requireUser, signOut, startSession } from "../lib/auth";
import { suggestReply } from "../lib/ai";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signIn(form: FormData) {
  const mode = String(form.get("mode") ?? "login");
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const phone = text(form, "phone");
  const password = text(form, "password");
  const confirmPassword = text(form, "confirm_password");
  let rows: Array<{ id: number }>;

  if (!email || password.length < 8) redirect(`/?mode=${mode}&error=invalid`);
  if (mode === "register") {
    if (!name || !phone || password !== confirmPassword) {
      redirect("/?mode=register&error=invalid");
    }
    const existing = await db.query("SELECT id FROM users WHERE email=$1", [email]);
    if (existing.rows[0]) redirect("/?mode=register&error=exists");
    ({ rows } = await db.query(
      "INSERT INTO users (name, email, phone, password_hash) VALUES ($1,$2,$3,$4) RETURNING id",
      [name, email, phone, await bcrypt.hash(password, 10)]));
    redirect("/?mode=login&created=1");
  } else {
    const existing = await db.query("SELECT id, password_hash FROM users WHERE email=$1", [email]);
    if (!existing.rows[0]) redirect("/?mode=register&error=account_not_found");
    if (!(await bcrypt.compare(password, existing.rows[0].password_hash))) {
      redirect("/?mode=login&error=invalid_credentials");
    }
    rows = existing.rows;
  }

  if (!rows[0]) redirect(`/?mode=${mode}&error=invalid`);
  await startSession(rows[0].id);
  redirect("/tickets");
}

export async function logout() {
  await signOut();
}

export async function createTicket(form: FormData) {
  const user = await requireUser();
  const title = text(form, "title").slice(0, 150);
  const body = text(form, "body").slice(0, 4000);
  if (!title || !body) return;
  const { rows: ticketRows } = await db.query(
    "INSERT INTO tickets (user_id, title, body, status) VALUES ($1,$2,$3,'open') RETURNING id",
    [user.id, title, body]);
  if (ticketRows[0]) {
    const reply = await suggestReply(title, body);
    await db.query(
      "INSERT INTO ticket_messages (ticket_id, role, content) VALUES ($1,'user',$2),($1,'assistant',$3)",
      [ticketRows[0].id, body, reply]);
    await db.query(
      "UPDATE tickets SET reply=$1, status='answered' WHERE id=$2",
      [reply, ticketRows[0].id]);
  }
  revalidatePath("/tickets");
}

export async function followUp(form: FormData) {
  const user = await requireUser();
  const ticketId = Number(form.get("ticket_id"));
  const message = text(form, "message");
  if (!ticketId || !message) return;

  const { rows: tickets } = await db.query(
    "SELECT title, body, reply FROM tickets WHERE id=$1 AND (user_id=$2 OR $3)",
    [ticketId, user.id, user.role === "agent"]);
  if (!tickets[0]) return;

  const { rows: history } = await db.query(
    "SELECT role, content FROM ticket_messages WHERE ticket_id=$1 ORDER BY created_at ASC",
    [ticketId]);
  if (history.length === 0 && tickets[0].reply) {
    await db.query(
      "INSERT INTO ticket_messages (ticket_id, role, content) VALUES ($1,'user',$2),($1,'assistant',$3)",
      [ticketId, tickets[0].body, tickets[0].reply]);
    history.push({ role: "user", content: tickets[0].body });
    history.push({ role: "assistant", content: tickets[0].reply });
  }
  const conversation = [
    `Initial ticket: ${tickets[0].body}`,
    tickets[0].reply ? `Previous assistant reply: ${tickets[0].reply}` : "",
    ...history.map((entry) => `${entry.role === "user" ? "User" : "Assistant"}: ${entry.content}`),
    `Latest user follow-up: ${message}`,
  ].filter(Boolean).join("\n\n");

  const reply = await suggestReply(tickets[0].title, conversation);
  await db.query(
    "INSERT INTO ticket_messages (ticket_id, role, content) VALUES ($1,'user',$2),($1,'assistant',$3)",
    [ticketId, message, reply]);
  await db.query("UPDATE tickets SET reply=$1 WHERE id=$2", [reply, ticketId]);
  revalidatePath("/tickets");
  revalidatePath(`/tickets/${ticketId}`);
}

export async function draftReply(form: FormData) {
  const user = await requireUser();
  if (user.role !== "agent") return;
  const id = Number(form.get("id"));
  const { rows } = await db.query("SELECT title, body FROM tickets WHERE id=$1", [id]);
  if (!rows[0]) return;
  const reply = await suggestReply(rows[0].title, rows[0].body);
  await db.query("UPDATE tickets SET reply=$1 WHERE id=$2 AND status='open'", [reply, id]);
  revalidatePath("/tickets");
  revalidatePath(`/tickets/${id}`);
}

export async function sendReply(form: FormData) {
  const user = await requireUser();
  const reply = text(form, "reply");
  if (user.role !== "agent" || !reply) return;
  const ticketId = Number(form.get("id"));
  await db.query("UPDATE tickets SET reply=$1, status='answered' WHERE id=$2", [reply, ticketId]);
  await db.query(
    "INSERT INTO ticket_messages (ticket_id, role, content) VALUES ($1,'assistant',$2)",
    [ticketId, reply]);
  revalidatePath("/tickets");
  revalidatePath(`/tickets/${ticketId}`);
}
