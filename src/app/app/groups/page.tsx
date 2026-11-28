"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Group = {
  id: string;
  name: string;
  amount: number;
  max_members: number;
  member_count: number;
  status: string;
};

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState(supabase ? "" : "Configure Supabase to show live savings groups.");

  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) return () => { active = false; };

    const loadGroups = async () => {
      try {
        const { data, error: queryError } = await client.from("groups").select("id,name,amount,max_members,member_count,status").order("created_at", { ascending:false });
        if (!active) return;
        if (queryError) setError(`Could not load groups: ${queryError.message}`);
        else setGroups(data || []);
      } catch {
        if (active) setError("Could not load groups. Check your Supabase connection.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadGroups();
    return () => { active = false; };
  }, []);

  return <section className="panel">
    <div className="section-heading"><div><div className="eyebrow">EXPLORE</div><h2 style={{fontSize:38}}>Savings groups</h2></div></div>
    {loading ? <div className="group-grid" aria-label="Loading savings groups">{[1,2,3].map(n=><div className="group-card skeleton" key={n} style={{height:210}} />)}</div> : error ? <div className="empty-state"><p role="status">{error}</p></div> : groups.length ? <div className="group-grid">{groups.map(group=><article className="group-card" key={group.id}>
      <div className="eyebrow">{group.status?.toUpperCase()}</div><h3>{group.name}</h3>
      <div className="group-meta"><span>{group.amount} SOL</span><span>{group.member_count}/{group.max_members} members</span></div>
      <div className="progress" aria-label={`${Math.round(Math.min(100, group.member_count / group.max_members * 100))}% of members joined`}><span style={{width:`${Math.min(100, (group.member_count / group.max_members) * 100)}%`}} /></div>
      <Link className="secondary-button" href={`/app/groups/${group.id}`}>View group</Link>
    </article>)}</div> : <div className="empty-state"><h3>No savings groups yet.</h3><Link className="primary-button" href="/app">Create the first group</Link></div>}
  </section>;
}
