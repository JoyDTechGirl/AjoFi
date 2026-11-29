"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/components/WalletProvider";
import { GroupsEmptyState } from "@/components/GroupsEmptyState";
import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const wallet = useWallet();
  const router = useRouter();
  const [status,setStatus] = useState("");
  const [preview,setPreview] = useState<{name:string;amount:number;maxMembers:number;frequency:string;description:string} | null>(null);
  const [toastMessage,setToastMessage] = useState("");
  const [isCreating,setIsCreating] = useState(false);
  const [summary,setSummary] = useState<{created:number|null;contributions:number|null;openGroups:number|null}>({created:null,contributions:null,openGroups:null});
  const [summaryUnavailable,setSummaryUnavailable] = useState(!supabase);

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };

    const loadSummary = async () => {
      try {
        const openGroupsQuery = client.from("groups").select("*", { count:"exact", head:true }).in("status", ["open", "active"]);
        if (!wallet.publicKey) {
          const { count, error } = await openGroupsQuery;
          if (error) {
            console.error("load groups failed", error);
            if (active) {
              setSummary({created:null,contributions:null,openGroups:null});
              setSummaryUnavailable(true);
            }
            return;
          }
          if (active) {
            setSummary(current => ({ ...current, openGroups:count }));
            setSummaryUnavailable(false);
          }
          return;
        }

        const address = wallet.publicKey.toBase58();
        const [createdResult, contributionResult, openGroupsResult] = await Promise.all([
          client.from("groups").select("*", { count:"exact", head:true }).eq("creator_wallet", address),
          client.from("contributions").select("id", { count:"exact", head:true }).eq("member_wallet", address).eq("status", "confirmed"),
          openGroupsQuery
        ]);
        if (createdResult.error || contributionResult.error || openGroupsResult.error) {
          console.error("load groups failed", [
            createdResult.error,
            contributionResult.error,
            openGroupsResult.error,
          ].filter(Boolean));
          if (active) {
            setSummary({created:null,contributions:null,openGroups:null});
            setSummaryUnavailable(true);
          }
          return;
        }
        if (active) {
          setSummary({
            created:createdResult.count,
            contributions:contributionResult.count,
            openGroups:openGroupsResult.count
          });
          setSummaryUnavailable(false);
        }
      } catch (error) {
        console.error("load groups failed", error);
        if (active) {
          setSummary({created:null,contributions:null,openGroups:null});
          setSummaryUnavailable(true);
        }
      }
    };

    void loadSummary();
    return () => { active = false; };
  }, [wallet.publicKey]);

  const createDemoGroup = async (event:React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCreating || toastMessage) return;
    if (!wallet.connected || !wallet.publicKey) { setStatus("Connect wallet first"); return; }
    const formElement = event.currentTarget;
    if (!formElement.reportValidity()) return;
    const form = new FormData(formElement);
    const name = String(form.get("name")).trim();
    const amount = Number(form.get("amount"));
    const maxMembers = Number(form.get("members"));
    const frequency = String(form.get("frequency"));
    const description = String(form.get("description") || "");
    if (!name) { setStatus("Enter a group name."); return; }
    if (!Number.isFinite(amount) || amount <= 0) { setStatus("Enter a contribution amount greater than 0 SOL."); return; }
    if (!Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 20) { setStatus("Choose between 2 and 20 members."); return; }
    if (!["Daily", "Weekly", "Monthly"].includes(frequency)) { setStatus("Choose a contribution frequency."); return; }
    const client = supabase;
    if (!client) {
      setStatus("Group creation is unavailable right now.");
      return;
    }

    const groupValues = {
      name,
      description: description || null,
      contribution_amount: amount,
      amount,
      frequency,
      max_members: maxMembers,
      creator_wallet: wallet.publicKey.toString(),
      status: "active",
    };

    setStatus("");
    setIsCreating(true);
    try {
      console.log("Ajo group values before Supabase insert:", groupValues);
      const { error } = await client.from("groups").insert(groupValues);
      if (error) {
        console.error("Could not create Ajo group in Supabase.", error);
        setStatus("Could not create group. Please try again.");
        return;
      }

      setPreview({ name, amount, maxMembers, frequency, description });
      setToastMessage("Group created!");
      window.setTimeout(() => router.push("/app/explore-groups"), 1200);
    } catch (error) {
      console.error("Could not create Ajo group in Supabase.", error);
      setStatus("Could not create group. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return <>
    {toastMessage && <div className="dashboard-toast" role="status" aria-live="polite">{toastMessage}</div>}
    <section className="stat-grid">
      <div className="stat"><span className="stat-value">{summary.created ?? "—"}</span><span className="stat-label">Groups created</span></div>
      <div className="stat"><span className="stat-value">{summary.contributions ?? "—"}</span><span className="stat-label">Confirmed contributions</span></div>
      <div className="stat"><span className="stat-value">{summary.openGroups ?? "—"}</span><span className="stat-label">Open groups</span></div>
      <div className="stat"><span className="stat-value">{wallet.balance === null ? "-" : wallet.balance.toFixed(4)}</span><span className="stat-label">SOL balance</span></div>
    </section>
    {summaryUnavailable && <GroupsEmptyState />}
    <section className="panel">
      <div className="section-heading"><div><div className="eyebrow">NEW SAVINGS CIRCLE</div><h2 style={{fontSize:32}}>Create Ajo Group</h2></div></div>
      {!wallet.connected && <p>Connect a Solana wallet on Devnet to enable wallet-dependent actions.</p>}
      <form onSubmit={createDemoGroup} className="form-grid" noValidate>
        <div className="field full"><label htmlFor="group-name">Group name</label><input id="group-name" name="name" required placeholder="Builders Savings Circle" /></div>
        <div className="field full">
          <label htmlFor="contribution-amount">Amount in SOL (e.g. 0.1)</label>
          <input id="contribution-amount" name="amount" type="number" step="0.01" min="0.01" placeholder="0.1" required aria-describedby="contribution-amount-hint" />
          <small id="contribution-amount-hint">≈ $0.23 (for 0.001 SOL)</small>
        </div>
        <div className="field"><label htmlFor="group-members">Members</label><input id="group-members" name="members" type="number" step="1" min="2" max="20" placeholder="2" required /></div>
        <div className="field"><label htmlFor="group-frequency">How often to contribute</label><select id="group-frequency" name="frequency"><option>Daily</option><option>Weekly</option><option>Monthly</option></select></div>
        <div className="field full"><label htmlFor="group-description">Optional description</label><textarea id="group-description" name="description" rows={3} /></div>
        <div className="field full"><button className="primary-button" type="submit" disabled={isCreating || Boolean(toastMessage)}>{isCreating ? "Creating..." : "Create Ajo Group"}</button></div>
      </form>
      {status && <p role="status" style={{marginTop:16,borderTop:"1px solid #d3cfc2",paddingTop:16}}>{status}</p>}
      {preview && <article className="preview-card">
        <div className="eyebrow">Preview</div>
        <h3>{preview.name}</h3>
        <p>{preview.amount} SOL · {preview.frequency.toLowerCase()} · up to {preview.maxMembers} members</p>
        {preview.description && <p>{preview.description}</p>}
      </article>}
    </section>
  </>;
}
