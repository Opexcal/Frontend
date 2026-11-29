import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Download, FileText, Users, Building2 } from "lucide-react";
import { documentsApi } from "../../api/documentsApi";

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isPreviewable = (mime = "", name = "") => {
  if (mime.startsWith("image/") || mime === "application/pdf") return true;
  if (["text/plain", "text/markdown", "text/csv"].includes(mime)) return true;
  return /\.(md|txt|csv|log)$/i.test(name || "");
};

const DocumentViewer = () => {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [blobUrl, setBlobUrl] = useState(null);
  const [textContent, setTextContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let objectUrl = null;
    const load = async () => {
      try {
        setLoading(true);
        const [metaRes, blobRes] = await Promise.all([
          documentsApi.get(id),
          documentsApi.fileBlob(id),
        ]);
        const document = metaRes?.data?.document;
        setDoc(document);

        const blob = blobRes?.data instanceof Blob
          ? blobRes.data
          : new Blob([blobRes?.data], { type: document?.mimeType });

        const previewable = isPreviewable(document?.mimeType, document?.fileName);
        if (previewable) {
          if (document?.mimeType.startsWith("text/") || /\.(md|txt|csv|log)$/i.test(document?.fileName || "")) {
            const text = await blob.text();
            setTextContent(text);
          } else {
            objectUrl = URL.createObjectURL(blob);
            setBlobUrl(objectUrl);
          }
        }
      } catch (err) {
        setError(err?.response?.data?.message || err?.message || "Failed to load document");
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);

  const previewKind = useMemo(() => {
    if (!doc) return null;
    if (doc.mimeType.startsWith("image/")) return "image";
    if (doc.mimeType === "application/pdf") return "pdf";
    if (textContent !== null) return "text";
    return "unsupported";
  }, [doc, textContent]);

  if (loading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[70vh] w-full" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="p-6 max-w-5xl mx-auto text-center space-y-4">
        <p className="text-muted-foreground">{error || "Document not found."}</p>
        <Link to="/documents"><Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" />Back to Documents</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/documents">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold truncate">{doc.title}</h1>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
              <span>{doc.fileName} · {formatSize(doc.size)}</span>
              {doc.group ? (
                <Badge variant="secondary" className="gap-1"><Users className="h-3 w-3" />{doc.group.name}</Badge>
              ) : (
                <Badge variant="secondary" className="gap-1"><Building2 className="h-3 w-3" />Organization</Badge>
              )}
              <span>· {doc.uploader?.name}</span>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={documentsApi.fileUrl(doc.id)} download={doc.fileName}>
            <Download className="h-4 w-4 mr-2" /> Download
          </a>
        </Button>
      </div>

      {doc.description && (
        <p className="text-sm text-muted-foreground">{doc.description}</p>
      )}

      <div className="rounded-lg border bg-card overflow-hidden" style={{ minHeight: "70vh" }}>
        {previewKind === "pdf" && blobUrl && (
          <iframe src={blobUrl} title={doc.title} className="w-full h-[75vh]" />
        )}
        {previewKind === "image" && blobUrl && (
          <div className="flex items-center justify-center p-6">
            <img src={blobUrl} alt={doc.title} className="max-w-full max-h-[75vh] object-contain" />
          </div>
        )}
        {previewKind === "text" && (
          <pre className="p-6 text-sm whitespace-pre-wrap font-mono overflow-auto max-h-[75vh]">{textContent}</pre>
        )}
        {previewKind === "unsupported" && (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <div>
              <p className="font-medium">Preview isn't available for this file type</p>
              <p className="text-sm text-muted-foreground mt-1">
                {doc.fileName} — download it to open in the appropriate app.
              </p>
            </div>
            <Button asChild>
              <a href={documentsApi.fileUrl(doc.id)} download={doc.fileName}>
                <Download className="h-4 w-4 mr-2" /> Download {doc.fileName}
              </a>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentViewer;
