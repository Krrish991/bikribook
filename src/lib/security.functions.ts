import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  emailSchema, fakeQuestionFor, GENERIC_RESET_ERROR, LOCK_MINUTES, MAX_ATTEMPTS,
  profileSchema, resetSchema, securitySchema,
} from "./security";

/** Saves the signed-in user's business profile and security question (hashed answer). */
export const saveRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => profileSchema.merge(securitySchema).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hashAnswer } = await import("./security.server");
    const { data: u, error: ue } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    if (ue || !u.user?.email) throw new Error("Could not load account");
    const { error: pe } = await context.supabase.from("business_profiles").upsert({
      user_id: context.userId, owner_name: data.ownerName, business_name: data.shopName, business_type: data.businessType,
    });
    if (pe) throw new Error("Could not save business profile");
    const { error: se } = await supabaseAdmin.from("security_answers").upsert({
      user_id: context.userId, email: u.user.email.toLowerCase(), question: data.question,
      answer_hash: hashAnswer(data.answer), failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString(),
    });
    if (se) throw new Error("Could not save security question");
    return { ok: true };
  });

export const getSecurityQuestion = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: emailSchema }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("security_answers").select("question").eq("email", data.email).maybeSingle();
    return { question: row?.question ?? fakeQuestionFor(data.email) };
  });

export const resetPasswordWithAnswer = createServerFn({ method: "POST" })
  .inputValidator((d) => resetSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifyAnswer, DUMMY_HASH } = await import("./security.server");
    const { data: row } = await supabaseAdmin.from("security_answers")
      .select("user_id,answer_hash,failed_attempts,locked_until").eq("email", data.email).maybeSingle();
    if (!row) { verifyAnswer(data.answer, DUMMY_HASH); return { ok: false as const, error: GENERIC_RESET_ERROR }; }
    if (row.locked_until && new Date(row.locked_until) > new Date()) return { ok: false as const, error: GENERIC_RESET_ERROR };
    if (!verifyAnswer(data.answer, row.answer_hash)) {
      const attempts = (row.locked_until ? 0 : row.failed_attempts) + 1;
      const lock = attempts >= MAX_ATTEMPTS;
      await supabaseAdmin.from("security_answers").update({
        failed_attempts: lock ? 0 : attempts,
        locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("user_id", row.user_id);
      return { ok: false as const, error: GENERIC_RESET_ERROR };
    }
    const { error } = await supabaseAdmin.auth.admin.updateUserById(row.user_id, { password: data.password });
    if (error) { console.error("password update failed"); return { ok: false as const, error: "Could not update password, please try again" }; }
    await supabaseAdmin.from("security_answers").update({ failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString() }).eq("user_id", row.user_id);
    return { ok: true as const };
  });
