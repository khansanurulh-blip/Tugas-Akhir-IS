
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      const response = await fetch(`${apiUrl}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login gagal");
      }

      localStorage.setItem("token", data.access_token);
      localStorage.setItem("username", username);

      router.push("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat login"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#0b1120",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#111827",
          border: "1px solid #263247",
          borderRadius: "20px",
          padding: "35px",
          color: "white",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <div style={{ fontSize: "40px" }}>📦</div>

          <h1 style={{ fontSize: "28px", fontWeight: "bold" }}>
            Stockify
          </h1>

          <p style={{ color: "#94a3b8", marginTop: "8px" }}>
            Inventory Management System
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <label style={{ display: "block", marginBottom: "8px" }}>
            Username
          </label>

          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Masukkan username"
            required
            style={{
              width: "100%",
              padding: "13px",
              borderRadius: "10px",
              background: "#1f2937",
              border: "1px solid #374151",
              color: "white",
              marginBottom: "20px",
              outline: "none",
            }}
          />

          <label style={{ display: "block", marginBottom: "8px" }}>
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            required
            style={{
              width: "100%",
              padding: "13px",
              borderRadius: "10px",
              background: "#1f2937",
              border: "1px solid #374151",
              color: "white",
              marginBottom: "20px",
              outline: "none",
            }}
          />

          {error && (
            <div
              style={{
                background: "#7f1d1d",
                color: "#fecaca",
                padding: "12px",
                borderRadius: "10px",
                marginBottom: "15px",
                fontSize: "14px",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              background: loading ? "#475569" : "#2563eb",
              color: "white",
              border: "none",
              borderRadius: "10px",
              fontWeight: "bold",
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            fontSize: "12px",
            color: "#64748b",
            marginTop: "25px",
          }}
        >
          Stockify Inventory Dashboard
        </p>
      </div>
    </main>
  );
}
