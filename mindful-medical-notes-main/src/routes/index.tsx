import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Activity, ShieldCheck, Wand2, Stethoscope, HeartPulse, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/use-auth";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "MedSync — AI clinical documentation that listens" },
      {
        name: "description",
        content:
          "MedSync turns doctor–patient conversations into structured SOAP notes and plain-language patient summaries.",
      },
    ],
  }),
});

function Index() {
  const { user, role, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (!loading && user && role) {
      nav({ to: role === "doctor" ? "/doctor" : "/patient" });
    }
  }, [loading, user, role, nav]);

  return (
    <div className="min-h-screen">
      <header className="max-w-6xl mx-auto px-6 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground grid place-items-center shadow-glow">
            <Activity className="h-4 w-4" />
          </div>
          <span className="font-display text-lg">MedSync</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Assistive — clinician reviews every note
          </div>
          <Button asChild size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20">
        <section className="text-center mb-14 md:mb-20 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs">
            <Wand2 className="h-3.5 w-3.5" /> Powered by ambient clinical intelligence
          </div>
          <h1 className="text-4xl md:text-6xl font-display text-balance leading-[1.05]">
            The visit, <em className="italic text-primary">documented</em>.
            <br />The diagnosis, <em className="italic">understood</em>.
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-balance">
            Record a consultation. We deliver a structured SOAP note for the clinician — and a clear,
            plain-language summary for the patient. Less typing. More care.
          </p>
        </section>

        <section className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <PortalCard
            to="/auth"
            icon={<Stethoscope className="h-6 w-6" />}
            title="For doctors"
            description="Record visits, generate SOAP notes, and share plain-language summaries with your patients."
            cta="Open clinician portal"
          />
          <PortalCard
            to="/auth"
            icon={<HeartPulse className="h-6 w-6" />}
            title="For patients"
            description="Sign in to read clear summaries of your own visits — what happened, what to do, when to call."
            cta="Open patient portal"
          />
        </section>

        <footer className="mt-24 text-center text-xs text-muted-foreground">
          Built for doctors and the people they care for. Not a substitute for clinical judgment.
        </footer>
      </main>
    </div>
  );
}

function PortalCard({ to, icon, title, description, cta }: { to: string; icon: React.ReactNode; title: string; description: string; cta: string }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-border/60 p-7 hover:border-primary/50 hover:shadow-soft transition bg-card"
    >
      <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary grid place-items-center mb-4">
        {icon}
      </div>
      <h3 className="font-display text-2xl mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-5">{description}</p>
      <span className="inline-flex items-center gap-1.5 text-sm text-primary font-medium">
        {cta} <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
      </span>
    </Link>
  );
}
