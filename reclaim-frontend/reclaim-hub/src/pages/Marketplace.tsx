import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import toast from "react-hot-toast";
import { getActiveListings, purchaseListing, type Listing } from "@/api/client";
import ListingCard from "@/components/ListingCard";
import Modal from "@/components/Modal";
import LoadingSkeleton from "@/components/LoadingSkeleton";

export default function Marketplace() {
  const queryClient = useQueryClient();
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [form, setForm] = useState({ buyerName: "", csrCompanyName: "" });

  const { data: listings, isLoading } = useQuery({
    queryKey: ["activeListings"],
    queryFn: getActiveListings,
    refetchInterval: 15000,
  });

  const mutation = useMutation({
    mutationFn: () => purchaseListing(selectedListing!.id, form),
    onSuccess: () => {
      toast.success("Purchase complete! Certificate issued on Hedera.");
      queryClient.invalidateQueries({ queryKey: ["activeListings"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      setSelectedListing(null);
      setForm({ buyerName: "", csrCompanyName: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen pt-20 px-4 md:px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-heading font-bold text-3xl md:text-4xl mb-2">Carbon Credit <span className="text-gradient">Marketplace</span></h1>
          <p className="text-muted-foreground">Purchase CLAIM tokens and receive an immutable sustainability certificate on Hedera</p>
        </motion.div>

        {isLoading ? (
          <LoadingSkeleton />
        ) : listings && listings.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} showPurchase onPurchase={setSelectedListing} />
            ))}
          </div>
        ) : (
          <div className="glass-card p-12 text-center">
            <ShoppingCart className="mx-auto text-muted-foreground mb-4" size={48} />
            <h3 className="font-heading font-bold text-lg mb-2">No Active Listings</h3>
            <p className="text-muted-foreground text-sm">Check back soon for available CLAIM token listings.</p>
          </div>
        )}
      </div>

      {/* Purchase Modal */}
      <Modal open={!!selectedListing} onClose={() => setSelectedListing(null)} title="Purchase Carbon Credits">
        {selectedListing && (
          <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
            <div className="glass-card p-4 text-center mb-4">
              <div className="text-2xl font-heading font-bold text-primary mb-1">{selectedListing.amount} CLAIM</div>
              <div className="text-sm text-muted-foreground">for {selectedListing.totalPriceHbar} HBAR</div>
            </div>
            <input className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors" placeholder="Buyer Name" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} required />
            <input className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors" placeholder="CSR Company Name" value={form.csrCompanyName} onChange={(e) => setForm({ ...form, csrCompanyName: e.target.value })} required />
            <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
              {mutation.isPending ? "Processing on Hedera..." : "Complete Purchase"}
            </button>
            <p className="text-xs text-muted-foreground text-center">A sustainability certificate will be issued on HCS upon purchase.</p>
          </form>
        )}
      </Modal>
    </div>
  );
}
