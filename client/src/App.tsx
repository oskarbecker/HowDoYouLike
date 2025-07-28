import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { AppHeader } from "@/components/app-header";
import Home from "@/pages/home";
import ItemDetail from "@/pages/item-detail";
import Landing from "@/pages/landing";
import Logout from "@/pages/logout";
import Settings from "@/pages/settings";
import Onboarding from "@/pages/onboarding";
import Feedback from "@/pages/feedback";
import Report from "@/pages/report";
import Legal from "@/pages/legal";
import Matches from "@/pages/matches";
import Chat from "@/pages/chat";
import VerifyEmail from "@/pages/verify-email";
import ResetPassword from "@/pages/reset-password";
import NotFound from "@/pages/not-found";
import { ProfileCompletionCheck } from "@/components/profile-completion-check";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-lg text-gray-600 dark:text-gray-300">Loading...</div>
      </div>
    );
  }

  // Check if we should show the header (hide on onboarding)
  const showHeader = isAuthenticated && location !== '/onboarding';

  return (
    <div className="min-h-screen bg-slate-50">
      {!isAuthenticated ? (
        <Switch>
          <Route path="/" component={Landing} />
          <Route path="/verify-email" component={VerifyEmail} />
          <Route path="/reset-password" component={ResetPassword} />
          <Route component={Landing} />
        </Switch>
      ) : (
        <>
          {/* Profile Completion Check */}
          <ProfileCompletionCheck />
          
          {/* Persistent Header (hidden on onboarding) */}
          {showHeader && <AppHeader />}
          
          {/* Content Area */}
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/item/:id" component={ItemDetail} />
            <Route path="/settings" component={Settings} />
            <Route path="/onboarding" component={Onboarding} />
            <Route path="/feedback" component={Feedback} />
            <Route path="/report" component={Report} />
            <Route path="/legal" component={Legal} />
            <Route path="/matches" component={Matches} />
            <Route path="/chat/:chatId" component={Chat} />
            <Route path="/logout" component={Logout} />
            <Route component={NotFound} />
          </Switch>
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
