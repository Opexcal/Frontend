import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Link } from "react-router-dom";
import { Search, UserPlus, Users, UserCheck, ShieldCheck, Archive, RotateCcw, Pencil, Eye } from "lucide-react";
import AddUserModal from "./users/AddUserModal";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/api/usersApi";
import { toast } from "sonner";
import { roleDisplayMap as roleLabelMap, roleColors } from '../../constant/roleMapDisplay';
import EditUserModal from "./users/EditUserModal"

const initials = (name = "") =>
  name.split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return isNaN(d) ? "—" : d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
};

const StatCard = ({ icon, label, value, tint }) => {
  const Icon = icon;
  return (
  <Card className="p-4 flex items-center gap-3">
    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tint}`}>
      <Icon className="h-5 w-5" />
    </div>
    <div>
      <p className="text-2xl font-semibold leading-none">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  </Card>
  );
};

const UserManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showAddUser, setShowAddUser] = useState(false);
  const [view, setView] = useState("active");
  const [editingUser, setEditingUser] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.list(true);
      const list = res.users || res.data?.users || [];

      setUsers(
        list.map((u) => ({
          id: u._id || u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          createdAt: u.createdAt,
          groups: Array.isArray(u.groups)
            ? u.groups.map((g) => (typeof g === "object" ? g.name : g)).filter(Boolean)
            : [],
        }))
      );
    } catch (error) {
      toast.error("Failed to load users", {
        description: error?.message || "Please try again later.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const hasPermission = (permission) => {
    if (!currentUser) return false;
    if (currentUser.role === "SuperAdmin") return true;
    if (currentUser.role === "Admin" && permission === "manage_users") return true;
    return false;
  };

  const handleUserCreated = () => {
    loadUsers();
    toast.success("Success!", {
      description: "The new user has been added.",
    });
  };

  const stats = useMemo(() => {
    const active = users.filter((u) => u.isActive);
    return {
      total: users.length,
      active: active.length,
      admins: active.filter((u) => ["Admin", "SuperAdmin"].includes(u.role)).length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = query.toLowerCase();
    return users.filter((u) => {
      const inView = view === "active" ? u.isActive : !u.isActive;
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      return inView && matchesSearch && matchesRole;
    });
  }, [users, query, view, roleFilter]);

  const archiveUser = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await usersApi.deactivate(archiveTarget.id);
      setUsers((prev) =>
        prev.map((u) => (u.id === archiveTarget.id ? { ...u, isActive: false } : u))
      );
      toast.success("User archived", {
        description: `${archiveTarget.name} no longer has access.`,
      });
    } catch (error) {
      toast.error("Failed to archive", {
        description: error?.message || error?.data?.message || "Please try again later.",
      });
    } finally {
      setArchiving(false);
      setArchiveTarget(null);
    }
  };

  const restoreUser = async (id) => {
    try {
      await usersApi.reactivate(id);
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, isActive: true } : u))
      );
      toast.success("User restored", {
        description: "The user has been reactivated.",
      });
    } catch (error) {
      toast.error("Failed to restore", {
        description: error?.message || error?.data?.message || "Please try again later.",
      });
    }
  };

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">User Management</h1>
          <p className="text-sm text-muted-foreground">Manage users, roles, and permissions</p>
        </div>
        {hasPermission("manage_users") && (
          <Button onClick={() => setShowAddUser(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add User
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Total users" value={stats.total} tint="bg-primary/10 text-primary" />
        <StatCard icon={UserCheck} label="Active" value={stats.active} tint="bg-emerald-500/10 text-emerald-600" />
        <StatCard icon={ShieldCheck} label="Admins" value={stats.admins} tint="bg-amber-500/10 text-amber-600" />
      </div>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="active">Active Users</TabsTrigger>
              <TabsTrigger value="archived">Archived Users</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name or email…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-8 w-56"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {Object.keys(roleLabelMap).map((r) => (
                  <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground border-b">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Groups</th>
                  <th className="pb-3 font-medium">Joined</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">
                        No {view === "active" ? "active" : "archived"} users match your filters
                      </p>
                    </td>
                  </tr>
                )}
                {filteredUsers.map((u) => {
                  const isSelf = currentUser && currentUser.id === u.id;

                  return (
                    <tr key={u.id} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {initials(u.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{u.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${roleColors[u.role] || "bg-slate-100 text-slate-700"}`}>
                          {roleLabelMap[u.role] || u.role}
                        </span>
                      </td>
                      <td>
                        {u.isActive ? (
                          <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            Archived
                          </Badge>
                        )}
                      </td>
                      <td>
                        {u.groups.length === 0 ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {u.groups.slice(0, 2).map((g) => (
                              <Badge key={g} variant="secondary" className="text-[10px] font-normal">
                                {g}
                              </Badge>
                            ))}
                            {u.groups.length > 2 && (
                              <Badge variant="secondary" className="text-[10px] font-normal">
                                +{u.groups.length - 2}
                              </Badge>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="text-sm text-muted-foreground whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingUser(u)}
                            title="Edit user"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" asChild title="View profile">
                            <Link to={`/admin/users/${u.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          </Button>

                          {view === "active" ? (
                            hasPermission("manage_users") && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                disabled={isSelf}
                                onClick={() => setArchiveTarget(u)}
                                title={isSelf ? "You cannot archive your own account" : "Archive user"}
                              >
                                <Archive className="h-3.5 w-3.5" />
                              </Button>
                            )
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => restoreUser(u.id)}
                              title="Restore user"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AlertDialog open={!!archiveTarget} onOpenChange={(open) => !open && setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiveTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will lose access to the workspace and appear under Archived Users.
              You can restore them at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archiving}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={archiveUser} disabled={archiving}>
              {archiving ? "Archiving…" : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddUserModal open={showAddUser} onOpenChange={setShowAddUser} onSuccess={handleUserCreated} />
      <EditUserModal
        open={!!editingUser}
        onOpenChange={(open) => !open && setEditingUser(null)}
        userId={editingUser?.id}
        onSuccess={() => {
          loadUsers();
          setEditingUser(null);
          toast.success("User updated successfully");
        }}
      />
    </div>
  );
};

export default UserManagement;
