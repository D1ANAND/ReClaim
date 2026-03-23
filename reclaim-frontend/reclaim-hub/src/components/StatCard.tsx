import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface Props {
  label: string;
  value: number | string;
  icon: ReactNode;
  delay?: number;
}

export default function StatCard({ label, value, icon, delay = 0 }: Props) {
  return (
    <motion.div
      className="glass-card p-6 text-center"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.5 }}
    >
      <div className="flex justify-center mb-3 text-primary">{icon}</div>
      <div className="text-3xl font-heading font-bold text-foreground">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
    </motion.div>
  );
}
