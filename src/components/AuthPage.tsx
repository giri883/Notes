import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError } from '../services/api.ts';
import { Logo } from './Logo.tsx';

export type AuthMode = 'login' | 'signup';

interface AuthPageProps {
  mode: AuthMode;
  onSwitchMode: (mode: AuthMode) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_ARTWORK_SRC = '/src/assets/images/mynotes_auth_editorial_1797308254366.jpg';

export function AuthPage({ mode, onSwitchMode }: AuthPageProps) {
  const { login, signup } = useAuth();
  const isSignup = mode === 'signup';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);

  function handleModeChange(nextMode: AuthMode) {
    if (nextMode === mode) return;
    setFormError(null);
    setFieldErrors({});
    onSwitchMode(nextMode);
  }

  function validateForm(): boolean {
    const errors: { name?: string; email?: string; password?: string } = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (isSignup) {
      if (trimmedName.length < 2) {
        errors.name = 'Please enter your full name (at least 2 characters).';
      } else if (trimmedName.length > 80) {
        errors.name = 'Name cannot exceed 80 characters.';
      }
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (isSignup) {
      if (password.length < 8) {
        errors.password = 'Password must be at least 8 characters long.';
      }
    } else if (!password) {
      errors.password = 'Please enter your password.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (isSignup) {
        await signup({
          name: name.trim(),
          email: email.trim(),
          password,
        });
      } else {
        await login({
          email: email.trim(),
          password,
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#F6F6FA] lg:grid lg:grid-cols-12 lg:items-stretch">
      {/* Left Visual Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden bg-[#231942] lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:col-span-5">
        {!imageError ? (
          <img
            src={AUTH_ARTWORK_SRC}
            alt="Minimalist open linen notebook, matte silver pen, and frosted violet glass geometry on a cool stone desk"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#2E1065] via-[#4C1D95] to-[#1E1B4B]"
            aria-hidden="true"
          />
        )}

        {/* Measured contrast scrim for WCAG AA legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#140E26]/92 via-[#1D1536]/45 to-[#140E26]/55"
          aria-hidden="true"
        />

        <div className="relative z-10 p-10">
          <Logo inverted />
        </div>

        <div className="relative z-10 space-y-5 p-10">
          <h1 className="font-display max-w-md text-3xl font-bold leading-tight tracking-[-0.025em] text-white text-balance">
            Your private workspace for ideas that deserve clarity.
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-[#E7E4F3]">
            Capture drafts, meeting summaries, and everyday notes in one focused library. Every
            account is isolated and protected so your notes stay strictly yours.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-[#CFCBE3]">
            <span>Encrypted passwords</span>
            <span aria-hidden="true">·</span>
            <span>Private per-account storage</span>
            <span aria-hidden="true">·</span>
            <span>Instant full-text search</span>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex min-h-screen flex-col justify-between bg-white px-6 py-8 sm:px-10 lg:col-span-7 lg:min-h-0 lg:px-16 lg:py-12 xl:col-span-7">
        {/* Mobile Header Brand */}
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="text-sm text-[#5A586E]">
            {isSignup ? (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="font-semibold text-[#6D28D9] transition-colors hover:text-[#5B21B6] whitespace-nowrap"
                >
                  Sign in
                </button>
              </span>
            ) : (
              <span>
                New to MyNotes?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('signup')}
                  className="font-semibold text-[#6D28D9] transition-colors hover:text-[#5B21B6] whitespace-nowrap"
                >
                  Create account
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Centered Form Container */}
        <div className="mx-auto my-10 w-full max-w-[420px]">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Segmented Mode Control */}
            <div
              className="mb-8 inline-grid w-full grid-cols-2 rounded-lg bg-[#F2F1F7] p-1"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isSignup}
                onClick={() => handleModeChange('login')}
                className={`rounded-md py-2 text-sm font-medium transition-all whitespace-nowrap ${
                  !isSignup
                    ? 'bg-white text-[#171622] shadow-xs'
                    : 'text-[#5A586E] hover:text-[#171622]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignup}
                onClick={() => handleModeChange('signup')}
                className={`rounded-md py-2 text-sm font-medium transition-all whitespace-nowrap ${
                  isSignup
                    ? 'bg-white text-[#171622] shadow-xs'
                    : 'text-[#5A586E] hover:text-[#171622]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="mb-7">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#171622] sm:text-[28px]">
                {isSignup ? 'Create your account' : 'Sign in to MyNotes'}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5A586E]">
                {isSignup
                  ? 'Start organizing your personal notes in seconds.'
                  : 'Enter your email and password to access your notes.'}
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {isSignup && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-sm font-medium text-[#171622]"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <UserIcon
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#848299]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="Avery Chen"
                      aria-invalid={Boolean(fieldErrors.name)}
                      className={`w-full rounded-lg border bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#171622] placeholder:text-[#9C9AAF] transition-colors focus:outline-none ${
                        fieldErrors.name
                          ? 'border-[#DC2626] focus:border-[#DC2626]'
                          : 'border-[#E6E6EE] focus:border-[#6D28D9]'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{fieldErrors.name}</p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-medium text-[#171622]"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#848299]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`w-full rounded-lg border bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#171622] placeholder:text-[#9C9AAF] transition-colors focus:outline-none ${
                      fieldErrors.email
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#E6E6EE] focus:border-[#6D28D9]'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-sm font-medium text-[#171622]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#848299]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder={isSignup ? 'Minimum 8 characters' : 'Enter your password'}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={`w-full rounded-lg border bg-white py-2.5 pr-11 pl-10 text-sm text-[#171622] placeholder:text-[#9C9AAF] transition-colors focus:outline-none ${
                      fieldErrors.password
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#E6E6EE] focus:border-[#6D28D9]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-[#848299] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                    {fieldErrors.password}
                  </p>
                ) : isSignup ? (
                  <p className="mt-1.5 text-xs text-[#848299]">
                    Use at least 8 characters. Passwords are hashed before saving.
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isSignup ? 'Create Account' : 'Sign In'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Quiet Footer */}
        <footer className="text-center text-xs text-[#848299] lg:text-left">
          MyNotes · Personal notes secured per account
        </footer>
      </main>
    </div>
  );
}
