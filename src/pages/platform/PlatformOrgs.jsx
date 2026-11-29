import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2, Users, CheckSquare, Calendar, FileText, Zap,
  MessageSquare, ShieldAlert, ShieldCheck, ChevronDown, ChevronUp,
  Activity, Database
} from "lucide-react";
import { toast } from "sonner";
import { platformApi } from "../../api/platformApi";

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");

const Stat = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-2 text-sm">
    <Icon className="h-4 w-4 text-muted-foreground" />
    <span className="text-muted-foreground">{label}:</span>
    <span className="font-medium">{value}</span>
  </div>
);

const PlatformOrgs = () => {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState({});
  const [toggling, setToggling] = useState(null);

  const load = async () => {
    try {
      const res = await platformApi.listOrgs();
      setOrgs(res?.data?.organizations || []);
    } catch {
      toast.error("Failed to load organizations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleExpand = async (org) => {
    if (expanded === org.id) { setExpanded(null); return; }
    setExpanded(org.id);
    if (!detail[org.id]) {
      try {
        const res = await platformApi.getOrg(org.id);
        setDetail((d) => ({ ...d, [org.id]: res?.data?.organization }));
      } catch {
        toast.error("Failed to load organization details");
      }
    }
  };

  const toggleStatus = async (org) => {
    setToggling(org.id);
    try {
      await platformApi.setOrgStatus(org.id, !org.isActive);
      toast.success(org.isActive ? `${org.name} suspended` : `${org.name} reactivated`);
      await load();
      setDetail((d) => { const n = { ...d }; delete n[org.id]; return n; });
    } catch (err) {
      toast.error(err?.data?.message || "Action failed");
    } finally {
      setToggling(null);
    }
  };

  if (loading) {
    return <div className="p-6 space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Building2 className="h-6 w-6" /> Platform — Organizations
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage all organizations on Cadence. You can see usage stats and org status —
          organization content (tasks, messages, documents) is never accessible here.
        </p>
      </div>

      <div className="space-y-4">
        {orgs.map((org) => (
          <Card key={org.id} className={!org.isActive ? "opacity-70 border-destructive/40" : ""}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: org.primaryColor || "#6366f1" }}
                  >
                    {org.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">{org.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">/{org.slug} · joined {formatDate(org.createdAt)}</p>
                  </div>
                  {org.isActive
                    ? <Badge variant="secondary" className="gap-1"><ShieldCheck className="h-3 w-3" />Active</Badge>
                    : <Badge variant="destructive" className="gap-1"><ShieldAlert className="h-3 w-3" />Suspended</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => toggleExpand(org)}>
                    {expanded === org.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    <span className="ml-1">{expanded === org.id ? "Hide" : "Details"}</span>
                  </Button>
                  <Button
                    variant={org.isActive ? "destructive" : "default"}
                    size="sm"
                    disabled={toggling === org.id}
                    onClick={() => toggleStatus(org)}
                  >
                    {org.isActive ? "Suspend" : "Reactivate"}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <Stat icon={Users} label="Users" value={org.stats.users} />
                <Stat icon={CheckSquare} label="Tasks" value={org.stats.tasks} />
                <Stat icon={Calendar} label="Events" value={org.stats.events} />
                <Stat icon={FileText} label="Docs" value={org.stats.documents} />
                <Stat icon={Zap} label="Sprints" value={org.stats.sprints} />
              </div>
              {org.lastActivityAt && (
                <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                  <Activity className="h-3 w-3" /> Last activity: {new Date(org.lastActivityAt).toLocaleString()}
                </p>
              )}

              {expanded === org.id && (
                <div className="mt-4 pt-4 border-t space-y-3">
                  {!detail[org.id] ? (
                    <Skeleton className="h-20 w-full" />
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <Stat icon={Users} label="Groups" value={detail[org.id].stats.groups} />
                        <Stat icon={MessageSquare} label="Chats" value={detail[org.id].stats.conversations} />
                        <Stat icon={Database} label="Doc storage" value={formatBytes(detail[org.id].stats.documentStorageBytes)} />
                        <Stat icon={Activity} label="Audit entries" value={detail[org.id].stats.auditLogs} />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Role distribution</p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(detail[org.id].roleDistribution || {}).map(([role, count]) => (
                            <Badge key={role} variant="outline">{role}: {count}</Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {orgs.length === 0 && (
          <Card><CardContent className="py-12 text-center text-muted-foreground">No organizations found.</CardContent></Card>
        )}
      </div>
    </div>
  );
};

export default PlatformOrgs;
