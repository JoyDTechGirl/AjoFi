"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { queryGroupsWithAmountFallback } from "@/lib/groupQuery";
import { useWallet } from "@/components/WalletProvider";
import { supabase } from "@/lib/supabase";

type GroupRecord = {
  id: string;
  name: string;
  amount?: number | null;
  contribution_amount?: number | null;
  max_members: number;
  member_count?: number | null;
  creator_wallet?: string | null;
  frequency: string;
  description: string | null;
  status: string;
  current_turn?: number | null;
};

type Group = {
  id: string;
  name: string;
  description: string;
  amount: number;
  members: number;
  maxMembers: number;
  frequency: string;
  status: string;
  creator: string;
  currentTurn: number;
};

function createSampleGroup(groupId?: string): Group {
  return {
    id: groupId || "sample",
    name: "Builder Circle Event",
    description: "Sample group details - live data loading",
    amount: 0.1,
    members: 1,
    maxMembers: 5,
    frequency: "daily",
    status: "open",
    creator: "1111...1111",
    currentTurn: 0,
  };
}

function mapGroupRecord(record: GroupRecord): Group {
  const creatorWallet = record.creator_wallet || "11111111111111111111111111111111";
  return {
    id: record.id,
    name: record.name,
    description: record.description || "A community savings circle on AjoFi.",
    amount: record.amount || record.contribution_amount || 0,
    members: record.member_count ?? 0,
    maxMembers: record.max_members,
    frequency: record.frequency,
    status: record.status,
    creator: `${creatorWallet.slice(0, 4)}...${creatorWallet.slice(-4)}`,
    currentTurn: record.current_turn ?? 0,
  };
}

export default function GroupDetails() {
  const { id } = useParams<{ id: string }>();
  const groupId = typeof id === "string" && id.length > 0 ? id : undefined;
  const wallet = useWallet();
  const [group, setGroup] = useState<Group>(() => createSampleGroup(groupId));
  const [loading, setLoading] = useState(Boolean(supabase && groupId));
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    const client = supabase;

    const loadGroup = async () => {
      try {
        if (!groupId) {
          setGroup(createSampleGroup());
          return;
        }
        if (!client) {
          setGroup(createSampleGroup(groupId));
          return;
        }

        const { data, error: queryError } = await queryGroupsWithAmountFallback(
          columns => client.from("groups").select(columns).eq("id", groupId).maybeSingle().overrideTypes<GroupRecord, { merge: false }>(),
          "id,name,max_members,creator_wallet,frequency,description,status,current_turn",
        );
        if (!active) return;
        setGroup(queryError || !data ? createSampleGroup(groupId) : mapGroupRecord(data));
      } catch {
        if (active) setGroup(createSampleGroup(groupId));
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadGroup();

    return () => { active = false; };
  }, [groupId]);

  const join = () => {
    if (!wallet.connected) {
      setStatus("Connect your wallet to continue.");
      return;
    }
    setStatus("Joining requires a deployed Anchor program and a confirmed wallet transaction. No membership has been created.");
  };

  if (loading) return <section className="panel"><div className="skeleton" style={{height:220}} aria-label="Loading group details" /></section>;

  const progress = group.maxMembers > 0 ? Math.min(100, (group.members / group.maxMembers) * 100) : 0;

  return <section className="panel">
    <div className="eyebrow">{group.status.toUpperCase()} SAVINGS CIRCLE</div>
    <h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>{group.name}</h2>
    <p>{group.description || "A community savings circle on AjoFi."}</p>
    <div className="group-meta">
      <span>{group.amount} SOL · {group.frequency.toLowerCase()}</span>
      <span>{group.members}/{group.maxMembers} members</span>
    </div>
    <div className="progress" aria-label={`${Math.round(progress)}% of members joined`}><span style={{width:`${progress}%`}} /></div>
    <dl className="detail-list">
      <div><dt>Created by</dt><dd>{group.creator}</dd></div>
      <div><dt>Current round</dt><dd>{group.currentTurn + 1}</dd></div>
      <div><dt>Group status</dt><dd>{group.status}</dd></div>
    </dl>
    <button className="primary-button" onClick={join} disabled={group.status !== "open" || group.members >= group.maxMembers}>
      {group.status !== "open" || group.members >= group.maxMembers ? "Group is full or closed" : "Join group"}
    </button>
    {status && <p role="status" style={{marginTop:16}}>{status}</p>}
  </section>;
}
