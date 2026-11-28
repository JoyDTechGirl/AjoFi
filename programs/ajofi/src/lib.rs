use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("Aj0F111111111111111111111111111111111111111");

#[program]
pub mod ajofi {
    use super::*;

    pub fn create_group(ctx: Context<CreateGroup>, name: String, amount: u64, max_members: u8) -> Result<()> {
        require!(name.len() <= 64 && !name.is_empty(), AjoFiError::InvalidName);
        require!(amount > 0, AjoFiError::InvalidAmount);
        require!(max_members >= 2 && max_members <= 20, AjoFiError::InvalidMembership);

        let group = &mut ctx.accounts.group;
        group.authority = ctx.accounts.authority.key();
        group.name = name;
        group.amount = amount;
        group.max_members = max_members;
        group.member_count = 1;
        group.current_turn = 0;
        group.round = 1;
        group.bump = ctx.bumps.group;

        let membership = &mut ctx.accounts.creator_membership;
        membership.group = group.key();
        membership.member = ctx.accounts.authority.key();
        membership.bump = ctx.bumps.creator_membership;
        membership.contributed_round = 0;

        let vault = &mut ctx.accounts.vault_state;
        vault.group = group.key();
        vault.bump = ctx.bumps.vault_state;
        vault.contribution_count = 0;
        vault.rotation_keys.push(ctx.accounts.authority.key());

        emit!(GroupCreated { group: group.key(), authority: group.authority, amount, round: 1 });
        Ok(())
    }

    pub fn join_group(ctx: Context<JoinGroup>) -> Result<()> {
        let group = &mut ctx.accounts.group;
        let vault = &mut ctx.accounts.vault_state;
        require!(group.member_count < group.max_members, AjoFiError::GroupFull);
        require!(!vault.rotation_keys.contains(&ctx.accounts.member.key()), AjoFiError::DuplicateMember);

        let membership = &mut ctx.accounts.membership;
        membership.group = group.key();
        membership.member = ctx.accounts.member.key();
        membership.bump = ctx.bumps.membership;
        membership.contributed_round = 0;
        vault.rotation_keys.push(ctx.accounts.member.key());
        group.member_count = group.member_count.checked_add(1).ok_or(AjoFiError::Overflow)?;

        emit!(MemberJoined { group: group.key(), member: membership.member, round: group.round });
        Ok(())
    }

    pub fn contribute(ctx: Context<Contribute>) -> Result<()> {
        let group = &ctx.accounts.group;
        let membership = &mut ctx.accounts.membership;
        require!(membership.member == ctx.accounts.member.key(), AjoFiError::NotMember);
        require!(membership.contributed_round < group.round, AjoFiError::AlreadyContributed);

        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.member.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            ),
            group.amount,
        )?;

        membership.contributed_round = group.round;
        let vault = &mut ctx.accounts.vault_state;
        vault.contribution_count = vault.contribution_count.checked_add(1).ok_or(AjoFiError::Overflow)?;
        emit!(ContributionMade { group: group.key(), member: membership.member, amount: group.amount, round: group.round });
        Ok(())
    }

    pub fn distribute_payout(ctx: Context<DistributePayout>) -> Result<()> {
        let group = &mut ctx.accounts.group;
        let vault_state = &mut ctx.accounts.vault_state;
        require!(vault_state.contribution_count == group.member_count, AjoFiError::NotFullyContributed);
        let recipient = vault_state.rotation_keys
            .get(group.current_turn as usize)
            .copied()
            .ok_or(AjoFiError::InvalidRecipient)?;
        require!(recipient == ctx.accounts.recipient.key(), AjoFiError::InvalidRecipient);

        let payout = ctx.accounts.vault.lamports();
        require!(payout > 0, AjoFiError::InsufficientVault);
        let seeds: &[&[u8]] = &[b"vault", group.to_account_info().key.as_ref(), &[ctx.bumps.vault]];
        let signer_seeds = &[seeds];
        system_program::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.recipient.to_account_info(),
                },
                signer_seeds,
            ),
            payout,
        )?;

        let next = (group.current_turn as u16 + 1).checked_rem(group.member_count as u16).ok_or(AjoFiError::Overflow)?;
        group.current_turn = next as u8;
        group.round = group.round.checked_add(1).ok_or(AjoFiError::Overflow)?;
        vault_state.contribution_count = 0;
        emit!(Payout { group: group.key(), recipient, amount: payout, round: group.round - 1 });
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(name: String)]
pub struct CreateGroup<'info> {
    #[account(init, payer=authority, seeds=[b"ajo_group", name.as_bytes()], bump, space=8+128)]
    pub group: Account<'info, AjoGroup>,
    #[account(init, payer=authority, seeds=[b"vault", group.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    #[account(init, payer=authority, seeds=[b"vault_state", group.key().as_ref()], bump, space=8+32+1+1+4+(32*20))]
    pub vault_state: Account<'info, VaultState>,
    #[account(init, payer=authority, seeds=[b"membership", group.key().as_ref(), authority.key().as_ref()], bump, space=8+32+32+1+1)]
    pub creator_membership: Account<'info, AjoMembership>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinGroup<'info> {
    #[account(mut)]
    pub group: Account<'info, AjoGroup>,
    #[account(mut)]
    pub vault_state: Account<'info, VaultState>,
    #[account(init, payer=member, seeds=[b"membership", group.key().as_ref(), member.key().as_ref()], bump, space=8+32+32+1+1)]
    pub membership: Account<'info, AjoMembership>,
    #[account(mut)]
    pub member: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Contribute<'info> {
    #[account(mut)]
    pub group: Account<'info, AjoGroup>,
    #[account(mut, seeds=[b"vault_state", group.key().as_ref()], bump=vault_state.bump)]
    pub vault_state: Account<'info, VaultState>,
    #[account(mut, seeds=[b"vault", group.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    #[account(mut, seeds=[b"membership", group.key().as_ref(), member.key().as_ref()], bump=membership.bump)]
    pub membership: Account<'info, AjoMembership>,
    #[account(mut)]
    pub member: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DistributePayout<'info> {
    #[account(mut)]
    pub group: Account<'info, AjoGroup>,
    #[account(mut, seeds=[b"vault_state", group.key().as_ref()], bump=vault_state.bump)]
    pub vault_state: Account<'info, VaultState>,
    #[account(mut, seeds=[b"vault", group.key().as_ref()], bump)]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub recipient: SystemAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct AjoGroup { pub authority: Pubkey, pub name: String, pub amount: u64, pub max_members:u8, pub member_count:u8, pub current_turn:u8, pub round:u32, pub bump:u8 }

#[account]
pub struct AjoMembership { pub group: Pubkey, pub member: Pubkey, pub bump:u8, pub contributed_round:u32 }

#[account]
pub struct VaultState { pub group:Pubkey, pub bump:u8, pub contribution_count:u8, pub rotation_keys:Vec<Pubkey> }

#[event] pub struct GroupCreated { pub group:Pubkey, pub authority:Pubkey, pub amount:u64, pub round:u32 }
#[event] pub struct MemberJoined { pub group:Pubkey, pub member:Pubkey, pub round:u32 }
#[event] pub struct ContributionMade { pub group:Pubkey, pub member:Pubkey, pub amount:u64, pub round:u32 }
#[event] pub struct Payout { pub group:Pubkey, pub recipient:Pubkey, pub amount:u64, pub round:u32 }

#[error_code]
pub enum AjoFiError {
    #[msg("Invalid group name")] InvalidName,
    #[msg("Invalid contribution amount")] InvalidAmount,
    #[msg("Membership must contain 2 to 20 members")] InvalidMembership,
    #[msg("Group is full")] GroupFull,
    #[msg("Duplicate member")] DuplicateMember,
    #[msg("Wallet is not a member")] NotMember,
    #[msg("Member already contributed this round")] AlreadyContributed,
    #[msg("Not all members have contributed")] NotFullyContributed,
    #[msg("Recipient does not match rotation")] InvalidRecipient,
    #[msg("Vault does not contain funds")] InsufficientVault,
    #[msg("Numeric overflow")] Overflow,
}
