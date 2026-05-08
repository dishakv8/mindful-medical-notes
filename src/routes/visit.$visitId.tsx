import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Stethoscope, HeartPulse, AlertTriangle, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/visit/$visitId")({
  component: VisitPage,
});

type Visit = {
  id: string;
  doctor_id: string;
  patient_id: string | null;
  patient_name: string | null;
  chief_complaint: string | null;
  transcript: string | null;
  soap: { subjective: string; objective: string; assessment: string; plan: string } | null;
  patient_summary: {
    what_happened: string;
    what_it_means: string;
    what_to_do: string[];
    when_to_worry: string[];
  } | null;
  created_at: string;
};

function VisitPage() {
  const { visitId } = Route.useParams();
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const [visit, setVisit] = useState<Visit | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("visit_notes").select("*").eq("id", visitId).maybeSingle();
      setVisit(data as Visit | null);
      setFetching(false);
    })();
  }, [user, visitId]);

  if (loading || fetching) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (!visit) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <div className="max-w-2xl mx-auto px-6 py-16 text-center">
          <h1 className="text-2xl font-display">Visit not found</h1>
          <Link to="/dashboard" className="text-primary text-sm mt-3 inline-block">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  const isDoctor = role === "doctor" || role === "admin";

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <Link to={isDoctor ? "/doctor" : "/patient"} className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <header className="space-y-1">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">
            {new Date(visit.created_at).toLocaleString()}
          </div>
          <h1 className="text-3xl md:text-4xl font-display">{visit.chief_complaint}</h1>
          {visit.patient_name && <p className="text-muted-foreground">Patient: {visit.patient_name}</p>}
        </header>

        <div className={`grid gap-6 ${isDoctor ? "lg:grid-cols-2" : ""}`}>
          {isDoctor && visit.soap && (
            <Card className="overflow-hidden border-clinical/20">
              <div className="bg-clinical text-clinical-foreground px-6 py-4 flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                <h3 className="font-display text-xl">SOAP Note</h3>
              </div>
              <div className="p-6 space-y-4 text-sm leading-relaxed">
                <Block label="S — Subjective" body={visit.soap.subjective} />
                <Block label="O — Objective" body={visit.soap.objective} />
                <Block label="A — Assessment" body={visit.soap.assessment} />
                <Block label="P — Plan" body={visit.soap.plan} />
              </div>
            </Card>
          )}

          {visit.patient_summary && (
            <Card className="overflow-hidden border-patient/30">
              <div className="bg-patient text-patient-foreground px-6 py-4 flex items-center gap-2">
                <HeartPulse className="h-5 w-5" />
                <h3 className="font-display text-xl">For the patient</h3>
              </div>
              <div className="p-6 space-y-5 text-sm leading-relaxed">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What happened</div>
                  <p>{visit.patient_summary.what_happened}</p>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What it means</div>
                  <p>{visit.patient_summary.what_it_means}</p>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What to do</div>
                  <ol className="list-decimal pl-5 space-y-1">
                    {visit.patient_summary.what_to_do.map((s, i) => <li key={i}>{s}</li>)}
                  </ol>
                </div>
                <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-4">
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

        {isDoctor && visit.transcript && (
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-display text-lg">Transcript</h3>
            </div>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans text-muted-foreground">{visit.transcript}</pre>
          </Card>
        )}
      </main>
    </div>
  );
}

function Block({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <div className="text-xs font-medium tracking-wider text-clinical mb-1">{label}</div>
      <p className="text-foreground/90">{body}</p>
    </div>
  );
}
