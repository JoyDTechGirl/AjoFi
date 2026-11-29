import Link from "next/link";

export function GroupsEmptyState({ variant = "dashboard" }: { variant?: "dashboard" | "landing" }) {
  const isLanding = variant === "landing";

  if (isLanding) {
    return (
      <div className="solana-group-empty">
        <div className="solana-group-preview-grid" aria-hidden="true">
          {[0, 1, 2].map(item => (
            <div className="solana-group-preview" key={item}>
              <div className="solana-group-preview-heading">
                <span className="solana-group-preview-avatar" />
                <span className="solana-group-preview-lines"><i /><i /></span>
              </div>
              <div className="solana-group-preview-details">
                <i /><i />
              </div>
              <span className="solana-group-preview-action" />
            </div>
          ))}
        </div>
        <div className="solana-group-empty-content">
          <p role="status">No community savings yet. Launch the first circle.</p>
          <Link className="solana-button solana-button-primary solana-group-empty-cta" href="/app">
            Create Group
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <p role="status">No groups yet. Be the first to create one!</p>
      <Link className="primary-button" href="/app">Create Group</Link>
    </div>
  );
}
