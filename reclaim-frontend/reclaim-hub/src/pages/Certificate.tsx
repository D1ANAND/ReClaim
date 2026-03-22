import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Award, CheckCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import HashscanLink from "@/components/HashscanLink";
import { getAllListings } from "@/api/client";

export default function Certificate() {
  const [params] = useSearchParams();
  const txId = params.get("tx");

  const { data: listings } = useQuery({ queryKey: ["listings"], queryFn: getAllListings });
  const listing = listings?.find((l) => l.purchaseHcsTransactionId === txId);

  if (!listing) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center px-6">
        <div className="glass-card p-12 text-center max-w-md">
          <Award className="mx-auto text-muted-foreground mb-4" size={48} />
          <h2 className="font-heading font-bold text-xl mb-2">Certificate Not Found</h2>
          <p className="text-muted-foreground text-sm">Provide a valid transaction ID via ?tx= parameter.</p>
        </div>
      </div>
    );
  }

  const certUrl = listing.certificateHashscanUrl || `https://hashscan.io/testnet/transaction/${txId}`;

  return (
    <div className="min-h-screen pt-20 flex items-center justify-center px-6">
      <motion.div
        className="glass-card p-10 max-w-lg w-full text-center"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={32} className="text-primary" />
        </div>
        <h1 className="font-heading font-bold text-2xl mb-2">Sustainability Certificate</h1>
        <p className="text-muted-foreground text-sm mb-6">Immutably recorded on Hedera Consensus Service</p>
        <div className="glass-card p-6 mb-6 space-y-3 text-left">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Company</span>
            <span className="font-bold">{listing.csrCompanyName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Buyer</span>
            <span>{listing.buyerName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">CLAIM Burned</span>
            <span className="text-primary font-bold">{listing.amount}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Date</span>
            <span>{listing.soldAt ? new Date(listing.soldAt).toLocaleDateString() : "—"}</span>
          </div>
        </div>
        <div className="flex justify-center mb-6">
          <div className="p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.9)" }}>
            <QRCodeSVG value={certUrl} size={120} />
          </div>
        </div>
        <HashscanLink type="transaction" id={txId || ""} label="View on HashScan ↗" />
      </motion.div>
    </div>
  );
}
