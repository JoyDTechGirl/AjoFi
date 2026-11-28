import { Suspense } from "react";
import GroupDetails from "./GroupDetails";

export default function GroupDetail() {
  return <Suspense fallback={<section className="panel"><div className="skeleton" style={{height:220}} aria-label="Loading group details" /></section>}>
    <GroupDetails />
  </Suspense>;
}
