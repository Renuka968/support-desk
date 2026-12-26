import { signIn } from "./actions";

const errors: Record<string, string> = {
  invalid: "Please complete every field and use a password with at least 8 characters.",
  exists: "An account already exists for this email. Please sign in.",
  account_not_found: "No account exists for this email. Please create an account.",
  invalid_credentials: "The email or password is incorrect.",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string; created?: string }>;
}) {
  const { mode = "register", error, created } = await searchParams;
  const register = mode !== "login";
  return (
    <section className="auth-shell">
      <aside className="auth-showcase">
        <div className="brand"><span className="brand-mark">S</span> Support Desk</div>
        <div className="showcase-copy">
          <span className="showcase-rule" />
          <h1>Help, with distinction.</h1>
          <p>A thoughtful support experience for every question, issue, and conversation.</p>
        </div>
        <div className="showcase-note">Secure, personal, and always available</div>
      </aside>
      <div className="auth-panel">
        <div className="auth-panel-inner">
          <p className="eyebrow">{register ? "Begin your journey" : "Welcome back"}</p>
          <h1>{register ? "Create your account" : "Sign in"}</h1>
          <p className="auth-intro">
            {register ? "Create an account to raise and view support tickets." : "Sign in to view your ticket history."}
          </p>
          {!register && created === "1" && (
            <p role="status" className="success">Account created. Sign in to continue.</p>
          )}
          {error && <p role="alert" className="error">{errors[error] ?? "Please check the form and try again."}</p>}
          <form action={signIn}>
            <input type="hidden" name="mode" value={register ? "register" : "login"} />
            {register && <input name="name" placeholder="Full name" autoComplete="name" required />}
            <input name="email" type="email" placeholder="Email address" autoComplete="email" required />
            {register && <input name="phone" type="tel" placeholder="Phone number" autoComplete="tel" required />}
            <input name="password" type="password" placeholder="Password" minLength={8} autoComplete={register ? "new-password" : "current-password"} required />
            {register && <input name="confirm_password" type="password" placeholder="Retype password" minLength={8} autoComplete="new-password" required />}
            <button>{register ? "Create account" : "Sign in"}</button>
          </form>
          <p className="auth-switch">
            {register ? "Already have an account? " : "New here? "}
            <a href={register ? "/?mode=login" : "/?mode=register"}>{register ? "Sign in" : "Create an account"}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
