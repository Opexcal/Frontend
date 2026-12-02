import React, {useState, Suspense, useEffect} from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import  DashboardSidebar  from "./DashboardSidebar";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Outlet } from "react-router-dom";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";
import NotificationErrorBoundary from "@/components/notifications/NotificationErrorBoundary";
import { useNavigate,useLocation, Link } from 'react-router-dom';
import { useAuth } from "../../context/AuthContext";
import { ChevronRight } from 'lucide-react';
import { RouteLoadingScreen } from '../RouteLoadingScreen';


const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

const breadcrumbNameMap = {
  dashboard: "Dashboard",
  tasks: "Tasks",
  "my-tasks": "My Tasks",
  "assigned-to-me": "Assigned To Me",
  "assigned-by-me": "Assigned By Me",
  calendar: "Calendar",
  personal: "Personal",
  admin: "Admin",
  users: "Users",
  groups: "Groups",
  settings: "Settings",
  reports: "Reports",
  productivity: "Team Productivity",
  attendance: "Event Attendance",
  export: "Export Data",
  "audit-logs": "Audit Logs",
  // Note: "tasks" under /reports/tasks will use the main "tasks" key above
};

  if (pathnames.length === 0) return null;

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Link to="/dashboard" className="hover:text-foreground transition-colors">
        Home
      </Link>
      {pathnames.map((name, index) => {
        const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
        const isLast = index === pathnames.length - 1;
        const displayName = breadcrumbNameMap[name] || name;

        return (
          <React.Fragment key={routeTo}>
            <ChevronRight className="h-4 w-4" />
            {isLast ? (
              <span className="font-medium text-foreground">{displayName}</span>
            ) : (
              <Link to={routeTo} className="hover:text-foreground transition-colors">
                {displayName}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const DashboardLayout = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();

  // Platform admins live in their own portal — never inside an org dashboard
  useEffect(() => {
    if (user?.isPlatformAdmin) {
      navigate("/platform", { replace: true });
    }
  }, [user, navigate]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to a search results page or implement search logic
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      // Or you could implement live search with a dropdown
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full min-w-0">
        <DashboardSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 h-14 min-w-0 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex h-full min-w-0 items-center justify-between gap-2 px-3 sm:px-4">
              <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                <SidebarTrigger />
                <div className="min-w-0 overflow-x-auto whitespace-nowrap">
                  <Breadcrumbs />
                </div>
                
                {/* <div className="relative hidden md:block">
                  <form onSubmit={handleSearch} className="relative hidden md:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input 
          placeholder="Search events, tasks..." 
          className="pl-9 w-64"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </form>
                </div> */}
              </div>
              <div className="flex shrink-0 items-center gap-2">

  <NotificationErrorBoundary>
    <NotificationDropdown />
  </NotificationErrorBoundary>
</div>
            </div>
 </header>
          <main className="w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-6">
            <Suspense fallback={<RouteLoadingScreen />}>
            <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
