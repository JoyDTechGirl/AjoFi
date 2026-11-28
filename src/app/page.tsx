"use client";

import { useEffect, useRef, useState } from "react";
import { Connection } from "@solana/web3.js";
import Link from "next/link";
import Image from "next/image";
import { ConnectWallet } from "@/components/ConnectWallet";
import { AjoAgent } from "@/components/AjoAgent";
import { supabase } from "@/lib/supabase";

type Group = {
  id: string;
  name: string;
  amount: number | string;
  member_count: number;
  max_members: number;
  status: string;
  created_at: string;
};

type NetworkPoint = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  label?: string;
};

const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";
const cities: NetworkPoint[] = [
  { x: 0.49, y: 0.48, vx: 0.00011, vy: -0.00008, label: "Lagos" },
  { x: 0.26, y: 0.25, vx: -0.00008, vy: 0.00009, label: "London" },
  { x: 0.36, y: 0.60, vx: 0.0001, vy: 0.00007, label: "Accra" },
  { x: 0.75, y: 0.62, vx: -0.00009, vy: -0.00008, label: "Nairobi" },
  { x: 0.17, y: 0.43, vx: 0.00007, vy: -0.0001, label: "New York" },
];

function fraction(value: number) {
  return value - Math.floor(value);
}

function NetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const points: NetworkPoint[] = [
      ...cities.map(point => ({ ...point })),
      ...Array.from({ length: 35 }, (_, index) => {
        const seed = index + 1;
        return {
          x: 0.045 + fraction(seed * 0.61803398875) * 0.91,
          y: 0.045 + fraction(seed * 0.7548776662) * 0.91,
          vx: (Math.sin(seed * 14.13) * 0.00032) || 0.00016,
          vy: (Math.cos(seed * 9.71) * 0.00032) || -0.00016,
        };
      }),
    ];
    let width = 0;
    let height = 0;
    let frame = 0;
    let pointer: { x: number; y: number } | null = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      if (reducedMotion) draw(false);
    };

    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointer = {
        x: (event.clientX - bounds.left) / bounds.width,
        y: (event.clientY - bounds.top) / bounds.height,
      };
    };
    const onPointerLeave = () => { pointer = null; };

    const draw = (movePoints = true) => {
      if (movePoints) {
        points.forEach(point => {
          point.x += point.vx;
          point.y += point.vy;
          if (point.x < 0.035 || point.x > 0.965) point.vx *= -1;
          if (point.y < 0.035 || point.y > 0.965) point.vy *= -1;
        });
      }

      context.clearRect(0, 0, width, height);
      const maxLinkDistance = 0.23;
      const lagos = points[0];

      points.forEach((point, index) => {
        const nearest = points
          .map((other, otherIndex) => ({
            other,
            otherIndex,
            distance: Math.hypot(point.x - other.x, point.y - other.y),
          }))
          .filter(candidate => candidate.otherIndex > index && candidate.distance < maxLinkDistance)
          .sort((left, right) => left.distance - right.distance)
          .slice(0, 3);

        nearest.forEach(({ other, distance }) => {
          const nearPointer = pointer && (
            Math.hypot(point.x - pointer.x, point.y - pointer.y) < 0.22 ||
            Math.hypot(other.x - pointer.x, other.y - pointer.y) < 0.22
          );
          context.beginPath();
          context.moveTo(point.x * width, point.y * height);
          context.lineTo(other.x * width, other.y * height);
          context.strokeStyle = nearPointer
            ? `rgba(153,69,255,${0.75 * (1 - distance / maxLinkDistance)})`
            : `rgba(20,241,149,${0.25 * (1 - distance / maxLinkDistance)})`;
          context.lineWidth = nearPointer ? 1.15 : 0.7;
          context.stroke();
        });
      });

      points.slice(1, 5).forEach(point => {
        context.beginPath();
        context.moveTo(lagos.x * width, lagos.y * height);
        context.lineTo(point.x * width, point.y * height);
        context.strokeStyle = "rgba(153,69,255,0.35)";
        context.lineWidth = 1;
        context.stroke();
      });

      points.forEach((point, index) => {
        const nearPointer = pointer && Math.hypot(point.x - pointer.x, point.y - pointer.y) < 0.2;
        const radius = point.label === "Lagos" ? 7 : point.label ? 4.5 : 2 + (index % 3) * 0.35;
        context.beginPath();
        context.arc(point.x * width, point.y * height, radius, 0, Math.PI * 2);
        context.fillStyle = nearPointer || point.label === "Lagos"
          ? "#9945FF"
          : index % 3 === 0 ? "#14F195" : "#F7F3EC";
        context.fill();

        if (point.label) {
          context.font = "600 12px Sora, sans-serif";
          context.textBaseline = "middle";
          context.fillStyle = "#F7F3EC";
          const labelOffset = point.label === "New York" ? -12 : 12;
          context.textAlign = point.label === "New York" ? "right" : "left";
          context.fillText(point.label, point.x * width + labelOffset, point.y * height - 12);
        }
      });

      const activePointer = pointer;
      if (activePointer) {
        points.forEach(point => {
          const distance = Math.hypot(point.x - activePointer.x, point.y - activePointer.y);
          if (distance > 0.22) return;
          context.beginPath();
          context.moveTo(activePointer.x * width, activePointer.y * height);
          context.lineTo(point.x * width, point.y * height);
          context.strokeStyle = `rgba(153,69,255,${0.72 * (1 - distance / 0.22)})`;
          context.lineWidth = 1;
          context.stroke();
        });
        context.beginPath();
        context.arc(activePointer.x * width, activePointer.y * height, 3.5, 0, Math.PI * 2);
        context.fillStyle = "#9945FF";
        context.fill();
      }

      if (!reducedMotion) frame = window.requestAnimationFrame(() => draw());
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    resize();
    if (!reducedMotion) frame = window.requestAnimationFrame(() => draw());

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="network-canvas" aria-label="Animated network connecting Lagos, London, Accra, Nairobi, and New York" />;
}

function formatGroupDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function CountUpTransactions() {
  const [count, setCount] = useState(20020122392);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    let active = true;
    let initialRead = true;
    let target = 20020122392;
    const connection = new Connection(RPC, "confirmed");

    const readCount = async () => {
      try {
        const latest = Number(await connection.getTransactionCount("confirmed"));
        if (!Number.isSafeInteger(latest)) throw new Error("Devnet returned an invalid transaction count.");
        if (!active) return;
        if (initialRead) {
          target = latest;
          if (latest < 20020122392) setCount(latest);
          initialRead = false;
        } else {
          target = Math.max(target, latest);
        }
        setStatus("ready");
      } catch {
        if (active) setStatus("unavailable");
      }
    };

    void readCount();
    const poll = window.setInterval(() => { void readCount(); }, 10000);
    const animation = window.setInterval(() => {
      setCount(current => {
        if (current >= target) return current;
        return Math.min(current + Math.floor(Math.random() * 7) + 1, target);
      });
    }, 80);

    return () => {
      active = false;
      window.clearInterval(poll);
      window.clearInterval(animation);
    };
  }, []);

  if (status === "loading") return <span className="solana-devnet-stat">Reading Devnet activity</span>;
  if (status === "unavailable") return <span className="solana-devnet-stat">Devnet RPC unavailable</span>;

  return <span className="solana-devnet-stat solana-live-counter" aria-live="off" aria-label={`${count.toLocaleString("en-US")} Devnet transactions`}>
    <span className="solana-live-dot" aria-hidden="true" />
    <strong>{count.toLocaleString("en-US")}</strong>
    <span>Devnet transactions</span>
  </span>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(Boolean(supabase));
  const [groupError, setGroupError] = useState(supabase ? "" : "Connect Supabase to load live groups and member counts.");

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    const loadGroups = async () => {
      try {
        const { data, error } = await client
          .from("groups")
          .select("id,name,amount,member_count,max_members,status,created_at")
          .order("created_at", { ascending: false });
        if (!active) return;
        if (error) setGroupError(`Could not load groups: ${error.message}`);
        else setGroups(data || []);
      } catch {
        if (active) setGroupError("Could not load groups. Check your Supabase connection.");
      } finally {
        if (active) setGroupsLoading(false);
      }
    };

    void loadGroups();
    return () => { active = false; };
  }, []);

  const membersTotal = groups.reduce((total, group) => total + Number(group.member_count || 0), 0);

  return <div className="solana-landing">
    <header className="solana-header">
      <Link href="/" className="solana-brand" aria-label="AjoFi home">
        <Image src="/logo.svg" width={144} height={49} alt="AjoFi" className="solana-logo-image" priority />
      </Link>
      <nav className={`solana-nav${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
        <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
        <a href="#groups" onClick={() => setMenuOpen(false)}>Community circles</a>
        <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
      </nav>
      <div className="solana-header-actions">
        <ConnectWallet compact />
        <button className="solana-menu" type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>Menu</button>
      </div>
    </header>

    <main>
      <section className="solana-hero">
        <div className="solana-hero-copy">
          <div className="solana-eyebrow">THE FUTURE OF COLLECTIVE SAVINGS</div>
          <h1>Save together.<br /><span>No story.</span></h1>
          <p>Your community saves together. AjoFi is designed to make contributions verifiable and payout order accountable on Solana.</p>
          <div className="solana-hero-actions">
            <Link href="/app" className="solana-button solana-button-primary">Create an Ajo Group</Link>
            <a href="#groups" className="solana-button solana-button-outline">Explore Groups</a>
          </div>
          <div className="solana-proof-line">
            <span>Built on Solana. Powered by community.</span>
            <CountUpTransactions />
            <span className="solana-devnet-stat">Group transactions need a deployed program.</span>
          </div>
        </div>
        <div className="solana-network">
          <div className="network-canvas-frame"><NetworkCanvas /></div>
          <p>From Lagos to London, your savings community travels with you.</p>
        </div>
      </section>

      <section className="solana-section solana-how" id="how">
        <div className="solana-section-heading">
          <div className="solana-eyebrow">HOW IT WORKS</div>
          <h2>A simple circle.</h2>
        </div>
        <ol className="solana-steps">
          <li><span>01</span><div><h3>Create a group.</h3><p>Choose your contribution amount and membership limit.</p></div></li>
          <li><span>02</span><div><h3>Bring your people.</h3><p>Invite members to join your savings circle.</p></div></li>
          <li><span>03</span><div><h3>Save and receive.</h3><p>Contribute on schedule. Payouts follow the agreed order.</p></div></li>
        </ol>
      </section>

      <section className="solana-section solana-groups" id="groups">
        <div className="solana-section-heading solana-groups-heading">
          <div><div className="solana-eyebrow">COMMUNITY CIRCLES</div><h2>Find your people.</h2></div>
          <Link href="/app/groups" className="solana-small-link">Explore all groups</Link>
        </div>
        <div className="solana-group-list">
          {groupsLoading ? [0, 1, 2].map(item => <div className="solana-group-row solana-skeleton-row" key={item} aria-hidden="true">
            <span className="solana-skeleton solana-skeleton-name" />
            <span className="solana-skeleton solana-skeleton-amount" />
            <span className="solana-skeleton solana-skeleton-members" />
            <span className="solana-skeleton solana-skeleton-action" />
          </div>) : groupError ? <p className="solana-group-message" role="status">{groupError}</p> : groups.length ? groups.map(group => <article className="solana-group-row" key={group.id}>
            <div className="solana-group-name"><h3>{group.name}</h3><span>{group.status} · Started {formatGroupDate(group.created_at)}</span></div>
            <div className="solana-group-stat"><strong>{Number(group.amount).toLocaleString("en-NG")} SOL</strong><span>Contribution</span></div>
            <div className="solana-group-stat"><strong>{group.member_count}/{group.max_members}</strong><span>Members</span></div>
            <Link href={`/app/groups/${group.id}`} className="solana-join-link">Join group</Link>
          </article>) : <div className="solana-group-message"><p>No groups yet. Start the first circle.</p><Link href="/app" className="solana-small-link">Create a group</Link></div>}
        </div>
        {!groupsLoading && !groupError && groups.length > 0 && <div className="solana-live-stats" aria-label="Live group statistics">
          <span>{groups.length} groups live on Devnet</span>
          <span>{membersTotal} members across these groups</span>
        </div>}
      </section>

      <section className="solana-section solana-faq" id="faq">
        <div className="solana-section-heading"><div className="solana-eyebrow">GOOD TO KNOW</div><h2>Questions, answered.</h2></div>
        <div className="solana-faq-list">
          <details><summary><span>What is Ajo?</span><b aria-hidden="true">+</b></summary><p>Ajo is a community savings system where members contribute regularly and take turns receiving the pooled money.</p></details>
          <details><summary><span>Are contributions private?</span><b aria-hidden="true">+</b></summary><p>Wallet balances are only shown to their owner. Solana transactions and contribution amounts are public and independently verifiable.</p></details>
          <details><summary><span>Can I join from another country?</span><b aria-hidden="true">+</b></summary><p>Yes. AjoFi is designed for communities across borders. A compatible wallet and access to Solana Devnet are needed for this demo.</p></details>
        </div>
      </section>

      <section className="solana-privacy">
        <div className="solana-privacy-copy">
          <div className="solana-eyebrow">PRIVACY BY DESIGN</div>
          <h2>Your money is yours.<br />Your privacy stays yours.</h2>
        </div>
        <div className="solana-privacy-points">
          <p><strong>Private balances.</strong> Only the connected wallet owner sees their balance in AjoFi.</p>
          <p><strong>Public verification.</strong> Members can inspect on-chain contributions and payouts. Amounts on Solana are public.</p>
          <p><strong>Group-level notifications.</strong> AjoFi can show the total pot without displaying another member&apos;s personal wallet balance.</p>
        </div>
      </section>
    </main>

    <footer className="solana-footer">
      <div className="solana-footer-brand"><Image src="/logo.svg" width={116} height={39} alt="AjoFi" className="solana-footer-logo" /><p>Save together. No story.</p></div>
      <div><span className="solana-footer-label">Links</span><Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy Policy</Link></div>
      <div><span className="solana-footer-label">Product</span><Link href="/app/groups">Explore Groups</Link><Link href="/app">Dashboard</Link></div>
      <div><span className="solana-footer-label">Technology</span><span>Powered by Solana</span><span>Supabase · x402 demo mode</span></div>
    </footer>

    <Link href="/app/notifications" className="solana-notification-button" aria-label="Notifications">N</Link>
    <AjoAgent />
  </div>;
}
