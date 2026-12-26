import "./globals.css";

export const metadata = {
  title: "Support Desk",
  description: "A professional AI-powered support desk",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><main>{children}</main></body>
    </html>
  );
}
