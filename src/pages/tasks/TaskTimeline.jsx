import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ArrowLeft, Calendar, Clock, User, CheckCircle2,
  Edit, FileText, AlertCircle, Plus
} from "lucide-react";
import { format, parseISO, formatDistanceToNow, isValid } from "date-fns";
import { tasksApi } from "@/api";
import { toast } from "sonner";

/**
 * TaskTimeline - Activity timeline derived from real task fields.
 * The backend does not yet track a granular event log per task, so this
 * page reconstructs the lifecycle from createdAt / updatedAt / completedAt
 * and current assignee/status data.
 */
const TaskTimeline = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        const res = await tasksApi.getTask(id);
        setTask(res?.data?.task || res?.task || null);
      } catch (error) {
        toast.error("Failed to load task", {
          description: error.response?.data?.message || error.message,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchTask();
  }, [id]);

  const toDate = (value) => {
    if (!value) return null;
    const d = value instanceof Date ? value : parseISO(value);
    return isValid(d) ? d : null;
  };

  // Build a timeline from real task data
  const timeline = [];
  if (task) {
    const createdAt = toDate(task.createdAt);
    const creator = task.createdBy;

    if (createdAt) {
      timeline.push({
        id: "created",
        type: "created",
        actor: creator,
        timestamp: createdAt,
        description: "Task created",
        details: { priority: task.priority, dueDate: task.dueDate },
      });

      timeline.push({
        id: "assigned",
        type: "assigned",
        actor: creator,
        timestamp: createdAt,
        description: `Task assigned to ${(task.assignees || []).map((a) => a.name).join(", ") || "team members"}`,
        details: { assignees: task.assignees || [] },
      });
    }

    const completedAt = toDate(task.completedAt);
    if (task.status === "Completed" && completedAt) {
      timeline.push({
        id: "completed",
        type: "completed",
        actor: null,
        timestamp: completedAt,
        description: "Task marked as completed",
        details: {},
      });
    } else if (task.status === "Rejected") {
      const updatedAt = toDate(task.updatedAt);
      timeline.push({
        id: "rejected",
        type: "status_changed",
        actor: null,
        timestamp: updatedAt || createdAt,
        description: "Task was rejected",
        details: { rejectionReason: task.rejectionReason },
      });
    } else if (task.status === "In-Progress") {
      const updatedAt = toDate(task.updatedAt);
      timeline.push({
        id: "in-progress",
        type: "status_changed",
        actor: null,
        timestamp: updatedAt || createdAt,
        description: "Task accepted — moved to In-Progress",
        details: {},
      });
    }

    timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  const getIcon = (type) => {
    switch (type) {
      case "created":
        return <Plus className="h-4 w-4" />;
      case "assigned":
        return <User className="h-4 w-4" />;
      case "status_changed":
        return <Edit className="h-4 w-4" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getColor = (type) => {
    switch (type) {
      case "created":
        return "bg-blue-500";
      case "assigned":
        return "bg-purple-500";
      case "status_changed":
        return "bg-orange-500";
      case "completed":
        return "bg-green-600";
      default:
        return "bg-gray-500";
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Task not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate("/tasks")}>
          Back to Tasks
        </Button>
      </div>
    );
  }

  const firstTimestamp = timeline[0]?.timestamp;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-display font-semibold text-foreground">
              Task Timeline
            </h1>
            <p className="text-muted-foreground mt-1">
              {task.title} — lifecycle history
            </p>
          </div>
        </div>
        <Button variant="outline" asChild>
          <Link to={`/tasks/${id}`}>
            View Task Details
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Events</p>
                <p className="text-2xl font-semibold mt-1">{timeline.length}</p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Status</p>
                <p className="text-2xl font-semibold mt-1">{task.status}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-2xl font-semibold mt-1">
                  {firstTimestamp
                    ? formatDistanceToNow(firstTimestamp, { addSuffix: true })
                    : "N/A"}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {timeline.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No timeline events available for this task yet.
            </p>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

              {/* Timeline items */}
              <div className="space-y-6">
                {timeline.map((item) => (
                  <div key={item.id} className="relative flex gap-4">
                    {/* Timeline dot */}
                    <div className={`relative z-10 h-12 w-12 rounded-full ${getColor(item.type)} flex items-center justify-center text-white flex-shrink-0`}>
                      {getIcon(item.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pb-6">
                      <div className="flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors bg-background">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>
                            {(item.actor?.name || "?")[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">
                                {item.actor?.name || "System"}
                              </span>
                              <span className="text-sm text-muted-foreground">
                                {item.description}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {format(item.timestamp, "MMM d, yyyy 'at' h:mm a")}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">
                            {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                          </p>

                          {/* Details */}
                          {item.details && (
                            <div className="mt-2 space-y-1">
                              {item.type === "created" && (
                                <div className="space-y-1 text-sm">
                                  {item.details.priority && (
                                    <div>
                                      <span className="text-muted-foreground">Priority: </span>
                                      <Badge>{item.details.priority}</Badge>
                                    </div>
                                  )}
                                  {item.details.dueDate && (
                                    <div className="flex items-center gap-1">
                                      <Calendar className="h-4 w-4 text-muted-foreground" />
                                      <span className="text-muted-foreground">Due: </span>
                                      <span>{format(parseISO(item.details.dueDate), "MMM d, yyyy")}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                              {item.details.rejectionReason && (
                                <div className="p-2 bg-destructive/10 rounded text-sm">
                                  <span className="text-muted-foreground">Rejection reason: </span>
                                  <span className="text-destructive">{item.details.rejectionReason}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TaskTimeline;
