import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Stethoscope, HeartPulse, FileText, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/visit/$id")({
  component: VisitPage,
});

type SoapShape = { subjective: string; objective: string; assessment: string; plan: string };
type SummaryShape = {
  what_happened: string;
  what_it_means: string;
  what_to_do: string[];
  when_to_worry: string[];
};

type VisitRow = {
  id: string;
  patient_name: string | null;
  chief_complaint: string | null;
  transcript: string | null;
  soap: SoapShape | null;
  patient_summary: SummaryShape | null;
  created_at: string;
};

function VisitPage() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const { role } = useAuth();
  const [visit, setVisit] = useState<VisitRow | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    supabase
      .from("visit_notes")
      .select("id, patient_name, chief_complaint, transcript, soap, patient_summary, created_at")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        if (!data) setNotFound(true);
        else setVisit(data as unknown as VisitRow);
      });
  }, [id]);

  if (notFound) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-display">Visit not found</h1>
        <p className="text-muted-foreground text-sm">It may have been removed, or you don't have access.</p>
        <Button variant="outline" onClick={() => nav({ to: role === "doctor" ? "/doctor" : "/patient" })}>
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
        </Button>
      </main>
    );
  }

  if (!visit) {
    return <div className="max-w-3xl mx-auto px-6 py-16 text-center text-sm text-muted-foreground">Loading…</div>;
  }

  const showClinical = role === "doctor";

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <button
        onClick={() => nav({ to: role === "doctor" ? "/doctor" : "/patient" })}
        className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <header className="space-y-1">
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Chief complaint</div>
        <h1 className="text-3xl md:text-4xl font-display">{visit.chief_complaint ?? "Visit"}</h1>
        <div className="text-sm text-muted-foreground">
          {visit.patient_name ? `${visit.patient_name} · ` : ""}
          {new Date(visit.created_at).toLocaleString()}
        </div>
      </header>

      <div className={`grid gap-6 ${showClinical ? "lg:grid-cols-2" : ""}`}>
        {showClinical && visit.soap && (
          <Card className="overflow-hidden border-clinical/20">
            <div className="bg-clinical text-clinical-foreground px-6 py-4 flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              <h2 className="font-display text-xl">SOAP Note</h2>
            </div>
            <div className="p-6 space-y-5 text-sm leading-relaxed">
              <SoapBlock label="S — Subjective" body={visit.soap.subjective} />
              <SoapBlock label="O — Objective" body={visit.soap.objective} />
              <SoapBlock label="A — Assessment" body={visit.soap.assessment} />
              <SoapBlock label="P — Plan" body={visit.soap.plan} />
            </div>
          </Card>
        )}

        {visit.patient_summary && (
          <Card className="overflow-hidden border-patient/30">
            <div className="bg-patient text-patient-foreground px-6 py-4 flex items-center gap-2">
              <HeartPulse className="h-5 w-5" />
              <h2 className="font-display text-xl">For the Patient</h2>
            </div>
            <div className="p-6 space-y-5 text-sm leading-relaxed">
              <Block label="What happened today" text={visit.patient_summary.what_happened} />
              <Block label="What it means" text={visit.patient_summary.what_it_means} />
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What to do next</div>
                <ol className="list-decimal pl-5 space-y-1">
                  {visit.patient_summary.what_to_do.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
              <div className="rounded-lg bg-destructive/8 border border-destructive/30 p-4">
                <div className="text-xs uppercase tracking-wider text-destructive mb-2 inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" /> Call us if
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  {visit.patient_summary.when_to_worry.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            </div>
          </Card>
        )}
      </div>

      {showClinical && visit.transcript && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-display text-lg">Transcript</h3>
          </div>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans text-muted-foreground">
            {visit.transcript}
          </pre>
        </Card>
      )}
    </main>
  );
}

function SoapBlock({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <div className="text-xs font-medium tracking-wider text-clinical mb-1">{label}</div>
      <p className="text-foreground/90">{body}</p>
    </div>
  );
}
function Block({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <p>{text}</p>
    </div>
  );
}
