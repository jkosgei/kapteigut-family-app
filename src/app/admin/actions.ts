"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireApproved } from "@/lib/access";

const Review = z.object({
  profile_id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  role: z.enum(["admin", "registrar", "member"]).default("member"),
  house_id: z.string().uuid().optional().or(z.literal("")),
});

export async function reviewRequest(formData: FormData) {
  const { supabase, user } = await requireApproved({ admin: true });
  const input = Review.parse({
    profile_id: formData.get("profile_id"),
    decision: formData.get("decision"),
    role: formData.get("role") ?? "member",
    house_id: formData.get("house_id") ?? "",
  });

  if (input.role === "registrar" && !input.house_id) {
    throw new Error("A registrar needs a house");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      status: input.decision === "approve" ? "approved" : "rejected",
      role: input.decision === "approve" ? input.role : "member",
      house_id: input.house_id || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", input.profile_id);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
}

const RoleChange = z.object({
  profile_id: z.string().uuid(),
  role: z.enum(["admin", "registrar", "member"]),
  house_id: z.string().uuid().optional().or(z.literal("")),
});

export async function changeRole(formData: FormData) {
  const { supabase, user } = await requireApproved({ admin: true });
  const input = RoleChange.parse({
    profile_id: formData.get("profile_id"),
    role: formData.get("role"),
    house_id: formData.get("house_id") ?? "",
  });

  if (input.profile_id === user.id && input.role !== "admin") {
    throw new Error("You cannot remove your own admin role");
  }
  if (input.role === "registrar" && !input.house_id) {
    throw new Error("A registrar needs a house");
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: input.role, house_id: input.house_id || null })
    .eq("id", input.profile_id);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
}
