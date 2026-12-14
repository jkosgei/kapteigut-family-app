"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const JoinRequest = z.object({
  full_name: z.string().trim().min(3, "Enter your full name").max(120),
  join_note: z.string().trim().min(3, "Say whose child you are").max(500),
  requested_house_id: z.string().uuid().optional().or(z.literal("")),
});

export async function requestAccess(formData: FormData) {
  const parsed = JoinRequest.safeParse({
    full_name: formData.get("full_name"),
    join_note: formData.get("join_note"),
    requested_house_id: formData.get("requested_house_id") ?? "",
  });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the form";
    redirect(`/request-access?error=${encodeURIComponent(message)}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    phone: user.phone ?? "",
    full_name: parsed.data.full_name,
    join_note: parsed.data.join_note,
    requested_house_id: parsed.data.requested_house_id || null,
  });
  if (error) {
    redirect(`/request-access?error=${encodeURIComponent("Could not send your request. Try again.")}`);
  }

  redirect("/pending");
}
