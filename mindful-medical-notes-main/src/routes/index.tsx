import { createFileRoute } from "@tanstack/react-router";
import { Activity, ShieldCheck, Wand2 } from "lucide-react";
import { Scribe } from "@/components/Scribe";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Ambient Scribe — AI clinical documentation that listens" },
      {
        name: "description",
        content:
          "AI ambient scribe that turns doctor–patient conversations into structured SOAP notes and plain-language patient summaries.",
      },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen">
      <header className="max-w-6xl mx-auto px-6 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground grid place-items-center shadow-glow">
            <Activity className="h-4 w-4" />
          </div>
          <span className="font-display text-lg">MedSync</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          Assistive — clinician reviews every note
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

        <Scribe />

        <footer className="mt-24 text-center text-xs text-muted-foreground">
          Built for doctors and the people they care for. Not a substitute for clinical judgment.
        </footer>
      </main>
    </div>
  );
}
