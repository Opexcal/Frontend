import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, FolderKanban, UserPlus, Trash2, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import CreateTaskForm from "@/components/forms/CreateTaskForms";
import { projectsApi } from "@/api/projectsApi";
import { usersApi } from "@/api/usersApi";
import { tasksApi } from "@/api/taskApi";
import { sprintsApi } from "@/api/sprintsApi";
import { useAuth } from "@/context/AuthContext";

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();

  const isAdmin = useMemo(
    () => ["SuperAdmin", "Admin"].includes(user?.role) || hasPermission("manage_groups"),
    [user?.role, hasPermission]
  );

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [showMembers, setShowMembers] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showSprintDialog, setShowSprintDialog] = useState(false);
  const [sprintSaving, setSprintSaving] = useState(false);
  const [sprintForm, setSprintForm] = useState({ name: "", goal: "", startDate: "", endDate: "", status: "planned" });
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState("active");

  const fetchProject = useCallback(async () => {
    try {
      const res = await projectsApi.getProject(id);
      const data = res?.data?.data || res?.data;
      setProject(data);
      setEditName(data?.name || "");
      setEditDesc(data?.description || "");
      setEditStatus(data?.status || "active");
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 403) {
        setNotFound(true);
      } else {
        toast.error("Failed to load project");
      }
    }
  }, [id]);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await tasksApi.getTasks({ projectId: id });
      const data = res?.data?.data?.tasks || res?.data?.tasks || res?.data?.data || [];
      setTasks(Array.isArray(data) ? data : []);
    } catch {
      setTasks([]);
    }
  }, [id]);

  const fetchSprints = useCallback(async () => {
    try {
      const res = await sprintsApi.list();
      const all = res?.data?.data?.sprints || res?.data?.sprints || res?.data?.data || [];
      const list = Array.isArray(all) ? all : [];
      // Sprint list endpoint returns all visible sprints; filter client-side
      setSprints(list.filter((s) => s.projectId === id || s.project?.id === id));
    } catch {
      setSprints([]);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProject(), fetchTasks(), fetchSprints()]).finally(() =>
      setLoading(false)
    );
  }, [fetchProject, fetchTasks, fetchSprints]);

  const saveEdit = async () => {
    try {
      await projectsApi.updateProject(id, {
        name: editName.trim(),
        description: editDesc.trim() || null,
        status: editStatus,
      });
      toast.success("Project updated");
      setEditing(false);
      fetchProject();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update project");
    }
  };

  const handleDelete = async () => {
    try {
      await projectsApi.deleteProject(id);
      toast.success("Project deleted");
      navigate("/projects");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete project");
    }
  };

  const handleCreateSprint = async (e) => {
    e.preventDefault();
    if (!sprintForm.name || !sprintForm.startDate || !sprintForm.endDate) {
      toast.error("Name and dates are required");
      return;
    }
    try {
      setSprintSaving(true);
      await sprintsApi.create({
        ...sprintForm,
        projectId: id,
        startDate: new Date(sprintForm.startDate).toISOString(),
        endDate: new Date(sprintForm.endDate).toISOString(),
      });
      toast.success("Sprint created");
      setShowSprintDialog(false);
      setSprintForm({ name: "", goal: "", startDate: "", endDate: "", status: "planned" });
      fetchSprints();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create sprint");
    } finally {
      setSprintSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="h-10 w-64 bg-muted animate-pulse rounded" />
          <div className="h-64 bg-muted animate-pulse rounded" />
        </div>
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-5xl mx-auto text-center py-20">
          <h1 className="text-2xl font-bold mb-2">Project not found</h1>
          <p className="text-muted-foreground mb-6">
            It may have been deleted or you're not a member.
          </p>
          <Button onClick={() => navigate("/projects")}>Back to Projects</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-5xl mx-auto">
        <Button variant="ghost" size="sm" onClick={() => navigate("/projects")} className="mb-4 gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Button>

        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div
              className="h-14 w-14 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: project.color || "#3B82F6" }}
            >
              <FolderKanban className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{project.name}</h1>
              {project.description && (
                <p className="text-muted-foreground mt-1">{project.description}</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {project.conversations?.[0]?.id &&
              (project.members || []).some((m) => m.id === user?.id) && (
                <Button variant="outline" asChild>
                  <Link to={`/chat/${project.conversations[0].id}`}>Open Chat</Link>
                </Button>
              )}
            {isAdmin && (
              <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button variant="outline" onClick={() => setShowMembers(true)} className="gap-2">
                <UserPlus className="h-4 w-4" /> Members
              </Button>
              <Button variant="destructive" size="icon" onClick={() => setShowDelete(true)}>
                <Trash2 className="h-4 w-4" />
              </Button>
              </>
            )}
          </div>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
            <TabsTrigger value="sprints">Sprints ({sprints.length})</TabsTrigger>
            <TabsTrigger value="members">Members ({project.members?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-5">
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge className="mt-2">{project.status || "active"}</Badge>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-muted-foreground">Tasks</p>
                <p className="text-2xl font-bold mt-1">{tasks.length}</p>
              </Card>
              <Card className="p-5">
                <p className="text-sm text-muted-foreground">Sprints</p>
                <p className="text-2xl font-bold mt-1">{sprints.length}</p>
              </Card>
            </div>
            <Card className="p-5 mt-4">
              <h3 className="font-semibold mb-3">Members</h3>
              <div className="flex flex-wrap gap-2">
                {(project.members || []).map((m) => (
                  <Badge key={m.id} variant="secondary" className="py-1.5">
                    {m.name}
                  </Badge>
                ))}
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="tasks" className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Tasks</h2>
              <Button size="sm" onClick={() => setShowTaskDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> New Task
              </Button>
            </div>
            {tasks.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground">
                No tasks in this project yet.
              </Card>
            ) : (
              <div className="space-y-2">
                {tasks.map((t) => (
                  <Link key={t.id} to={`/tasks/${t.id}`}>
                    <Card className="p-4 hover:shadow-sm transition-shadow cursor-pointer flex items-center justify-between">
                      <div>
                        <p className="font-medium">{t.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Due {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}
                        </p>
                      </div>
                      <Badge variant={t.status === "Completed" ? "default" : "secondary"}>
                        {t.status}
                      </Badge>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sprints" className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Sprints</h2>
              <Button size="sm" onClick={() => setShowSprintDialog(true)}>
                <Plus className="h-4 w-4 mr-1" /> New Sprint
              </Button>
            </div>
            {sprints.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground">
                No sprints in this project yet.
              </Card>
            ) : (
              <div className="space-y-2">
                {sprints.map((s) => (
                  <Link key={s.id} to={`/sprints/${s.id}`}>
                    <Card className="p-4 hover:shadow-sm transition-shadow cursor-pointer flex items-center justify-between">
                      <div>
                        <p className="font-medium">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.startDate ? new Date(s.startDate).toLocaleDateString() : ""} →{" "}
                          {s.endDate ? new Date(s.endDate).toLocaleDateString() : ""}
                        </p>
                      </div>
                      <Badge variant="secondary">{s.status}</Badge>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="members" className="mt-4">
            <Card className="p-5">
              <div className="space-y-2">
                {(project.members || []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-sm text-muted-foreground">{m.email}</p>
                    </div>
                    <Badge variant="outline">{m.role}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit dialog */}
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <div className="flex gap-2">
                {["active", "on-hold", "completed", "archived"].map((s) => (
                  <Button
                    key={s}
                    type="button"
                    variant={editStatus === s ? "default" : "outline"}
                    size="sm"
                    onClick={() => setEditStatus(s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button onClick={saveEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create task dialog — project is pre-selected and locked */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-primary">
              Create Task — {project.name}
            </DialogTitle>
          </DialogHeader>
          <CreateTaskForm
            defaultProjectId={id}
            stayOnPage
            onClose={() => {
              setShowTaskDialog(false);
              fetchTasks();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Create sprint dialog — project is fixed */}
      <Dialog open={showSprintDialog} onOpenChange={setShowSprintDialog}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Sprint — {project.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSprint} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pd-sprint-name">Name *</Label>
              <Input
                id="pd-sprint-name"
                value={sprintForm.name}
                onChange={(e) => setSprintForm({ ...sprintForm, name: e.target.value })}
                placeholder="e.g. Sprint 1 — MVP"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pd-sprint-goal">Goal</Label>
              <Textarea
                id="pd-sprint-goal"
                rows={2}
                value={sprintForm.goal}
                onChange={(e) => setSprintForm({ ...sprintForm, goal: e.target.value })}
                placeholder="What should this sprint achieve?"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="pd-sprint-start">Start date *</Label>
                <Input
                  id="pd-sprint-start"
                  type="date"
                  value={sprintForm.startDate}
                  onChange={(e) => setSprintForm({ ...sprintForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pd-sprint-end">End date *</Label>
                <Input
                  id="pd-sprint-end"
                  type="date"
                  value={sprintForm.endDate}
                  onChange={(e) => setSprintForm({ ...sprintForm, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={sprintForm.status}
                onValueChange={(v) => setSprintForm({ ...sprintForm, status: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowSprintDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sprintSaving}>
                {sprintSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Sprint
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Members management dialog */}
      <MembersDialog
        open={showMembers}
        onOpenChange={setShowMembers}
        project={project}
        onChanged={fetchProject}
      />

      {/* Delete confirmation */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the project. Its tasks and sprints will be kept but
              unlinked from the project.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const MembersDialog = ({ open, onOpenChange, project, onChanged }) => {
  const [orgUsers, setOrgUsers] = useState([]);
  const [selected, setSelected] = useState({ add: [], remove: [] });
  const [loading, setLoading] = useState(false);

  const memberIds = useMemo(
    () => new Set((project?.members || []).map((m) => m.id)),
    [project]
  );

  useEffect(() => {
    if (!open) return;
    setSelected({ add: [], remove: [] });
    usersApi
      .getUsers(false)
      .then((res) => {
        const data = res?.data?.data || res?.data || [];
        setOrgUsers(Array.isArray(data) ? data : data.users || []);
      })
      .catch(() => setOrgUsers([]));
  }, [open]);

  const isMember = (id) => memberIds.has(id);

  const toggle = (id) => {
    setSelected((prev) => {
      const member = isMember(id);
      const add = member ? prev.add.filter((x) => x !== id) : [...prev.add, id];
      const remove = member ? [...prev.remove, id] : prev.remove.filter((x) => x !== id);
      return { add, remove };
    });
  };

  const dirty = (id) =>
    selected.add.includes(id) || selected.remove.includes(id);

  const save = async () => {
    try {
      setLoading(true);
      if (selected.add.length) {
        await projectsApi.manageMembers(project.id, "add", selected.add);
      }
      if (selected.remove.length) {
        await projectsApi.manageMembers(project.id, "remove", selected.remove);
      }
      toast.success("Members updated");
      onChanged();
      onOpenChange(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update members");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Members — {project?.name}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-72 border rounded-md p-2">
          {orgUsers.map((u) => {
            const member = isMember(u.id);
            const changed = dirty(u.id);
            return (
              <label
                key={u.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-sm ${
                  changed ? "bg-amber-50" : "hover:bg-muted"
                }`}
              >
                <Checkbox
                  checked={member ? !selected.remove.includes(u.id) : selected.add.includes(u.id)}
                  onCheckedChange={() => toggle(u.id)}
                />
                <span className="flex-1">{u.name}</span>
                <span className="text-xs text-muted-foreground">{u.email}</span>
                {member && <Badge variant="secondary" className="text-[10px]">member</Badge>}
                {changed && (
                  <Badge variant="outline" className="text-[10px]">
                    {member ? "will remove" : "will add"}
                  </Badge>
                )}
              </label>
            );
          })}
        </ScrollArea>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={loading || (!selected.add.length && !selected.remove.length)}>
            {loading ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProjectDetails;
