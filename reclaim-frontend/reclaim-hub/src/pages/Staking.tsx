import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Shield, TrendingUp, AlertTriangle, CheckCircle, XCircle, Eye, ExternalLink, Coins } from "lucide-react";
import toast from "react-hot-toast";
import { useCollector } from "@/context/CollectorContext";
import {
  getStaker, stakeTokens, unstakeTokens, getPendingReports,
  submitReview, getActiveStakers, type WasteReport, type Staker
} from "@/api/client";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import HashscanLink from "@/components/HashscanLink";

export default function Staking() {
  const { collector, isLoggedIn } = useCollector();

  return (
    <div className="min-h-screen pt-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2">
            Staker <span className="text-gradient">Verification</span>
          </h1>
          <p className="text-muted-foreground">
            Stake CLAIM tokens to become a verifier. Earn rewards for accurate reviews.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            {isLoggedIn ? <StakingPosition /> : (
              <div className="glass-card p-8 text-center">
                <Shield className="mx-auto text-muted-foreground mb-4" size={48} />
                <h3 className="font-heading font-bold text-lg mb-2">Connect to Stake</h3>
                <p className="text-muted-foreground text-sm">Login as a collector to start staking.</p>
              </div>
            )}
          </div>
          <div className="lg:col-span-2">
            <PendingReports />
          </div>
        </div>

        <div className="mt-8">
          <StakerLeaderboard />
        </div>
      </div>
    </div>
  );
}

function StakingPosition() {
  const { collector } = useCollector();
  const queryClient = useQueryClient();
  const [stakeAmount, setStakeAmount] = useState(10);

  const { data: staker, isLoading } = useQuery({
    queryKey: ["staker", collector!.id],
    queryFn: () => getStaker(collector!.id).catch(() => null),
    retry: false,
  });

  const stakeMutation = useMutation({
    mutationFn: () => stakeTokens({ collectorId: collector!.id, amount: stakeAmount }),
    onSuccess: () => {
      toast.success("Tokens staked successfully! 🛡️");
      queryClient.invalidateQueries({ queryKey: ["staker"] });
      queryClient.invalidateQueries({ queryKey: ["collector"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const unstakeMutation = useMutation({
    mutationFn: () => unstakeTokens({ collectorId: collector!.id }),
    onSuccess: () => {
      toast.success("Tokens unstaked successfully!");
      queryClient.invalidateQueries({ queryKey: ["staker"] });
      queryClient.invalidateQueries({ queryKey: ["collector"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <LoadingSkeleton />;

  if (staker && staker.isActive) {
    const accColor = staker.accuracyRate > 0.8 ? "text-primary" : staker.accuracyRate > 0.6 ? "text-warning" : "text-destructive";
    const accPct = Math.round(staker.accuracyRate * 100);

    return (
      <motion.div className="glass-card p-6" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <div className="flex items-center gap-2 mb-4">
          <Shield className="text-primary" size={20} />
          <h3 className="font-heading font-bold text-lg">My Staking Position</h3>
        </div>

        <div className="text-center mb-6">
          <div className="text-4xl font-heading font-bold text-primary mb-1">⬡ {staker.stakedAmount}</div>
          <div className="text-xs text-muted-foreground">CLAIM Staked</div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="glass-card p-3 text-center">
            <div className={`text-xl font-bold ${accColor}`}>{accPct}%</div>
            <div className="text-xs text-muted-foreground">Accuracy</div>
          </div>
          <div className="glass-card p-3 text-center">
            <div className="text-xl font-bold">{staker.totalReviews}</div>
            <div className="text-xs text-muted-foreground">Reviews</div>
          </div>
          <div className="glass-card p-3 text-center">
            <div className="text-xl font-bold text-primary">+{staker.totalRewardsEarned}</div>
            <div className="text-xs text-muted-foreground">Earned</div>
          </div>
          <div className="glass-card p-3 text-center">
            <div className="text-xl font-bold text-destructive">-{staker.totalSlashed}</div>
            <div className="text-xs text-muted-foreground">Slashed</div>
          </div>
        </div>

        <button
          onClick={() => unstakeMutation.mutate()}
          disabled={unstakeMutation.isPending}
          className="w-full px-4 py-2.5 rounded-xl text-sm font-medium border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors"
        >
          {unstakeMutation.isPending ? "Unstaking..." : "Unstake All"}
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div className="glass-card p-6" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
      <div className="flex items-center gap-2 mb-4">
        <Shield className="text-muted-foreground" size={20} />
        <h3 className="font-heading font-bold text-lg">Start Staking</h3>
      </div>

      <div className="rounded-xl p-4 mb-6 text-sm" style={{ background: "rgba(0,255,136,0.05)", border: "1px solid rgba(0,255,136,0.15)" }}>
        <p className="mb-2"><strong>How it works:</strong></p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li>• Stake CLAIM tokens to become a verifier</li>
          <li>• Review waste reports submitted by collectors</li>
          <li>• Earn <span className="text-primary font-bold">5%</span> of approved report rewards</li>
          <li>• Lose <span className="text-destructive font-bold">10%</span> of stake if you approve fraud</li>
        </ul>
      </div>

      <div className="mb-4">
        <label className="text-sm text-muted-foreground mb-1 block">Amount to Stake</label>
        <input
          type="number"
          min={1}
          className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
          value={stakeAmount}
          onChange={(e) => setStakeAmount(+e.target.value)}
        />
      </div>

      <button
        onClick={() => stakeMutation.mutate()}
        disabled={stakeMutation.isPending || stakeAmount < 1}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        <Coins size={16} />
        {stakeMutation.isPending ? "Staking..." : `Stake ${stakeAmount} CLAIM`}
      </button>
    </motion.div>
  );
}

function PendingReports() {
  const { collector, isLoggedIn } = useCollector();
  const queryClient = useQueryClient();

  const { data: pending, isLoading } = useQuery({
    queryKey: ["pendingReports"],
    queryFn: getPendingReports,
    refetchInterval: 10000,
  });

  const { data: staker } = useQuery({
    queryKey: ["staker", collector?.id],
    queryFn: () => getStaker(collector!.id).catch(() => null),
    enabled: isLoggedIn,
    retry: false,
  });

  if (isLoading) return <LoadingSkeleton />;

  return (
    <div>
      <h3 className="font-heading font-bold text-lg mb-4">Reports Awaiting Review</h3>
      {(!pending || pending.length === 0) ? (
        <div className="glass-card p-8 text-center">
          <Eye className="mx-auto text-muted-foreground mb-3" size={40} />
          <p className="text-muted-foreground text-sm">No reports pending review right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map((report) => (
            <PendingReportCard
              key={report.id}
              report={report}
              staker={staker}
              currentCollectorId={collector?.id}
              onReviewed={() => {
                queryClient.invalidateQueries({ queryKey: ["pendingReports"] });
                queryClient.invalidateQueries({ queryKey: ["staker"] });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PendingReportCard({
  report, staker, currentCollectorId, onReviewed
}: {
  report: WasteReport;
  staker: Staker | null | undefined;
  currentCollectorId?: string;
  onReviewed: () => void;
}) {
  const [reason, setReason] = useState("");
  const [showReview, setShowReview] = useState(false);

  const reviewMutation = useMutation({
    mutationFn: (decision: "approve" | "reject") =>
      submitReview(report.id, { reviewerCollectorId: currentCollectorId!, decision, reason }),
    onSuccess: () => {
      toast.success("Review submitted on-chain! ✅");
      onReviewed();
      setShowReview(false);
      setReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totalWeight = report.approveWeight + report.rejectWeight;
  const approvePct = totalWeight > 0 ? Math.round((report.approveWeight / totalWeight) * 100) : 50;
  const isOwnReport = report.collectorId === currentCollectorId;
  const alreadyReviewed = report.reviews?.some((r) => r.collectorId === currentCollectorId);
  const canReview = !!currentCollectorId && !isOwnReport && !alreadyReviewed;

  return (
    <motion.div className="glass-card p-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className="text-sm font-medium">{report.location.neighborhood}</span>
          <span className="text-xs text-muted-foreground ml-2">
            by {report.collectorAccountId.slice(0, 10)}…
          </span>
        </div>
        <span className="text-xs px-2 py-1 rounded-full bg-warning/20 text-warning font-medium">
          {report.reviews?.length || 0}/1 reviews
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs block">Weight</span>
          <span className="font-bold">{report.wasteWeightKg} kg</span>
        </div>
        <div>
          <span className="text-muted-foreground text-xs block">Type</span>
          <span className="capitalize">{report.wasteType}</span>
        </div>
        <div>
          <span className="text-muted-foreground text-xs block">Reward</span>
          <span className="text-primary font-bold">{report.claimAwarded} CLAIM</span>
        </div>
      </div>

      {report.videoUrl && (
        <a
          href={report.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm text-primary mb-3 hover:underline"
        >
          <Eye size={14} /> Watch Video ↗
        </a>
      )}

      <div className="text-xs font-mono text-muted-foreground mb-3 truncate">
        Hash: {report.videoHash}
      </div>

      {/* Review progress bar */}
      <div className="w-full h-2 rounded-full overflow-hidden bg-muted mb-2 flex">
        <div className="h-full bg-primary transition-all" style={{ width: `${approvePct}%` }} />
        <div className="h-full bg-destructive transition-all" style={{ width: `${100 - approvePct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mb-3">
        <span>{report.approveWeight} approve weight</span>
        <span>{report.rejectWeight} reject weight</span>
      </div>

      {canReview && !showReview && (
        <button onClick={() => setShowReview(true)} className="btn-secondary w-full text-sm py-2">
          Review This Report
        </button>
      )}

      {canReview && showReview && (
        <div className="space-y-3 mt-2">
          <textarea
            className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors min-h-[80px] resize-none"
            placeholder="Reason for your decision..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex gap-3">
            <button
              onClick={() => reviewMutation.mutate("approve")}
              disabled={!reason || reviewMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 transition-colors"
            >
              <CheckCircle size={16} /> Approve
            </button>
            <button
              onClick={() => reviewMutation.mutate("reject")}
              disabled={!reason || reviewMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30 transition-colors"
            >
              <XCircle size={16} /> Reject
            </button>
          </div>
        </div>
      )}

      {isOwnReport && (
        <div className="text-xs text-muted-foreground text-center py-2">Your report — cannot self-review</div>
      )}
      {alreadyReviewed && !isOwnReport && (
        <div className="text-xs text-primary text-center py-2">✓ You've already reviewed this report</div>
      )}
    </motion.div>
  );
}

function StakerLeaderboard() {
  const { data: stakers, isLoading } = useQuery({
    queryKey: ["activeStakers"],
    queryFn: getActiveStakers,
  });

  if (isLoading) return <LoadingSkeleton />;
  if (!stakers || stakers.length === 0) return null;

  const sorted = [...stakers].sort((a, b) => b.stakedAmount - a.stakedAmount);

  return (
    <motion.div className="glass-card overflow-hidden" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <div className="px-5 py-4 border-b border-border">
        <h3 className="font-heading font-bold text-lg flex items-center gap-2">
          <TrendingUp size={18} className="text-primary" /> Active Stakers
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-5 py-3 font-medium">#</th>
              <th className="px-5 py-3 font-medium">Account</th>
              <th className="px-5 py-3 font-medium">Staked</th>
              <th className="px-5 py-3 font-medium">Accuracy</th>
              <th className="px-5 py-3 font-medium">Reviews</th>
              <th className="px-5 py-3 font-medium">Earned</th>
              <th className="px-5 py-3 font-medium">Slashed</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, i) => {
              const accColor = s.accuracyRate > 0.8 ? "text-primary" : s.accuracyRate > 0.6 ? "text-warning" : "text-destructive";
              return (
                <tr key={s.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                  <td className="px-5 py-3 font-bold">{i + 1}</td>
                  <td className="px-5 py-3 font-mono text-xs">{s.collectorAccountId}</td>
                  <td className="px-5 py-3"><span className="text-primary font-bold">⬡ {s.stakedAmount}</span></td>
                  <td className="px-5 py-3"><span className={`font-bold ${accColor}`}>{Math.round(s.accuracyRate * 100)}%</span></td>
                  <td className="px-5 py-3">{s.totalReviews}</td>
                  <td className="px-5 py-3 text-primary">+{s.totalRewardsEarned}</td>
                  <td className="px-5 py-3 text-destructive">-{s.totalSlashed}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
