import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import {
  Calendar,
  CalendarClock,
  CalendarSync,
  CheckSquare,
  Users,
  Bell,
  BarChart3,
  Shield,
  ArrowRight,
  Zap,
  MessageSquare,
  FileText,
  Activity,
  Megaphone,
  Repeat,
} from "lucide-react";

const features = [
  {
    icon: Calendar,
    title: "Unified Calendar",
    description: "Day, week, and month views with recurring events, reminders, and RSVP tracking.",
  },
  {
    icon: Repeat,
    title: "Recurring Events",
    description: "Daily, weekly, or monthly series that expand automatically — standups, reviews, rituals.",
  },
  {
    icon: CalendarClock,
    title: "Smart Scheduling",
    description: "Find a time that works — see attendee availability and get suggested open slots instantly.",
  },
  {
    icon: CalendarSync,
    title: "Calendar Sync",
    description: "Subscribe your personal Google, Outlook, or Apple calendar via a private ICS feed.",
  },
  {
    icon: CheckSquare,
    title: "Task Management",
    description: "Assign tasks with priorities, due dates, comments, reminders, and acceptance flows.",
  },
  {
    icon: Zap,
    title: "Sprints",
    description: "Time-boxed work cycles with boards, progress tracking, and per-person task breakdowns.",
  },
  {
    icon: MessageSquare,
    title: "Real-Time Team Chat",
    description: "Live messaging with @mentions, reply threads, pinned messages, file sharing, and presence.",
  },
  {
    icon: FileText,
    title: "Document Library",
    description: "Share PRDs, specs, and files org-wide or scoped to specific groups only.",
  },
  {
    icon: Activity,
    title: "Activity Feed",
    description: "One stream of everything happening — assignments, RSVPs, comments, and admin actions.",
  },
  {
    icon: BarChart3,
    title: "Dashboards & Analytics",
    description: "Workload heatmaps, burndown charts, team productivity, and per-member drill-downs.",
  },
  {
    icon: Bell,
    title: "Smart Notifications",
    description: "In-app alerts plus email reminders for tasks, events, and mentions — never miss a deadline.",
  },
  {
    icon: Megaphone,
    title: "Mass Operations",
    description: "Create tasks, events, and announcements for the whole team or specific groups at once.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Groups with their own calendars, chats, documents, and shared workloads.",
  },
  {
    icon: Shield,
    title: "Role-Based Access",
    description: "Fine-grained permissions for Super Admin, Admin, Staff, and Unassigned roles.",
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background font-roboto ">
      <PublicNavbar showLogin showSignUp />

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center font-roboto">
        <div className="max-w-4xl mx-auto animate-slide-up">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-medium text-foreground leading-tight font-roboto tracking-wider">
            Your organization's heartbeat,
            <br />
            <span className="text-foreground">on one calendar</span>
          </h1>
          <p className="mt-10 text-lg md:text-xl text-foreground max-w-3xl mx-auto font-roboto">
            Manage tasks, track progress, and stay aligned — from meetings to milestones.
          </p>
          
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <p className="text-sm text-muted-foreground">
              No credit card needed • Unlimited time on Free plan
            </p>
          </div>

          <div className="mt-6">
            <Button size="lg" asChild className="h-12 px-8 text-base">
              <Link to="/signup">
                Get Started <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-secondary/30 font-roboto">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-semibold text-foreground">
              Everything your team needs.
              <br />
              On one platform.
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              From standups to sprints, chat to documents — the complete workspace for modern teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={feature.title} 
                className="card-hover border-border/50"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-6">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-display font-semibold text-foreground">
            Ready to get started?
          </h2>
          <p className="mt-4 text-muted-foreground">
            Join thousands of teams already using Cadence to stay organized.
          </p>
          <div className="mt-8">
            <Button size="lg" asChild>
              <Link to="/signup">
                Create Your Organization <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/terms" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link to="/help" className="hover:text-foreground transition-colors">
              Help Center
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Cadence. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
