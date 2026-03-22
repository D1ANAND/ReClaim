import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useCollector } from "@/context/CollectorContext";
import { createListing } from "@/api/client";
import Modal from "./Modal";

export default function CreateListingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { collector } = useCollector();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(10);
  const [price, setPrice] = useState(5);

  const mutation = useMutation({
    mutationFn: () => createListing({ collectorId: collector!.id, amount, pricePerTokenHbar: price }),
    onSuccess: () => {
      toast.success("Listing created!");
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal open={open} onClose={onClose} title="Create CLAIM Listing">
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-4">
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">CLAIM Amount</label>
          <input type="number" min={1} className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" value={amount} onChange={(e) => setAmount(+e.target.value)} required />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Price per Token (HBAR)</label>
          <input type="number" min={0.1} step="0.1" className="w-full bg-muted/30 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary transition-colors" value={price} onChange={(e) => setPrice(+e.target.value)} required />
        </div>
        <div className="glass-card p-3 text-center">
          <span className="text-sm text-muted-foreground">Total: </span>
          <span className="text-primary font-bold">{(amount * price).toFixed(1)} HBAR</span>
        </div>
        <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
          {mutation.isPending ? "Creating..." : "Create Listing"}
        </button>
      </form>
    </Modal>
  );
}
