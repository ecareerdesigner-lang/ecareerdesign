import { acquisitionFromFirstTouch, captureFirstTouch } from "./firstTouch";

// Writes first-touch attribution after sign-in. Failures are swallowed so a
// tracking write cannot block login or signup.
export async function persistAcquisition(supabase) {
  if (!supabase || typeof window === "undefined") return;
  try {
    captureFirstTouch();
    const payload = acquisitionFromFirstTouch();
    if (!payload) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await fetch("/api/acquisition", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Attribution is best-effort.
  }
}
