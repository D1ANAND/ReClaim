import { ExternalLink } from "lucide-react";

const HASHSCAN_BASE = "https://hashscan.io/testnet/";

interface Props {
  type?: "transaction" | "account" | "token" | "topic";
  id: string;
  label?: string;
  className?: string;
}

export default function HashscanLink({ type = "transaction", id, label, className = "" }: Props) {
  const url = `${HASHSCAN_BASE}${type}/${id}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-primary hover:underline font-mono text-sm transition-colors ${className}`}
    >
      {label || id}
      <ExternalLink size={13} />
    </a>
  );
}
