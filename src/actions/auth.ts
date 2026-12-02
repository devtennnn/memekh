"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fail, type ErrorCode } from "@/lib/action-result";
import { emailSchema, flatten, loginSchema, passwordSchema, registerSchema } from "@/lib/validation";
import { getSiteUrl } from "@/lib/site";
import { safeRedirectPath } from "@/lib/utils";

export type FormState = { error?: ErrorCode; fieldErrors?: Record<string, string[]>; message?: "check_email" | "link_sent" | "password_updated" } | null;

async function origin() {
  const h = await headers();
  return h.get("origin") ?? getSiteUrl();
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "not_configured" };
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "invalid_input", fieldErrors: flatten(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.status === 429 ? "rate_limited" : "bad_credentials" };
  revalidatePath("/", "layout");
  redirect(safeRedirectPath(String(form.get("next") ?? "/")));
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "not_configured" };
  const parsed = registerSchema.safeParse({
    email: form.get("email"),
    username: form.get("username"),
    displayName: form.get("displayName") ?? "",
    password: form.get("password"),
    confirm: form.get("confirm"),
  });
  if (!parsed.success) {
    const fe = flatten(parsed.error);
    return { error: fe.password ? "weak_password" : fe.confirm ? "password_mismatch" : "invalid_input", fieldErrors: fe };
  }
  const supabase = await createClient();

  const { data: setting } = await supabase.from("site_settings").select("value").eq("key", "registration_open").maybeSingle();
  if (setting && setting.value === false) return { error: "closed" };

  const { data: taken } = await supabase.from("profiles").select("id").ilike("username", parsed.data.username).maybeSingle();
  if (taken) return { error: "username_taken", fieldErrors: { username: ["taken"] } };

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${await origin()}/auth/callback`,
      data: { username: parsed.data.username, display_name: parsed.data.displayName || parsed.data.username },
    },
  });
  if (error) return { error: error.status === 429 ? "rate_limited" : error.message.toLowerCase().includes("password") ? "weak_password" : "server" };
  if (!data.session) return { message: "check_email" };
  revalidatePath("/", "layout");
  redirect("/");
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "not_configured" };
  const parsed = emailSchema.safeParse({ email: form.get("email") });
  if (!parsed.success) return { error: "invalid_input", fieldErrors: flatten(parsed.error) };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  // Always the same answer: never reveal whether an e-mail is registered.
  return { message: "link_sent" };
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "not_configured" };
  const pw = passwordSchema.safeParse(form.get("password"));
  if (!pw.success) return { error: "weak_password" };
  if (form.get("password") !== form.get("confirm")) return { error: "password_mismatch" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("auth_required");
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  if (error) return { error: "server" };
  return { message: "password_updated" };
}
