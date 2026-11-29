import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CalendarClock, ArrowLeft, Trash2, Repeat, CalendarPlus, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { eventsApi } from "../../api/eventsApi";

const FREQ_LABELS = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };

const RecurringEvents = () => {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const fetchSeries = async () => {
    try {
      setLoading(true);
      const res = await eventsApi.getEvents();
      const events = res?.data?.events || res?.events || [];
      // Masters carry recurrenceFreq and are not occurrences themselves
      const masters = events.filter((e) => e.recurrenceFreq && !e.seriesId);
      // Attach occurrence counts
      const occurrences = events.filter((e) => e.seriesId);
      const enriched = masters.map((m) => ({
        ...m,
        occurrenceCount: occurrences.filter((o) => o.seriesId === m.id).length,
        nextOccurrence: occurrences
          .filter((o) => o.seriesId === m.id)
          .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0],
      }));
      setSeries(enriched);
    } catch (error) {
      toast.error("Failed to load recurring events", { description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeries();
    const handler = () => fetchSeries();
    window.addEventListener("eventCreated", handler);
    window.addEventListener("eventUpdated", handler);
    window.addEventListener("cadence:refresh-events", handler);
    return () => {
      window.removeEventListener("eventCreated", handler);
      window.removeEventListener("eventUpdated", handler);
      window.removeEventListener("cadence:refresh-events", handler);
    };
  }, []);

  const handleDeleteSeries = async (master) => {
    if (!window.confirm(`Delete the entire "${master.title}" series including all occurrences?`)) return;
    try {
      setDeletingId(master.id);
      await eventsApi.deleteEvent(master.id);
      toast.success("Series deleted");
      fetchSeries();
    } catch (error) {
      toast.error("Failed to delete series", { description: error?.message });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/calendar">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Recurring Events</h1>
          <p className="text-muted-foreground mt-1">
            Manage repeating event series
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5" />
            Series ({series.length})
          </CardTitle>
          <Button asChild size="sm">
            <Link to="/calendar?create=event">
              <CalendarPlus className="h-4 w-4 mr-1" />
              New Event
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
            </div>
          ) : series.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Repeat className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No recurring events yet.</p>
              <p className="text-xs mt-1">
                Create an event and set a repeat frequency to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {series.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium truncate">{s.title}</h3>
                      <Badge variant="secondary" className="shrink-0">
                        {FREQ_LABELS[s.recurrenceFreq] || s.recurrenceFreq}
                        {s.recurrenceInterval > 1 ? ` ×${s.recurrenceInterval}` : ""}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Started {new Date(s.startDate).toLocaleDateString()} ·{" "}
                      {s.occurrenceCount} upcoming occurrence{s.occurrenceCount === 1 ? "" : "s"}
                      {s.nextOccurrence && (
                        <> · Next: {new Date(s.nextOccurrence.startDate).toLocaleString()}</>
                      )}
                      {s.recurrenceEndDate && (
                        <> · Ends {new Date(s.recurrenceEndDate).toLocaleDateString()}</>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive shrink-0"
                    onClick={() => handleDeleteSeries(s)}
                    disabled={deletingId === s.id}
                  >
                    {deletingId === s.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RecurringEvents;
