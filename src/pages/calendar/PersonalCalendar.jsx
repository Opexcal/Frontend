import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight,
  ArrowRight, Filter
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, 
  startOfWeek, endOfWeek, isSameDay, isToday, isSameMonth,
  addMonths, subMonths, parseISO, getDay, addDays
} from "date-fns";
import { eventsApi } from "../../api/eventsApi"
import { toast } from "sonner";




const PersonalCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month");
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTypes, setSelectedTypes] = useState({
    meetings: true,
    deadlines: true,
    personal: true,
    holidays: true
  });
  const navigate = useNavigate();

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const daysInMonth = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

const eventsForDate = (date) => {
  return filteredEvents.filter(event => {
    const eventDate = parseISO(event.start);
    return isSameDay(eventDate, date);
  });
};



const fetchPersonalEvents = async () => {
      setIsLoading(true);
      try {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        
        const response = await eventsApi.getEventsInRange(monthStart, monthEnd);
        
        // Backend already filters by user permissions
        // Filter personal events (Private or created by user)
        const personalEvents = response.data.map(event => ({
          id: event._id,
          title: event.title,
          start: event.startDate,
          end: event.endDate,
          type: event.type.toLowerCase(),
          color: getColorByType(event.type),
          isPersonal: event.visibility === 'Private',
          isAllDay: isAllDayEvent(event.startDate, event.endDate),
          description: event.description,
          location: event.location,
          conferencingLink: event.conferencingLink
        }));
        
        setEvents(personalEvents);
      } catch (error) {
        toast.error("Failed to Load Personal Events", {
  description: "Unable to fetch your calendar events. Please try again."
});

      } finally {
        setIsLoading(false);
      }
    };

  // In each calendar view component
useEffect(() => {
  const handleEventChange = (e) => {
    // Refetch events when an event is created/updated/deleted
    fetchPersonalEvents();
  };

  window.addEventListener('eventCreated', handleEventChange);
  window.addEventListener('eventUpdated', handleEventChange);
  window.addEventListener('eventDeleted', handleEventChange);

  return () => {
    window.removeEventListener('eventCreated', handleEventChange);
    window.removeEventListener('eventUpdated', handleEventChange);
    window.removeEventListener('eventDeleted', handleEventChange);
  };
}, []);
  // Fetch events for current month
  useEffect(() => {
    fetchPersonalEvents();
  }, [currentDate]);

  const getColorByType = (type) => {
    const typeMap = {
      'meeting': 'blue',
      'deadline': 'red',
      'holiday': 'green',
      'task': 'orange',
      'reminder': 'purple',
      'other': 'gray'
    };
    return typeMap[type.toLowerCase()] || 'blue';
  };

  const isAllDayEvent = (start, end) => {
    const duration = (new Date(end) - new Date(start)) / (1000 * 60 * 60);
    return duration >= 23;
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Loading calendar...</div>;
  }

  const getEventColor = (color) => {
    const colors = {
      green: "bg-green-500",
      blue: "bg-blue-500",
      purple: "bg-purple-500",
      red: "bg-red-500",
      orange: "bg-orange-500"
    };
    return colors[color] || "bg-primary";
  };

  const handlePreviousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const handleDayClick = (date) => {
    navigate("/calendar/day", { state: { date: date.toISOString() } });
  };

const filteredEvents = events.filter(event => {
  const eventType = event.type.toLowerCase();
  
  if (eventType === "meeting" && !selectedTypes.meetings) return false;
  if (eventType === "deadline" && !selectedTypes.deadlines) return false;
  if (eventType === "holiday" && !selectedTypes.holidays) return false;
  
  // Handle "personal" filter - this might need adjustment based on your event structure
  // If you have a specific "personal" type:
  if (eventType === "personal" && !selectedTypes.personal) return false;
  
  // OR if "personal" means private visibility:
  // if (event.isPersonal && !selectedTypes.personal) return false;
  
  return true;
});
  const upcomingEvents = filteredEvents
    .filter(event => parseISO(event.start) >= new Date())
    .sort((a, b) => parseISO(a.start) - parseISO(b.start))
    .slice(0, 5);

  const eventsByDate = filteredEvents.reduce((acc, event) => {
    const date = format(parseISO(event.start), "yyyy-MM-dd");
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {});

  // Agenda view grouping
  const getAgendaGroups = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = addDays(today, 1);
    const weekEnd = addDays(today, 7);

    const groups = {
      today: { label: "Today", events: [] },
      tomorrow: { label: "Tomorrow", events: [] },
      thisWeek: { label: "This Week", events: [] },
      later: { label: "Later", events: [] }
    };

    filteredEvents.forEach(event => {
      const eventDate = parseISO(event.start);
      if (isSameDay(eventDate, today)) {
        groups.today.events.push(event);
      } else if (isSameDay(eventDate, tomorrow)) {
        groups.tomorrow.events.push(event);
      } else if (eventDate < weekEnd) {
        groups.thisWeek.events.push(event);
      } else {
        groups.later.events.push(event);
      }
    });

    return Object.values(groups).filter(group => group.events.length > 0);
  };


  // Replace your current stats calculation with this:
const stats = {
  thisWeek: filteredEvents.filter(e => {
    const eventDate = parseISO(e.start);
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);
    return eventDate >= weekStart && eventDate <= weekEnd;
  }).length,
  thisMonth: filteredEvents.filter(e => {
    const eventDate = parseISO(e.start);
    return isSameMonth(eventDate, currentDate);
  }).length,
  nextEvent: filteredEvents
    .filter(e => parseISO(e.start) >= new Date())
    .sort((a, b) => parseISO(a.start) - parseISO(b.start))[0] || null
};
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-foreground">
            My Personal Calendar
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your personal events and schedule
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="agenda">Agenda</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button asChild>
            <Link to="/events/create">
              <Plus className="h-4 w-4 mr-2" />
              Create Event
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[70%_30%] gap-6">
        {/* Main Calendar */}
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                {format(currentDate, "MMMM yyyy")}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePreviousMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {view === "month" && (
              <div className="space-y-2">
                {/* Day headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                    <div key={day} className="text-center text-xs sm:text-sm font-medium text-muted-foreground p-1 sm:p-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-1 overflow-x-auto">
                  {daysInMonth.map(day => {
                    const dayEvents = eventsForDate(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isTodayDate = isToday(day);

                    return (
                      <div
                        key={day.toISOString()}
                        onClick={() => handleDayClick(day)}
                        className={`
                          min-h-[60px] sm:min-h-[80px] p-1 sm:p-2 border rounded-lg cursor-pointer transition-colors
                          ${isCurrentMonth ? "bg-background" : "bg-muted/30 opacity-50"}
                          ${isTodayDate ? "border-primary border-2" : "border-border"}
                          hover:bg-accent/50
                        `}
                      >
                        <div className={`text-xs sm:text-sm font-medium mb-1 ${isTodayDate ? "text-primary" : ""}`}>
                          {format(day, "d")}
                        </div>
                        <div className="space-y-1 hidden sm:block">
                          {dayEvents.slice(0, 2).map(event => (
                            <div
                              key={event.id}
                              className={`text-xs p-1 rounded ${getEventColor(event.color)} text-white truncate`}
                            >
                              {event.title}
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-xs text-muted-foreground">
                              +{dayEvents.length - 2} more
                            </div>
                          )}
                        </div>
                        {/* Mobile: Show event count only */}
                        <div className="sm:hidden">
                          {dayEvents.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                              {dayEvents.length} event{dayEvents.length > 1 ? 's' : ''}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === "week" && (
              <div className="space-y-2">
                <div className="grid grid-cols-7 gap-1 sm:gap-2 overflow-x-auto">
                  {Array.from({ length: 7 }).map((_, i) => {
                    const weekStart = startOfWeek(currentDate);
                    const day = addDays(weekStart, i);
                    const dayEvents = eventsForDate(day);

                    return (
                      <div
                        key={i}
                        className="border rounded-lg p-1 sm:p-2 min-h-[300px] sm:min-h-[400px] min-w-[120px] sm:min-w-0"
                      >
                        <div className={`text-xs sm:text-sm font-medium mb-2 ${isToday(day) ? "text-primary" : ""}`}>
                          {format(day, "EEE d")}
                        </div>
                        <div className="space-y-1">
                          {dayEvents.map(event => (
                            <div
                              key={event.id}
                              className={`text-xs p-1 sm:p-2 rounded ${getEventColor(event.color)} text-white`}
                            >
                              <div className="font-medium text-xs">{event.title}</div>
                              <div className="text-xs opacity-90">
                                {format(parseISO(event.start), "h:mm a")}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === "day" && (
              <div>
                <Button
                  variant="outline"
                  onClick={() => navigate("/calendar/day", { state: { date: currentDate.toISOString() } })}
                >
                  View Full Day Timeline
                </Button>
              </div>
            )}

            {view === "agenda" && (
              <div className="space-y-6">
                {getAgendaGroups().map(group => (
                  <div key={group.label}>
                    <h3 className="font-semibold text-lg mb-3">{group.label}</h3>
                    <div className="space-y-2">
                      {group.events.map(event => (
                        <div
                          key={event.id}
                          className="flex items-center gap-4 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors"
                        >
                          <div className={`h-12 w-12 rounded-lg ${getEventColor(event.color)} flex items-center justify-center flex-shrink-0`}>
                            <CalendarIcon className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{event.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(parseISO(event.start), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-6 min-w-0">
          {/* Mini Calendar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Navigation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className="grid grid-cols-7 gap-1 text-xs mb-2">
                  {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                    <div key={i} className="p-1 font-medium text-muted-foreground">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {daysInMonth.slice(0, 35).map(day => {
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isTodayDate = isToday(day);
                    const hasEvents = eventsForDate(day).length > 0;

                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setCurrentDate(day)}
                        className={`
                          aspect-square p-1 text-xs rounded
                          ${isCurrentMonth ? "hover:bg-accent" : "opacity-30"}
                          ${isTodayDate ? "bg-primary text-primary-foreground font-semibold" : ""}
                        `}
                      >
                        <div className="relative">
                          {format(day, "d")}
                          {hasEvents && (
                            <span className="absolute -top-1 -right-1 h-1.5 w-1.5 bg-primary rounded-full" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Type Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold flex items-center">
                <Filter className="h-4 w-4 mr-2" />
                Event Types
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="meetings"
                  checked={selectedTypes.meetings}
                  onCheckedChange={(checked) =>
                    setSelectedTypes({ ...selectedTypes, meetings: checked })
                  }
                />
                <label htmlFor="meetings" className="text-sm cursor-pointer">
                  Meetings
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="deadlines"
                  checked={selectedTypes.deadlines}
                  onCheckedChange={(checked) =>
                    setSelectedTypes({ ...selectedTypes, deadlines: checked })
                  }
                />
                <label htmlFor="deadlines" className="text-sm cursor-pointer">
                  Deadlines
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="personal"
                  checked={selectedTypes.personal}
                  onCheckedChange={(checked) =>
                    setSelectedTypes({ ...selectedTypes, personal: checked })
                  }
                />
                <label htmlFor="personal" className="text-sm cursor-pointer">
                  Personal
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="holidays"
                  checked={selectedTypes.holidays}
                  onCheckedChange={(checked) =>
                    setSelectedTypes({ ...selectedTypes, holidays: checked })
                  }
                />
                <label htmlFor="holidays" className="text-sm cursor-pointer">
                  Holidays
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Events */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Upcoming Events</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {upcomingEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No upcoming events
                  </p>
                ) : (
                  upcomingEvents.map(event => (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-accent/50 transition-colors"
                    >
                      <div className={`h-8 w-8 rounded ${getEventColor(event.color)} flex items-center justify-center flex-shrink-0`}>
                        <CalendarIcon className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(event.start), "MMM d, h:mm a")}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
               <p className="text-2xl font-semibold">{stats.thisWeek}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
               <p className="text-2xl font-semibold">{stats.thisMonth}</p>
              </div>
              {stats.nextEvent && (
  <div>
    <p className="text-sm font-medium">{stats.nextEvent.title}</p>
    <p className="text-xs text-muted-foreground">
      {format(parseISO(stats.nextEvent.start), "MMM d 'at' h:mm a")}
    </p>
  </div>
)}
            </CardContent>
          </Card>

          
        </div>
      </div>
    </div>
  );
};

export default PersonalCalendar;