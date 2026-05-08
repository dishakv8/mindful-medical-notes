import { Link } from "@tanstack/react-router";
import { Activity, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export function AppHeader({ subtitle }: { subtitle?: string }) {
  const { user, role, signOut } = useAuth();
  return (
    <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground grid place-items-center">
            <Activity className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="font-display">MedSync</div>
            {subtitle && <div className="text-[11px] text-muted-foreground">{subtitle}</div>}
          </div>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <span className="hidden sm:inline text-muted-foreground">
              {user.email} · <span className="capitalize">{role}</span>
            </span>
          )}
          {user && (
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1.5" /> Sign out
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
