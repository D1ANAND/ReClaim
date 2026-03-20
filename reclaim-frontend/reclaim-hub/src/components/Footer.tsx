import { Leaf } from "lucide-react";
import HashscanLink from "./HashscanLink";

export default function Footer() {
  return (
    <footer className="border-t border-border py-12 px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <Leaf className="text-primary" size={20} />
          <span className="font-heading font-bold text-foreground">ReClaim</span>
          <span className="text-muted-foreground text-sm ml-2">Waste-to-Earn on Hedera</span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <HashscanLink type="token" id="0.0.8349806" label="CLAIM Token" />
          <span className="text-muted-foreground">|</span>
          <span className="text-muted-foreground">Hedera Hello Future Apex 2026</span>
        </div>
      </div>
    </footer>
  );
}
