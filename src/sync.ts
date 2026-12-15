import { useSyncExternalStore } from "react";
import { t } from "./i18n";
import { getState, mergeRemote, subscribeStore, type State } from "./store";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** הסנכרון פעיל רק כשמוגדרים כתובת ומפתח ציבורי של Supabase */
export const syncEnabled = Boolean(url && key);

/** טעינה עצלה: הספרייה נכנסת לחבילה רק כשהסנכרון מוגדר */
let clientPromise: Promise<import("@supabase/supabase-js").SupabaseClient> | null = null;
function client() {
  clientPromise ??= import("@supabase/supabase-js").then((m) => m.createClient(url!, key!));
  return clientPromise;
}

export type SyncStatus = "off" | "loading" | "signed-out" | "syncing" | "synced" | "error";
interface SyncState {
  status: SyncStatus;
  email: string | null;
  message: string | null;
}

let sync: SyncState = { status: syncEnabled ? "loading" : "off", email: null, message: null };
const listeners = new Set<() => void>();
function set(patch: Partial<SyncState>) {
  sync = { ...sync, ...patch };
  listeners.forEach((l) => l());
}
export function useSync(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sync,
  );
}

let userId: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

async function push() {
  if (!syncEnabled || !userId) return;
  const sb = await client();
  const { error } = await sb
    .from("user_state")
    .upsert({ user_id: userId, data: getState(), updated_at: new Date().toISOString() });
  set(error ? { status: "error", message: error.message } : { status: "synced", message: null });
}

async function pull() {
  if (!syncEnabled || !userId) return;
  set({ status: "syncing" });
  const sb = await client();
  const { data, error } = await sb.from("user_state").select("data").eq("user_id", userId).maybeSingle();
  if (error) {
    set({ status: "error", message: error.message });
    return;
  }
  if (data?.data) mergeRemote(data.data as Partial<State>);
  await push();
}

function schedulePush() {
  if (!userId) return;
  clearTimeout(timer);
  timer = setTimeout(() => void push(), 800);
}

export function initSync() {
  if (!syncEnabled) return;
  // אם אין תשובה מ-Supabase תוך כמה שניות, ממשיכים כמשתמש לא מחובר
  setTimeout(() => {
    if (sync.status === "loading") set({ status: "signed-out" });
  }, 4000);
  void client().then((sb) => {
    const apply = (session: { user: { id: string; email?: string | null } } | null) => {
      if (session) {
        const first = userId !== session.user.id;
        userId = session.user.id;
        set({ email: session.user.email ?? null });
        if (first) void pull();
      } else {
        userId = null;
        set({ status: "signed-out", email: null });
      }
    };
    void sb.auth.getSession().then(({ data }) => apply(data.session));
    sb.auth.onAuthStateChange((_e, session) => apply(session));
  });
  subscribeStore(schedulePush);
}

export async function signInWithEmail(email: string): Promise<string | null> {
  if (!syncEnabled) return t("הסנכרון לא מוגדר");
  const sb = await client();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });
  return error ? error.message : null;
}

export async function signInWithGoogle(): Promise<string | null> {
  if (!syncEnabled) return t("הסנכרון לא מוגדר");
  const sb = await client();
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin + window.location.pathname },
  });
  if (error && /provider is not enabled|Unsupported provider/i.test(error.message)) {
    return t("הכניסה עם Google עדיין לא הופעלה בשרת. אפשר להתחבר עם אימייל או להמשיך בלי חשבון.");
  }
  return error ? error.message : null;
}

export async function signOut() {
  if (!syncEnabled) return;
  await (await client()).auth.signOut();
}

/** מוחק את הנתונים של המשתמש המחובר מהענן (המכשיר הזה לא נוגע בזה). מחזיר הודעת שגיאה או null */
export async function deleteCloudData(): Promise<string | null> {
  if (!syncEnabled || !userId) return null;
  const sb = await client();
  const { error } = await sb.from("user_state").delete().eq("user_id", userId);
  return error ? error.message : null;
}
