import { motion } from "framer-motion";
import { ShoppingCart, Award } from "lucide-react";
import HashscanLink from "./HashscanLink";
import type { Listing } from "@/api/client";

const statusColors: Record<string, string> = {
  active: "bg-warning/20 text-warning",
  sold: "bg-primary/20 text-primary",
};

interface Props {
  listing: Listing;
  onPurchase?: (listing: Listing) => void;
  showPurchase?: boolean;
}

export default function ListingCard({ listing, onPurchase, showPurchase }: Props) {
  return (
    <motion.div
      className="glass-card p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl font-heading font-bold text-foreground">{listing.amount} <span className="text-primary text-lg">CLAIM</span></span>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${statusColors[listing.status] || statusColors.active}`}>
          {listing.status}
        </span>
      </div>
      <div className="space-y-2 text-sm text-muted-foreground mb-4">
        <div className="flex justify-between">
          <span>Price per token</span>
          <span className="text-foreground">{listing.pricePerTokenHbar} HBAR</span>
        </div>
        <div className="flex justify-between">
          <span>Total price</span>
          <span className="text-foreground font-bold">{listing.totalPriceHbar} HBAR</span>
        </div>
      </div>
      {listing.status === "active" && showPurchase && (
        <button onClick={() => onPurchase?.(listing)} className="btn-primary w-full flex items-center justify-center gap-2 text-sm">
          <ShoppingCart size={16} /> Purchase Credits
        </button>
      )}
      {listing.status === "sold" && listing.certificateHashscanUrl && (
        <div className="flex items-center gap-2 mt-2">
          <Award size={16} className="text-primary" />
          <HashscanLink type="transaction" id={listing.purchaseHcsTransactionId || ""} label="View Certificate ↗" />
        </div>
      )}
    </motion.div>
  );
}
