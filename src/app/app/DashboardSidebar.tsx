"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

function SidebarLinks({ pathname }: { pathname: string }) {
  const links = [
    { label: "Overview", href: "/app", isActive: pathname === "/app" },
    { label: "My Groups", href: "/app/my-groups", isActive: pathname.includes("/my-groups") },
    {
      label: "Explore Groups",
      href: "/app/explore-groups",
      isActive: pathname.includes("/explore-groups") || pathname.startsWith("/app/groups"),
    },
    { label: "Notifications", href: "/app/notifications", isActive: pathname.includes("/notifications") },
    {
      label: "Settings",
      href: "/privacy",
      isActive: pathname === "/privacy" || pathname.includes("/settings"),
    },
  ];

  return (
    <nav aria-label="Dashboard navigation">
      {links.map(({ label, href, isActive }) => (
        <Link
          className={`side-link${isActive ? " active" : ""}`}
          href={href}
          aria-current={isActive ? "page" : undefined}
          key={href}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function PathnameSidebarLinks() {
  return <SidebarLinks pathname={usePathname()} />;
}

export function DashboardSidebar() {
  return (
    <aside className="dashboard-sidebar">
      <Link href="/" className="brand"><span className="brand-mark" />AjoFi</Link>
      <Suspense fallback={<SidebarLinks pathname="" />}>
        <PathnameSidebarLinks />
      </Suspense>
    </aside>
  );
}
