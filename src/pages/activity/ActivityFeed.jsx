import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity, Bell, ScrollText, CheckSquare, Calendar, MessageSquare,
  RefreshCw, ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { getActivityFeed } from "../../api/activityApi";

const KIND_ICONS = {
  notification: Bell,
  audit: ScrollText,
};

const TYPE_ROUTES = {
  TASK_ASSIGNED: "/tasks/assigned-to-me",
  TASK_RESPONSE: "/tasks/assigned-by-me",
  EVENT_INVITE: "/calendar",
  EVENT_REMINDER: "/calendar",
  EVENT_STARTING: "/calendar",
  TASK_REMINDER: "/tasks/my-tasks",
  MESSAGE: "/chat",
};

const timeAgo = (value) => {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
};

const ActivityFeed = () => {
  const [items, setItems] = useState([]);
  const [isAdminView, setIsAdminView] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchFeed = async () => {
    try {
      setLoading(true);
      const res = await getActivityFeed(75);
      setItems(res?.data?.items || []);
      setIsAdminView(Boolean(res?.data?.isAdminView));
    } catch (error) {
      toast.error("Failed to load activity", { description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
    const handler = () => fetchFeed();
    window.addEventListener("cadence:refresh-events", handler);
    window.addEventListener("cadence:refresh-tasks", handler);
    window.addEventListener("cadence:refresh-notifications", handler);
    return () => {
      window.removeEventListener("cadence:refresh-events", handler);
      window.removeEventListener("cadence:refresh-tasks", handler);
      window.removeEventListener("cadence:refresh-notifications", handler);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            <Activity className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
            Activity Feed
          </h1>
          <p className="text-muted-foreground mt-1">
            {isAdminView
              ? "Everything happening across your organization"
              : "Your notifications and recent activity"}
          </p>
        </div>
        <Button variant="outline" size="sm" className="self-end sm:self-auto" onClick={fetchFeed} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Activity className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No activity yet.</p>
            </div>
          ) : (
            <div className="divide-y">
              {items.map((item) => {
                const Icon = KIND_ICONS[item.kind] || Bell;
                const route = TYPE_ROUTES[item.type] || (item.relatedId ? `/tasks/${item.relatedId}` : null);
                return (
                  <div key={item.id} className="flex items-start gap-3 py-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{item.title}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {item.type?.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {item.message}
                        {item.actor?.name && item.kind === "audit" && (
                          <span className="text-foreground/70"> — by {item.actor.name}</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {timeAgo(item.createdAt)}
                      </span>
                      {route && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                          <Link to={route}>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ActivityFeed;
