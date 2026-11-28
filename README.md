# AjoFi

AjoFi is a Solana-based community savings MVP for rotating savings groups.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set the Supabase URL and anonymous key.
3. Run `npm.cmd install`.
4. Run `npm.cmd run dev`.

## Demo behavior

Without Supabase configuration, the app shows real empty states instead of fabricated groups. It does not claim database or blockchain success until the corresponding operation is confirmed. An undeployed Anchor program is clearly labeled as demo code.

The dashboard group form currently creates a local-only preview; it does not save group metadata or submit an on-chain transaction. Group discovery and group detail pages read from Supabase when configured. Group creation and joining require a deployed Anchor program and wallet transaction flow, which are not connected in this MVP.

## Supabase

Apply `supabase/migrations/001_ajofi.sql`. Public group, contribution, and payout metadata is readable. Browser wallet addresses are not treated as server-side proof of ownership.

## x402

`POST /api/contribute` returns HTTP 402 with Solana Devnet payment requirements. It is simulation-only until the official x402 facilitator is configured. Client-provided headers are never accepted as verified payments.

## Solana

The Anchor program is in `programs/ajofi/src/lib.rs`. The program ID is a placeholder and must be replaced before deployment. Never commit a deployer keypair.
