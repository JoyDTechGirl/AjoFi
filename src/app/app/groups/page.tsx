"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { GroupsEmptyState } from "@/components/GroupsEmptyState";

type Group = {
  id: string;
  name: string;
  amount?: number | null;
  contribution_amount?: number | null;
  max_members: number;
  member_count?: number | null;
  status: string;
};

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };

    const loadGroups = async () => {
      try {
        const { data, error } = await client
          .from("groups")
          .select("*")
          .order("created_at", { ascending:false })
          .overrideTypes<Group[], { merge: false }>();
        if (!active) return;
        if (error) {
          console.error("load groups failed", error);
          setGroups([]);
          return;
        }
        setGroups(data || []);
      } catch (error) {
        if (active) {
          console.error("load groups failed", error);
          setGroups([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadGroups();
    return () => { active = false; };
  }, []);

  return <section className="panel">
    <div className="section-heading"><div><div className="eyebrow">EXPLORE</div><h2 style={{fontSize:38}}>Savings groups</h2></div></div>
    {loading ? <div className="group-grid" aria-label="Loading savings groups">{[1,2,3].map(n=><div className="group-card skeleton" key={n} style={{height:210}} />)}</div> : groups.length ? <div className="group-grid">{groups.map(group=> {
      const memberCount = group.member_count ?? 0;
      const progress = Math.min(100, memberCount / group.max_members * 100);
      return <article className="group-card" key={group.id}>
      <div className="eyebrow">{group.status?.toUpperCase()}</div><h3>{group.name}</h3>
      <div className="group-meta"><span>{group.amount || group.contribution_amount || 0} SOL</span><span>{memberCount}/{group.max_members} members</span></div>
      <div className="progress" aria-label={`${Math.round(progress)}% of members joined`}><span style={{width:`${progress}%`}} /></div>
      <Link className="secondary-button" href={`/app/groups/${group.id}`}>View group</Link>
    </article>;
    })}</div> : <GroupsEmptyState />}
  </section>;
}
