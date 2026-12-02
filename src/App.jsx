import React, {Suspense, useEffect} from "react";
// import { Toaster } from "@/components/ui/toaster";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";

import { LoadingScreen } from './components/LoadingScreen';
import AppRoutes from "./AppRoutes";
const queryClient = new QueryClient()

// Bridges window 'cadence:navigate' events (dispatched from contexts outside
// the Router, e.g. ChatContext) into React Router navigation.
const NavigationBridge = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = (e) => {
      if (e.detail) navigate(e.detail);
    };
    window.addEventListener('cadence:navigate', handler);
    return () => window.removeEventListener('cadence:navigate', handler);
  }, [navigate]);
  return null;
};


function App () {
  return (
    <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      {/* <Toaster /> */}
      <Toaster position="top-right" richColors />
       <BrowserRouter>
        <NavigationBridge />
        <Suspense fallback={<LoadingScreen />}>
        <AppRoutes />
         </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  )
}

export default App;
