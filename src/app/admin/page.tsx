import { requireApproved } from "@/lib/access";
import { changeRole, reviewRequest } from "./actions";

type Row = {
  id: string;
  full_name: string;
  phone: string;
  role: "admin" | "registrar" | "member";
  status: "pending" | "approved" | "rejected";
  join_note: string | null;
  requested_house_id: string | null;
  house_id: string | null;
  created_at: string;
};

const fieldClass = "rounded-md border border-stone-300 px-2 py-1 text-sm";

function HouseSelect({
  houses,
  defaultValue,
}: {
  houses: { id: string; name: string }[];
  defaultValue: string | null;
}) {
  return (
    <select name="house_id" defaultValue={defaultValue ?? ""} className={fieldClass}>
      <option value="">No house</option>
      {houses.map((house) => (
        <option key={house.id} value={house.id}>
          {house.name}
        </option>
      ))}
    </select>
  );
}

function RoleSelect({ defaultValue }: { defaultValue: Row["role"] }) {
  return (
    <select name="role" defaultValue={defaultValue} className={fieldClass}>
      <option value="member">Member</option>
      <option value="registrar">Registrar</option>
      <option value="admin">Admin</option>
    </select>
  );
}

// Every page here depends on who is signed in, so it renders per request.
export const instant = false;

export default async function Admin() {
  const { supabase } = await requireApproved({ admin: true });

  const [{ data: profiles }, { data: houses }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, phone, role, status, join_note, requested_house_id, house_id, created_at",
      )
      .order("created_at", { ascending: false })
      .returns<Row[]>(),
    supabase.from("houses").select("id, name").order("name"),
  ]);

  const houseList = houses ?? [];
  const houseName = (id: string | null) => houseList.find((h) => h.id === id)?.name;
  const pending = (profiles ?? []).filter((p) => p.status === "pending");
  const approved = (profiles ?? []).filter((p) => p.status === "approved");

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Approvals and roles</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Join requests ({pending.length})</h2>
        {pending.length === 0 && <p className="text-sm text-stone-600">No requests waiting.</p>}
        {pending.map((p) => (
          <form
            key={p.id}
            action={reviewRequest}
            className="space-y-2 rounded-lg border border-stone-200 bg-white p-4"
          >
            <input type="hidden" name="profile_id" value={p.id} />
            <div>
              <p className="font-medium">{p.full_name}</p>
              <p className="text-sm text-stone-600">
                {p.phone}
                {p.requested_house_id ? ` · says: ${houseName(p.requested_house_id)}` : ""}
              </p>
              {p.join_note && <p className="mt-1 text-sm">{p.join_note}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RoleSelect defaultValue="member" />
              <HouseSelect houses={houseList} defaultValue={p.requested_house_id} />
              <button
                name="decision"
                value="approve"
                className="rounded-md bg-emerald-800 px-3 py-1 text-sm font-medium text-white"
              >
                Approve
              </button>
              <button
                name="decision"
                value="reject"
                className="rounded-md border border-stone-300 px-3 py-1 text-sm"
              >
                Reject
              </button>
            </div>
          </form>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Members ({approved.length})</h2>
        <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {approved.map((p) => (
            <form
              key={p.id}
              action={changeRole}
              className="flex flex-wrap items-center gap-2 p-3"
            >
              <input type="hidden" name="profile_id" value={p.id} />
              <div className="min-w-40 flex-1">
                <p className="font-medium">{p.full_name}</p>
                <p className="text-sm text-stone-600">{p.phone}</p>
              </div>
              <RoleSelect defaultValue={p.role} />
              <HouseSelect houses={houseList} defaultValue={p.house_id} />
              <button className="rounded-md border border-stone-300 px-3 py-1 text-sm">
                Save
              </button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
