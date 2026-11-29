import React, { useCallback, useMemo,memo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/common/Logo";
import {
  Calendar,
  CheckSquare,
  LayoutDashboard,
  Users,
  Settings,
  Bell,
  LogOut,
  ChevronDown,
  Plus,
  Clock,
  BarChart3, MessageSquare, Activity, FileText, Zap,
  ChevronRight,User,Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/ChatContext";
import { Badge } from "@/components/ui/badge";
import { roleDisplayMap } from '@/constant/roleMapDisplay';

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Calendar", url: "/calendar", icon: Calendar },
  { title: "My Tasks", url: "/tasks", icon: CheckSquare },
  { title: "Sprints", url: "/sprints", icon: Zap },
  { title: "Chat", url: "/chat", icon: MessageSquare },
  { title: "Activity", url: "/activity", icon: Activity },
  { title: "Documents", url: "/documents", icon: FileText },
];

const adminNavItems = [
  { title: "Admin Dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Groups", url: "/admin/groups", icon: Users },

];

const DashboardSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { user, hasPermission, logout } = useAuth();
  const { totalUnread } = useChat();

// ✅ ADD these inside the component
const isActive = useCallback(
  (path) => location.pathname === path || location.pathname.startsWith(path + "/"),
  [location.pathname]
);

const formatRole = useCallback((role) => {
  if (!role) return "User";
  return roleDisplayMap[role] ?? "User";
}, []);

const isSuperAdmin = useCallback(
  (role) => ["SuperAdmin"].includes(role),
  []
);

const isUnassigned = useCallback(
  (role) => ["Unassigned"].includes(role),
  []
);

const handleLogout = useCallback(() => {
  logout();
  navigate('/login', { replace: true });
}, [logout, navigate]);

// ✅ ADD this
const showTeamManagement = useMemo(
  () => hasPermission("manage_groups") || isSuperAdmin(user?.role),
  [hasPermission, user?.role, isSuperAdmin]
);

const showAdminSection = useMemo(
  () => hasPermission("manage_groups") || isSuperAdmin(user?.role),
  [hasPermission, user?.role, isSuperAdmin]
);
  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <Logo size={collapsed ? "sm" : "md"} showText={!collapsed} />
        {!collapsed && user?.organization?.name && (
          <p className="mt-2 px-1 text-xs font-medium text-muted-foreground truncate">
            {user.organization.name}
          </p>
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <div className="px-3 pb-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    size={collapsed ? "icon" : "default"}
                    className={collapsed ? "w-10 h-10" : "w-full justify-between"}
                  >
                    {collapsed ? <Plus className="h-4 w-4" /> : (
                      <>
                        <span className="flex items-center gap-2">
                          <Plus className="h-4 w-4" />
                          Create New
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/calendar?create=event">
                      <Calendar className="mr-2 h-4 w-4" />
                      New Event
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/tasks?create=task">
                      <CheckSquare className="mr-2 h-4 w-4" />
                      New Task
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                  >
                    <Link to={item.url} className="flex items-center gap-2 flex-1">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                      {item.url === "/chat" && totalUnread > 0 && (
                        <Badge className="ml-auto h-5 min-w-5 px-1.5 text-[10px]">
                          {totalUnread > 99 ? '99+' : totalUnread}
                        </Badge>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {/* Platform admin — cross-org management, no content access */}
              {user?.isPlatformAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive("/platform")}
                    tooltip="Platform"
                  >
                    <Link to="/platform">
                      <Shield className="h-4 w-4" />
                      <span>Platform</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
  <SidebarGroupLabel>Tasks</SidebarGroupLabel>
  <SidebarGroupContent>
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={location.pathname === "/tasks"}  
          tooltip="All Tasks"
        >
          <Link to="/tasks">
            <CheckSquare className="h-4 w-4" />
            <span>All Tasks</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={isActive("/tasks/my-tasks")}
          tooltip="My Tasks"
        >
          <Link to="/tasks/my-tasks">
            <CheckSquare className="h-4 w-4" />
            <span>My Tasks</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={isActive("/tasks/assigned-to-me")}
          tooltip="Assigned To Me"
        >
          <Link to="/tasks/assigned-to-me">
            <User className="h-4 w-4" />  {/* ✅ Now imported */}
            <span>Assigned To Me</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
      {(hasPermission("manage_groups") || isSuperAdmin(user?.role)) && (
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/tasks/assigned-by-me")}
            tooltip="Assigned By Me"
          >
            <Link to="/tasks/assigned-by-me">
              <Users className="h-4 w-4" />
              <span>Assigned By Me</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  </SidebarGroupContent>
</SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Calendar</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={isActive("/calendar/personal")}
                  tooltip="Personal Calendar"
                >
                  <Link to="/calendar/personal">
                    <Calendar className="h-4 w-4" />
                    <span>Personal</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {!isUnassigned(user?.role) && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive("/calendar/day")}
                    tooltip="Day View"
                  >
                    <Link to="/calendar/day">
                      <Clock className="h-4 w-4" />
                      <span>Day View</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

{showTeamManagement && (
  <SidebarGroup>
    <SidebarGroupLabel>Team Management</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/team/dashboard")}
            tooltip="Team Dashboard"
          >
            <Link to="/team/dashboard">
              <Users className="h-4 w-4" />
              <span>Team Dashboard</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/team/tasks")}
            tooltip="Team Tasks"
          >
            <Link to="/team/tasks">
              <CheckSquare className="h-4 w-4" />
              <span>Team Tasks</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/team/calendar")}
            tooltip="Team Calendar"
          >
            <Link to="/team/calendar">
              <Calendar className="h-4 w-4" />
              <span>Team Calendar</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/team/reports")}
            tooltip="Team Reports"
          >
            <Link to="/team/reports">
              <BarChart3 className="h-4 w-4" />
              <span>Team Reports</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
)}

{/* Reports Section - Admin/Manager only */}
{showAdminSection && (
  <SidebarGroup>
    <SidebarGroupLabel>Reports</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/reports")}
            tooltip="Reports & Analytics"
          >
            <Link to="/reports">
              <BarChart3 className="h-4 w-4" />
              <span>Reports</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        {/* ✅ ADD THIS - Audit Logs for Admin/Manager only */}
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/reports/audit-logs")}
            tooltip="Audit Logs"
          >
            <Link to="/reports/audit-logs">
              <BarChart3 className="h-4 w-4" />
              <span>Audit Logs</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
)}
{/* Mass Operations - Also Admin/Manager only */}
{showAdminSection && (
  <SidebarGroup>
    <SidebarGroupLabel>Mass Operations</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/mass/task")}
            tooltip="Mass Task Assignment"
          >
            <Link to="/mass/task">
              <CheckSquare className="h-4 w-4" />
              <span>Mass Tasks</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/mass/message")}
            tooltip="Mass Messaging"
          >
            <Link to="/mass/message">
              <MessageSquare className="h-4 w-4" />
              <span>Mass Messages</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={isActive("/mass/event")}
            tooltip="Mass Event Creation"
          >
            <Link to="/mass/event">
              <Calendar className="h-4 w-4" />
              <span>Mass Events</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
)}
              


{showAdminSection && (
  <SidebarGroup>
    <SidebarGroupLabel>Administration</SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        {adminNavItems.map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton
              asChild
              isActive={isActive(item.url)}
              tooltip={item.title}
            >
              <Link to={item.url}>
                <item.icon className="h-4 w-4" />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
        
        {/* ✅ ONLY SuperAdmin sees Org Settings */}
        {isSuperAdmin(user?.role) && (
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={isActive("/admin/settings")}
              tooltip="Organization"
            >
              <Link to="/admin/settings">
                <Settings className="h-4 w-4" />
                <span>Organization</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
)}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-lg p-2 hover:bg-sidebar-accent transition-colors">
              <Avatar className="h-8 w-8">
                <AvatarImage src="" />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {user?.name ? user.name.split(" ").map(n => n[0]).slice(0,2).join("") : "JD"}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-sidebar-foreground">{user?.name ?? "John Doe"}</p>
                  <p className="text-xs text-muted-foreground">{formatRole(user?.role)}</p>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem asChild>
              <Link to="/notifications">
              <Bell className="mr-2 h-4 w-4" />
              Notifications</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/settings">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive cursor-pointer"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
// ✅ At the bottom
export default memo(DashboardSidebar);
