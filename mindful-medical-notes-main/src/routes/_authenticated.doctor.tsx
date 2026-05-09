import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Stethoscope, FileText, Search, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Scribe } from "@/components/Scribe";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/doctor")({
  component: DoctorPortal,
  head: () => ({ meta: [{ title: "Doctor portal — MedSync" }] }),
});

type Visit = {
  id: string;
  patient_name: string | null;
  patient_id: string | null;
  chief_complaint: string | null;
  created_at: string;
};

function DoctorPortal() {
  const nav = useNavigate();
  const { role, loading } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!loading && role && role !== "doctor") nav({ to: "/patient" });
  }, [loading, role, nav]);

  const refresh = async () => {
    const { data, error } = await supabase
      .from("visit_notes")
      .select("id, patient_name, patient_id, chief_complaint, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(error.message);
      return;
    }
    setVisits((data ?? []) as Visit[]);
  };

  useEffect(() => {
    if (role === "doctor") refresh();
  }, [role]);

  if (role !== "doctor") return null;

  const filtered = visits.filter(
    (v) =>
      !filter ||
      v.patient_name?.toLowerCase().includes(filter.toLowerCase()) ||
      v.chief_complaint?.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
      <section className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Stethoscope className="h-3.5 w-3.5" /> Clinician workspace
        </div>
        <h1 className="text-3xl md:text-4xl font-display">New encounter</h1>
        <p className="text-muted-foreground">Record the visit. We deliver the SOAP note and the patient summary, and store both for the patient to access.</p>
      </section>

      <Scribe persistAsDoctor onSaved={refresh} />

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-2xl font-display">Patient visits</h2>
            <p className="text-sm text-muted-foreground">Every encounter you've documented.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by patient or complaint" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="p-10 text-center text-sm text-muted-foreground">No visits yet. Record one above.</Card>
        ) : (
          <div className="grid gap-3">
            {filtered.map((v) => (
              <Card key={v.id} className="p-4 flex items-center gap-4 hover:border-primary/40 transition">
                <div className="h-10 w-10 rounded-lg bg-clinical/10 text-clinical grid place-items-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{v.patient_name ?? "Unassigned patient"}</span>
                    {!v.patient_id && (
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        not linked
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground truncate">{v.chief_complaint ?? "—"}</div>
                </div>
                <div className="text-xs text-muted-foreground hidden sm:block">
                  {new Date(v.created_at).toLocaleString()}
                </div>
                <Button variant="ghost" size="sm" onClick={() => nav({ to: "/visit/$id", params: { id: v.id } })}>
                  Open <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
