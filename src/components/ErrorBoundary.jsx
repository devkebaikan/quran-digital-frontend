import React from "react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary tangkap error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "32px", textAlign: "center", fontFamily: "sans-serif" }}>
          <h2 style={{ color: "#b91c1c", marginBottom: "8px" }}>Terjadi Kesalahan pada Aplikasi</h2>
          <pre style={{ background: "#f1f5f9", padding: "12px", borderRadius: "8px", maxWidth: "600px", margin: "16px auto", textAlign: "left", overflowX: "auto", fontSize: "0.9rem" }}>
            {String(this.state.error?.stack || this.state.error)}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 20px",
              background: "#0f766e",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Muat Ulang Halaman
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
