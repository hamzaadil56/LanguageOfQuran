'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { ErrorBox, Field } from '@/components/ui';
import { getToken } from '@/lib/api';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@loq.local', password: 'admin123', note: 'Full access incl. overview & audit' },
  { role: 'Author', email: 'author@loq.local', password: 'author123', note: 'Build content, submit for review' },
  { role: 'Reviewer', email: 'reviewer@loq.local', password: 'reviewer123', note: 'Review & publish versions' },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, user, loading } = useAuth();
  const [email, setEmail] = useState('admin@loq.local');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && (user || getToken())) {
      router.replace('/overview');
    }
  }, [user, loading, router]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/overview');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-art">
        <div className="row" style={{ gap: 12 }}>
          <div className="brand-mark" style={{ width: 42, height: 42, fontSize: 24 }}>
            ق
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Language of Quran</div>
            <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9cc0b2' }}>
              Learning Content Engine
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 440 }}>
          <div className="eyebrow" style={{ color: '#8fc3b0' }}>
            Content Studio
          </div>
          <h1 style={{ fontSize: 36, margin: '12px 0 14px', color: '#fff', lineHeight: 1.15 }}>
            Design adaptive lessons. Publish with confidence.
          </h1>
          <p style={{ color: '#b9d3c8', fontSize: 15, lineHeight: 1.65, margin: 0 }}>
            Build reusable concept maps, drag structured activities across attention → retrieval →
            application stages, simulate a learner, validate every contract, and publish immutable
            snapshots to the mobile app.
          </p>
          <div className="row-wrap" style={{ marginTop: 26, gap: 8 }}>
            {['14 activity types', 'Adaptive flow', 'Spaced review', 'Explainable mastery', 'Human-reviewed AI drafts'].map(
              item => (
                <span
                  key={item}
                  style={{
                    fontSize: 12,
                    padding: '5px 10px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#d9ece4',
                  }}
                >
                  {item}
                </span>
              ),
            )}
          </div>
        </div>
        <div style={{ color: '#86a99c', fontSize: 12 }}>
          Backend-controlled content · No hardcoded lessons in the mobile app
        </div>
      </div>

      <div className="login-form-side">
        <div className="login-card">
          <div className="eyebrow">Staff sign in</div>
          <h2 style={{ fontSize: 23, margin: '6px 0 4px' }}>Welcome back</h2>
          <p className="muted" style={{ marginTop: 0, marginBottom: 18 }}>
            Use an authoring or reviewer account to open the studio.
          </p>
          <form onSubmit={submit} className="stack">
            <Field label="Email">
              <input
                className="input"
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                required
                autoComplete="username"
              />
            </Field>
            <Field label="Password">
              <input
                className="input"
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                required
                autoComplete="current-password"
              />
            </Field>
            <ErrorBox error={error} />
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in to Content Studio'}
            </button>
          </form>
          <div className="divider" style={{ margin: '20px 0 14px' }} />
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            Seeded demo accounts · click to fill
          </div>
          <div className="stack-sm">
            {DEMO_ACCOUNTS.map(account => (
              <button
                key={account.email}
                type="button"
                className="demo-account"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                }}
              >
                <span>
                  <strong>{account.role}</strong> · <span className="mono">{account.email}</span>
                  <div className="small muted">{account.note}</div>
                </span>
                <span className="badge tone-emerald">{account.password}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
