import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ShieldCheck, Wand2, Stethoscope, HeartPulse, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "MedSync — AI clinical documentation that listens" },
      {
        name: "description",
        content:
          "MedSync turns doctor–patient conversations into structured SOAP notes for clinicians and plain-language summaries for patients.",
      },
    ],
  }),
});

function Index() {
  const { user, role } = useAuth();
  const dashHref = role === "doctor" || role === "admin" ? "/doctor" : "/patient";

  return (
    <div className="min-h-screen">
      <header className="max-w-6xl mx-auto px-6 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground grid place-items-center shadow-glow">
            <Activity className="h-4 w-4" />
          </div>
          <span className="font-display text-lg">MedSync</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Assistive — clinician reviews every note
          </div>
          {user ? (
            <Button asChild size="sm"><Link to={dashHref}>Open dashboard</Link></Button>
          ) : (
            <Button asChild size="sm"><Link to="/auth">Sign in</Link></Button>
          )}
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
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link to={user ? dashHref : "/auth"}>
                {user ? "Open your dashboard" : "Get started"} <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-6">
          <Card className="p-6 border-clinical/20">
            <div className="h-10 w-10 rounded-lg bg-clinical/10 text-clinical grid place-items-center mb-4">
              <Stethoscope className="h-5 w-5" />
            </div>
            <h3 className="font-display text-xl mb-1">For clinicians</h3>
            <p className="text-sm text-muted-foreground">
              Record the encounter, get a structured SOAP draft, save it to the patient's record.
            </p>
          </Card>
          <Card className="p-6 border-patient/30">
            <div className="h-10 w-10 rounded-lg bg-patient/15 text-patient grid place-items-center mb-4">
              <HeartPulse className="h-5 w-5" />
            </div>
            <h3 className="font-display text-xl mb-1">For patients</h3>
            <p className="text-sm text-muted-foreground">
              Read what your doctor said in plain language, with clear next steps and warning signs.
            </p>
          </Card>
        </section>

        <footer className="mt-24 text-center text-xs text-muted-foreground">
          Built for doctors and the people they care for. Not a substitute for clinical judgment.
        </footer>
      </main>
    </div>
  );
}
