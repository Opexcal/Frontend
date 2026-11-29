import { useEffect, useState, useCallback } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import TaskCard from "@/components/team/TaskCard";
import { tasksApi, usersApi } from "@/api";
import { useAuth } from "@/context/AuthContext";

const TAB_TO_STATUS = {
  pending: "Pending",
  accepted: "In-Progress",
  declined: "Rejected",
};

/**
 * TaskDelegation - Accept, decline, or reassign tasks assigned to the current user.
 * Backed by /api/tasks and /api/users.
 */
const TaskDelegation = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [filteredAssignments, setFilteredAssignments] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState([]);

  // Dialog states (TaskCard handles accept/decline internally via tasksApi)
  const [showReassignDialog, setShowReassignDialog] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [reassignTo, setReassignTo] = useState("");
  const [isReassigning, setIsReassigning] = useState(false);

  const isAdmin = ["SuperAdmin", "Admin"].includes(user?.role);

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tasksApi.getTasks();
      const tasks = res?.data?.tasks || res?.tasks || [];
      const myId = user?.id || user?._id;

      // Only tasks where the current user is an assignee
      const mine = tasks.filter((t) =>
        (t.assignees || []).some(
          (a) => (a._id || a).toString() === myId?.toString()
        )
      );
      setAssignments(mine);
    } catch (error) {
      console.error("Error fetching assignments:", error);
      toast.error("Failed to load assignments");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  // Load org members for reassignment (admin endpoints only)
  useEffect(() => {
    if (!isAdmin) return;
    usersApi
      .getUsers(false)
      .then((res) => {
        const users = res?.data?.users || res?.users || [];
        setTeamMembers(
          users
            .filter((u) => u.isActive !== false)
            .map((u) => ({ id: u._id || u.id, name: u.name, email: u.email }))
        );
      })
      .catch(() => setTeamMembers([]));
  }, [isAdmin]);

  useEffect(() => {
    filterAssignments();
  }, [assignments, selectedTab, searchQuery]);

  const filterAssignments = () => {
    let filtered = [...assignments];

    if (selectedTab !== "all") {
      filtered = filtered.filter((a) => a.status === TAB_TO_STATUS[selectedTab]);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          (a.title || "").toLowerCase().includes(query) ||
          (a.createdBy?.name || "").toLowerCase().includes(query)
      );
    }

    setFilteredAssignments(filtered);
  };

  const handleReassign = (assignment) => {
    setSelectedAssignment(assignment);
    setShowReassignDialog(true);
  };

  const canReassign = (assignment) => {
    if (!assignment) return false;
    const myId = user?.id || user?._id;
    const creatorId = (assignment.createdBy?._id || assignment.createdBy)?.toString();
    return isAdmin || creatorId === myId?.toString();
  };

  const confirmReassign = async () => {
    if (!selectedAssignment || !reassignTo) return;
    setIsReassigning(true);
    try {
      await tasksApi.updateTask(selectedAssignment._id, {
        assignees: [reassignTo],
      });
      toast.success("Task reassigned");
      setShowReassignDialog(false);
      setReassignTo("");
      setSelectedAssignment(null);
      await fetchAssignments();
    } catch (error) {
      toast.error("Failed to reassign task", {
        description: error.response?.data?.message || error.message,
      });
    } finally {
      setIsReassigning(false);
    }
  };

  const statusCounts = (status) =>
    assignments.filter((a) => a.status === status).length;

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Task Assignments</h1>
        <p className="text-muted-foreground mt-1">
          Accept, decline, or reassign tasks assigned to you
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search task titles or assignees..."
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="all">
            All{" "}
            {assignments.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {assignments.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending
            {statusCounts("Pending") > 0 && (
              <Badge variant="destructive" className="ml-2">
                {statusCounts("Pending")}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accepted">
            Accepted
            {statusCounts("In-Progress") > 0 && (
              <Badge variant="secondary" className="ml-2">
                {statusCounts("In-Progress")}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="declined">
            Declined
            {statusCounts("Rejected") > 0 && (
              <Badge variant="outline" className="ml-2">
                {statusCounts("Rejected")}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value={selectedTab} className="space-y-4 mt-6">
          {filteredAssignments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                No assignments in this category
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAssignments.map((assignment) => (
                <TaskCard
                  key={assignment._id}
                  task={assignment}
                  variant="delegation"
                  showActions
                  onRefresh={fetchAssignments}
                  onReassign={
                    canReassign(assignment) ? () => handleReassign(assignment) : undefined
                  }
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Reassign Dialog */}
      <Dialog open={showReassignDialog} onOpenChange={setShowReassignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign Task</DialogTitle>
            <DialogDescription>
              Select a team member to reassign this task to
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Task</h4>
              <p className="text-sm text-muted-foreground">
                {selectedAssignment?.title}
              </p>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Reassign To
              </label>
              <Select value={reassignTo} onValueChange={setReassignTo}>
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {teamMembers
                    .filter((m) => m.id !== (user?.id || user?._id))
                    .map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowReassignDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmReassign}
              disabled={!reassignTo || isReassigning}
            >
              {isReassigning ? "Reassigning..." : "Reassign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TaskDelegation;
