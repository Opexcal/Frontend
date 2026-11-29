import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar,
} from "recharts";
import { ArrowLeft, Users, Flame, CheckCircle2 } from "lucide-react";
import { analyticsApi } from "@/api";
import { toast } from "sonner";

const loadColor = (score) => {
  if (score >= 70) return "bg-red-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-green-500";
};

const TeamWorkload = () => {
  const [workload, setWorkload] = useState([]);
  const [burndown, setBurndown] = useState(null);
  const [groups, setGroups] = useState([]);
  const [days, setDays] = useState("14");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [w, b, g] = await Promise.all([
          analyticsApi.getWorkload(),
          analyticsApi.getBurndown(Number(days)),
          analyticsApi.getDepartmentPerformance(),
        ]);
        setWorkload(w?.data?.workload || []);
        setBurndown(b?.data || null);
        setGroups(g?.data || []);
      } catch (error) {
        toast.error("Failed to load workload data", { description: error?.message });
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [days]);

  const sorted = [...workload].sort((a, b) => b.loadScore - a.loadScore);
  const overloaded = sorted.filter((p) => p.loadScore >= 70).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/reports">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Team Workload</h1>
          <p className="text-muted-foreground mt-1">
            Who's carrying what — open tasks, deadlines, and capacity
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{workload.length}</p>
                <p className="text-sm text-muted-foreground">Active members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Flame className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{overloaded}</p>
                <p className="text-sm text-muted-foreground">Overloaded this week</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">
                  {burndown ? `${burndown.completedTasks}/${burndown.totalTasks}` : "—"}
                </p>
                <p className="text-sm text-muted-foreground">Tasks completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workload heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Workload by Person</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : sorted.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No workload data yet.</p>
          ) : (
            <div className="space-y-3">
              {sorted.map((p) => (
                <div key={p.userId} className="flex items-center gap-4">
                  <Link
                    to={`/reports/member/${p.userId}`}
                    className="w-36 truncate text-sm font-medium text-primary hover:underline"
                    title="View member performance"
                  >
                    {p.name}
                  </Link>
                  <div className="flex-1">
                    <div className="h-6 rounded bg-muted overflow-hidden relative">
                      <div
                        className={`h-full ${loadColor(p.loadScore)} transition-all`}
                        style={{ width: `${Math.max(4, p.loadScore)}%` }}
                      />
                      <span className="absolute inset-0 flex items-center px-2 text-xs font-medium">
                        {p.loadScore >= 40 ? "text-white" : "text-foreground"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground w-64 justify-end">
                    <span>{p.openTasks} open</span>
                    <span>{p.dueThisWeek} due/wk</span>
                    <span className="text-green-600">{p.completedThisWeek} done</span>
                    {p.overdueTasks > 0 && (
                      <Badge variant="destructive" className="text-[10px]">
                        {p.overdueTasks} overdue
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Group comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Group Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : groups.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No group data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={groups} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} unit="%" />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Completion rate"]}
                  labelFormatter={(name, payload) => {
                    const g = payload?.[0]?.payload;
                    return g ? `${name} — ${g.memberCount} members, ${g.activeTasks} active tasks, ${g.events} events` : name;
                  }}
                />
                <Bar dataKey="healthScore" name="Completion rate" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Burndown */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Task Burndown</CardTitle>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="14">14 days</SelectItem>
              <SelectItem value="30">30 days</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {loading || !burndown ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={burndown.points}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="remaining" name="Remaining" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="ideal" name="Ideal" stroke="#94a3b8" strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TeamWorkload;
