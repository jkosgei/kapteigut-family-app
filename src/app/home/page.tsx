import Link from "next/link";
import { requireApproved } from "@/lib/access";
import { SignOutButton } from "../sign-out-button";

const ROLE_LABEL = { admin: "Admin", registrar: "Registrar", member: "Member" } as const;

// Every page here depends on who is signed in, so it renders per request.
export const instant = false;

export default async function Home() {
  const { supabase, profile } = await requireApproved();

  const [{ count: peopleCount }, { data: house }] = await Promise.all([
    supabase.from("people").select("id", { count: "exact", head: true }).eq("is_placeholder", false),
    profile.house_id
      ? supabase.from("houses").select("name").eq("id", profile.house_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Welcome, {profile.full_name}</h1>
          <p className="mt-1 text-sm text-stone-600">
            {ROLE_LABEL[profile.role]}
            {house ? ` · ${house.name}` : ""}
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-lg border border-stone-200 bg-white p-4">
          <h2 className="font-semibold">Family tree</h2>
          <p className="mt-1 text-sm text-stone-600">
            {peopleCount ?? 0} people recorded so far. Browsing and editing the tree
            arrives in the next phase.
          </p>
        </section>
        <section className="rounded-lg border border-stone-200 bg-white p-4">
          <h2 className="font-semibold">Student register</h2>
          <p className="mt-1 text-sm text-stone-600">
            Registrars will record students here once the tree is in place.
          </p>
        </section>
      </div>

      {profile.role === "admin" && (
        <Link
          href="/admin"
          className="inline-block rounded-md bg-emerald-800 px-4 py-2 font-medium text-white"
        >
          Approvals and roles
        </Link>
      )}
    </div>
  );
}
