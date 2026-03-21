import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, Link as LinkIcon } from "lucide-react";
import HashscanLink from "./HashscanLink";
import { useCollector } from "@/context/CollectorContext";
import { voteOnProposal } from "@/api/client";
import type { Proposal } from "@/api/client";
import toast from "react-hot-toast";

const statusStyles: Record<string, string> = {
  active: "bg-warning/20 text-warning",
  passed: "bg-primary/20 text-primary",
  rejected: "bg-destructive/20 text-destructive",
};

export default function ProposalCard({ proposal, onVoted }: { proposal: Proposal; onVoted?: () => void }) {
  const { collector, isLoggedIn } = useCollector();
  const [expanded, setExpanded] = useState(false);
  const [voting, setVoting] = useState(false);
  const total = proposal.votesFor + proposal.votesAgainst;
  const forPct = total > 0 ? Math.round((proposal.votesFor / total) * 100) : 50;

  const handleVote = async (support: boolean) => {
    if (!collector) return;
    setVoting(true);
    try {
      await voteOnProposal(proposal.id, { collectorId: collector.id, support });
      toast.success(`Vote recorded! ${support ? "Voted For" : "Voted Against"}`);
      onVoted?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setVoting(false);
    }
  };

  return (
    <motion.div
      className="glass-card p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-heading font-bold text-lg text-foreground">{proposal.title}</h3>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${statusStyles[proposal.status] || statusStyles.active}`}>
          {proposal.status}
        </span>
      </div>
      <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-secondary/20 text-secondary mb-3">
        {proposal.neighborhood}
      </span>
      <p className={`text-sm text-muted-foreground mb-4 ${!expanded ? "line-clamp-2" : ""}`}>
        {proposal.description}
      </p>
      {proposal.description.length > 100 && (
        <button onClick={() => setExpanded(!expanded)} className="text-xs text-primary mb-3">
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
      {/* Voting bar */}
      <div className="w-full h-2.5 rounded-full overflow-hidden bg-muted mb-2 flex">
        <div className="h-full bg-primary transition-all" style={{ width: `${forPct}%` }} />
        <div className="h-full bg-destructive transition-all" style={{ width: `${100 - forPct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mb-4">
        <span>{proposal.votesFor} CLAIM For ({forPct}%)</span>
        <span>{proposal.votesAgainst} CLAIM Against ({100 - forPct}%)</span>
      </div>
      {proposal.status === "active" && isLoggedIn && (
        <div className="flex gap-3 mb-4">
          <button onClick={() => handleVote(true)} disabled={voting} className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm py-2.5 px-4">
            <CheckCircle size={16} /> Vote For
          </button>
          <button onClick={() => handleVote(false)} disabled={voting} className="btn-danger flex-1 flex items-center justify-center gap-2 text-sm py-2.5 px-4">
            <XCircle size={16} /> Vote Against
          </button>
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>by {proposal.proposedByAccountId?.slice(0, 12)}… · {new Date(proposal.createdAt).toLocaleDateString()}</span>
        {proposal.hcsTransactionId && (
          <HashscanLink type="transaction" id={proposal.hcsTransactionId} label="" className="text-xs" />
        )}
      </div>
    </motion.div>
  );
}
