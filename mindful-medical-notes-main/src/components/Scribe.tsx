import { useRef, useState } from "react";
import { Mic, Square, Upload, Loader2, Stethoscope, HeartPulse, FileText, Sparkles, AlertTriangle, UserPlus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type ScribeResult = {
  chief_complaint: string;
  transcript: string;
  soap: { subjective: string; objective: string; assessment: string; plan: string };
  patient_summary: {
    what_happened: string;
    what_it_means: string;
    what_to_do: string[];
    when_to_worry: string[];
  };
};

const DEMO_NARRATION =
  "Tip: Try recording 'Patient reports a sore throat for 3 days, low fever, no cough. Exam shows red tonsils, no exudate. Likely viral pharyngitis. Recommend rest, fluids, ibuprofen. Return if fever above 102 or trouble swallowing.'";

export function Scribe({ persistAsDoctor = false, onSaved }: { persistAsDoctor?: boolean; onSaved?: () => void } = {}) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ScribeResult | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [patientEmail, setPatientEmail] = useState("");
  const [patientNameInput, setPatientNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startTimer = () => {
    setElapsed(0);
    timerRef.current = window.setInterval(() => setElapsed((t) => t + 1), 1000);
  };
  const stopTimer = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        await processAudio(blob);
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
      startTimer();
    } catch (e) {
      toast.error("Microphone access denied");
      console.error(e);
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
    stopTimer();
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processAudio(file);
  };

  const processAudio = async (blob: Blob) => {
    setProcessing(true);
    setResult(null);
    try {
      const buf = await blob.arrayBuffer();
      // base64 in chunks to avoid stack overflow
      const bytes = new Uint8Array(buf);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
      }
      const base64 = btoa(bin);

      const { data, error } = await supabase.functions.invoke("scribe", {
        body: { audioBase64: base64, mimeType: blob.type },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResult(data as ScribeResult);
      setSaved(false);
      toast.success("Note generated");
    } catch (e) {
      console.error(e);
      const msg = e instanceof Error ? e.message : "Failed to process audio";
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const saveVisit = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");

      let patient_id: string | null = null;
      let patient_name: string | null = patientNameInput.trim() || null;

      if (patientEmail.trim()) {
        const { data: found, error: findErr } = await supabase.rpc("find_patient_by_email", {
          _email: patientEmail.trim(),
        });
        if (findErr) throw findErr;
        const match = Array.isArray(found) ? found[0] : null;
        if (!match) {
          toast.error("No patient found with that email. They must sign up first.");
          setSaving(false);
          return;
        }
        patient_id = match.user_id;
        patient_name = patient_name ?? match.full_name ?? match.email;
      }

      const { error } = await supabase.from("visit_notes").insert({
        doctor_id: u.user.id,
        patient_id,
        patient_name,
        chief_complaint: result.chief_complaint,
        transcript: result.transcript,
        soap: result.soap,
        patient_summary: result.patient_summary,
      });
      if (error) throw error;
      setSaved(true);
      toast.success(patient_id ? "Visit saved and shared with patient" : "Visit saved");
      onSaved?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save visit");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Recorder */}
      <Card className="p-8 md:p-10 shadow-soft border-border/60">
        <div className="flex flex-col items-center text-center gap-6">
          <div className="relative">
            <button
              onClick={recording ? stopRecording : startRecording}
              disabled={processing}
              className={`h-24 w-24 rounded-full grid place-items-center transition-all ${
                recording
                  ? "bg-destructive text-destructive-foreground pulse-ring"
                  : "bg-primary text-primary-foreground hover:scale-105 shadow-glow"
              } disabled:opacity-50`}
              aria-label={recording ? "Stop recording" : "Start recording"}
            >
              {processing ? <Loader2 className="h-9 w-9 animate-spin" /> : recording ? <Square className="h-8 w-8" /> : <Mic className="h-9 w-9" />}
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-display tabular-nums">{fmt(elapsed)}</div>
            <p className="text-sm text-muted-foreground max-w-md text-balance">
              {processing
                ? "Transcribing and structuring the encounter…"
                : recording
                ? "Recording the encounter. Tap to stop when finished."
                : "Tap the mic to capture a doctor–patient conversation, or upload an audio file."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex">
              <input type="file" accept="audio/*" className="hidden" onChange={onUpload} disabled={processing || recording} />
              <Button asChild variant="outline" disabled={processing || recording}>
                <span className="cursor-pointer"><Upload className="h-4 w-4 mr-2" />Upload audio</span>
              </Button>
            </label>
          </div>

          {!result && !processing && !recording && (
            <p className="text-xs text-muted-foreground italic max-w-lg">{DEMO_NARRATION}</p>
          )}
        </div>
      </Card>

      {/* Result */}
      {result && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Chief complaint</div>
              <h2 className="text-2xl md:text-3xl font-display">{result.chief_complaint}</h2>
            </div>
            <div className="text-xs px-3 py-1.5 rounded-full bg-accent text-accent-foreground inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Assistive draft — review before signing
            </div>
          </div>

          {persistAsDoctor && (
            <Card className="p-5 border-dashed">
              <div className="flex items-center gap-2 mb-3">
                <UserPlus className="h-4 w-4 text-primary" />
                <h3 className="font-display text-base">Link to a patient & save</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pemail" className="text-xs">Patient email (optional)</Label>
                  <Input id="pemail" type="email" placeholder="patient@example.com"
                    value={patientEmail} onChange={(e) => setPatientEmail(e.target.value)} disabled={saving || saved} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pname" className="text-xs">Patient name (optional)</Label>
                  <Input id="pname" placeholder="Display name"
                    value={patientNameInput} onChange={(e) => setPatientNameInput(e.target.value)} disabled={saving || saved} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                If you provide an email, the patient will see this visit in their portal. Without an email, the note is stored in your records only.
              </p>
              <div className="mt-4 flex justify-end">
                <Button onClick={saveVisit} disabled={saving || saved}>
                  {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  {saved ? "Saved" : "Save visit"}
                </Button>
              </div>
            </Card>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* SOAP */}
            <Card className="overflow-hidden border-clinical/20">
              <div className="bg-clinical text-clinical-foreground px-6 py-4 flex items-center gap-2">
                <Stethoscope className="h-5 w-5" />
                <h3 className="font-display text-xl">SOAP Note</h3>
                <span className="ml-auto text-xs opacity-80">For clinician</span>
              </div>
              <div className="p-6 space-y-5 text-sm leading-relaxed">
                <SoapBlock label="S — Subjective" body={result.soap.subjective} />
                <SoapBlock label="O — Objective" body={result.soap.objective} />
                <SoapBlock label="A — Assessment" body={result.soap.assessment} />
                <SoapBlock label="P — Plan" body={result.soap.plan} />
              </div>
            </Card>

            {/* Patient summary */}
            <Card className="overflow-hidden border-patient/30">
              <div className="bg-patient text-patient-foreground px-6 py-4 flex items-center gap-2">
                <HeartPulse className="h-5 w-5" />
                <h3 className="font-display text-xl">For the Patient</h3>
                <span className="ml-auto text-xs opacity-80">Plain language</span>
              </div>
              <div className="p-6 space-y-5 text-sm leading-relaxed">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What happened today</div>
                  <p>{result.patient_summary.what_happened}</p>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What it means</div>
                  <p>{result.patient_summary.what_it_means}</p>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">What to do next</div>
                  <ol className="list-decimal pl-5 space-y-1">
                    {result.patient_summary.what_to_do.map((s, i) => <li key={i}>{s}</li>)}
                  </ol>
                </div>
                <div className="rounded-lg bg-destructive/8 border border-destructive/30 p-4">
                  <div className="text-xs uppercase tracking-wider text-destructive mb-2 inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> Call us if
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {result.patient_summary.when_to_worry.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </Card>
          </div>

          {/* Transcript */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-display text-lg">Transcript</h3>
            </div>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans text-muted-foreground">
              {result.transcript}
            </pre>
          </Card>
        </div>
      )}
    </div>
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
