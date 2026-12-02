import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Zap, Users, CalendarDays, CheckCircle2, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { sprintsApi } from "../../api/sprintsApi";
import { tasksApi } from "../../api/taskApi";

const STATUS_LABEL = { active: "Active", planned: "Planned", completed: "Completed" };
const STATUS_BADGE = {
  active: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  planned: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  completed: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};
const PRIORITY_DOT = { High: "bg-red-500", Medium: "bg-yellow-500", Low: "bg-green-500" };
const BOARD_COLUMNS = [
  { key: "Pending", label: "To Do" },
  { key: "In-Progress", label: "In Progress" },
  { key: "Completed", label: "Done" },
  { key: "Rejected", label: "Rejected" },
];

const fmtDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";

const SprintDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [sprint, setSprint] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = ["SuperAdmin", "Admin"].includes(user?.role);

  const fetchSprint = async () => {
    try {
      setLoading(true);
      const res = await sprintsApi.get(id);
      setSprint(res?.data?.sprint || null);
      setTasks(res?.data?.tasks || []);
    } catch (error) {
      toast.error("Failed to load sprint", { description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSprint();
    const handler = () => fetchSprint();
    window.addEventListener("cadence:refresh-sprints", handler);
    return () => window.removeEventListener("cadence:refresh-sprints", handler);
  }, [id]);

  const columns = useMemo(() => {
    const map = {};
    BOARD_COLUMNS.forEach((c) => (map[c.key] = []));
    tasks.forEach((t) => (map[t.status] || (map[t.status] = [])).push(t));
    return map;
  }, [tasks]);

  const pct = sprint?.taskCount ? Math.round((sprint.completedCount / sprint.taskCount) * 100) : 0;

  const handleStatusChange = async (status) => {
    try {
      await sprintsApi.update(id, { status });
      toast.success(`Sprint ${STATUS_LABEL[status].toLowerCase()}`);
      fetchSprint();
    } catch (error) {
      toast.error("Update failed", { description: error?.message });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete sprint "${sprint?.name}"? Its tasks will become normal tasks.`)) return;
    try {
      await sprintsApi.remove(id);
      toast.success("Sprint deleted");
      window.location.href = "/sprints";
    } catch (error) {
      toast.error("Delete failed", { description: error?.message });
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await tasksApi.completeTask(taskId);
      fetchSprint();
    } catch {
      toast.error("Could not update task");
    }
  };

  if (loading) {
    return <div className="p-6 max-w-6xl mx-auto space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }
  if (!sprint) {
    return (
      <div className="p-6 max-w-6xl mx-auto text-center">
        <p className="text-muted-foreground">Sprint not found.</p>
        <Link to="/sprints"><Button variant="outline" className="mt-4"><ArrowLeft className="h-4 w-4 mr-2" />Back to Sprints</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <Link to="/sprints" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 w-fit">
          <ArrowLeft className="h-3.5 w-3.5" /> All Sprints
        </Link>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2 flex-wrap">
              <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-primary" /> {sprint.name}
              <Badge className={`${STATUS_BADGE[sprint.status]} text-xs`}>
                {STATUS_LABEL[sprint.status]}
              </Badge>
            </h1>
            {sprint.goal && <p className="text-sm text-muted-foreground mt-1">{sprint.goal}</p>}
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground mt-2">
              <span className="flex items-center gap-1">
                <CalendarDays className="h-4 w-4" />{fmtDate(sprint.startDate)} – {fmtDate(sprint.endDate)}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" />{new Set(tasks.flatMap((t) => t.assignees.map((a) => a.id))).size} assignees
              </span>
              <span className="truncate">{sprint.creator?.name}</span>
            </div>
          </div>
          {isAdmin && (
            <div className="flex gap-2 shrink-0">
              {sprint.status === "planned" && (
                <Button size="sm" onClick={() => handleStatusChange("active")}>
                  Activate
                </Button>
              )}
              {sprint.status === "active" && (
                <Button size="sm" variant="outline" onClick={() => handleStatusChange("completed")}>
                  <CheckCircle2 className="h-4 w-4 mr-1" />Complete Sprint
                </Button>
              )}
              <Button size="sm" variant="ghost" className="text-destructive" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium">Sprint progress</span>
            <span className="text-muted-foreground">{sprint.completedCount}/{sprint.taskCount} tasks · {pct}%</span>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>
        </CardContent>
      </Card>

      {tasks.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <CheckCircle2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium">No tasks in this sprint yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create a task and pick this sprint, or move existing tasks into it.
            </p>
            <Link to="/tasks?create=task"><Button className="mt-4">Create Task</Button></Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {BOARD_COLUMNS.map((col) => (
            <div key={col.key} className="space-y-3 min-w-0">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {col.label} ({columns[col.key]?.length || 0})
              </h3>
              {(columns[col.key] || []).map((task) => (
                <Link key={task.id} to={`/tasks/${task.id}`} className="block">
                  <Card className="hover:border-primary/50 transition-colors">
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority] || "bg-gray-400"} flex-shrink-0`} />
                        <p className="text-sm font-medium line-clamp-2 flex-1">{task.title}</p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="truncate flex-1">{task.assignees.map((a) => a.name.split(" ")[0]).join(", ")}</span>
                        <span className="flex-shrink-0 ml-2">{task.dueDate ? fmtDate(task.dueDate) : ""}</span>
                      </div>
                      {task.status !== "Completed" && task.status !== "Rejected" && (
                        <Button
                          size="sm" variant="ghost" className="h-7 text-xs w-full"
                          onClick={(e) => { e.preventDefault(); handleCompleteTask(task.id); }}
                        >
                          Mark done
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SprintDetail;
