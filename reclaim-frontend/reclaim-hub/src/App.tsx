import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { CollectorProvider } from "@/context/CollectorContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Staking from "@/pages/Staking";
import Governance from "@/pages/Governance";
import Marketplace from "@/pages/Marketplace";
import Certificate from "@/pages/Certificate";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 10000 },
  },
});

const App = () => {

  return (
    <QueryClientProvider client={queryClient}>
      <CollectorProvider>
        <BrowserRouter>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "rgba(8,8,16,0.95)",
                color: "#fff",
                border: "1px solid rgba(0,255,136,0.2)",
                borderRadius: "12px",
                backdropFilter: "blur(20px)",
              },
            }}
          />
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/staking" element={<Staking />} />
                <Route path="/governance" element={<Governance />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route path="/certificate" element={<Certificate />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </CollectorProvider>
    </QueryClientProvider>
  );
};

export default App;
