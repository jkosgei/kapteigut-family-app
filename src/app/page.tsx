import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Every page here depends on who is signed in, so it renders per request.
export const instant = false;

export default async function Landing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  redirect(user ? "/home" : "/sign-in");
}
