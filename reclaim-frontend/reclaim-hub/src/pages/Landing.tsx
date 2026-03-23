import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Leaf, Users, Shield, FileText, Coins, Vote, Award, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getAllReports, getAllProposals, getAllListings } from "@/api/client";
import StatCard from "@/components/StatCard";
import ReportCard from "@/components/ReportCard";
import HashscanLink from "@/components/HashscanLink";

const HEDERA_IDS = [
  { label: "CLAIM Token", id: "0.0.8349806", type: "token" as const },
  { label: "Reports Topic", id: "0.0.8349807", type: "topic" as const },
  { label: "Governance Topic", id: "0.0.8349809", type: "topic" as const },
  { label: "Certificates Topic", id: "0.0.8349810", type: "topic" as const },
];

export default function Landing() {
  const { data: reports } = useQuery({ queryKey: ["reports"], queryFn: getAllReports, refetchInterval: 20000 });
  const { data: proposals } = useQuery({ queryKey: ["proposals"], queryFn: getAllProposals });
  const { data: listings } = useQuery({ queryKey: ["listings"], queryFn: getAllListings });

  const totalClaim = reports?.reduce((s, r) => s + r.claimAwarded, 0) || 0;
  const activeProposals = proposals?.filter((p) => p.status === "active").length || 0;
  const certs = listings?.filter((l) => l.status === "sold").length || 0;

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden grid-bg">
        {/* Animated gradient bg */}
        <div
          className="absolute inset-0 animate-gradient-shift opacity-30"
          style={{
            background: "radial-gradient(ellipse at 30% 50%, rgba(0,255,136,0.12) 0%, transparent 60%), radial-gradient(ellipse at 70% 50%, rgba(0,212,255,0.08) 0%, transparent 60%)",
            backgroundSize: "200% 200%",
          }}
        />
        <div className="relative z-10 text-center max-w-4xl mx-auto">
          <motion.h1
            className="font-heading font-extrabold text-5xl md:text-7xl leading-tight mb-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            Every Kilogram
            <br />
            <span className="text-gradient">Counts</span> On-Chain.
          </motion.h1>
          <motion.p
            className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            ReClaim turns waste collection into a verifiable financial asset. Earn CLAIM tokens. Fund communities. Prove sustainability — on Hedera Hashgraph.
          </motion.p>
          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <Link to="/dashboard" className="btn-primary flex items-center gap-2">
              Start Collecting <ArrowRight size={18} />
            </Link>
            <Link to="/marketplace" className="btn-secondary flex items-center gap-2">
              Buy Carbon Credits
            </Link>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            <HashscanLink type="token" id="0.0.8349806" label="CLAIM Token: 0.0.8349806 ↗" className="font-mono text-sm" />
          </motion.div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="py-16 px-6 border-y border-border">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          <StatCard label="Total Waste Reports" value={reports?.length || 0} icon={<FileText size={28} />} delay={0} />
          <StatCard label="Total CLAIM Minted" value={totalClaim} icon={<Coins size={28} />} delay={0.1} />
          <StatCard label="Active Proposals" value={activeProposals} icon={<Vote size={28} />} delay={0.2} />
          <StatCard label="Certificates Issued" value={certs} icon={<Award size={28} />} delay={0.3} />
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading font-bold text-3xl md:text-4xl text-center mb-12">
            How It <span className="text-gradient">Works</span>
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Leaf size={32} />, title: "Collect", desc: "Collect waste, submit a report. Every kilogram earns CLAIM tokens instantly minted on Hedera." },
              { icon: <Users size={32} />, title: "Govern", desc: "Use your CLAIM tokens to vote on community recycling proposals. Democracy, weighted by contribution." },
              { icon: <Shield size={32} />, title: "Certify", desc: "Corporations buy and burn CLAIM tokens. An immutable HCS certificate proves their sustainability spend." },
            ].map((card, i) => (
              <motion.div
                key={card.title}
                className="glass-card p-8 text-center"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
              >
                <div className="flex justify-center mb-4 text-primary">{card.icon}</div>
                <h3 className="font-heading font-bold text-xl mb-3">{card.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{card.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Live activity */}
      <section className="py-20 px-6 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-heading font-bold text-3xl text-center mb-10">
            Live <span className="text-gradient">On-Chain</span> Activity
          </h2>
          <div className="space-y-4">
            {reports?.slice(0, 5).map((r, i) => (
              <ReportCard key={r.id} report={r} index={i} />
            ))}
            {(!reports || reports.length === 0) && (
              <p className="text-center text-muted-foreground py-8">No reports yet. Be the first to collect!</p>
            )}
          </div>
        </div>
      </section>

      {/* Trust banner */}
      <section className="py-16 px-6 border-t border-border" style={{ background: "rgba(255,255,255,0.02)" }}>
        <div className="max-w-5xl mx-auto text-center">
          <h3 className="font-heading font-bold text-xl mb-8 text-muted-foreground">Powered by Hedera Hashgraph</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {HEDERA_IDS.map((h) => (
              <div key={h.id} className="glass-card p-4">
                <div className="text-xs text-muted-foreground mb-1">{h.label}</div>
                <HashscanLink type={h.type} id={h.id} label={h.id} className="text-xs" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
