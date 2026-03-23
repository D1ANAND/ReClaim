import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, X, CheckCircle, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useCollector } from "@/context/CollectorContext";
import { getAllCollectors, registerCollector, fundCollector } from "@/api/client";

interface Props {
  className?: string;
}

export default function WalletConnectButton({ className = "" }: Props) {
  const { setCollector } = useCollector();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"choose" | "metamask-hedera" | "register">("choose");
  const [ethAddress, setEthAddress] = useState("");
  const [accountId, setAccountId] = useState("");
  const [regName, setRegName] = useState("");
  const [regNeighborhood, setRegNeighborhood] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLookupAndConnect = async (accId: string) => {
    const trimmed = accId.trim();
    if (!trimmed || !trimmed.match(/^0\.0\.\d+$/)) {
      toast.error("Enter a valid Hedera Account ID (e.g. 0.0.12345)");
      return;
    }
    setLoading(true);
    try {
      const collectors = await getAllCollectors();
      const existing = collectors.find((c) => c.accountId === trimmed);
      if (existing) {
        setCollector(existing);
        toast.success(`Welcome back, ${existing.name}! 🌿`);
        // Auto-fund operator in background
        fundCollector(existing.id).then((res) => {
          if (res.funded) {
            toast.success(`🎁 Auto-funded 200 CLAIM for demo!`);
            // Refresh collector data
            getAllCollectors().then((all) => {
              const updated = all.find((c) => c.id === existing.id);
              if (updated) setCollector(updated);
            });
          }
        }).catch(() => {});
        setOpen(false);
        resetState();
      } else {
        setAccountId(trimmed);
        setMode("register");
      }
    } catch (err: any) {
      toast.error(err.message || "Connection failed");
    } finally {
      setLoading(false);
    }
  };

  /* ── HashPack ── */
  const handleHashPackConnect = async () => {
    setLoading(true);
    try {
      const hp = (window as any).hashpack;
      if (!hp) {
        toast.error("HashPack extension not found. Install it from hashpack.app or use MetaMask.");
        return;
      }
      const init = await hp.init({ name: "ReClaim", description: "Waste-to-Earn", icon: "" });
      const result = await hp.connect({ network: "testnet", dappMetadata: init });
      if (result?.accountIds?.[0]) {
        await handleLookupAndConnect(result.accountIds[0]);
      } else {
        toast.error("Could not get account from HashPack.");
      }
    } catch {
      toast.error("HashPack connection failed. Try MetaMask instead.");
    } finally {
      setLoading(false);
    }
  };

  /* ── MetaMask ── */
  const handleMetaMaskConnect = async () => {
    const ethereum = (window as any).ethereum;
    if (!ethereum) {
      toast.error("MetaMask extension not detected. Install it from metamask.io");
      return;
    }
    setLoading(true);
    try {
      const accounts: string[] = await ethereum.request({ method: "eth_requestAccounts" });
      if (accounts && accounts[0]) {
        setEthAddress(accounts[0]);
        toast.success("MetaMask connected!");
        setMode("metamask-hedera");
      } else {
        toast.error("No account returned from MetaMask.");
      }
    } catch (err: any) {
      if (err.code === 4001) {
        toast.error("MetaMask connection rejected.");
      } else {
        toast.error("MetaMask connection failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regNeighborhood.trim()) return;
    setLoading(true);
    try {
      const collector = await registerCollector({
        name: regName.trim(),
        location: regNeighborhood.trim(),
        accountId,
        accountPrivKey: "",
      });
      setCollector(collector);
      toast.success(`Registered & connected, ${collector.name}! 🌿`);
      setOpen(false);
      resetState();
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setMode("choose");
    setAccountId("");
    setEthAddress("");
    setRegName("");
    setRegNeighborhood("");
  };

  const hasMetaMask = typeof (window as any).ethereum !== "undefined";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`btn-secondary text-sm py-2 px-5 flex items-center gap-2 ${className}`}
      >
        <Wallet size={16} />
        Connect Wallet
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { setOpen(false); resetState(); }}
          >
            <motion.div
              className="glass-card p-8 w-full max-w-md relative"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => { setOpen(false); resetState(); }}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <X size={18} />
              </button>

              {/* ── Wallet selector ── */}
              {mode === "choose" && (
                <div>
                  <h2 className="font-heading font-bold text-xl mb-1">Connect to ReClaim</h2>
                  <p className="text-muted-foreground text-sm mb-6">Select your wallet to continue</p>

                  <div className="space-y-3">
                    {/* HashPack */}
                    <button
                      onClick={handleHashPackConnect}
                      disabled={loading}
                      className="w-full glass-card p-4 flex items-center gap-4 hover:border-purple-400/50 transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center shrink-0">
                        <Wallet size={20} className="text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-sm">HashPack</div>
                        <div className="text-xs text-muted-foreground mt-0.5">Native Hedera wallet</div>
                      </div>
                    </button>

                    {/* MetaMask */}
                    <button
                      onClick={handleMetaMaskConnect}
                      disabled={loading}
                      className="w-full glass-card p-4 flex items-center gap-4 hover:border-orange-400/50 transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center shrink-0">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M21.3 2L13.1 8.2L14.6 4.5L21.3 2Z" fill="#E17726"/>
                          <path d="M2.7 2L10.8 8.3L9.4 4.5L2.7 2Z" fill="#E27625"/>
                          <path d="M18.4 16.8L16.3 20.1L20.9 21.4L22.2 16.9L18.4 16.8Z" fill="#E27625"/>
                          <path d="M1.8 16.9L3.1 21.4L7.7 20.1L5.6 16.8L1.8 16.9Z" fill="#E27625"/>
                          <path d="M7.5 10.7L6.2 12.6L10.8 12.8L10.6 7.8L7.5 10.7Z" fill="#E27625"/>
                          <path d="M16.5 10.7L13.3 7.7L13.2 12.8L17.8 12.6L16.5 10.7Z" fill="#E27625"/>
                          <path d="M7.7 20.1L10.5 18.7L8.1 17L7.7 20.1Z" fill="#E27625"/>
                          <path d="M13.5 18.7L16.3 20.1L15.9 17L13.5 18.7Z" fill="#E27625"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-sm flex items-center gap-2">
                          MetaMask
                          {hasMetaMask
                            ? <span className="text-xs text-primary flex items-center gap-1"><CheckCircle size={11} /> Detected</span>
                            : <span className="text-xs text-muted-foreground flex items-center gap-1"><AlertCircle size={11} /> Not installed</span>
                          }
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">Connect via MetaMask + Hedera Account ID</div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* ── MetaMask connected → ask for Hedera Account ID ── */}
              {mode === "metamask-hedera" && (
                <div>
                  <button onClick={() => setMode("choose")} className="text-xs text-muted-foreground mb-4 hover:text-foreground transition-colors">
                    ← Back
                  </button>
                  <h2 className="font-heading font-bold text-xl mb-1">Link Hedera Account</h2>

                  <div className="rounded-xl p-3 mb-4 flex items-center gap-3" style={{ background: "rgba(0,255,136,0.06)", border: "1px solid rgba(0,255,136,0.2)" }}>
                    <CheckCircle size={16} className="text-primary shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-primary">MetaMask Connected</div>
                      <div className="text-xs font-mono text-muted-foreground">{ethAddress.slice(0, 6)}…{ethAddress.slice(-4)}</div>
                    </div>
                  </div>

                  <p className="text-muted-foreground text-xs mb-4">
                    Now enter your Hedera Testnet Account ID to link with your MetaMask identity.
                  </p>

                  <input
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors font-mono mb-4"
                    placeholder="0.0.XXXXX"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLookupAndConnect(accountId)}
                    autoFocus
                  />
                  <button
                    onClick={() => handleLookupAndConnect(accountId)}
                    disabled={!accountId || loading}
                    className="btn-primary w-full"
                  >
                    {loading ? "Connecting…" : "Connect"}
                  </button>
                </div>
              )}

              {/* ── New collector registration ── */}
              {mode === "register" && (
                <div>
                  <h2 className="font-heading font-bold text-xl mb-1">Create Collector Profile</h2>
                  <p className="text-muted-foreground text-sm mb-1">
                    Account: <span className="font-mono text-primary">{accountId}</span>
                  </p>
                  {ethAddress && (
                    <p className="text-muted-foreground text-xs mb-1">
                      MetaMask: <span className="font-mono">{ethAddress.slice(0, 6)}…{ethAddress.slice(-4)}</span>
                    </p>
                  )}
                  <p className="text-muted-foreground text-xs mb-6">First time? Set up your profile to start earning.</p>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Display Name</label>
                      <input
                        className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                        placeholder="e.g. Ravi Kumar"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">City / Neighborhood</label>
                      <input
                        className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                        placeholder="e.g. Vaishali, Ghaziabad"
                        value={regNeighborhood}
                        onChange={(e) => setRegNeighborhood(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleRegister()}
                      />
                    </div>
                    <button
                      onClick={handleRegister}
                      disabled={!regName.trim() || !regNeighborhood.trim() || loading}
                      className="btn-primary w-full"
                    >
                      {loading ? "Registering…" : "Register & Connect"}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
