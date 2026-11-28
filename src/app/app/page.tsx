"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@/components/WalletProvider";
import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const wallet = useWallet();
  const [status,setStatus] = useState("");
  const [preview,setPreview] = useState<{name:string;amount:number;maxMembers:number;frequency:string;description:string} | null>(null);
  const [summary,setSummary] = useState<{created:number|null;contributions:number|null;openGroups:number|null}>({created:null,contributions:null,openGroups:null});

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };

    const loadSummary = async () => {
      const openGroupsQuery = client.from("groups").select("id", { count:"exact", head:true }).eq("status", "open");
      if (!wallet.publicKey) {
        const { count } = await openGroupsQuery;
        if (active) setSummary(current => ({ ...current, openGroups:count }));
        return;
      }

      const address = wallet.publicKey.toBase58();
      const [createdResult, contributionResult, openGroupsResult] = await Promise.all([
        client.from("groups").select("id", { count:"exact", head:true }).eq("creator_wallet", address),
        client.from("contributions").select("id", { count:"exact", head:true }).eq("member_wallet", address).eq("status", "confirmed"),
        openGroupsQuery
      ]);
      if (active) setSummary({
        created:createdResult.error ? null : createdResult.count,
        contributions:contributionResult.error ? null : contributionResult.count,
        openGroups:openGroupsResult.error ? null : openGroupsResult.count
      });
    };

    void loadSummary().catch(() => {
      if (active) setSummary({created:null,contributions:null,openGroups:null});
    });
    return () => { active = false; };
  }, [wallet.publicKey]);

  const createDemoGroup = async (event:React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!wallet.connected) { setStatus("Connect your wallet before creating a group."); return; }
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const amount = Number(form.get("amount"));
    const maxMembers = Number(form.get("members"));
    if (!name || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 20) { setStatus("Check the name, amount, and membership limit."); return; }
    setPreview({
      name, amount, maxMembers, frequency:String(form.get("frequency")),
      description:String(form.get("description") || "")
    });
    setStatus("Preview only. This group has not been saved or created on-chain. Connect the deployed Anchor program to create it.");
  };

  return <>
    <section className="stat-grid">
      <div className="stat"><span className="stat-value">{summary.created ?? "—"}</span><span className="stat-label">Groups created</span></div>
      <div className="stat"><span className="stat-value">{summary.contributions ?? "—"}</span><span className="stat-label">Confirmed contributions</span></div>
      <div className="stat"><span className="stat-value">{summary.openGroups ?? "—"}</span><span className="stat-label">Open groups</span></div>
      <div className="stat"><span className="stat-value">{wallet.balance === null ? "-" : wallet.balance.toFixed(4)}</span><span className="stat-label">SOL balance</span></div>
    </section>
    <section className="panel">
      <div className="section-heading"><div><div className="eyebrow">NEW SAVINGS CIRCLE</div><h2 style={{fontSize:32}}>Create Ajo Group</h2></div></div>
      {!wallet.connected && <p>Connect your Phantom wallet on Devnet to enable wallet-dependent actions.</p>}
      <form onSubmit={createDemoGroup} className="form-grid">
        <div className="field"><label>Group name</label><input name="name" required placeholder="Builders Savings Circle" /></div>
        <div className="field"><label>Contribution amount (SOL)</label><input name="amount" type="number" step="0.01" min="0.01" required /></div>
        <div className="field"><label>Maximum members</label><input name="members" type="number" min="2" max="20" required /></div>
        <div className="field"><label>Contribution frequency</label><select name="frequency"><option>Daily</option><option>Weekly</option><option>Monthly</option></select></div>
        <div className="field full"><label>Optional description</label><textarea name="description" rows={3} /></div>
        <div className="field full"><button className="primary-button" type="submit">Preview Ajo Group</button></div>
      </form>
      {status && <p role="status" style={{marginTop:16,borderTop:"1px solid #d3cfc2",paddingTop:16}}>{status}</p>}
      {preview && <article className="preview-card">
        <div className="eyebrow">LOCAL PREVIEW · NOT SAVED</div>
        <h3>{preview.name}</h3>
        <p>{preview.amount} SOL · {preview.frequency.toLowerCase()} · up to {preview.maxMembers} members</p>
        {preview.description && <p>{preview.description}</p>}
      </article>}
    </section>
  </>;
}
