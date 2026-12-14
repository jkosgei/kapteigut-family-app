import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  phone: string;
  full_name: string;
  role: "admin" | "registrar" | "member";
  status: "pending" | "approved" | "rejected";
  house_id: string | null;
};

// Loads the signed-in user's profile and sends them to the right place when
// they are signed out, have not asked to join, or are not approved yet.
export async function requireApproved(options: { admin?: boolean } = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, phone, full_name, role, status, house_id")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (!profile) redirect("/request-access");
  if (profile.status !== "approved") redirect("/pending");
  if (options.admin && profile.role !== "admin") redirect("/home");

  return { supabase, user, profile };
}
