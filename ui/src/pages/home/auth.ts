// Sign-in for the studio: Google through Firebase, or a guest name kept for this browser session.
// Identity only: nothing about a league or a draft is sent anywhere. The Firebase session and the
// guest key are the same ones the editors read, so signing in here carries over to them.
export type Session = { mode: "google" | "guest"; name: string; email?: string };

const GUEST_KEY = "fpl-studio-guest-name";
const FIREBASE = "https://www.gstatic.com/firebasejs/12.19.0/";

type FirebaseConfig = Record<string, string> & { authFlow?: string };
declare global { interface Window { FPL_FIREBASE_CONFIG?: FirebaseConfig } }

type AuthModules = {
  auth: unknown; provider: unknown;
  signInWithPopup: (auth: unknown, provider: unknown) => Promise<unknown>;
  signOut: (auth: unknown) => Promise<void>;
  onAuthStateChanged: (auth: unknown, callback: (user: { displayName?: string | null; email?: string | null } | null) => void) => void;
};

let modules: Promise<AuthModules | null> | null = null;

/** Loads Firebase once. Resolves to null when the site has no Firebase configuration. */
function load(): Promise<AuthModules | null> {
  modules ??= (async () => {
    const config = window.FPL_FIREBASE_CONFIG;
    if (!config?.apiKey) return null;
    const [app, auth] = await Promise.all([import(/* @vite-ignore */ `${FIREBASE}firebase-app.js`), import(/* @vite-ignore */ `${FIREBASE}firebase-auth.js`)]);
    const instance = app.getApps().length ? app.getApp() : app.initializeApp(config);
    const service = auth.getAuth(instance);
    await auth.setPersistence(service, auth.browserLocalPersistence);
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return { auth: service, provider, signInWithPopup: auth.signInWithPopup, signOut: auth.signOut, onAuthStateChanged: auth.onAuthStateChanged };
  })().catch(error => { console.error("Firebase Auth initialization failed", error); modules = null; return null; });
  return modules;
}

export function readGuest(): Session | null {
  try { const name = sessionStorage.getItem(GUEST_KEY); return name ? { mode: "guest", name } : null; } catch { return null; }
}

export function signInGuest(rawName: string): Session {
  const name = rawName.trim().replace(/\s+/g, " ").slice(0, 40);
  if (name.length < 2) throw new Error("Enter your name (at least 2 characters) to continue as a guest.");
  try { sessionStorage.setItem(GUEST_KEY, name); } catch { /* the session still works for this page */ }
  return { mode: "guest", name };
}

export function friendlyError(error: unknown): string {
  const code = String((error as { code?: string })?.code ?? "");
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "Sign-in was cancelled. You can try again whenever you are ready.";
  if (code === "auth/popup-blocked") return "The browser blocked the Google sign-in window. Allow pop-ups for this site and try again.";
  if (code === "auth/unauthorized-domain") return "This website address is not authorised for Google sign-in yet.";
  if (code === "auth/network-request-failed") return "Google sign-in could not reach the network. Check the connection and try again.";
  return (error as Error)?.message || "Google sign-in could not be completed. Please try again.";
}

/** Calls `onChange` with the Google user when Firebase restores or changes the session. Returns false when Google sign-in is unavailable. */
export async function watchGoogle(onChange: (session: Session | null) => void): Promise<boolean> {
  const firebase = await load();
  if (!firebase) return false;
  firebase.onAuthStateChanged(firebase.auth, user => onChange(user ? { mode: "google", name: user.displayName || user.email || "Google user", email: user.email ?? undefined } : null));
  return true;
}

export async function signInGoogle(): Promise<void> {
  const firebase = await load();
  if (!firebase) throw new Error("Google sign-in is not available right now. You can continue as a guest.");
  await firebase.signInWithPopup(firebase.auth, firebase.provider);
}

export async function signOut(): Promise<void> {
  try { sessionStorage.removeItem(GUEST_KEY); } catch { /* ignore */ }
  const firebase = await load();
  if (firebase) await firebase.signOut(firebase.auth);
}
