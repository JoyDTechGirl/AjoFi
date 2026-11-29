import { PublicKey } from "@solana/web3.js";
import { supabase } from "@/lib/supabase";

// TODO: Replace with Anchor program deploy - program logic ready in programs/ajoFi/src/lib.rs
export const AJOFI_PROGRAM_ID = new PublicKey("4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw");

type CreateGroupInput = {
  name: string;
  description: string | null;
  amount: number;
  maxMembers: number;
  frequency: string;
  creatorWallet: string;
};

type JoinGroupInput = {
  groupId: string;
  memberWallet: string;
};

export async function createGroupOnChain(input: CreateGroupInput): Promise<void> {
  const client = supabase;
  if (!client) throw new Error("Supabase is not configured.");

  const { error } = await client.from("groups").insert({
    name: input.name,
    description: input.description,
    contribution_amount: input.amount,
    amount: input.amount,
    frequency: input.frequency,
    max_members: input.maxMembers,
    creator_wallet: input.creatorWallet,
    status: "active",
  });

  if (error) throw error;
}

export async function joinGroupOnChain(input: JoinGroupInput): Promise<void> {
  const client = supabase;
  if (!client) throw new Error("Supabase is not configured.");

  const { error } = await client.from("members").insert({
    group_id: input.groupId,
    wallet: input.memberWallet,
  });

  if (error) throw error;
}
