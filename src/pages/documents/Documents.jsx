import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
import {
  FileText, FileSpreadsheet, FileImage, FileArchive, Presentation,
  File, Search, Upload, Download, Trash2, Users, Building2,
  ExternalLink, Loader2, FolderKanban,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { documentsApi } from "../../api/documentsApi";
import { groupsApi } from "../../api/groupsApi";
import { projectsApi } from "../../api/projectsApi";

const ORG_SCOPE = "__org__";

const fileIcon = (mime = "") => {
  if (mime.includes("pdf") || mime.includes("word") || mime === "text/plain" || mime === "text/markdown") return FileText;
  if (mime.includes("sheet") || mime === "text/csv") return FileSpreadsheet;
  if (mime.startsWith("image/")) return FileImage;
  if (mime.includes("presentation")) return Presentation;
  if (mime.includes("zip")) return FileArchive;
  return File;
};

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

const DocRow = ({ doc, canDelete, onDelete }) => {
  const Icon = fileIcon(doc.mimeType);
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 hover:bg-muted/40 transition-colors">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{doc.title}</p>
        <p className="text-xs text-muted-foreground truncate">
          {doc.fileName} · {formatSize(doc.size)} · {doc.uploader?.name} · {timeAgo(doc.createdAt)}
        </p>
        {doc.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{doc.description}</p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <Button variant="ghost" size="icon" asChild title="Open" className="h-8 w-8">
          <Link to={`/documents/${doc.id}`}>
            <ExternalLink className="h-4 w-4" />
          </Link>
        </Button>
        <Button variant="ghost" size="icon" asChild title="Download" className="h-8 w-8">
          <a href={documentsApi.fileUrl(doc.id)} download={doc.fileName}>
            <Download className="h-4 w-4" />
          </a>
        </Button>
        {canDelete && (
          <Button variant="ghost" size="icon" onClick={() => onDelete(doc)} title="Delete" className="h-8 w-8">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        )}
      </div>
    </div>
  );
};

const Documents = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState(ORG_SCOPE);
  const fileInputRef = useRef(null);

  const isAdmin = ["SuperAdmin", "Admin"].includes(user?.role);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [docsRes, groupsRes, projectsRes] = await Promise.all([
        documentsApi.list(),
        groupsApi.getGroups().catch(() => null),
        projectsApi.getProjects().catch(() => null),
      ]);
      setDocuments(docsRes?.data?.documents || []);
      setGroups(groupsRes?.data || []);
      setProjects(projectsRes?.data?.data || projectsRes?.data || []);
    } catch (error) {
      toast.error("Failed to load documents", { description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const myGroups = useMemo(
    () => groups.filter((g) => g.members?.some((m) => m.id === user?.id)),
    [groups, user?.id]
  );
  const uploadableGroups = isAdmin ? groups : myGroups;
  const myProjects = useMemo(
    () => projects.filter((p) => p.members?.some((m) => m.id === user?.id)),
    [projects, user?.id]
  );
  const uploadableProjects = isAdmin ? projects : myProjects;

  const orgDocs = useMemo(
    () => documents.filter((d) => !d.groupId && !d.projectId),
    [documents]
  );
  const groupDocs = useMemo(() => {
    const map = new Map();
    documents.filter((d) => d.groupId).forEach((d) => {
      const key = d.groupId;
      if (!map.has(key)) map.set(key, { group: d.group, docs: [] });
      map.get(key).docs.push(d);
    });
    return [...map.values()];
  }, [documents]);
  const projectDocs = useMemo(() => {
    const map = new Map();
    documents.filter((d) => d.projectId && !d.groupId).forEach((d) => {
      const key = d.projectId;
      if (!map.has(key)) map.set(key, { project: d.project, docs: [] });
      map.get(key).docs.push(d);
    });
    return [...map.values()];
  }, [documents]);

  const filtered = (docs) => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) => d.title?.toLowerCase().includes(q) || d.fileName?.toLowerCase().includes(q)
    );
  };

  const canDeleteDoc = (doc) =>
    isAdmin || doc.uploader?.id === user?.id;

  const resetUpload = () => {
    setFile(null);
    setTitle("");
    setDescription("");
    const fallback =
      (isAdmin ? ORG_SCOPE : null) ||
      (uploadableGroups[0] ? `group:${uploadableGroups[0].id}` : null) ||
      (uploadableProjects[0] ? `project:${uploadableProjects[0].id}` : ORG_SCOPE);
    setScope(fallback);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose a file");
      return;
    }
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title || file.name);
      if (description) formData.append("description", description);
      if (scope === ORG_SCOPE) {
        formData.append("scope", "organization");
      } else if (scope.startsWith("project:")) {
        formData.append("scope", "project");
        formData.append("projectId", scope.replace("project:", ""));
      } else {
        formData.append("scope", "group");
        formData.append("groupId", scope.replace("group:", ""));
      }
      await documentsApi.upload(formData);
      toast.success("Document uploaded");
      setUploadOpen(false);
      resetUpload();
      fetchAll();
    } catch (error) {
      toast.error("Upload failed", { description: error?.response?.data?.message || error?.message });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    try {
      await documentsApi.remove(doc.id);
      toast.success("Document deleted");
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (error) {
      toast.error("Delete failed", { description: error?.message });
    }
  };

  const renderSection = (titleNode, icon, docs, emptyText) => {
    const visible = filtered(docs);
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {icon}
          <h2 className="text-base font-semibold">{titleNode}</h2>
          <Badge variant="secondary">{visible.length}</Badge>
        </div>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground pl-7">{emptyText}</p>
        ) : (
          <div className="space-y-2">
            {visible.map((doc) => (
              <DocRow key={doc.id} doc={doc} canDelete={canDeleteDoc(doc)} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Documents</h1>
          <p className="text-sm text-muted-foreground">
            PRDs, specs and team files — organization-wide or limited to a group.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search documents…"
              className="pl-8 w-full sm:w-56"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => { resetUpload(); setUploadOpen(true); }} className="flex-shrink-0">
            <Upload className="h-4 w-4 mr-2" /> Upload
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : documents.length === 0 && !search ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium">No documents yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Upload PRDs, specs or any files your team needs.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {renderSection(
            "Organization",
            <Building2 className="h-4 w-4 text-primary" />,
            orgDocs,
            "No organization-wide documents."
          )}
          {groupDocs.map(({ group, docs }) =>
            renderSection(
              <span className="flex items-center gap-2">{group?.name || "Group"} <Users className="h-3.5 w-3.5 text-muted-foreground" /></span>,
              <Users className="h-4 w-4 text-primary" />,
              docs,
              "No documents in this group yet."
            )
          )}
          {projectDocs.map(({ project, docs }) =>
            renderSection(
              <span className="flex items-center gap-2">{project?.name || "Project"} <FolderKanban className="h-3.5 w-3.5 text-muted-foreground" /></span>,
              <FolderKanban className="h-4 w-4 text-primary" />,
              docs,
              "No documents in this project yet."
            )
          )}
          {search && orgDocs.length + groupDocs.reduce((n, g) => n + g.docs.length, 0) + projectDocs.reduce((n, g) => n + g.docs.length, 0) === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No documents match your search.</p>
          )}
        </div>
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-2">
              <Label>File</Label>
              <Input
                ref={fileInputRef}
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ""));
                }}
              />
              <p className="text-xs text-muted-foreground">PDF, Office docs, images, text — max 15MB</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-title">Title</Label>
              <Input
                id="doc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q4 Product Requirements"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-desc">Description (optional)</Label>
              <Textarea
                id="doc-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="What is this document about?"
              />
            </div>
            <div className="space-y-2">
              <Label>Visible to</Label>
              <Select value={scope} onValueChange={setScope}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {isAdmin && <SelectItem value={ORG_SCOPE}>Everyone in the organization</SelectItem>}
                  {uploadableGroups.map((g) => (
                    <SelectItem key={g.id} value={`group:${g.id}`}>
                      {g.name} members only
                    </SelectItem>
                  ))}
                  {uploadableProjects.map((p) => (
                    <SelectItem key={p.id} value={`project:${p.id}`}>
                      {p.name} members only
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={uploading || !file}>
                {uploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Upload
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Documents;
