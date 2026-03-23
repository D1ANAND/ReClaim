import { motion } from "framer-motion";
import { Leaf, Cpu, Recycle, Package } from "lucide-react";
import HashscanLink from "./HashscanLink";
import type { WasteReport } from "@/api/client";

const wasteIcons: Record<string, React.ReactNode> = {
  Plastic: <Package size={18} />,
  Organic: <Leaf size={18} />,
  Electronic: <Cpu size={18} />,
  Mixed: <Recycle size={18} />,
};

export default function ReportCard({ report, index = 0 }: { report: WasteReport; index?: number }) {
  return (
    <motion.div
      className="glass-card p-5"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-foreground">{report.location.neighborhood}</span>
        <span className="flex items-center gap-1 text-primary text-sm">
          {wasteIcons[report.wasteType] || <Recycle size={18} />}
          {report.wasteType}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-sm">{report.wasteWeightKg} kg collected</span>
        <span className="text-primary font-bold text-sm">+{report.claimAwarded} CLAIM</span>
      </div>
      {report.hcsHashscanUrl && (
        <div className="mt-2">
          <HashscanLink type="transaction" id={report.hcsTransactionId} label="View on HashScan ↗" />
        </div>
      )}
    </motion.div>
  );
}
