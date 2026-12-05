import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Zap, Users, CheckCircle2, CalendarDays, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { sprintsApi } from "../../api/sprintsApi";
import { projectsApi } from "../../api/projectsApi";

const STATUS_ORDER = ["active", "planned", "completed"];
const STATUS_LABEL = { active: "Active", planned: "Planned", completed: "Completed" };
const STATUS_BADGE = {
  active: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  planned: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  completed: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—";

const daysLeft = (endDate) => {
  const diff = Math.ceil((new Date(endDate) - Date.now()) / 86400000);
  if (diff < 0) return "ended";
  if (diff === 0) return "ends today";
  return `${diff}d left`;
};

const SprintCard = ({ sprint, isAdmin, onStatusChange, onDelete }) => {
  const pct = sprint.taskCount ? Math.round((sprint.completedCount / sprint.taskCount) * 100) : 0;
  return (
    <Link to={`/sprints/${sprint.id}`} className="block">
      <Card className="hover:border-primary/50 hover:shadow-sm transition-all h-full">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-sm sm:text-base truncate">{sprint.name}</h3>
              {sprint.goal && <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{sprint.goal}</p>}
            </div>
            <Badge className={`${STATUS_BADGE[sprint.status] || ""} shrink-0 text-xs`}>
              {STATUS_LABEL[sprint.status] || sprint.status}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />{fmtDate(sprint.startDate)} – {fmtDate(sprint.endDate)}
            </span>
            {sprint.status === "active" && <span>{daysLeft(sprint.endDate)}</span>}
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />{sprint.assigneeCount} assignees
            </span>
            {sprint.project && (
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sprint.project.color || "#888" }} />
                {sprint.project.name}
              </span>
            )}
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">{sprint.completedCount}/{sprint.taskCount} tasks done</span>
              <span className="font-medium">{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {isAdmin && sprint.status !== "completed" && (
            <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.preventDefault()}>
              {sprint.status === "planned" && (
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onStatusChange(sprint, "active")}>
                  Activate
                </Button>
              )}
              {sprint.status === "active" && (
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onStatusChange(sprint, "completed")}>
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Complete
                </Button>
              )}
              <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => onDelete(sprint)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
};

const Sprints = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sprints, setSprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", goal: "", startDate: "", endDate: "", status: "planned", projectId: "none" });
  const [projects, setProjects] = useState([]);

  const isAdmin = ["SuperAdmin", "Admin"].includes(user?.role);

  const fetchSprints = async () => {
    try {
      setLoading(true);
      const res = await sprintsApi.list();
      setSprints(res?.data?.sprints || []);
    } catch (error) {
      toast.error("Failed to load sprints", { description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSprints();
    projectsApi.getProjects()
      .then((res) => setProjects(res?.data?.data || res?.data || []))
      .catch(() => setProjects([]));
    const handler = () => fetchSprints();
    window.addEventListener("cadence:refresh-sprints", handler);
    return () => window.removeEventListener("cadence:refresh-sprints", handler);
  }, []);

  const grouped = useMemo(() => {
    const map = {};
    STATUS_ORDER.forEach((s) => (map[s] = []));
    sprints.forEach((s) => (map[s.status] || (map[s.status] = [])).push(s));
    return map;
  }, [sprints]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name || !form.startDate || !form.endDate) {
      toast.error("Name and dates are required");
      return;
    }
    try {
      setSaving(true);
      const res = await sprintsApi.create({
        ...form,
        projectId: form.projectId === "none" ? null : form.projectId,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      });
      toast.success("Sprint created");
      setDialogOpen(false);
      setForm({ name: "", goal: "", startDate: "", endDate: "", status: "planned", projectId: "none" });
      if (res?.data?.sprint?.id) navigate(`/sprints/${res.data.sprint.id}`);
      else fetchSprints();
    } catch (error) {
      toast.error("Failed to create sprint", { description: error?.response?.data?.message || error?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (sprint, status) => {
    try {
      await sprintsApi.update(sprint.id, { status });
      toast.success(`Sprint ${STATUS_LABEL[status].toLowerCase()}`);
      fetchSprints();
    } catch (error) {
      toast.error("Update failed", { description: error?.message });
    }
  };

  const handleDelete = async (sprint) => {
    if (!window.confirm(`Delete sprint "${sprint.name}"? Its ${sprint.taskCount} task(s) will become normal tasks.`)) return;
    try {
      await sprintsApi.remove(sprint.id);
      toast.success("Sprint deleted");
      fetchSprints();
    } catch (error) {
      toast.error("Delete failed", { description: error?.message });
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-primary" /> Sprints
          </h1>
          <p className="text-sm text-muted-foreground">
            Time-boxed cycles of work. Tasks can belong to a sprint or stay as normal tasks.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setDialogOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" /> New Sprint
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : sprints.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Zap className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium">No sprints yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              {isAdmin ? "Create your first sprint to start planning work cycles." : "Sprints will appear here once an admin creates them."}
            </p>
            {isAdmin && <Button className="mt-4" onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 mr-2" />New Sprint</Button>}
          </CardContent>
        </Card>
      ) : (
        STATUS_ORDER.map((status) =>
          grouped[status]?.length > 0 && (
            <div key={status} className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {STATUS_LABEL[status]} ({grouped[status].length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {grouped[status].map((s) => (
                  <SprintCard
                    key={s.id}
                    sprint={s}
                    isAdmin={isAdmin}
                    onStatusChange={handleStatusChange}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          )
        )
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Sprint</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sprint-name">Name *</Label>
              <Input id="sprint-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Sprint 12 — Payments" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sprint-goal">Goal</Label>
              <Textarea id="sprint-goal" rows={2} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="What should this sprint achieve?" />
            </div>
            {projects.length > 0 && (
              <div className="space-y-2">
                <Label>Project</Label>
                <Select value={form.projectId} onValueChange={(v) => setForm({ ...form, projectId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No project — org-wide</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="sprint-start">Start date *</Label>
                <Input id="sprint-start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sprint-end">End date *</Label>
                <Input id="sprint-end" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Create Sprint
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Sprints;
