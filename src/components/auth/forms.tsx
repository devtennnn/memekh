"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction, type FormState } from "@/actions/auth";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { errorMessage } from "@/lib/error-message";

function Notice({ state }: { state: FormState }) {
  const { t } = useI18n();
  if (!state) return null;
  if (state.error) return <p role="alert" className="rounded-xl border-2 border-ink bg-coral/30 px-3 py-2 text-sm font-semibold">{errorMessage(t, state.error)}</p>;
  const msg = state.message === "check_email" ? t.auth.checkEmail : state.message === "link_sent" ? t.auth.linkSent : state.message === "password_updated" ? t.auth.resetDone : null;
  return msg ? <p role="status" className="rounded-xl border-2 border-ink bg-lime/50 px-3 py-2 text-sm font-semibold">{msg}</p> : null;
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" variant="primary" disabled={pending} className="w-full">
      {pending && <Loader2 className="size-5 animate-spin" />}
      {children}
    </Button>
  );
}

export function LoginForm({ next, linkError }: { next: string; linkError?: boolean }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4">
      {linkError && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/30 px-3 py-2 text-sm font-semibold">{t.errors.server}</p>}
      <input type="hidden" name="next" value={next} />
      <div><Label htmlFor="email">{t.auth.email}</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
      <div><Label htmlFor="password">{t.auth.password}</Label><Input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <Notice state={state} />
      <Submit pending={pending}>{t.auth.loginBtn}</Submit>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot-password" className="font-bold text-primary hover:underline">{t.auth.forgot}</Link>
        <span>{t.auth.noAccount} <Link href="/register" className="font-bold text-primary hover:underline">{t.nav.register}</Link></span>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(registerAction, null);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="email">{t.auth.email}</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
      <div>
        <Label htmlFor="username">{t.auth.username}</Label>
        <Input id="username" name="username" autoComplete="username" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]{3,24}" aria-invalid={!!fe.username} />
        <p className="mt-1 text-xs text-muted">{t.auth.usernameHint}</p>
      </div>
      <div><Label htmlFor="displayName">{t.auth.displayName}</Label><Input id="displayName" name="displayName" maxLength={50} /></div>
      <div>
        <Label htmlFor="password">{t.auth.password}</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
        <p className="mt-1 text-xs text-muted">{t.auth.passwordRule}</p>
      </div>
      <div><Label htmlFor="confirm">{t.auth.confirmPassword}</Label><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} /></div>
      <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
        <input type="checkbox" name="age13" required className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
        <span>{t.auth.age13}</span>
      </label>
      <Notice state={state} />
      <Submit pending={pending}>{t.auth.registerBtn}</Submit>
      <p className="text-xs text-muted">
        {t.auth.agree.split(/(\{terms\}|\{privacy\})/).map((part, i) =>
          part === "{terms}" ? <Link key={i} href="/terms" className="font-bold underline">{t.auth.termsLink}</Link>
          : part === "{privacy}" ? <Link key={i} href="/privacy" className="font-bold underline">{t.auth.privacyLink}</Link>
          : <span key={i}>{part}</span>)}
      </p>
      <p className="text-sm">{t.auth.haveAccount} <Link href="/login" className="font-bold text-primary hover:underline">{t.nav.login}</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(forgotPasswordAction, null);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="email">{t.auth.email}</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
      <Notice state={state} />
      <Submit pending={pending}>{t.auth.sendLink}</Submit>
      <Link href="/login" className="block text-center text-sm font-bold text-primary hover:underline">{t.common.back}</Link>
    </form>
  );
}

export function ResetForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(resetPasswordAction, null);
  return (
    <form action={action} className="space-y-4">
      <div><Label htmlFor="password">{t.settings.newPassword}</Label><Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} /></div>
      <div><Label htmlFor="confirm">{t.auth.confirmPassword}</Label><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} /></div>
      <Notice state={state} />
      <Submit pending={pending}>{t.auth.resetBtn}</Submit>
      {state?.message === "password_updated" && <Link href="/login" className="block text-center text-sm font-bold text-primary hover:underline">{t.nav.login}</Link>}
    </form>
  );
}
