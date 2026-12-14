import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { AuthPropertyVisual } from '@/components/auth/AuthPropertyVisual'
import { BorderBeam } from '@/components/ui/border-beam'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DotPattern } from '@/components/ui/dot-pattern'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs } from '@/components/ui/tabs'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

const MODE_TABS = [
  { value: 'signin', label: 'Sign In' },
  { value: 'signup', label: 'Create Account' },
]

export function LoginPage({ onAuthenticated }) {
  const [mode, setMode] = useState('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const reduceMotion = useReducedMotion()

  function switchMode(nextMode) {
    setMode(nextMode)
    setErrorMessage('')
    setInfoMessage('')
    setShowPassword(false)
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setErrorMessage('')
    setInfoMessage('')
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.')
      return
    }
    setSubmitting(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        setErrorMessage(error.message)
      } else if (data?.user) {
        onAuthenticated(data.user)
      }
    } catch {
      setErrorMessage('Unable to sign in right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSignUp(e) {
    e.preventDefault()
    setErrorMessage('')
    setInfoMessage('')
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.')
      return
    }
    setSubmitting(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName.trim(),
          },
        },
      })

      if (error) {
        setErrorMessage(error.message)
      } else if (data?.session?.user) {
        onAuthenticated(data.session.user)
      } else {
        setInfoMessage(
          `Account created for ${email.trim()}. Please check your email to confirm before signing in.`
        )
        setMode('signin')
        setPassword('')
      }
    } catch {
      setErrorMessage('Unable to create account right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    if (!email.trim()) {
      setErrorMessage('Enter your email address first so we can send a reset link.')
      return
    }

    setErrorMessage('')
    setInfoMessage('')
    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.')
      return
    }
    setSubmitting(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })

      if (error) {
        setErrorMessage(error.message)
      } else {
        setInfoMessage(`Password reset link sent to ${email.trim()}.`)
        setMode('signin')
      }
    } catch {
      setErrorMessage('Failed to send reset link. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const transitionConfig = reduceMotion ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F4F7FB] text-[#0B1E4D] lg:grid lg:grid-cols-12">
      <section className="auth-hero-gradient relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        <DotPattern className="opacity-35" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#0EA5E9]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#38BDF8]/15 blur-3xl"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionConfig}
          className="relative z-10 flex items-center gap-3.5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-md">
            <img
              src="/propcare-logo.png"
              alt="PropCare AI"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold tracking-tight text-white">PropCare</span>
              <span className="text-sm font-bold text-sky-300">AI</span>
            </div>
            <p className="text-xs font-medium text-sky-100/75">Property Operations</p>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.35, delay: 0.08 }}
          className="relative z-10 my-auto flex flex-col items-start gap-8 py-6"
        >
          <div className="max-w-md space-y-3">
            <h1 className="text-4xl font-bold tracking-tight text-white xl:text-[2.6rem] xl:leading-[1.12]">
              Your Property. Better Managed.
            </h1>
            <p className="text-sm leading-relaxed text-sky-100/80 sm:text-base">
              One smarter place to manage properties, tenants and maintenance.
            </p>
          </div>

          <div className="w-full pt-2">
            <AuthPropertyVisual />
          </div>
        </motion.div>

        <div className="relative z-10 h-4" aria-hidden="true" />
      </section>

      <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-8 lg:col-span-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-72 w-72 rounded-full bg-sky-200/35 blur-3xl"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitionConfig}
          className="relative z-10 w-full max-w-[420px]"
        >
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <img
                src="/propcare-logo.png"
                alt="PropCare AI"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-base font-bold tracking-tight text-[#0B1E4D]">PropCare</span>
                <span className="text-xs font-bold text-[#0284C7]">AI</span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">Property Operations</p>
            </div>
          </div>

          <Card className="relative overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-[0_20px_50px_-14px_rgba(11,30,77,0.12)]">
            {!reduceMotion && (
              <BorderBeam
                size={120}
                duration={9}
                colorFrom="#0EA5E9"
                colorTo="#0B1E4D"
                className="hidden sm:block"
              />
            )}

            <CardContent className="space-y-6 p-6 sm:p-8">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold tracking-tight text-[#0B1E4D]">
                  {mode === 'signin' && 'Welcome back'}
                  {mode === 'signup' && 'Create account'}
                  {mode === 'reset' && 'Reset password'}
                </h2>
                <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
                  {mode === 'signin' && 'Sign in to continue to your dashboard.'}
                  {mode === 'signup' && 'Set up your landlord workspace in moments.'}
                  {mode === 'reset' && 'Enter your email to receive a password recovery link.'}
                </p>
              </div>

              {mode !== 'reset' && (
                <Tabs items={MODE_TABS} activeTab={mode} onChange={switchMode} />
              )}

              {(!isSupabaseConfigured || !supabase) && !errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in
                    frontend/.env, then restart the frontend.
                  </span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{infoMessage}</span>
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {mode === 'signin' && (
                  <motion.form
                    key="signin"
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={transitionConfig}
                    method="post"
                    aria-label="Sign in form"
                    onSubmit={handleSignIn}
                    className="space-y-4"
                  >
                    <div className="field-group flex flex-col gap-1.5">
                      <Label htmlFor="signin-email">Email address</Label>
                      <Input
                        id="signin-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="you@example.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="auth-input"
                      />
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Enter a valid email address.
                      </span>
                    </div>

                    <div className="field-group flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signin-password">Password</Label>
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-xs font-medium text-[#0284C7] transition-colors hover:text-[#0B1E4D] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Input
                          id="signin-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          enterKeyHint="done"
                          placeholder="Enter your password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="auth-input pr-11"
                        />
                        <button
                          type="button"
                          aria-pressed={showPassword}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1E4D] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Password must be at least 6 characters.
                      </span>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-lg bg-gradient-to-r from-[#0B1E4D] to-[#1D4ED8] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:from-[#102A6B] hover:to-[#0284C7] hover:shadow-md active:translate-y-0"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Signing In...
                        </>
                      ) : (
                        'Sign In'
                      )}
                    </Button>
                  </motion.form>
                )}

                {mode === 'signup' && (
                  <motion.form
                    key="signup"
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={transitionConfig}
                    method="post"
                    aria-label="Create account form"
                    onSubmit={handleSignUp}
                    className="space-y-4"
                  >
                    <div className="field-group flex flex-col gap-1.5">
                      <Label htmlFor="signup-name">Full name</Label>
                      <Input
                        id="signup-name"
                        name="full_name"
                        type="text"
                        autoComplete="name"
                        enterKeyHint="next"
                        placeholder="Muhammad Ali"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="auth-input"
                      />
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Please enter your full name.
                      </span>
                    </div>

                    <div className="field-group flex flex-col gap-1.5">
                      <Label htmlFor="signup-email">Email address</Label>
                      <Input
                        id="signup-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="you@example.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="auth-input"
                      />
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Enter a valid email address.
                      </span>
                    </div>

                    <div className="field-group flex flex-col gap-1.5">
                      <Label htmlFor="signup-password">Password</Label>
                      <span id="signup-password-rules" className="rules-hint text-[11px] text-slate-500">
                        Minimum 8 characters.
                      </span>
                      <div className="relative">
                        <Input
                          id="signup-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          enterKeyHint="done"
                          aria-describedby="signup-password-rules"
                          placeholder="Create a password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="auth-input pr-11"
                        />
                        <button
                          type="button"
                          aria-pressed={showPassword}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1E4D] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Use at least 8 characters for your password.
                      </span>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-lg bg-gradient-to-r from-[#0B1E4D] to-[#1D4ED8] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:from-[#102A6B] hover:to-[#0284C7] hover:shadow-md active:translate-y-0"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Creating Account...
                        </>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                  </motion.form>
                )}

                {mode === 'reset' && (
                  <motion.form
                    key="reset"
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={transitionConfig}
                    method="post"
                    aria-label="Reset password form"
                    onSubmit={handleResetPassword}
                    className="space-y-4"
                  >
                    <div className="field-group flex flex-col gap-1.5">
                      <Label htmlFor="reset-email">Email address</Label>
                      <Input
                        id="reset-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="done"
                        placeholder="you@example.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="auth-input"
                      />
                      <span className="field-error">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Enter your registered email address.
                      </span>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-lg bg-gradient-to-r from-[#0B1E4D] to-[#1D4ED8] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:from-[#102A6B] hover:to-[#0284C7] hover:shadow-md active:translate-y-0"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Sending Link...
                        </>
                      ) : (
                        'Send Reset Link'
                      )}
                    </Button>

                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-slate-600 transition-colors hover:text-[#0B1E4D] cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to Sign In
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}
