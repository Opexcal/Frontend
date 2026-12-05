import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock, MapPin, Users, Link as LinkIcon, Repeat, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from 'sonner';
import { eventsApi } from "../../api/eventsApi";
import { projectsApi } from "../../api/projectsApi";
import { usersApi } from "@/api/usersApi";
import UserMultiSelect from "@/components/UserMultiSelect";
import { useAuth } from "@/context/AuthContext";

const CreateEventForm = ({ onClose, eventData, isEditMode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const canInvite = ['Admin', 'SuperAdmin'].includes(user?.role);
  const [teamMembers, setTeamMembers] = useState([]);
  const [selectedAttendees, setSelectedAttendees] = useState([]);
  const [recurrence, setRecurrence] = useState({ freq: "", interval: 1, endDate: undefined });
  const [suggestions, setSuggestions] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    projectsApi.getProjects()
      .then((res) => setProjects(res?.data?.data || res?.data || []))
      .catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    if (!canInvite) return;

    const fetchUsers = async () => {
      try {
        const response = await usersApi.getUsers();
        setTeamMembers(response.data?.users || []);
      } catch (error) {
        console.error("Failed to fetch users:", error);
      }
    };

    fetchUsers();
  }, [canInvite]);
  
  // Initialize dates from eventData if editing
  const [startDate, setStartDate] = useState(
    isEditMode && eventData?.start ? new Date(eventData.start) : undefined
  );
  const [endDate, setEndDate] = useState(
    isEditMode && eventData?.end ? new Date(eventData.end) : undefined
  );
  
  const existingReminder = isEditMode && eventData?.reminders?.length
    ? eventData.reminders[0].minutesBefore?.toString()
    : undefined;

  const [formData, setFormData] = useState({
    title: isEditMode && eventData ? eventData.title : "",
    description: isEditMode && eventData ? eventData.description || "" : "",
    eventType: isEditMode && eventData ? eventData.type.charAt(0).toUpperCase() + eventData.type.slice(1) : "",
    startTime: isEditMode && eventData?.start ? format(new Date(eventData.start), "HH:mm") : "",
    endTime: isEditMode && eventData?.end ? format(new Date(eventData.end), "HH:mm") : "",
    location: isEditMode && eventData ? eventData.location || "" : "",
    meetingUrl: isEditMode && eventData ? eventData.onlineLink || "" : "",
    participants: "",
    reminder: existingReminder || "30",
    visibility: isEditMode && eventData ? eventData.visibility : "Public",
    projectId: isEditMode && eventData?.projectId ? eventData.projectId : "none",
  });

  // Load existing recurrence when editing a series master
  useEffect(() => {
    if (isEditMode && eventData?.recurrenceFreq) {
      setRecurrence({
        freq: eventData.recurrenceFreq,
        interval: eventData.recurrenceInterval || 1,
        endDate: eventData.recurrenceEndDate ? new Date(eventData.recurrenceEndDate) : undefined,
      });
    }
  }, [isEditMode, eventData]);

  const handleFindTime = async () => {
    setSuggesting(true);
    setSuggestions([]);
    try {
      // Duration from selected times, default 60 min
      let durationMinutes = 60;
      if (formData.startTime && formData.endTime) {
        const [sh, sm] = formData.startTime.split(':').map(Number);
        const [eh, em] = formData.endTime.split(':').map(Number);
        durationMinutes = Math.max(15, (eh * 60 + em) - (sh * 60 + sm));
      }
      const res = await eventsApi.suggestSlots({
        attendeeIds: selectedAttendees,
        durationMinutes,
        daysAhead: 5,
      });
      setSuggestions(res?.data?.suggestions || []);
      if ((res?.data?.suggestions || []).length === 0) {
        toast.info("No common slots found in the next 5 days");
      }
    } catch (error) {
      toast.error("Could not find available times", {
        description: error?.message || "Please try again.",
      });
    } finally {
      setSuggesting(false);
    }
  };

  const applySuggestion = (s) => {
    const start = new Date(s.start);
    const end = new Date(s.end);
    setStartDate(start);
    setEndDate(end);
    setFormData((f) => ({
      ...f,
      startTime: format(start, "HH:mm"),
      endTime: format(end, "HH:mm"),
    }));
    setSuggestions([]);
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validation
  if (!formData.title || !startDate || !endDate) {
    toast.error("Validation Error", {
      description: "Please fill in all required fields: Title, Start Date, and End Date.",
    });
    return;
  }

  setIsLoading(true);
  
  try {
    // Combine date + time into ISO strings
    const startDateTime = new Date(startDate);
    if (formData.startTime) {
      const [hours, minutes] = formData.startTime.split(':');
      startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0); // ✅ Added seconds/ms
    }
    
    const endDateTime = new Date(endDate);
    if (formData.endTime) {
      const [hours, minutes] = formData.endTime.split(':');
      endDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0); // ✅ Added seconds/ms
    }

    // Map frontend fields to backend schema
    const reminderMinutes = Number(formData.reminder) || 30;

    const eventPayload = {
      title: formData.title,
      description: formData.description,
      startDate: startDateTime.toISOString(),
      endDate: endDateTime.toISOString(),
      type: formData.eventType || 'Meeting',
      // Backend requires a `groupId` for `GroupOnly` events; the form doesn't collect it yet.
      visibility: formData.visibility === 'GroupOnly' ? 'Public' : formData.visibility,
      projectId: formData.projectId && formData.projectId !== 'none' ? formData.projectId : null,
      conferencingLink: formData.meetingUrl || null,
      reminders: [{
        type: 'notification',
        minutesBefore: reminderMinutes
      }],
      location: formData.location || null,
      attendees: canInvite ? selectedAttendees : [],
      ...(recurrence.freq
        ? {
            recurrence: {
              freq: recurrence.freq,
              interval: recurrence.interval || 1,
              endDate: recurrence.endDate ? recurrence.endDate.toISOString() : undefined,
            },
          }
        : {}),
    };
    console.log('📤 Sending event payload:', eventPayload); // ✅ Add debug log

    let response;
    if (isEditMode && eventData) {
      // Update existing event
      response = await eventsApi.updateEvent(eventData.id, eventPayload);
      toast.success("Success", {
        description: "Event updated successfully.",
      });
      window.dispatchEvent(new CustomEvent('eventUpdated', { detail: response.data }));
    } else {
      // Create new event
      response = await eventsApi.createEvent(eventPayload);
      toast.success("Success", {
        description: "Event created successfully.",
      });
      window.dispatchEvent(new CustomEvent('eventCreated', { detail: response.data }));
    }

    window.dispatchEvent(new Event('cadence:refresh-notifications'));
    
    onClose();
    
  } catch (error) {
    toast.error("Error", {
      description:
        error.response?.data?.message ||
        error.message ||
        `Failed to ${isEditMode ? 'update' : 'create'} event.`,
    });
  } finally {
    setIsLoading(false);
  }
};

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Event Details */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Event Details</h3>
        
        <div className="space-y-2">
          <Label htmlFor="title">Event Title *</Label>
          <Input
            id="title"
            placeholder="Project status update"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Weekly sync on project deliverables to discuss progress, blockers, and next steps..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="eventType">Event Type</Label>
          <Select value={formData.eventType} onValueChange={(value) => setFormData({ ...formData, eventType: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select event type" />
            </SelectTrigger>
            <SelectContent>
  <SelectItem value="Meeting">Meeting</SelectItem>
  <SelectItem value="Deadline">Deadline</SelectItem>
  <SelectItem value="Holiday">Holiday</SelectItem>
  <SelectItem value="Task">Task</SelectItem>
  <SelectItem value="Reminder">Reminder</SelectItem>
  <SelectItem value="Other">Other</SelectItem>
</SelectContent>
          </Select>
        </div>

        {canInvite && (
          <div className="space-y-2">
            <Label htmlFor="attendees">Invite Attendees</Label>
            <UserMultiSelect
              users={teamMembers}
              selectedUsers={selectedAttendees}
              onChange={setSelectedAttendees}
              placeholder="Select users to invite..."
            />
            {selectedAttendees.length > 0 && !isEditMode && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFindTime}
                disabled={suggesting}
              >
                <Sparkles className="h-4 w-4 mr-1" />
                {suggesting ? "Finding times…" : "Find a time that works"}
              </Button>
            )}
            {suggestions.length > 0 && (
              <div className="rounded-md border divide-y">
                {suggestions.map((s) => (
                  <button
                    key={s.start}
                    type="button"
                    onClick={() => applySuggestion(s)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Date & Time */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Date & Time</h3>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Start Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !startDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
  <Label htmlFor="visibility">Visibility</Label>
  <Select value={formData.visibility} onValueChange={(value) => setFormData({ ...formData, visibility: value })}>
    <SelectTrigger>
      <SelectValue placeholder="Select visibility" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="Public">Public - Everyone can see</SelectItem>
      <SelectItem value="Private">Private - Only you</SelectItem>
      <SelectItem value="GroupOnly">Group Only - Group members</SelectItem>
    </SelectContent>
  </Select>
</div>

          {projects.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="project">Project</Label>
              <Select
                value={formData.projectId}
                onValueChange={(value) => setFormData({ ...formData, projectId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="No project — org-wide" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No project — org-wide</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="startTime">Start Time</Label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="startTime"
                type="time"
                className="pl-9"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>End Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !endDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label htmlFor="endTime">End Time</Label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="endTime"
                type="time"
                className="pl-9"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Location / Platform */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Location / Platform</h3>
        
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="location"
              placeholder="Conference Room A"
              className="pl-9"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="meetingUrl">Meeting URL (Optional)</Label>
          <div className="relative">
            <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="meetingUrl"
              type="url"
              placeholder="https://meet.google.com/..."
              className="pl-9"
              value={formData.meetingUrl}
              onChange={(e) => setFormData({ ...formData, meetingUrl: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Participants */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Participants</h3>
        
        <div className="space-y-2">
          <Label htmlFor="participants">Add Participants</Label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="participants"
              placeholder="Enter team emails (optional)"
              className="pl-9"
              value={formData.participants}
              onChange={(e) => setFormData({ ...formData, participants: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Reminders */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Reminders / Notifications</h3>
        
        <div className="space-y-2">
          <Label htmlFor="reminder">Reminder</Label>
          <Select value={formData.reminder} onValueChange={(value) => setFormData({ ...formData, reminder: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select reminder" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15 minutes before</SelectItem>
              <SelectItem value="30">30 minutes before</SelectItem>
              <SelectItem value="60">1 hour before</SelectItem>
              <SelectItem value="1440">1 day before</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Recurrence */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Repeat</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Frequency</Label>
            <Select
              value={recurrence.freq || "none"}
              onValueChange={(value) =>
                setRecurrence({ ...recurrence, freq: value === "none" ? "" : value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Does not repeat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Does not repeat</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {recurrence.freq && (
            <>
              <div className="space-y-2">
                <Label>Every</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={52}
                    value={recurrence.interval}
                    onChange={(e) =>
                      setRecurrence({ ...recurrence, interval: parseInt(e.target.value) || 1 })
                    }
                  />
                  <span className="text-sm text-muted-foreground whitespace-nowrap">
                    {recurrence.freq === "daily" ? "day(s)" : recurrence.freq === "weekly" ? "week(s)" : "month(s)"}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Ends (optional)</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !recurrence.endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {recurrence.endDate ? format(recurrence.endDate, "PPP") : "Never"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={recurrence.endDate}
                      onSelect={(d) => setRecurrence({ ...recurrence, endDate: d })}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </>
          )}
        </div>
        {recurrence.freq && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Repeat className="h-3 w-3" />
            Occurrences are generated automatically for the next 60 days.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} className="flex-1">
          Cancel
        </Button>
       <Button type="submit" className="flex-1" disabled={isLoading}>
  {isLoading ? (isEditMode ? "Updating..." : "Creating...") : (isEditMode ? "Update Event" : "Create Event")}
</Button>
      </div>
    </form>
  );
};

export default CreateEventForm;
