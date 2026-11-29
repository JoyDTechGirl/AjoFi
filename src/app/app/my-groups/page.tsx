import { GroupsEmptyState } from "@/components/GroupsEmptyState";

export default function MyGroups() {
  return <section className="panel"><div className="eyebrow">MY CIRCLES</div><h2 style={{fontFamily:"Georgia,serif",fontSize:38}}>Your savings groups</h2><GroupsEmptyState /></section>;
}
