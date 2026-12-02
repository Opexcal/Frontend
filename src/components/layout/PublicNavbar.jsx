import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, LifeBuoy } from "lucide-react";
import { Logo } from "@/components/common/Logo";

export const PublicNavbar = ({ showSignUp = true, showLogin = true }) => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-3 sm:px-6 lg:px-10">
      <div className="container flex h-14 sm:h-16 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <Logo to="/" size="sm" showText={false} className="shrink-0 sm:hidden" />
          <Logo to="/" size="md" className="hidden shrink-0 sm:flex" />
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-9 w-9 shrink-0 gap-1 border p-0 sm:w-auto sm:px-3">
                <LifeBuoy className="h-4 w-4 sm:hidden" />
                <span className="sr-only sm:not-sr-only">Support</span>
                <ChevronDown className="hidden h-4 w-4 sm:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem asChild>
                <Link to="/help">Help Center</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/help/login">Can't log in?</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="mailto:support@cadence.app">Contact Support</a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-4">
          {showLogin && (
            <Button variant="ghost" size="sm" className="px-2 sm:px-3" asChild>
              <Link to="/login">Log In</Link>
            </Button>
          )}
          {showSignUp && (
            <Button size="sm" className="px-2.5 sm:px-3" asChild>
              <Link to="/signup"><span className="sm:hidden">Sign up</span><span className="hidden sm:inline">Get Started →</span></Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
};
