import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useCollector } from "@/context/CollectorContext";
import { getAllProposals, createProposal } from "@/api/client";
import ProposalCard from "@/components/ProposalCard";
import LoadingSkeleton from "@/components/LoadingSkeleton";

const filters = ["All", "Active", "Passed", "Rejected"];

export default function Governance() {
  const { collector, isLoggedIn } = useCollector();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState({ title: "", neighborhood: "", description: "" });

  const { data: proposals, isLoading } = useQuery({
    queryKey: ["proposals"],
    queryFn: getAllProposals,
    refetchInterval: 15000,
  });

  const mutation = useMutation({
    mutationFn: () => createProposal({ collectorId: collector!.id, ...form }),
    onSuccess: () => {
      toast.success("Proposal created on Hedera!");
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
      setForm({ title: "", neighborhood: "", description: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = proposals?.filter((p) => filter === "All" || p.status.toLowerCase() === filter.toLowerCase()) || [];

  return (
    <div className="min-h-screen pt-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div className="mb-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2">Community <span className="text-gradient">Governance</span></h1>
          <p className="text-muted-foreground">Vote with your CLAIM tokens on recycling proposals</p>
          {proposals && (
            <div className="flex gap-4 mt-4 text-sm">
              <span className="text-muted-foreground">{proposals.length} total proposals</span>
              <span className="text-primary">{proposals.reduce((s, p) => s + p.votesFor + p.votesAgainst, 0)} CLAIM voting power used</span>
            </div>
          )}
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Proposals */}
          <div className="flex-1 lg:w-[60%]">
            <div className="flex gap-2 mb-6">
              {filters.map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground"}`}>
                  {f}
                </button>
              ))}
            </div>
            {isLoading ? (
              <LoadingSkeleton />
            ) : (
              <div className="space-y-4">
                {filtered.map((p) => (
                  <ProposalCard key={p.id} proposal={p} onVoted={() => queryClient.invalidateQueries({ queryKey: ["proposals"] })} />
                ))}
                {filtered.length === 0 && (
                  <div className="glass-card p-8 text-center text-muted-foreground">No proposals found.</div>
                )}
              </div>
            )}
          </div>

          {/* Create Proposal */}
          <div className="lg:w-[40%]">
            <motion.div className="glass-card p-6 sticky top-24" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <h3 className="font-heading font-bold text-lg mb-4">Create Proposal</h3>
              {!isLoggedIn ? (
                <p className="text-muted-foreground text-sm">Connect as a collector to create proposals.</p>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
                  <input className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors" placeholder="Proposal Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  <input className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors" placeholder="Neighborhood" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} required />
                  <textarea className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors min-h-[120px] resize-none" placeholder="Describe the proposal (min 50 chars)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} minLength={50} required />
                  <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
                    {mutation.isPending ? "Submitting to Hedera..." : "Create Proposal"}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
