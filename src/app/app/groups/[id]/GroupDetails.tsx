"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { GroupsEmptyState } from "@/components/GroupsEmptyState";
import { queryGroupsWithAmountFallback } from "@/lib/groupQuery";
import { useWallet } from "@/components/WalletProvider";
import { supabase } from "@/lib/supabase";

type Group = {
  id: string;
  name: string;
  amount?: number | null;
  contribution_amount?: number | null;
  max_members: number;
  member_count?: number | null;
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
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };
    const loadGroup = async () => {
      try {
        const { data, error: queryError } = await queryGroupsWithAmountFallback(
          columns => client.from("groups").select(columns).eq("id", id).maybeSingle().overrideTypes<Group, { merge: false }>(),
          "id,name,max_members,creator_wallet,frequency,description,status,current_turn",
        );
        if (!active) return;
        if (queryError) {
          console.error("Could not load group details.", queryError);
          setGroup(null);
          return;
        }
        if (data) setGroup(data);
      } catch (error) {
        if (active) {
          console.error("Could not load group details.", error);
          setGroup(null);
        }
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
  if (!group) return <section className="panel"><div className="eyebrow">GROUP DETAILS</div><h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>Savings circle</h2><GroupsEmptyState /></section>;

  const memberCount = group.member_count ?? 0;
  const progress = group.max_members > 0 ? Math.min(100, (memberCount / group.max_members) * 100) : 0;
  const creator = `${group.creator_wallet.slice(0, 4)}...${group.creator_wallet.slice(-4)}`;

  return <section className="panel">
    <div className="eyebrow">{group.status.toUpperCase()} SAVINGS CIRCLE</div>
    <h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>{group.name}</h2>
    <p>{group.description || "A community savings circle on AjoFi."}</p>
    <div className="group-meta">
      <span>{group.amount || group.contribution_amount || 0} SOL · {group.frequency.toLowerCase()}</span>
      <span>{memberCount}/{group.max_members} members</span>
    </div>
    <div className="progress" aria-label={`${Math.round(progress)}% of members joined`}><span style={{width:`${progress}%`}} /></div>
    <dl className="detail-list">
      <div><dt>Created by</dt><dd>{creator}</dd></div>
      <div><dt>Current round</dt><dd>{group.current_turn + 1}</dd></div>
      <div><dt>Group status</dt><dd>{group.status}</dd></div>
    </dl>
    <button className="primary-button" onClick={join} disabled={group.status !== "open" || memberCount >= group.max_members}>
      {group.status !== "open" || memberCount >= group.max_members ? "Group is full or closed" : "Join group"}
    </button>
    {status && <p role="status" style={{marginTop:16}}>{status}</p>}
  </section>;
}
