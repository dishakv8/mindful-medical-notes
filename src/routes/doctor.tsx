import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileText, Loader2, Stethoscope } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { AppHeader } from "@/components/AppHeader";
import { Scribe } from "@/components/Scribe";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/doctor")({
  component: DoctorDashboard,
  head: () => ({ meta: [{ title: "Doctor dashboard — MedSync" }] }),
});

type Visit = {
  id: string;
  patient_name: string | null;
  chief_complaint: string | null;
  created_at: string;
};

function DoctorDashboard() {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [listLoading, setListLoading] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
    else if (role && role !== "doctor" && role !== "admin") navigate({ to: "/patient" });
  }, [user, role, loading, navigate]);

  useEffect(() => {
    if (!user || role !== "doctor" && role !== "admin") return;
    (async () => {
      const { data } = await supabase
        .from("visit_notes")
        .select("id, patient_name, chief_complaint, created_at")
        .order("created_at", { ascending: false });
      setVisits((data as Visit[]) ?? []);
      setListLoading(false);
    })();
  }, [user, role]);

  if (loading || !user) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (role !== "doctor" && role !== "admin") {
    return (
      <div className="min-h-screen">
        <AppHeader subtitle="Clinician" />
        <div className="max-w-2xl mx-auto px-6 py-16 text-center space-y-3">
          <h1 className="text-2xl font-display">Doctor access only</h1>
          <p className="text-muted-foreground">
            Your account is a patient account. Ask an administrator to grant doctor access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <AppHeader subtitle="Clinician workspace" />
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
        <section className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-full bg-clinical/10 text-clinical">
            <Stethoscope className="h-3.5 w-3.5" /> Capture a visit
          </div>
          <h1 className="text-3xl md:text-4xl font-display">New encounter</h1>
          <p className="text-muted-foreground max-w-2xl">
            Record or upload the conversation. Review the draft, then save it to the patient's record.
          </p>
        </section>

        <Scribe canSave />

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-2xl font-display">Visit history</h2>
          </div>

          {listLoading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : visits.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              No saved visits yet. Generate a note above and tap "Save visit".
            </Card>
          ) : (
            <div className="grid gap-3">
              {visits.map((v) => (
                <Link key={v.id} to="/visit/$visitId" params={{ visitId: v.id }}>
                  <Card className="p-4 hover:shadow-soft transition-shadow flex items-center justify-between">
                    <div>
                      <div className="font-medium">{v.patient_name || "Unnamed patient"}</div>
                      <div className="text-sm text-muted-foreground line-clamp-1">{v.chief_complaint}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(v.created_at).toLocaleDateString()}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
