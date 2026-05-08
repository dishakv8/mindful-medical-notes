import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HeartPulse, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { AppHeader } from "@/components/AppHeader";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/patient")({
  component: PatientDashboard,
  head: () => ({ meta: [{ title: "My visits — MedSync" }] }),
});

type Visit = {
  id: string;
  chief_complaint: string | null;
  created_at: string;
};

function PatientDashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [listLoading, setListLoading] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("visit_notes")
        .select("id, chief_complaint, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: false });
      setVisits((data as Visit[]) ?? []);
      setListLoading(false);
    })();
  }, [user]);

  if (loading || !user) {
    return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <div className="min-h-screen">
      <AppHeader subtitle="My health" />
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        <section className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-full bg-patient/15 text-patient">
            <HeartPulse className="h-3.5 w-3.5" /> Your visit summaries
          </div>
          <h1 className="text-3xl md:text-4xl font-display">Welcome back</h1>
          <p className="text-muted-foreground">
            Plain-language summaries from your doctor visits show up here.
          </p>
        </section>

        {listLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : visits.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No visit summaries yet. After your next visit, your doctor can share the summary with you here.
          </Card>
        ) : (
          <div className="grid gap-3">
            {visits.map((v) => (
              <Link key={v.id} to="/visit/$visitId" params={{ visitId: v.id }}>
                <Card className="p-5 hover:shadow-soft transition-shadow">
                  <div className="text-xs text-muted-foreground">
                    {new Date(v.created_at).toLocaleDateString(undefined, { dateStyle: "long" })}
                  </div>
                  <div className="font-display text-lg mt-1">{v.chief_complaint || "Visit summary"}</div>
                  <div className="text-xs text-primary mt-2">Read summary →</div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
