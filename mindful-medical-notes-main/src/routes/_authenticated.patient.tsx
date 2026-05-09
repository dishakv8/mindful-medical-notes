import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HeartPulse, FileText, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/patient")({
  component: PatientPortal,
  head: () => ({ meta: [{ title: "My visits — MedSync" }] }),
});

type Visit = {
  id: string;
  chief_complaint: string | null;
  created_at: string;
};

function PatientPortal() {
  const nav = useNavigate();
  const { user, role, loading } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);

  useEffect(() => {
    if (!loading && role && role !== "patient") nav({ to: "/doctor" });
  }, [loading, role, nav]);

  useEffect(() => {
    if (!user || role !== "patient") return;
    supabase
      .from("visit_notes")
      .select("id, chief_complaint, created_at")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setVisits((data ?? []) as Visit[]));
  }, [user, role]);

  if (role !== "patient") return null;

  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <section className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <HeartPulse className="h-3.5 w-3.5" /> Your health record
        </div>
        <h1 className="text-3xl md:text-4xl font-display">Your visits</h1>
        <p className="text-muted-foreground">Plain-language summaries of your appointments. Only you and your clinician can see this.</p>
      </section>

      {visits.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No visits yet. After your next appointment, your doctor's notes and a clear summary will appear here.
        </Card>
      ) : (
        <div className="grid gap-3">
          {visits.map((v) => (
            <Card key={v.id} className="p-4 flex items-center gap-4 hover:border-primary/40 transition">
              <div className="h-10 w-10 rounded-lg bg-patient/15 text-patient-foreground grid place-items-center">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{v.chief_complaint ?? "Visit summary"}</div>
                <div className="text-xs text-muted-foreground">{new Date(v.created_at).toLocaleString()}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => nav({ to: "/visit/$id", params: { id: v.id } })}>
                Open <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
