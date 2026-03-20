import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Leaf, LogOut, ChevronDown, Menu, X } from "lucide-react";
import { useCollector } from "@/context/CollectorContext";
import { AnimatePresence, motion } from "framer-motion";
import WalletConnectButton from "@/components/WalletConnectButton";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/staking", label: "Staking" },
  { to: "/governance", label: "Governance" },
  { to: "/marketplace", label: "Marketplace" },
];

export default function Navbar({ onConnectClick }: { onConnectClick?: () => void }) {
  const { collector, isLoggedIn, logout } = useCollector();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 navbar-blur border-b border-border h-16 flex items-center px-6">
      <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
        {/* Left */}
        <Link to="/" className="flex items-center gap-2">
          <Leaf className="text-primary" size={24} />
          <span className="font-heading font-bold text-lg text-foreground">ReClaim</span>
        </Link>

        {/* Center - Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`text-sm font-medium transition-colors relative pb-1 ${
                location.pathname === l.to ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {l.label}
              {location.pathname === l.to && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </Link>
          ))}
        </div>

        {/* Right */}
        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn && collector ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 glass-card px-4 py-2 text-sm"
              >
                <span className="text-primary font-mono font-bold">⬡ {collector.totalClaimEarned}</span>
                <span className="text-muted-foreground">CLAIM</span>
                <span className="text-foreground ml-1">{collector.name}</span>
                <ChevronDown size={14} className="text-muted-foreground" />
              </button>
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    className="absolute right-0 top-full mt-2 glass-card p-2 min-w-[160px]"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                  >
                    <button
                      onClick={() => { logout(); setDropdownOpen(false); }}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                    >
                      <LogOut size={14} /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <WalletConnectButton />
          )}
        </div>

        {/* Mobile menu toggle */}
        <button className="md:hidden text-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="absolute top-16 left-0 right-0 navbar-blur border-b border-border p-4 md:hidden flex flex-col gap-3"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium px-3 py-2 rounded-lg ${
                  location.pathname === l.to ? "text-primary bg-primary/10" : "text-muted-foreground"
                }`}
              >
                {l.label}
              </Link>
            ))}
            {!isLoggedIn && (
              <div className="mt-2">
                <WalletConnectButton />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
