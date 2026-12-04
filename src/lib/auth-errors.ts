/** Turns a Supabase login error into a message the user can act on. */
export function loginErrorMessage(error: { message?: string } | null | undefined): string {
  const msg = (error?.message ?? "").toLowerCase();
  if (msg.includes("invalid login credentials")) return "Login failed: wrong email or password";
  if (msg.includes("email not confirmed")) return "Please confirm your email first (check your inbox), then log in";
  if (msg.includes("rate limit") || msg.includes("too many")) return "Too many attempts, please wait a minute and try again";
  if (msg.includes("fetch") || msg.includes("network")) return "Network problem, please check your internet and try again";
  return error?.message ? `Login failed: ${error.message}` : "Login failed, please try again";
}
