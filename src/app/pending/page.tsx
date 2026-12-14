import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "../sign-out-button";

// Every page here depends on who is signed in, so it renders per request.
export const instant = false;

export default async function Pending() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/request-access");
  if (profile.status === "approved") redirect("/home");

  return (
    <div className="mx-auto max-w-md space-y-4">
      {profile.status === "rejected" ? (
        <>
          <h1 className="text-2xl font-semibold">Request not approved</h1>
          <p className="text-stone-700">
            An admin did not approve this request. Contact a family admin if you think
            this is a mistake.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Request sent</h1>
          <p className="text-stone-700">
            An admin will check your request. Come back here once they have approved it.
          </p>
        </>
      )}
      <SignOutButton />
    </div>
  );
}
