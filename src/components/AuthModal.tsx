import React, { useState } from 'react';
import { Cloud, Lock, Mail, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/useApp';
import { authService } from '../services/authService';

type Mode = 'signin' | 'signup' | 'forgot';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, firebaseReady, user, syncNow, syncing } = useApp();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await authService.resetPassword(email);
        setMessage('Password reset email sent! Check your inbox.');
      } else if (mode === 'signup') {
        await authService.signUpWithEmail(email, password, displayName);
        setMessage('Account created! Verification email sent.');
        setAuthModalOpen(false);
      } else {
        await authService.signInWithEmail(email, password);
        setAuthModalOpen(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await authService.signInWithGoogle();
      setAuthModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-borderSubtle bg-surface p-6 shadow-card">
        <button
          type="button"
          aria-label="Close account modal"
          onClick={() => setAuthModalOpen(false)}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-elevated hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">MoveGrades Account</h2>
            <p className="text-xs text-slate-400">
              Sign in with Gmail or Email to sync reviews, Blunder Bank &amp; Brilliant Bank
            </p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-borderSubtle bg-elevated p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <UserCheck className="h-4 w-4 text-best" />
                <span>{user.displayName || user.email}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{user.email}</p>
              {!user.emailVerified && (
                <div className="mt-3 flex items-center justify-between rounded-lg bg-inaccuracy/15 px-3 py-2 text-xs text-inaccuracy">
                  <span>Email not yet verified</span>
                  <button
                    type="button"
                    onClick={() => void authService.resendVerification()}
                    className="font-bold underline"
                  >
                    Resend
                  </button>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={syncing}
                onClick={() => void syncNow()}
                className="flex-1 rounded-xl bg-gold py-2.5 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
              >
                {syncing ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                type="button"
                onClick={() => void authService.signOutUser().then(() => setAuthModalOpen(false))}
                className="rounded-xl border border-borderSubtle bg-elevated px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-borderSubtle bg-white py-2.5 text-sm font-bold text-slate-900 shadow hover:bg-slate-100 disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91z"
                />
              </svg>
              Continue with Google (Gmail)
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <div className="h-px flex-1 bg-borderSubtle" />
              <span>or use email</span>
              <div className="h-px flex-1 bg-borderSubtle" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <input
                  type="text"
                  placeholder="Display Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-gold focus:outline-none"
                />
              )}
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-gold focus:outline-none"
                />
              </div>
              {mode !== 'forgot' && (
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-borderSubtle bg-elevated py-2.5 pl-10 pr-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-gold focus:outline-none"
                  />
                </div>
              )}

              {error && <p className="text-xs font-medium text-blunder">{error}</p>}
              {message && <p className="text-xs font-medium text-best">{message}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gold py-2.5 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In with Email'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </form>

            {!firebaseReady && (
              <p className="rounded-lg border border-borderSubtle bg-elevated px-3 py-2 text-[11px] text-slate-400">
                Guest Mode is active offline. Cloud Sync activates once Firebase Web keys are
                connected in <code className="font-mono text-slate-300">.env</code>.
              </p>
            )}

            <div className="flex items-center justify-between text-xs text-slate-400">
              {mode === 'signin' ? (
                <>
                  <button type="button" onClick={() => setMode('signup')} className="hover:text-gold">
                    Create account
                  </button>
                  <button type="button" onClick={() => setMode('forgot')} className="hover:text-gold">
                    Forgot password?
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setMode('signin')} className="hover:text-gold">
                  Back to Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="font-semibold text-slate-300 hover:text-white"
              >
                Continue as Guest
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
