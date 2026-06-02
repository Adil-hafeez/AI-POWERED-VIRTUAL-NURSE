"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { VirtualNurseChatProvider } from "@/features/virtual-nurse/hooks/useVirtualNurseChat";

const VirtualNurseScene = dynamic(() => import("@/features/virtual-nurse/components/VirtualNurseScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[70vh] items-center justify-center rounded-[32px] bg-muted">
      <LoadingSpinner className="h-8 w-8" />
      <span className="ml-2 text-muted-foreground">Loading 3D nurse…</span>
    </div>
  ),
});

export default function VirtualNursePage() {
  useEffect(() => {
    window.location.href = 'http://localhost:5173';
  }, []);

  return (
    <VirtualNurseChatProvider>
      <PageContent />
    </VirtualNurseChatProvider>
  );
}

function PageContent() {
  return (
    <div className="flex h-screen items-center justify-center bg-muted">
      <LoadingSpinner className="h-8 w-8" />
      <span className="ml-2 text-muted-foreground">Redirecting to AI Nurse...</span>
    </div>
  );
}
