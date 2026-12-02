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
  Check,
  Building2,
  UserPlus,
  Rocket,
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

const spotlights = [
  {
    icon: Zap,
    eyebrow: "Agile workflow",
    title: "Run work in focused cycles",
    description:
      "Sprints turn scattered tasks into planned cycles. Create a sprint, assign work to each person, and watch progress move on a board — then carry what matters into the next one.",
    points: [
      "Time-boxed sprints with goals and date ranges",
      "Board view: To Do, In Progress, Done, Rejected",
      "Per-person breakdowns and completion progress",
    ],
    reverse: false,
  },
  {
    icon: MessageSquare,
    eyebrow: "Real-time by default",
    title: "Talk where the work happens",
    description:
      "Chat is built into the workspace — no switching apps. See who's online, @mention teammates (they get notified and emailed), reply in threads, pin what matters, and share files.",
    points: [
      "Live presence and instant message delivery",
      "@mentions trigger in-app alerts and email",
      "Reply threads, pinned messages, and file attachments",
    ],
    reverse: true,
  },
  {
    icon: FileText,
    eyebrow: "Knowledge base",
    title: "Specs where your team lives",
    description:
      "Upload PRDs, specs, and docs once — everyone sees them in the same place. Share org-wide for company knowledge, or scope documents to a group so only members can access them.",
    points: [
      "Organization-wide library for all staff",
      "Group-scoped documents for private teams",
      "PDF and Office previews, versioned by uploader",
    ],
    reverse: false,
  },
];

const steps = [
  {
    icon: Building2,
    title: "Create your organization",
    description: "Sign up, name your workspace, and invite your team with role-based access.",
  },
  {
    icon: UserPlus,
    title: "Bring your work in",
    description: "Sync calendars, upload documents, create tasks, and set up your first sprint.",
  },
  {
    icon: Rocket,
    title: "Run at full speed",
    description: "Chat in real time, track progress on dashboards, and ship every cycle.",
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-background font-roboto">
      <PublicNavbar showLogin showSignUp />

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 sm:py-16 lg:py-20 text-center font-roboto">
        <div className="mx-auto w-full max-w-4xl animate-slide-up">
          <div className="mx-auto mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground sm:mb-8 sm:px-4 sm:text-sm">
            <Zap className="h-3.5 w-3.5 text-primary" />
            Now with Sprints, Team Chat & Document Library
          </div>
          <h1 className="text-[clamp(2rem,8vw,3.75rem)] font-display font-medium leading-[1.1] tracking-tight text-foreground font-roboto">
            Your organization's heartbeat,
            <br className="hidden sm:block" />
            {" "}<span className="text-foreground">on one calendar</span>
          </h1>
          <p className="mt-6 sm:mt-8 text-base sm:text-lg md:text-xl text-foreground max-w-3xl mx-auto font-roboto">
            The complete workspace for modern teams — calendars, sprints, tasks, chat, documents, and analytics in one place.
          </p>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Button size="lg" asChild className="h-12 px-6 sm:px-8 text-base w-full sm:w-auto">
              <Link to="/signup">
                Get Started <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6 sm:px-8 text-base w-full sm:w-auto">
              <Link to="/login">Sign In</Link>
            </Button>
          </div>

          <p className="mt-4 sm:mt-6 text-sm text-muted-foreground">
            No credit card needed • Free to start
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border/50 bg-secondary/20 px-4 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-foreground">
              Up and running in minutes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {steps.map((step, i) => (
              <div key={step.title} className="text-center space-y-3">
                <div className="relative inline-flex">
                  <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <step.icon className="h-6 w-6 sm:h-7 sm:w-7 text-primary" />
                  </div>
                  <span className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                </div>
                <h3 className="font-semibold text-base sm:text-lg">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="scroll-mt-16 bg-secondary/30 px-4 py-14 font-roboto sm:py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold text-foreground">
              Everything your team needs.
              <br />
              On one platform.
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base">
              From standups to sprints, chat to documents — the complete workspace for modern teams.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {features.map((feature, index) => (
              <Card
                key={feature.title}
                className="card-hover border-border/50"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardContent className="p-4 sm:p-6">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 sm:mb-4">
                    <feature.icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Spotlight sections */}
      {spotlights.map((spot) => (
        <section key={spot.title} className="px-4 py-14 sm:py-20">
          <div className={`max-w-6xl mx-auto flex flex-col ${spot.reverse ? "lg:flex-row-reverse" : "lg:flex-row"} items-center gap-8 sm:gap-12`}>
            <div className="w-full min-w-0 flex-1 space-y-4 sm:space-y-5">
              <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <spot.icon className="h-6 w-6 sm:h-7 sm:w-7 text-primary" />
              </div>
              <p className="text-sm font-semibold text-primary uppercase tracking-wide">{spot.eyebrow}</p>
              <h2 className="text-2xl sm:text-3xl font-display font-semibold text-foreground">{spot.title}</h2>
              <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">{spot.description}</p>
              <ul className="space-y-2.5 pt-2">
                {spot.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm">
                    <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Stylized visual placeholder */}
            <div className="flex-1 w-full">
              <Card className="border-border/50 bg-secondary/30 overflow-hidden">
                <CardContent className="p-4 sm:p-6 space-y-3">
                  {spot.points.map((point, i) => (
                    <div key={point} className="flex items-center gap-3 rounded-lg bg-background border border-border/50 px-3 sm:px-4 py-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <spot.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="h-2.5 rounded bg-muted w-3/4" />
                        <div className="h-2 rounded bg-muted/60 w-1/2 mt-1.5" />
                      </div>
                      <span className="text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      ))}

      {/* CTA Section */}
      <section className="bg-secondary/30 px-4 py-14 sm:py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold text-foreground">
            Ready to get started?
          </h2>
          <p className="mt-4 text-muted-foreground text-sm sm:text-base">
            Create your organization in minutes — your whole team gets calendars, chat, tasks, and documents from day one.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Button size="lg" asChild className="h-12 px-6 sm:px-8 text-base w-full sm:w-auto">
              <Link to="/signup">
                Create Your Organization <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6 sm:px-8 text-base w-full sm:w-auto">
              <Link to="/login">Sign In to Dashboard</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 mb-8 sm:mb-10">
            <div className="col-span-2 md:col-span-1">
              <p className="font-display font-semibold text-lg">Cadence</p>
              <p className="text-sm text-muted-foreground mt-2">
                Your organization's heartbeat, on one calendar.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold mb-3">Product</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><Link to="/signup" className="hover:text-foreground transition-colors">Get Started</Link></li>
                <li><Link to="/login" className="hover:text-foreground transition-colors">Sign In</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold mb-3">Resources</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/help" className="hover:text-foreground transition-colors">Help Center</Link></li>
                <li><a href="mailto:support@cadence.app" className="hover:text-foreground transition-colors">Support</a></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold mb-3">Legal</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Cadence. All rights reserved.
            </p>
            <p className="text-sm text-muted-foreground">
              Built for teams that move fast.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
