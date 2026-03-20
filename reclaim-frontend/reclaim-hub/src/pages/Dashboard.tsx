import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Leaf, Cpu, Recycle, Package, CheckCircle, XCircle, ExternalLink, Plus, Clock, AlertTriangle, Eye } from "lucide-react";
import toast from "react-hot-toast";
import { useCollector } from "@/context/CollectorContext";
import {
  getCollector, getReportsByCollector, submitReport, getAllListings,
  type WasteReport, type Listing
} from "@/api/client";
import HashscanLink from "@/components/HashscanLink";
import Modal from "@/components/Modal";
import ListingCard from "@/components/ListingCard";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import CreateListingModal from "@/components/CreateListingModal";
import WalletConnectButton from "@/components/WalletConnectButton";
import { parseGoogleMapsLink, isShortUrl } from "@/lib/parseGoogleMapsLink";

const wasteTypes = [
  { value: "Plastic", icon: <Package size={24} />, label: "Plastic" },
  { value: "Organic", icon: <Leaf size={24} />, label: "Organic" },
  { value: "Electronic", icon: <Cpu size={24} />, label: "Electronic" },
  { value: "Mixed", icon: <Recycle size={24} />, label: "Mixed" },
];

export default function Dashboard() {
  const { isLoggedIn } = useCollector();

  if (!isLoggedIn) return <RegisterView />;
  return <DashboardView />;
}

function RegisterView() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-20">
      <motion.div className="glass-card p-8 w-full max-w-md text-center" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
          <Leaf className="text-primary" size={28} />
        </div>
        <h2 className="font-heading font-bold text-2xl mb-2">Welcome to ReClaim</h2>
        <p className="text-muted-foreground text-sm mb-6">Connect your wallet to start collecting waste and earning CLAIM tokens.</p>
        <WalletConnectButton className="w-full justify-center" />
      </motion.div>
    </div>
  );
}

function DashboardView() {
  const { collector } = useCollector();
  const [tab, setTab] = useState(0);
  const queryClient = useQueryClient();

  const { data: freshCollector } = useQuery({
    queryKey: ["collector", collector!.id],
    queryFn: () => getCollector(collector!.id),
    initialData: collector!,
  });

  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ["myReports", collector!.id],
    queryFn: () => getReportsByCollector(collector!.id),
  });

  const { data: allListings } = useQuery({
    queryKey: ["listings"],
    queryFn: getAllListings,
  });

  const myListings = allListings?.filter((l) => l.sellerId === collector!.id) || [];
  const totalKg = reports?.reduce((s, r) => s + r.wasteWeightKg, 0) || 0;
  const tabs = ["Submit Report", "My Reports", "My Listings"];

  return (
    <div className="min-h-screen pt-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <motion.aside className="w-full md:w-[280px] shrink-0 glass-card p-6" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-3">
              <span className="text-primary font-heading font-bold text-xl">
                {freshCollector.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
              </span>
            </div>
            <h3 className="font-heading font-bold text-lg">{freshCollector.name}</h3>
            <span className="font-mono text-primary text-xs mt-1">{freshCollector.accountId}</span>
          </div>
          <div className="border-t border-border pt-4 space-y-4">
            <div className="text-center">
              <div className="text-3xl font-heading font-bold text-primary">⬡ {freshCollector.totalClaimEarned}</div>
              <div className="text-xs text-muted-foreground">CLAIM Balance</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="glass-card p-3">
                <div className="text-lg font-bold">{freshCollector.totalReports}</div>
                <div className="text-xs text-muted-foreground">Reports</div>
              </div>
              <div className="glass-card p-3">
                <div className="text-lg font-bold">{totalKg}</div>
                <div className="text-xs text-muted-foreground">KG Collected</div>
              </div>
            </div>
            <div className="text-center pt-2">
              <HashscanLink type="account" id={freshCollector.accountId} label="View on HashScan ↗" className="text-xs" />
            </div>
          </div>
        </motion.aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          <div className="flex gap-2 mb-6">
            {tabs.map((t, i) => (
              <button key={t} onClick={() => setTab(i)} className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === i ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground"}`}>
                {t}
              </button>
            ))}
          </div>
          {tab === 0 && <SubmitReportTab />}
          {tab === 1 && (reportsLoading ? <LoadingSkeleton /> : <ReportsTab reports={reports || []} />)}
          {tab === 2 && <ListingsTab listings={myListings} />}
        </div>
      </div>
    </div>
  );
}

function SubmitReportTab() {
  const { collector } = useCollector();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    locationLink: "", neighborhood: "", wasteWeightKg: 5, wasteType: "Plastic", photoHash: "",
    videoUrl: "", videoTab: "youtube" as "youtube" | "drive",
  });
  const [successData, setSuccessData] = useState<WasteReport | null>(null);

  const parsed = useMemo(() => parseGoogleMapsLink(form.locationLink), [form.locationLink]);
  const isShort = useMemo(() => isShortUrl(form.locationLink), [form.locationLink]);

  const mutation = useMutation({
    mutationFn: () => submitReport({
      collectorId: collector!.id,
      lat: parsed!.lat,
      lng: parsed!.lng,
      neighborhood: form.neighborhood,
      wasteWeightKg: form.wasteWeightKg,
      wasteType: form.wasteType,
      videoUrl: form.videoUrl || undefined,
    }),
    onSuccess: (data) => {
      setSuccessData(data);
      queryClient.invalidateQueries({ queryKey: ["myReports"] });
      queryClient.invalidateQueries({ queryKey: ["collector"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetForm = () => {
    setForm({ locationLink: "", neighborhood: "", wasteWeightKg: 5, wasteType: "Plastic", photoHash: "", videoUrl: "", videoTab: "youtube" });
    setSuccessData(null);
  };

  return (
    <>
      <motion.div className="glass-card p-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h3 className="font-heading font-bold text-xl mb-6">Submit Waste Report</h3>
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-5">
          {/* Neighborhood */}
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Neighborhood</label>
            <input className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors" placeholder="e.g. Sector 4 Vaishali, Ghaziabad" value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} required />
          </div>

          {/* GPS Link */}
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Location (paste Google Maps link)</label>
            <input
              className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors font-mono"
              placeholder="https://maps.google.com/?q=28.6692,77.4538 or 28.6692,77.4538"
              value={form.locationLink}
              onChange={(e) => setForm({ ...form, locationLink: e.target.value })}
              required
            />
            <div className="mt-1 text-xs">
              {form.locationLink && parsed && (
                <span className="text-primary">✓ Parsed: {parsed.lat.toFixed(4)}°N, {parsed.lng.toFixed(4)}°E</span>
              )}
              {form.locationLink && !parsed && isShort && (
                <span className="text-warning">⚠️ Use the full Google Maps link, not the short URL</span>
              )}
              {form.locationLink && !parsed && !isShort && (
                <span className="text-destructive">✗ Could not parse coordinates</span>
              )}
            </div>
          </div>

          {/* Waste Weight */}
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Waste Weight: <span className="text-primary font-bold text-lg">{form.wasteWeightKg} kg</span></label>
            <input type="range" min={1} max={50} value={form.wasteWeightKg} onChange={(e) => setForm({ ...form, wasteWeightKg: +e.target.value })} className="w-full accent-primary" style={{ accentColor: "#00ff88" }} />
          </div>

          {/* Waste Type */}
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Waste Type</label>
            <div className="grid grid-cols-4 gap-3">
              {wasteTypes.map((wt) => (
                <button key={wt.value} type="button" onClick={() => setForm({ ...form, wasteType: wt.value })}
                  className={`glass-card p-4 flex flex-col items-center gap-2 text-sm transition-all ${form.wasteType === wt.value ? "!border-primary text-primary" : "text-muted-foreground"}`}
                  style={form.wasteType === wt.value ? { borderColor: "#00ff88", boxShadow: "0 0 20px rgba(0,255,136,0.15)" } : undefined}
                >
                  {wt.icon}
                  {wt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Video Proof */}
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Proof Video <span className="text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary ml-1">Optional but recommended</span></label>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => setForm({ ...form, videoTab: "youtube" })}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${form.videoTab === "youtube" ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground"}`}>
                YouTube Link
              </button>
              <button type="button" onClick={() => setForm({ ...form, videoTab: "drive" })}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${form.videoTab === "drive" ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground"}`}>
                Google Drive Link
              </button>
            </div>
            <input
              className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
              placeholder={form.videoTab === "youtube" ? "https://youtu.be/..." : "https://drive.google.com/file/..."}
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
            />
            <p className="text-xs text-muted-foreground mt-1">Upload a before/after video of your waste collection. Stakers will watch this to verify your report.</p>
            {form.videoUrl && (
              <p className="text-xs font-mono text-muted-foreground mt-1">Video Hash: <span className="text-primary">[auto-generated on submit]</span></p>
            )}
          </div>

          <button type="submit" disabled={mutation.isPending || !parsed} className="btn-primary w-full flex items-center justify-center gap-2 text-base">
            <Leaf size={18} />
            {mutation.isPending ? "Submitting to Hedera..." : "Submit Report & Await Review"}
          </button>
        </form>
      </motion.div>

      {/* Success Modal */}
      <Modal open={!!successData} onClose={resetForm} title="">
        {successData && (
          <div className="text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 rounded-full bg-warning/20 flex items-center justify-center mx-auto mb-4">
              <Clock size={40} className="text-warning" />
            </motion.div>
            <h3 className="font-heading font-bold text-2xl mb-2">Report Submitted!</h3>
            <p className="text-muted-foreground text-sm mb-2">Your report is now awaiting community review.</p>
            <p className="text-warning text-lg font-bold mb-6">Pending: +{successData.claimAwarded} CLAIM</p>
            <div className="flex flex-col gap-3">
              {successData.hcsTransactionId && (
                <a href={successData.hcsHashscanUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary flex items-center justify-center gap-2">
                  View HCS Proof <ExternalLink size={14} />
                </a>
              )}
              <button onClick={resetForm} className="btn-primary">Submit Another</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; text: string; icon: React.ReactNode; label: string }> = {
    pending_review: { bg: "bg-warning/20", text: "text-warning", icon: <Clock size={12} />, label: "Awaiting Staker Review" },
    approved: { bg: "bg-primary/20", text: "text-primary", icon: <CheckCircle size={12} />, label: "Verified On-Chain" },
    rejected: { bg: "bg-destructive/20", text: "text-destructive", icon: <XCircle size={12} />, label: "Rejected by Community" },
    disputed: { bg: "bg-orange-500/20", text: "text-orange-400", icon: <AlertTriangle size={12} />, label: "Under Investigation" },
    rewarded: { bg: "bg-primary/20", text: "text-primary", icon: <CheckCircle size={12} />, label: "Verified On-Chain" },
  };
  const s = styles[status] || styles.pending_review;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium ${s.bg} ${s.text}`}>
      {s.icon} {s.label}
    </span>
  );
}

function ReportsTab({ reports }: { reports: WasteReport[] }) {
  if (reports.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <Leaf className="mx-auto text-muted-foreground mb-4" size={48} />
        <h3 className="font-heading font-bold text-lg mb-2">No Reports Yet</h3>
        <p className="text-muted-foreground text-sm">Submit your first waste report to start earning CLAIM tokens.</p>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Neighborhood</th>
              <th className="px-5 py-3 font-medium">Weight</th>
              <th className="px-5 py-3 font-medium">Type</th>
              <th className="px-5 py-3 font-medium">CLAIM</th>
              <th className="px-5 py-3 font-medium">Proof</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                <td className="px-5 py-3">{new Date(r.submittedAt).toLocaleDateString()}</td>
                <td className="px-5 py-3">{r.location.neighborhood}</td>
                <td className="px-5 py-3">{r.wasteWeightKg} kg</td>
                <td className="px-5 py-3 capitalize">{r.wasteType}</td>
                <td className="px-5 py-3"><span className="text-primary font-bold">+{r.claimAwarded}</span></td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    {r.hcsTransactionId && <HashscanLink type="transaction" id={r.hcsTransactionId} label="↗" />}
                    {r.videoUrl && <a href={r.videoUrl} target="_blank" rel="noopener noreferrer" className="text-primary"><Eye size={14} /></a>}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={r.status} />
                  {r.status === "pending_review" && r.reviews && (
                    <div className="text-xs text-muted-foreground mt-1">{r.reviews.length}/1 reviews</div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ListingsTab({ listings }: { listings: Listing[] }) {
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-heading font-bold text-lg">My Listings</h3>
        <button onClick={() => setShowCreate(true)} className="btn-secondary text-sm py-2 px-4 flex items-center gap-2">
          <Plus size={16} /> Create New Listing
        </button>
      </div>
      {listings.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-foreground">You haven't created any listings yet.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
        </div>
      )}
      <CreateListingModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
