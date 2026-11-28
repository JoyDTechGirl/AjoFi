"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useWallet } from "@/components/WalletProvider";
import { supabase } from "@/lib/supabase";

type Group = {
  id: string;
  name: string;
  amount: number;
  max_members: number;
  member_count: number;
  creator_wallet: string;
  frequency: string;
  description: string | null;
  status: string;
  current_turn: number;
};

export default function GroupDetails() {
  const { id } = useParams<{ id: string }>();
  const wallet = useWallet();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState(supabase ? "" : "Group details are unavailable until Supabase is configured.");
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };
    const loadGroup = async () => {
      try {
        const { data, error: queryError } = await client.from("groups").select("id,name,amount,max_members,member_count,creator_wallet,frequency,description,status,current_turn").eq("id", id).maybeSingle();
        if (!active) return;
        if (queryError) setError(`Could not load this group: ${queryError.message}`);
        else if (!data) setError("This savings group could not be found.");
        else setGroup(data as Group);
      } catch {
        if (active) setError("Could not load this group. Check your Supabase connection.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadGroup();

    return () => { active = false; };
  }, [id]);

  const join = () => {
    if (!wallet.connected) {
      setStatus("Connect your wallet to continue.");
      return;
    }
    setStatus("Joining requires a deployed Anchor program and a confirmed wallet transaction. No membership has been created.");
  };

  if (loading) return <section className="panel"><div className="skeleton" style={{height:220}} aria-label="Loading group details" /></section>;
  if (!group) return <section className="panel"><div className="eyebrow">GROUP DETAILS</div><h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>Savings circle</h2><p role="status">{error}</p><Link className="secondary-button" href="/app/groups">Back to groups</Link></section>;

  const progress = group.max_members > 0 ? Math.min(100, (group.member_count / group.max_members) * 100) : 0;
  const creator = `${group.creator_wallet.slice(0, 4)}...${group.creator_wallet.slice(-4)}`;

  return <section className="panel">
    <div className="eyebrow">{group.status.toUpperCase()} SAVINGS CIRCLE</div>
    <h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>{group.name}</h2>
    <p>{group.description || "A community savings circle on AjoFi."}</p>
    <div className="group-meta">
      <span>{group.amount} SOL · {group.frequency.toLowerCase()}</span>
      <span>{group.member_count}/{group.max_members} members</span>
    </div>
    <div className="progress" aria-label={`${Math.round(progress)}% of members joined`}><span style={{width:`${progress}%`}} /></div>
    <dl className="detail-list">
      <div><dt>Created by</dt><dd>{creator}</dd></div>
      <div><dt>Current round</dt><dd>{group.current_turn + 1}</dd></div>
      <div><dt>Group status</dt><dd>{group.status}</dd></div>
    </dl>
    <button className="primary-button" onClick={join} disabled={group.status !== "open" || group.member_count >= group.max_members}>
      {group.status !== "open" || group.member_count >= group.max_members ? "Group is full or closed" : "Join group"}
    </button>
    {status && <p role="status" style={{marginTop:16}}>{status}</p>}
  </section>;
}
