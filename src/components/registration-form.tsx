import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Bot, Check, CheckCircle2, Code2, Gamepad2, LoaderCircle, RotateCcw, UserRound, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { events, getEvent } from "@/lib/event-data";
import { submitRegistration } from "@/lib/registrations.functions";
import { registrationSchema, type EventKey, type RegistrationInput } from "@/lib/registration-schema";
import { cn } from "@/lib/utils";

type Availability = { event: EventKey; is_open: boolean };
type Success = { registrationCode: string; event: EventKey; fullName: string };

const steps = ["Participant", "Event & team", "Final details"];
const stepFields = [
  ["fullName", "email", "phone", "school", "grade", "address"],
  ["event", "participationType", "teamSize", "teamName", "teamLeaderName", "teamLeaderEmail", "teamLeaderPhone", "teamMemberNames"],
  ["experience", "motivation"],
] as const;

export function RegistrationForm({ initialEvent, availability }: { initialEvent: EventKey | undefined; availability: Availability[] }) {
  const [step, setStep] = useState(0);
  const [success, setSuccess] = useState<Success | null>(null);
  const [serverError, setServerError] = useState("");
  const submit = useServerFn(submitRegistration);
  const form = useForm<RegistrationInput>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: "", email: "", phone: "", school: "", grade: "", address: "",
      event: initialEvent ?? "hackathon", participationType: "individual", teamSize: 1,
      teamName: "", teamLeaderName: "", teamLeaderEmail: "", teamLeaderPhone: "", teamMemberNames: "",
      experience: "", motivation: "",
    },
  });
  const { register, handleSubmit, watch, setValue, trigger, formState } = form;
  const participationType = watch("participationType");
  const selectedEvent = watch("event");
  const teamSize = watch("teamSize");

  async function nextStep() {
    const valid = await trigger([...stepFields[step]!]);
    if (valid) { setServerError(""); setStep((value) => Math.min(value + 1, 2)); }
  }

  async function onSubmit(data: RegistrationInput) {
    setServerError("");
    try {
      const result = await submit({ data });
      setSuccess(result);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Registration failed. Please try again.");
    }
  }

  function startAnother() {
    form.reset(); setSuccess(null); setStep(0); setServerError("");
  }

  if (success) {
    return <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="paper-panel mt-12 p-8 text-center md:p-14">
      <CheckCircle2 className="mx-auto size-16 text-primary" />
      <p className="eyebrow mt-6">Registration confirmed</p>
      <h2 className="mt-3 font-display text-5xl font-black uppercase italic md:text-7xl">You're in, {success.fullName.split(" ")[0]}!</h2>
      <p className="mx-auto mt-4 max-w-lg text-lg opacity-75">Your registration for {getEvent(success.event).title} has been saved successfully.</p>
      <div className="mx-auto mt-8 max-w-md border-2 border-dashed border-paper-foreground/30 bg-paper-foreground/5 p-6"><p className="font-display text-sm font-bold uppercase tracking-widest opacity-60">Your registration ID</p><p className="mt-2 font-display text-4xl font-black tracking-wide text-primary">{success.registrationCode}</p></div>
      <p className="mt-6 text-sm opacity-70">Keep this ID for reference. The organizers will contact participants with confirmed event details.</p>
      <Button type="button" variant="ink" size="lg" className="mt-7" onClick={startAnother}><RotateCcw /> Register another participant</Button>
    </motion.div>;
  }

  return <div id="registration-card" className="mt-12 border bg-card shadow-poster">
    <div className="grid grid-cols-3 border-b">
      {steps.map((label, index) => <button key={label} type="button" onClick={() => { if (index < step) setStep(index); }} className={cn("relative px-2 py-5 text-center font-display text-xs font-bold uppercase tracking-wider sm:text-sm", index === step ? "bg-primary text-primary-foreground" : index < step ? "text-primary" : "text-muted-foreground")}><span className="mr-1">{index < step ? <Check className="mr-1 inline size-4" /> : `0${index + 1}.`}</span>{label}</button>)}
    </div>
    <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-8 md:p-10">
      {serverError && <div role="alert" className="mb-7 border-l-4 border-destructive bg-destructive/10 p-4 text-sm font-medium">{serverError}</div>}
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
          {step === 0 && <section><FormHeading number="01" title="Participant information" subtitle="Tell us who is joining the showdown." /><div className="grid gap-6 sm:grid-cols-2">
            <Field label="Full name" error={formState.errors.fullName?.message}><Input className="h-12" placeholder="Your full name" autoComplete="name" {...register("fullName")} /></Field>
            <Field label="Email address" error={formState.errors.email?.message}><Input className="h-12" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} /></Field>
            <Field label="Phone number" error={formState.errors.phone?.message}><Input className="h-12" type="tel" placeholder="98XXXXXXXX" autoComplete="tel" {...register("phone")} /></Field>
            <Field label="School / College name" error={formState.errors.school?.message}><Input className="h-12" placeholder="Your institution" autoComplete="organization" {...register("school")} /></Field>
            <Field label="Grade / Level" error={formState.errors.grade?.message}><Input className="h-12" placeholder="e.g. Grade 10, Bachelor's" {...register("grade")} /></Field>
            <Field label="Address" error={formState.errors.address?.message}><Input className="h-12" placeholder="Your current address" autoComplete="street-address" {...register("address")} /></Field>
          </div></section>}

          {step === 1 && <section><FormHeading number="02" title="Event & team" subtitle="Choose your arena and how you want to compete." />
            <fieldset><legend className="field-label">Select your event</legend><div className="grid gap-4 sm:grid-cols-3">{events.map((event) => {
              const open = availability.find((item) => item.event === event.key)?.is_open ?? true;
              const Icon = event.key === "hackathon" ? Code2 : event.key === "esports" ? Gamepad2 : Bot;
              return <button key={event.key} type="button" disabled={!open} onClick={() => setValue("event", event.key, { shouldValidate: true })} className={cn("relative border p-5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45", selectedEvent === event.key ? "border-primary bg-primary/10 shadow-orange" : "bg-background hover:border-foreground/40")}><Icon className={cn("size-8", selectedEvent === event.key && "text-primary")} /><span className="mt-4 block font-display text-2xl font-black uppercase italic">{event.title}</span><span className="mt-1 block text-sm text-muted-foreground">{open ? event.tagline : "Registration closed"}</span>{selectedEvent === event.key && <Check className="absolute right-3 top-3 size-5 text-primary" />}</button>;
            })}</div><FieldError message={formState.errors.event?.message} /></fieldset>
            <fieldset className="mt-8"><legend className="field-label">Participation type</legend><div className="grid gap-4 sm:grid-cols-2">
              <button type="button" onClick={() => { setValue("participationType", "individual"); setValue("teamSize", 1); }} className={cn("flex items-center gap-4 border p-5 text-left", participationType === "individual" ? "border-primary bg-primary/10" : "bg-background")}><UserRound className="size-7 text-primary" /><span><span className="block font-display text-xl font-black uppercase italic">Individual</span><span className="text-sm text-muted-foreground">I'm participating on my own</span></span></button>
              <button type="button" onClick={() => { setValue("participationType", "team"); setValue("teamSize", 2); }} className={cn("flex items-center gap-4 border p-5 text-left", participationType === "team" ? "border-primary bg-primary/10" : "bg-background")}><Users className="size-7 text-primary" /><span><span className="block font-display text-xl font-black uppercase italic">Team</span><span className="text-sm text-muted-foreground">I'm bringing a crew</span></span></button>
            </div></fieldset>
            <AnimatePresence>{participationType === "team" && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><div className="mt-8 grid gap-6 border-l-2 border-primary bg-background p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Team name" error={formState.errors.teamName?.message}><Input className="h-12" placeholder="Your team name" {...register("teamName")} /></Field>
              <Field label="Total team members (including leader)" error={formState.errors.teamSize?.message}><Input className="h-12" type="number" min={2} max={10} {...register("teamSize", { valueAsNumber: true })} /></Field>
              <Field label="Team leader name" error={formState.errors.teamLeaderName?.message}><Input className="h-12" placeholder="Leader's full name" {...register("teamLeaderName")} /></Field>
              <Field label="Team leader email" error={formState.errors.teamLeaderEmail?.message}><Input className="h-12" type="email" placeholder="leader@example.com" {...register("teamLeaderEmail")} /></Field>
              <Field label="Team leader phone" error={formState.errors.teamLeaderPhone?.message}><Input className="h-12" type="tel" placeholder="98XXXXXXXX" {...register("teamLeaderPhone")} /></Field>
              <Field label="Other team member names — one per line" error={formState.errors.teamMemberNames?.message}><Textarea className="min-h-28" placeholder={teamSize === 2 ? "One other member's name" : "One name per line"} {...register("teamMemberNames")} /></Field>
            </div></motion.div>}</AnimatePresence>
          </section>}

          {step === 2 && <section><FormHeading number="03" title="Final details" subtitle="Optional, but it helps the organizers know you better." /><div className="space-y-6"><Field label="Previous experience (optional)" error={formState.errors.experience?.message}><Textarea className="min-h-32" placeholder="Tell us about relevant projects, competitions, or experience..." {...register("experience")} /></Field><Field label="Why do you want to participate? (optional)" error={formState.errors.motivation?.message}><Textarea className="min-h-32" placeholder="What excites you about this event?" {...register("motivation")} /></Field><div className="border-l-4 border-primary bg-background p-5 text-sm text-muted-foreground"><p>You're registering for <strong className="text-foreground">{getEvent(selectedEvent).title}</strong> as <strong className="text-foreground">{participationType === "team" ? `team ${watch("teamName") || "—"}` : "an individual"}</strong>.</p><p className="mt-2">By submitting, you confirm that the details provided are accurate.</p></div></div></section>}
        </motion.div>
      </AnimatePresence>
      <div className="mt-10 flex items-center justify-between gap-4 border-t pt-6">
        <Button type="button" variant="ghost" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0 || formState.isSubmitting}><ArrowLeft /> Back</Button>
        {step < 2 ? <Button key="next" type="button" variant="hero" size="lg" onClick={nextStep}>Continue <ArrowRight /></Button> : <Button key="submit" type="submit" variant="hero" size="lg" disabled={formState.isSubmitting}>{formState.isSubmitting ? <><LoaderCircle className="animate-spin" /> Saving registration...</> : <>Submit registration <ArrowRight /></>}</Button>}
      </div>
    </form>
  </div>;
}

function FormHeading({ number, title, subtitle }: { number: string; title: string; subtitle: string }) {
  return <div className="mb-8"><p className="eyebrow">Step {number}</p><h2 className="mt-2 font-display text-4xl font-black uppercase italic">{title}</h2><p className="mt-2 text-muted-foreground">{subtitle}</p></div>;
}

function Field({ label, error, children }: { label: string; error: string | undefined; children: ReactNode }) {
  return <label className="block"><span className="field-label">{label}</span>{children}<FieldError message={error} /></label>;
}

function FieldError({ message }: { message: string | undefined }) {
  return message ? <span role="alert" className="mt-2 block text-sm font-medium text-destructive">{message}</span> : null;
}
