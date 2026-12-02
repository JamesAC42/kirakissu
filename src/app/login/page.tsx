"use client";

import { useRef, useState, Suspense } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "../admin/admin.module.scss";

const LOGIN_ERRORS: Record<string, string> = {
  captcha: "The captcha check failed. Please wait for a new checkmark and try again.",
  username: "Wrong username or password.",
  password: "Wrong username or password.",
  config: "Login isn't set up on the server.",
  bad_request: "Please fill in every field and finish the captcha.",
};

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const turnstileRef = useRef<TurnstileInstance>(null);

  // A Turnstile token can be checked only once and expires after 5 minutes,
  // so get a fresh one after every failed attempt.
  const resetCaptcha = () => {
    setCaptchaToken("");
    turnstileRef.current?.reset();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, turnstileToken: captchaToken }),
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => null)) as { error?: string } | null;
        throw new Error(LOGIN_ERRORS[data?.error ?? ""] ?? "Login failed. Please try again.");
      }
      const next = searchParams.get("next") || "/";
      router.push(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
      resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.adminRoot}>
      <div className={styles.adminContainer} style={{ maxWidth: 480 }}>
        <h1 className={styles.adminTitle}>Admin Login</h1>
        <form onSubmit={onSubmit} className={styles.fieldRow}>
          <label>
            <div>Username</div>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label>
            <div>Password</div>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <Turnstile
            ref={turnstileRef}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY as string}
            onSuccess={(t) => setCaptchaToken(t)}
            onExpire={resetCaptcha}
            onError={() => setCaptchaToken("")}
          />
          {error && <div style={{ color: "red" }}>{error}</div>}
          <div className={styles.actionsRow}>
            <button className={styles.buttonPrimary} type="submit" disabled={loading || !captchaToken}>{loading ? "Logging in..." : "Login"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className={styles.adminRoot}><div className={styles.adminContainer}><h1 className={styles.adminTitle}>Admin Login</h1><p>Loading…</p></div></div>}>
      <LoginContent />
    </Suspense>
  );
}


