import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requestAccess } from "./actions";

// Every page here depends on who is signed in, so it renders per request.
export const instant = false;

export default async function RequestAccess({
  searchParams,
}: PageProps<"/request-access">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existing) redirect("/pending");

  const { data: houses } = await supabase
    .from("houses")
    .select("id, name")
    .order("name");

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ask to join</h1>
        <p className="mt-1 text-sm text-stone-600">
          An admin checks every request before you can see the family tree.
        </p>
      </div>

      <form action={requestAccess} className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Your full name</span>
          <input
            name="full_name"
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
            required
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Your house</span>
          <select
            name="requested_house_id"
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
            defaultValue=""
          >
            <option value="">Not sure</option>
            {(houses ?? []).map((house) => (
              <option key={house.id} value={house.id}>
                {house.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Whose child are you?</span>
          <textarea
            name="join_note"
            rows={3}
            placeholder="For example: son of Daniel Kiprotich Maiyo, grandson of Kimaiyo (Jackson)"
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
            required
          />
        </label>
        <button
          type="submit"
          className="w-full rounded-md bg-emerald-800 px-4 py-2 font-medium text-white"
        >
          Send request
        </button>
        {error && <p className="text-sm text-red-700">{error}</p>}
      </form>
    </div>
  );
}
