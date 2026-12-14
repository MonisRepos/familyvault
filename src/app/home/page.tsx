import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getMyMemberships } from "@/lib/data";

/** Sends the user to their last-used family, or to onboarding if they have none. */
export default async function HomeRedirect() {
  const memberships = await getMyMemberships();
  if (memberships.length === 0) redirect("/onboarding");

  const last = (await cookies()).get("fv_family")?.value;
  const target = memberships.find((m) => m.family_id === last) ?? memberships[0];
  redirect(`/f/${target.family_id}`);
}
