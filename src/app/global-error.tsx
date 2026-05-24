"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body style={{ fontFamily: "sans-serif", padding: 40, background: "#f9fafb" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
          <h1 style={{ color: "#1e293b", fontSize: 24, marginBottom: 12 }}>Something went wrong</h1>
          <pre
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: 16,
              borderRadius: 8,
              textAlign: "left",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontSize: 13,
              marginBottom: 16,
            }}
          >
            {error.message}
            {error.stack && `\n\n${error.stack}`}
          </pre>
          <button
            onClick={reset}
            style={{
              padding: "10px 24px",
              background: "#1e293b",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
