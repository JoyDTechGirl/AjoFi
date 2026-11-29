"use client";

import { useEffect, useRef, useState } from "react";
import { Connection } from "@solana/web3.js";
import Link from "next/link";
import Image from "next/image";
import { ConnectWallet } from "@/components/ConnectWallet";
import { AjoAgent } from "@/components/AjoAgent";
import { GroupsEmptyState } from "@/components/GroupsEmptyState";
import { queryGroupsWithAmountFallback } from "@/lib/groupQuery";
import { supabase } from "@/lib/supabase";

type Group = {
  id: string;
  name: string;
  amount?: number | string | null;
  contribution_amount?: number | string | null;
  member_count?: number | null;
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
  { x: 0.50, y: 0.52, vx: 0.00002, vy: -0.000015, label: "Lagos" },
  { x: 0.22, y: 0.32, vx: -0.000015, vy: 0.00002, label: "New York" },
  { x: 0.60, y: 0.59, vx: 0.000018, vy: -0.000018, label: "Nairobi" },
  { x: 0.45, y: 0.28, vx: -0.000016, vy: 0.000014, label: "London" },
  { x: 0.69, y: 0.44, vx: 0.000018, vy: 0.000016, label: "Mumbai" },
  { x: 0.32, y: 0.70, vx: -0.000018, vy: -0.000016, label: "Sao Paulo" },
  { x: 0.19, y: 0.22, vx: 0.000014, vy: 0.000018, label: "Toronto" },
  { x: 0.52, y: 0.26, vx: 0.000015, vy: -0.000014, label: "Berlin" },
  { x: 0.62, y: 0.40, vx: -0.000014, vy: 0.000018, label: "Dubai" },
  { x: 0.83, y: 0.54, vx: -0.000018, vy: 0.000014, label: "Manila" },
  { x: 0.45, y: 0.58, vx: 0.000014, vy: -0.000018, label: "Accra" },
];

const cityLabelOffsets: Record<string, { x: number; y: number; align: CanvasTextAlign }> = {
  "New York": { x: -9, y: -10, align: "right" },
  Toronto: { x: -9, y: 12, align: "right" },
  London: { x: -9, y: -10, align: "right" },
  Berlin: { x: 9, y: 11, align: "left" },
  Lagos: { x: 10, y: -9, align: "left" },
  Accra: { x: -10, y: 14, align: "right" },
  Nairobi: { x: 9, y: 12, align: "left" },
  Mumbai: { x: 10, y: 12, align: "left" },
  Dubai: { x: -9, y: -10, align: "right" },
  "Sao Paulo": { x: -9, y: 12, align: "right" },
  Manila: { x: 9, y: 12, align: "left" },
};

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
          vx: (Math.sin(seed * 14.13) * 0.00008) || 0.00004,
          vy: (Math.cos(seed * 9.71) * 0.00008) || -0.00004,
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
      if (reducedMotion) draw(0, false);
    };

    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointer = {
        x: (event.clientX - bounds.left) / bounds.width,
        y: (event.clientY - bounds.top) / bounds.height,
      };
    };
    const onPointerLeave = () => { pointer = null; };

    const draw = (timestamp = 0, movePoints = true) => {
      if (movePoints) {
        const rotation = 0.000018;
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        points.forEach(point => {
          const x = point.x - 0.5;
          const y = point.y - 0.5;
          point.x = 0.5 + x * cos - y * sin + point.vx;
          point.y = 0.5 + x * sin + y * cos + point.vy;
          if (point.x < 0.035 || point.x > 0.965) point.vx *= -1;
          if (point.y < 0.035 || point.y > 0.965) point.vy *= -1;
        });
      }

      context.clearRect(0, 0, width, height);
      context.strokeStyle = "rgba(255,255,255,.07)";
      context.lineWidth = 0.7;
      context.beginPath();
      context.ellipse(width / 2, height / 2, width * 0.43, height * 0.32, -0.12, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.ellipse(width / 2, height / 2, width * 0.21, height * 0.43, -0.12, 0, Math.PI * 2);
      context.stroke();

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

      points.slice(1, cities.length).forEach(point => {
        context.beginPath();
        context.moveTo(lagos.x * width, lagos.y * height);
        context.lineTo(point.x * width, point.y * height);
        context.strokeStyle = "rgba(153,69,255,0.24)";
        context.lineWidth = 0.8;
        context.stroke();
      });

      points.forEach((point, index) => {
        const nearPointer = pointer && Math.hypot(point.x - pointer.x, point.y - pointer.y) < 0.2;
        const pulse = 0.78 + 0.22 * Math.sin(timestamp * 0.002 + index * 0.7);
        const radius = (point.label === "Lagos" ? 6 : point.label ? 3.5 : 1.5 + (index % 3) * 0.3) * pulse;
        context.beginPath();
        context.arc(point.x * width, point.y * height, radius, 0, Math.PI * 2);
        context.fillStyle = nearPointer || point.label === "Lagos"
          ? "#9945FF"
          : point.label || index % 3 === 0 ? "#14F195" : "#F7F3EC";
        context.shadowBlur = point.label ? 10 * pulse : 0;
        context.shadowColor = "#14F195";
        context.fill();
        context.shadowBlur = 0;

        if (point.label) {
          const labelOffset = cityLabelOffsets[point.label];
          context.font = "600 10px Sora, sans-serif";
          context.textBaseline = "middle";
          context.fillStyle = "#F7F7F8";
          context.textAlign = labelOffset.align;
          context.fillText(point.label, point.x * width + labelOffset.x, point.y * height + labelOffset.y);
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

      if (!reducedMotion) frame = window.requestAnimationFrame(time => draw(time));
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    resize();
    if (!reducedMotion) frame = window.requestAnimationFrame(time => draw(time));

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="network-canvas" aria-label="Animated Solana network connecting Lagos, New York, Nairobi, London, Mumbai, Sao Paulo, Toronto, Berlin, Dubai, Manila, and Accra" />;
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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(Boolean(supabase));

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    const loadGroups = async () => {
      try {
        const { data, error } = await queryGroupsWithAmountFallback(
          columns => client.from("groups").select(columns).order("created_at", { ascending: false }).overrideTypes<Group[], { merge: false }>(),
          "id,name,max_members,status,created_at",
        );
        if (!active) return;
        if (error) {
          console.error("Could not load landing-page groups.", error);
          setGroups([]);
          return;
        }
        setGroups(data || []);
      } catch (error) {
        if (active) {
          console.error("Could not load landing-page groups.", error);
          setGroups([]);
        }
      } finally {
        if (active) setGroupsLoading(false);
      }
    };

    void loadGroups();
    return () => { active = false; };
  }, []);

  const membersTotal = groups.reduce((total, group) => total + Number(group.member_count || 0), 0);
  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  return <div className="solana-landing">
    <header className="solana-header">
      <Link href="/" className="solana-brand" aria-label="AjoFi home">
        <Image src="/logo.svg" width={144} height={49} alt="AjoFi" className="solana-logo-image" priority />
      </Link>
      <nav className={`solana-nav${menuOpen ? " is-open" : ""}`} id="landing-nav" aria-label="Main navigation">
        <a href="#how-it-works" onClick={event => { event.preventDefault(); scrollToSection("how-it-works"); }}>How it works</a>
        <a href="#community" onClick={event => { event.preventDefault(); scrollToSection("community"); }}>Community circle</a>
        <a href="#faq" onClick={event => { event.preventDefault(); scrollToSection("faq"); }}>FAQ</a>
      </nav>
      <div className="solana-header-actions">
        <ConnectWallet compact />
        <button className="solana-menu" type="button" aria-controls="landing-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
          <span className="solana-menu-icon" aria-hidden="true"><span /><span /><span /></span>
          <span>Menu</span>
        </button>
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
            <a href="#community" className="solana-button solana-button-outline" onClick={event => { event.preventDefault(); scrollToSection("community"); }}>Explore Groups</a>
          </div>
          <div className="solana-proof-line">
            <span>Built on Solana. Powered by community.</span>
            <CountUpTransactions />
            <span className="solana-devnet-stat">Group transactions need a deployed program.</span>
          </div>
        </div>
        <div className="solana-network">
          <div className="network-canvas-frame"><NetworkCanvas /></div>
          <p>Save across globe</p>
        </div>
      </section>

      <section className="solana-section solana-how" id="how-it-works">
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

      <section className="solana-section solana-groups" id="community">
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
          </div>) : groups.length ? groups.map(group => <article className="solana-group-row" key={group.id}>
            <div className="solana-group-name"><h3>{group.name}</h3><span>{group.status} · Started {formatGroupDate(group.created_at)}</span></div>
            <div className="solana-group-stat"><strong>{Number(group.amount || group.contribution_amount || 0).toLocaleString("en-NG")} SOL</strong><span>Contribution</span></div>
            <div className="solana-group-stat"><strong>{group.member_count}/{group.max_members}</strong><span>Members</span></div>
            <Link href={`/app/groups/${group.id}`} className="solana-join-link">Join group</Link>
          </article>) : <GroupsEmptyState variant="landing" />}
        </div>
        {!groupsLoading && groups.length > 0 && <div className="solana-live-stats" aria-label="Live group statistics">
          <span>{groups.length} groups live on Devnet</span>
          <span>{membersTotal} members across these groups</span>
        </div>}
      </section>

      <section className="solana-section solana-faq" id="faq">
        <div className="solana-section-heading"><div className="solana-eyebrow">GOOD TO KNOW</div><h2>Questions, answered.</h2></div>
        <div className="solana-faq-list">
          {[
            {
              question: "What is Ajo?",
              answer: "Ajo is a community savings system where members contribute regularly and take turns receiving the pooled money.",
            },
            {
              question: "Are contributions private?",
              answer: "Wallet balances are only shown to their owner. Solana transactions and contribution amounts are public and independently verifiable.",
            },
            {
              question: "Can I join from another country?",
              answer: "Yes. AjoFi is designed for communities across borders. A compatible wallet and access to Solana Devnet are needed for this demo.",
            },
          ].map(({ question, answer }, index) => {
            const isOpen = openFaqIndex === index;
            const answerId = `faq-answer-${index}`;

            return (
              <div className="solana-faq-item" key={question}>
                <button
                  className="solana-faq-question"
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setOpenFaqIndex(current => current === index ? null : index)}
                >
                  <span>{question}</span>
                  <b className={isOpen ? "is-open" : ""} aria-hidden="true">+</b>
                </button>
                <div
                  className={`solana-faq-answer${isOpen ? " is-open" : ""}`}
                  id={answerId}
                  aria-hidden={!isOpen}
                >
                  <div className="solana-faq-answer-inner"><p>{answer}</p></div>
                </div>
              </div>
            );
          })}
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
