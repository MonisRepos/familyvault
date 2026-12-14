"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { CATEGORIES } from "@/lib/constants";
import { addCategoryShare } from "./actions";

type Option = { id: string; name: string };

export function AddRuleForm({ familyId, owners, members }: { familyId: string; owners: Option[]; members: Option[] }) {
  const [state, action] = useActionState(addCategoryShare, null);
  const [owner, setOwner] = useState(owners[0]?.id ?? "");

  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="family_id" value={familyId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="owner" className="label">Documents of</label>
          <select id="owner" name="owner" className="input" value={owner} onChange={(e) => setOwner(e.target.value)}>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" name="category" className="input" defaultValue="medical">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="grantee" className="label">Visible to</label>
          <select id="grantee" name="grantee" className="input" defaultValue="">
            <option value="">Whole family</option>
            {members
              .filter((m) => m.id !== owner)
              .map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
          </select>
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending="Adding…">Add rule</SubmitButton>
    </form>
  );
}
