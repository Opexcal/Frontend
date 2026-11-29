import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, CheckCircle2, Clock, AlertTriangle, TrendingUp,
  ListTodo, User, Calendar, MessageSquare, Activity,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format, parseISO, isPast } from "date-fns";
import { analyticsApi } from "@/api";
import StatusBadge from "@/components/common/StatusBadge";
import { PriorityBadge } from "@/components/common/PriorityBadge";
import { toast } from "sonner";

const initials = (name = "") =>
  name.split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

const fmtDate = (v) => (v ? format(parseISO(v), "MMM d, yyyy") : "—");
const fmtDateTime = (v) => (v ? format(parseISO(v), "MMM d, yyyy h:mm a") : "—");

const StatCard = ({ icon, label, value, sub, tone = "text-foreground" }) => {
  const IconCmp = icon;
  return (
  <Card>
    <CardContent className="pt-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          <IconCmp className={`h-5 w-5 ${tone}`} />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}{sub ? ` · ${sub}` : ""}</p>
        </div>
      </div>
    </CardContent>
  </Card>
  );
};

const activityLabel = (a) => {
  if (a.type === "comment") {
    return `Commented on "${a.details?.taskTitle || "a task"}"`;
  }
  const action = (a.action || "").replace(/_/g, " ").toLowerCase();
  return a.details?.userName || a.details?.taskTitle
    ? `${action} — ${a.details.userName || a.details.taskTitle}`
    : action || "Activity";
};

const MemberPerformance = () => {
  const { userId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await analyticsApi.getMemberPerformance(userId);
        setData(res?.data || null);
      } catch (error) {
        toast.error("Failed to load member data", { description: error?.message });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <User className="h-10 w-10 mx-auto mb-3 opacity-50" />
        <p>Member not found</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/reports/workload">Back to Team Workload</Link>
        </Button>
      </div>
    );
  }

  const { user, stats, tasks, completionHistory, activity } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/reports/workload">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <Avatar className="h-14 w-14">
          <AvatarFallback className="text-lg bg-primary/10 text-primary">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge variant="secondary">{user.role}</Badge>
            {!user.isActive && <Badge variant="outline">Inactive</Badge>}
            {(user.groups || []).map((g) => (
              <Badge key={g.id} variant="outline" className="text-xs">{g.name}</Badge>
            ))}
            <span className="text-xs text-muted-foreground">
              Joined {fmtDate(user.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard icon={ListTodo} label="Total tasks" value={stats.totalTasks} />
        <StatCard icon={Clock} label="Open" value={stats.openTasks} tone="text-amber-500" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completedTasks} tone="text-green-500" />
        <StatCard
          icon={AlertTriangle}
          label="Overdue"
          value={stats.overdueTasks}
          tone={stats.overdueTasks > 0 ? "text-red-500" : "text-muted-foreground"}
        />
        <StatCard icon={TrendingUp} label="Completion rate" value={`${stats.completionRate}%`} />
        <StatCard
          icon={Calendar}
          label="Avg days/task"
          value={stats.avgCompletionDays ?? "—"}
        />
      </div>

      {/* Completion history */}
      <Card>
        <CardHeader>
          <CardTitle>Tasks completed — last 30 days</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={completionHistory}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} width={30} />
              <Tooltip />
              <Area type="monotone" dataKey="completed" name="Completed" stroke="#22c55e" fill="#22c55e" fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-[60%_40%] gap-6">
        {/* Task list */}
        <Card>
          <CardHeader>
            <CardTitle>Assigned tasks ({tasks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No tasks assigned.</p>
            ) : (
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {tasks.map((t) => {
                  const overdue = ['Pending', 'In-Progress'].includes(t.status) && isPast(parseISO(t.dueDate));
                  return (
                    <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{t.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Due {fmtDate(t.dueDate)}
                          {t.creator?.name ? ` · by ${t.creator.name}` : ""}
                          {t.status === "Completed" && t.completedAt
                            ? ` · done ${fmtDate(t.completedAt)}`
                            : ""}
                        </p>
                      </div>
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                      {overdue && <Badge variant="destructive" className="text-[10px]">Overdue</Badge>}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No recent activity.</p>
            ) : (
              <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
                {activity.map((a) => (
                  <div key={a.id} className="flex gap-3">
                    <div className="mt-1">
                      {a.type === "comment" ? (
                        <MessageSquare className="h-4 w-4 text-blue-500" />
                      ) : (
                        <Activity className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">{activityLabel(a)}</p>
                      <p className="text-xs text-muted-foreground">{fmtDateTime(a.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MemberPerformance;
