import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Gamepad2,
  LoaderCircle,
  RotateCcw,
  UserRound,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatEventOption, type EventOption } from "@/lib/event-data";
import { submitRegistration } from "@/lib/registrations.functions";
import {
  registrationSchema,
  type RegistrationData,
  type EventKey,
  type RegistrationInput,
} from "@/lib/registration-schema";
import { cn } from "@/lib/utils";
import { EventRuleSections } from "@/components/event-rule-sections";
import { useSiteContent } from "@/components/site-content-provider";
import { getSiteEvent, getSiteEventFee } from "@/lib/site-content";

type Availability = { event: EventKey; is_open: boolean };
type Success = {
  registrationCode: string;
  event: EventKey;
  eventOption: string | null;
  fullName: string;
  registrationFee: number;
  statusEmail: { emailSent: boolean; emailError?: string };
};

const participantFields = ["fullName", "email", "phone", "school", "grade", "address"] as const;
const eventFields = ["event", "eventOption"] as const;
const teamFields = [
  "participationType",
  "teamSize",
  "teamName",
  "teamLeaderName",
  "teamLeaderEmail",
  "teamLeaderPhone",
  "teamLeaderUid",
  "teamMembers",
  "teamMemberNames",
] as const;
const finalFields = [
  "experience",
  "motivation",
  "paymentReference",
  "refundPolicyAccepted",
] as const;

export function RegistrationForm({
  initialEvent,
  availability,
}: {
  initialEvent: EventKey | undefined;
  availability: Availability[];
}) {
  const content = useSiteContent();
  const isFreeFireRegistration = initialEvent === "freefire";
  const stepFields = isFreeFireRegistration
    ? ([["eventOption"] as const, participantFields, teamFields, finalFields] as const)
    : ([participantFields, eventFields, teamFields, finalFields] as const);
  const [step, setStep] = useState(0);
  const [success, setSuccess] = useState<Success | null>(null);
  const [serverError, setServerError] = useState("");
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [teamLogoDataUrl, setTeamLogoDataUrl] = useState<string | null>(null);
  const [teamLogoFileName, setTeamLogoFileName] = useState("");
  const submit = useServerFn(submitRegistration);
  const form = useForm<RegistrationInput, unknown, RegistrationData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      school: "",
      grade: "",
      address: "",
      event: initialEvent ?? "hackathon",
      participationType: initialEvent === "efootball" ? "individual" : "team",
      teamSize: initialEvent === "efootball" ? 1 : 2,
      teamName: "",
      teamLeaderName: "",
      teamLeaderEmail: "",
      teamLeaderPhone: "",
      teamLeaderUid: "",
      teamMembers: Array.from({ length: 4 }, () => ({ fullName: "", uid: "" })),
      teamMemberNames: "",
      experience: "",
      motivation: "",
      paymentReference: "",
      refundPolicyAccepted: false,
    },
  });
  const { register, handleSubmit, watch, setValue, trigger, formState } = form;
  const participationType = watch("participationType");
  const selectedEvent = watch("event");
  const selectedEventOption = watch("eventOption");
  const allowsIndividualParticipation =
    selectedEvent === "efootball" ||
    (selectedEvent === "robotics" && selectedEventOption === "robo_battle");
  const hasGameRoster = selectedEvent === "freefire" || selectedEvent === "pubg";
  const allStepLabels = isFreeFireRegistration
    ? ["Free Fire category", "Participant", "Team", "Payment & final details"]
    : ["Participant", "Event & category", "Team", "Payment & final details"];
  const visibleStepIndices =
    selectedEvent === "efootball" && !isFreeFireRegistration ? [0, 1, 3] : [0, 1, 2, 3];
  const steps = visibleStepIndices.map((index) => allStepLabels[index]!);
  const currentStepPosition = visibleStepIndices.indexOf(step);
  const previousStep = visibleStepIndices[Math.max(0, currentStepPosition - 1)]!;
  const selectedEventInfo = getSiteEvent(content, selectedEvent);
  const selectedFee = getSiteEventFee(content, selectedEvent, selectedEventOption);
  const teamSize = watch("teamSize");
  const paymentRecipients = [
    {
      name: content.payment.recipientOneName,
      phone: content.payment.recipientOnePhone,
      qrUrl: content.payment.recipientOneQrUrl,
    },
    {
      name: content.payment.recipientTwoName,
      phone: content.payment.recipientTwoPhone,
      qrUrl: content.payment.recipientTwoQrUrl,
    },
  ];
  const paymentReady = Boolean(
    paymentRecipients.every((recipient) => recipient.qrUrl && recipient.name && recipient.phone),
  );
  const teamSizeLimits = hasGameRoster
    ? { min: 4, max: 5, note: "Four required players; Player 5 is optional." }
    : { min: 2, max: 10, note: "Follow the roster limit published for your selected event." };

  async function nextStep() {
    const valid = await trigger([...stepFields[step]!]);
    if (valid) {
      setServerError("");
      setStep((value) =>
        value === 1 && selectedEvent === "efootball" && !isFreeFireRegistration
          ? 3
          : Math.min(value + 1, visibleStepIndices[visibleStepIndices.length - 1]!),
      );
    }
  }

  async function onSubmit(data: RegistrationData) {
    setServerError("");
    if (!paymentReady) {
      setServerError("eSewa payment details are not set up yet. Please contact the organizers.");
      return;
    }
    if (!paymentProofFile) {
      setServerError("Upload a screenshot of your eSewa payment to continue.");
      return;
    }
    try {
      const paymentProofDataUrl = await readFileAsDataUrl(paymentProofFile);
      const result = await submit({
        data: {
          ...data,
          paymentProofDataUrl,
          ...(teamLogoDataUrl ? { teamLogoDataUrl } : {}),
        },
      });
      setSuccess(result);
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Registration failed. Please try again.",
      );
    }
  }

  function startAnother() {
    form.reset();
    setSuccess(null);
    setStep(0);
    setServerError("");
    setPaymentProofFile(null);
    setTeamLogoDataUrl(null);
    setTeamLogoFileName("");
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="paper-panel mt-12 p-8 text-center md:p-14"
      >
        <CheckCircle2 className="mx-auto size-16 text-primary" />
        <p className="eyebrow mt-6">Registration submitted · Pending approval</p>
        <h2 className="mt-3 font-display text-5xl font-black uppercase italic md:text-7xl">
          You're in, {success.fullName.split(" ")[0]}!
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-lg opacity-75">
          Your registration for {getSiteEvent(content, success.event).title}
          {success.eventOption ? ` (${formatEventOption(success.eventOption)})` : ""} and payment
          proof have been submitted. The organizers will verify your payment before confirming your
          place.
        </p>
        <p className="mt-4 font-display text-lg font-bold uppercase">
          {success.event === "efootball" ? "Individual entry fee" : "Team/entry fee"}: Rs.{" "}
          {success.registrationFee.toLocaleString("en-IN")}
        </p>
        <div className="mx-auto mt-8 max-w-md border-2 border-dashed border-paper-foreground/30 bg-paper-foreground/5 p-6">
          <p className="font-display text-sm font-bold uppercase tracking-widest opacity-60">
            Your registration ID
          </p>
          <p className="mt-2 font-display text-4xl font-black tracking-wide text-primary">
            {success.registrationCode}
          </p>
        </div>
        <p className="mt-6 text-sm opacity-70">
          Keep this ID for reference. Use your email on this page to check whether your registration
          is approved, pending, waitlisted, or rejected.
        </p>
        {!success.statusEmail.emailSent && success.statusEmail.emailError && (
          <p
            role="status"
            className="mx-auto mt-4 max-w-lg border-l-4 border-destructive bg-destructive/10 p-3 text-left text-sm"
          >
            {success.statusEmail.emailError}
          </p>
        )}
        {success.statusEmail.emailSent && (
          <p className="mt-4 text-sm">
            A pending-status email was sent to your registration email.
          </p>
        )}
        <Button type="button" variant="ink" size="lg" className="mt-7" onClick={startAnother}>
          <RotateCcw /> Register another participant
        </Button>
      </motion.div>
    );
  }

  return (
    <div id="registration-card" className="mt-12 border bg-card shadow-poster">
      <div
        className={cn(
          "grid border-b",
          steps.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4",
        )}
      >
        {steps.map((label, index) => {
          const stepIndex = visibleStepIndices[index]!;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (stepIndex < step) setStep(stepIndex);
              }}
              className={cn(
                "relative px-2 py-5 text-center font-display text-xs font-bold uppercase tracking-wider sm:text-sm",
                stepIndex === step
                  ? "bg-primary text-primary-foreground"
                  : stepIndex < step
                    ? "text-primary"
                    : "text-muted-foreground",
              )}
            >
              <span className="mr-1">
                {stepIndex < step ? <Check className="mr-1 inline size-4" /> : `0${index + 1}.`}
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-8 md:p-10">
        {serverError && (
          <div
            role="alert"
            className="mb-7 border-l-4 border-destructive bg-destructive/10 p-4 text-sm font-medium"
          >
            {serverError}
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.22 }}
          >
            {isFreeFireRegistration && step === 0 && (
              <section>
                <FormHeading
                  number="01"
                  title="Choose your Free Fire category"
                  subtitle="Choose BR — Battle Royale or CS — Clash Squad, then enter participant and team details."
                />
                {selectedEventInfo.options && (
                  <CategoryPicker
                    label="Select your Free Fire category"
                    options={selectedEventInfo.options}
                    selectedValue={selectedEventOption}
                    error={formState.errors.eventOption?.message}
                    onSelect={(value) => setValue("eventOption", value, { shouldValidate: true })}
                  />
                )}
              </section>
            )}

            {((isFreeFireRegistration && step === 1) ||
              (!isFreeFireRegistration && step === 0)) && (
              <section>
                <FormHeading
                  number={isFreeFireRegistration ? "02" : "01"}
                  title="Participant information"
                  subtitle="Tell us who is joining the showdown."
                />
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field label="Full name" error={formState.errors.fullName?.message}>
                    <Input
                      className="h-12"
                      placeholder="Your full name"
                      autoComplete="name"
                      {...register("fullName")}
                    />
                  </Field>
                  <Field label="Email address" error={formState.errors.email?.message}>
                    <Input
                      className="h-12"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      {...register("email")}
                    />
                  </Field>
                  <Field label="Phone number" error={formState.errors.phone?.message}>
                    <Input
                      className="h-12"
                      type="tel"
                      placeholder="98XXXXXXXX"
                      autoComplete="tel"
                      {...register("phone")}
                    />
                  </Field>
                  <Field label="School / College name" error={formState.errors.school?.message}>
                    <Input
                      className="h-12"
                      placeholder="Your institution"
                      autoComplete="organization"
                      {...register("school")}
                    />
                  </Field>
                  <Field label="Grade" error={formState.errors.grade?.message}>
                    <select
                      className="h-12 w-full rounded-md border border-input bg-background px-3"
                      {...register("grade")}
                    >
                      <option value="">Select Grade 9 to Grade 12</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                    </select>
                  </Field>
                  <Field label="Address" error={formState.errors.address?.message}>
                    <Input
                      className="h-12"
                      placeholder="Your current address"
                      autoComplete="street-address"
                      {...register("address")}
                    />
                  </Field>
                </div>
              </section>
            )}

            {!isFreeFireRegistration && step === 1 && (
              <section>
                <FormHeading
                  number="02"
                  title="Choose your event"
                  subtitle="Select an arena and its category, if required."
                />
                <fieldset>
                  <legend className="field-label">Select your event</legend>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {content.events.map((event) => {
                      const open =
                        availability.find((item) => item.event === event.key)?.is_open ?? true;
                      const Icon =
                        event.key === "hackathon"
                          ? Code2
                          : event.key === "robotics"
                            ? Bot
                            : Gamepad2;
                      return (
                        <button
                          key={event.key}
                          type="button"
                          disabled={!open}
                          onClick={() => {
                            setValue("event", event.key, { shouldValidate: true });
                            setValue("eventOption", null, { shouldValidate: true });
                            if (event.key === "efootball") {
                              setValue("participationType", "individual");
                              setValue("teamSize", 1);
                            } else {
                              setValue("participationType", "team");
                              setValue(
                                "teamSize",
                                event.key === "freefire" || event.key === "pubg" ? 4 : 2,
                              );
                            }
                          }}
                          className={cn(
                            "relative border p-5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45",
                            selectedEvent === event.key
                              ? "border-primary bg-primary/10 shadow-orange"
                              : "bg-background hover:border-foreground/40",
                          )}
                        >
                          <Icon
                            className={cn("size-8", selectedEvent === event.key && "text-primary")}
                          />
                          <span className="mt-4 block font-display text-2xl font-black uppercase italic">
                            {event.title}
                          </span>
                          <span className="mt-1 block text-sm text-muted-foreground">
                            {open ? event.tagline : "Registration closed"}
                          </span>
                          {selectedEvent === event.key && (
                            <Check className="absolute right-3 top-3 size-5 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError message={formState.errors.event?.message} />
                </fieldset>
                {selectedEventInfo.options && (
                  <CategoryPicker
                    label={
                      selectedEvent === "freefire"
                        ? "Select your Free Fire category"
                        : "Select your robotics category"
                    }
                    options={selectedEventInfo.options}
                    selectedValue={selectedEventOption}
                    error={formState.errors.eventOption?.message}
                    onSelect={(value) => {
                      setValue("eventOption", value, { shouldValidate: true });
                      if (selectedEvent === "robotics" && value === "robo_battle") {
                        setValue("participationType", "individual");
                        setValue("teamSize", 1);
                      } else {
                        setValue("participationType", "team");
                        setValue("teamSize", selectedEvent === "freefire" ? 4 : 2);
                      }
                    }}
                  />
                )}
              </section>
            )}

            {step === 2 && selectedEvent !== "efootball" && (
              <section>
                <FormHeading
                  number="03"
                  title="Participation & team"
                  subtitle={
                    allowsIndividualParticipation
                      ? "Choose individual participation or register your team."
                      : "Register your team for this event."
                  }
                />
                {selectedEventOption && (
                  <p className="mb-5 border-l-4 border-primary bg-background p-4 text-sm">
                    Selected mode: <strong>{formatEventOption(selectedEventOption)}</strong>
                  </p>
                )}
                <fieldset className="mt-8">
                  <legend className="field-label">Participation type</legend>
                  <div
                    className={cn("grid gap-4", allowsIndividualParticipation && "sm:grid-cols-2")}
                  >
                    {allowsIndividualParticipation && (
                      <button
                        type="button"
                        onClick={() => {
                          setValue("participationType", "individual");
                          setValue("teamSize", 1);
                        }}
                        className={cn(
                          "flex items-center gap-4 border p-5 text-left",
                          participationType === "individual"
                            ? "border-primary bg-primary/10"
                            : "bg-background",
                        )}
                      >
                        <UserRound className="size-7 text-primary" />
                        <span>
                          <span className="block font-display text-xl font-black uppercase italic">
                            Individual
                          </span>
                          <span className="text-sm text-muted-foreground">
                            I'm participating on my own
                          </span>
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setValue("participationType", "team");
                        setValue("teamSize", hasGameRoster ? 4 : 2);
                      }}
                      className={cn(
                        "flex items-center gap-4 border p-5 text-left",
                        participationType === "team"
                          ? "border-primary bg-primary/10"
                          : "bg-background",
                      )}
                    >
                      <Users className="size-7 text-primary" />
                      <span>
                        <span className="block font-display text-xl font-black uppercase italic">
                          Team
                        </span>
                        <span className="text-sm text-muted-foreground">I'm bringing a crew</span>
                      </span>
                    </button>
                  </div>
                </fieldset>
                <AnimatePresence>
                  {participationType === "team" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-8 grid gap-6 border-l-2 border-primary bg-background p-5 sm:grid-cols-2 sm:p-6">
                        <Field label="Team name" error={formState.errors.teamName?.message}>
                          <Input
                            className="h-12"
                            placeholder="Your team name"
                            {...register("teamName")}
                          />
                        </Field>
                        {hasGameRoster && (
                          <Field label="Team logo (optional; JPEG, PNG, or WebP; up to 1 MB)">
                            <Input
                              className="h-12 py-2"
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(inputEvent) => {
                                const file = inputEvent.currentTarget.files?.[0] ?? null;
                                if (!file) {
                                  setTeamLogoDataUrl(null);
                                  setTeamLogoFileName("");
                                  return;
                                }
                                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                                  setTeamLogoDataUrl(null);
                                  setTeamLogoFileName("");
                                  inputEvent.currentTarget.value = "";
                                  setServerError("Choose a JPEG, PNG, or WebP team logo.");
                                  return;
                                }
                                if (file.size > 1_000_000) {
                                  setTeamLogoDataUrl(null);
                                  setTeamLogoFileName("");
                                  inputEvent.currentTarget.value = "";
                                  setServerError("The team logo must be no larger than 1 MB.");
                                  return;
                                }
                                readFileAsDataUrl(file)
                                  .then((dataUrl) => {
                                    setTeamLogoDataUrl(dataUrl);
                                    setTeamLogoFileName(file.name);
                                    setServerError("");
                                  })
                                  .catch(() => {
                                    setTeamLogoDataUrl(null);
                                    setTeamLogoFileName("");
                                    setServerError("The team logo could not be read.");
                                  });
                              }}
                            />
                            {teamLogoFileName && (
                              <span className="mt-2 block text-xs text-muted-foreground">
                                {teamLogoFileName}
                              </span>
                            )}
                          </Field>
                        )}
                        <Field
                          label="Total team members (including leader)"
                          error={formState.errors.teamSize?.message}
                        >
                          <Input
                            className="h-12"
                            type="number"
                            min={teamSizeLimits.min}
                            max={teamSizeLimits.max}
                            {...register("teamSize", { valueAsNumber: true })}
                          />
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {teamSizeLimits.note}
                          </span>
                        </Field>
                        <Field
                          label="Team leader name"
                          error={formState.errors.teamLeaderName?.message}
                        >
                          <Input
                            className="h-12"
                            placeholder="Leader's full name"
                            {...register("teamLeaderName")}
                          />
                        </Field>
                        <Field
                          label="Team leader email"
                          error={formState.errors.teamLeaderEmail?.message}
                        >
                          <Input
                            className="h-12"
                            type="email"
                            placeholder="leader@example.com"
                            {...register("teamLeaderEmail")}
                          />
                        </Field>
                        <Field
                          label="Team leader phone"
                          error={formState.errors.teamLeaderPhone?.message}
                        >
                          <Input
                            className="h-12"
                            type="tel"
                            placeholder="98XXXXXXXX"
                            {...register("teamLeaderPhone")}
                          />
                        </Field>
                        {hasGameRoster ? (
                          <>
                            <Field
                              label="Team leader in-game UID"
                              error={formState.errors.teamLeaderUid?.message}
                            >
                              <Input
                                className="h-12"
                                placeholder="Leader UID"
                                {...register("teamLeaderUid")}
                              />
                            </Field>
                            {[0, 1, 2, 3].map((index) => {
                              const memberNumber = index + 2;
                              const isOptional = index === 3;
                              const nameError =
                                formState.errors.teamMembers?.[index]?.fullName?.message;
                              const uidError = formState.errors.teamMembers?.[index]?.uid?.message;
                              return (
                                <div
                                  key={memberNumber}
                                  className="grid gap-3 rounded-sm border border-border/70 p-4 sm:col-span-2 sm:grid-cols-2"
                                >
                                  <p className="sm:col-span-2 text-xs font-bold uppercase text-primary">
                                    Player {memberNumber}
                                    {isOptional ? " — Optional" : " — Required"}
                                  </p>
                                  <Field label="Full name" error={nameError}>
                                    <Input
                                      className="h-12"
                                      placeholder={`Player ${memberNumber} full name`}
                                      {...register(`teamMembers.${index}.fullName`)}
                                    />
                                  </Field>
                                  <Field label="In-game UID" error={uidError}>
                                    <Input
                                      className="h-12"
                                      placeholder={`Player ${memberNumber} UID`}
                                      {...register(`teamMembers.${index}.uid`)}
                                    />
                                  </Field>
                                </div>
                              );
                            })}
                          </>
                        ) : (
                          <Field
                            label="Other team member names — one per line"
                            error={formState.errors.teamMemberNames?.message}
                          >
                            <Textarea
                              className="min-h-28"
                              placeholder={
                                teamSize === 2 ? "One other member's name" : "One name per line"
                              }
                              {...register("teamMemberNames")}
                            />
                          </Field>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            )}

            {step === 3 && (
              <section>
                <FormHeading
                  number={selectedEvent === "efootball" ? "03" : "04"}
                  title="Payment & final details"
                  subtitle={
                    selectedEvent === "efootball"
                      ? "Pay the individual registration fee and submit your proof for organizer verification."
                      : "Pay the event registration fee and submit your proof for organizer verification."
                  }
                />
                <div className="space-y-6">
                  <div className="grid gap-6 border bg-background p-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                    <div>
                      <p className="eyebrow">eSewa payment</p>
                      <p className="mt-2 font-display text-3xl font-black uppercase italic">
                        {selectedEventInfo.title}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {selectedEvent === "efootball"
                          ? "E-Football is individual-only; this fee is for one participant."
                          : "One fee covers this registered team or individual entry; it is not multiplied by the number of players."}
                      </p>
                      <p className="mt-4 font-display text-2xl font-black text-primary">
                        Rs. {selectedFee.toLocaleString("en-IN")}{" "}
                        {selectedEvent === "efootball" ? "per participant" : "total"}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed">{content.payment.instructions}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {paymentRecipients.map((recipient, index) => (
                        <div key={`recipient-${index}`} className="border bg-white p-3 text-center">
                          {recipient.qrUrl ? (
                            <img
                              src={recipient.qrUrl}
                              alt={`eSewa QR code for ${recipient.name || `recipient ${index + 1}`}`}
                              className="mx-auto aspect-square w-full max-w-56 object-contain"
                            />
                          ) : (
                            <div className="flex aspect-square items-center justify-center text-sm text-muted-foreground">
                              QR code not configured
                            </div>
                          )}
                          <p className="mt-2 text-sm font-bold">{recipient.name || "Recipient"}</p>
                          <p className="text-sm text-muted-foreground">
                            {recipient.phone || "Number not configured"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {!paymentReady && (
                    <p
                      role="status"
                      className="border-l-4 border-destructive bg-destructive/10 p-4 text-sm"
                    >
                      Registration is temporarily unavailable until organizers add both eSewa QR
                      codes and recipient numbers in Admin → Website settings.
                    </p>
                  )}
                  <Field
                    label="eSewa transaction reference"
                    error={formState.errors.paymentReference?.message}
                  >
                    <Input
                      className="h-12"
                      placeholder="Enter the transaction reference from eSewa"
                      autoComplete="off"
                      {...register("paymentReference")}
                    />
                  </Field>
                  <Field
                    label="Payment screenshot (JPEG, PNG, or WebP; up to 1 MB)"
                    error={undefined}
                  >
                    <Input
                      className="h-12 py-2"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(inputEvent) => {
                        const file = inputEvent.currentTarget.files?.[0] ?? null;
                        if (!file) {
                          setPaymentProofFile(null);
                          return;
                        }
                        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                          setPaymentProofFile(null);
                          inputEvent.currentTarget.value = "";
                          setServerError("Choose a JPEG, PNG, or WebP payment screenshot.");
                          return;
                        }
                        if (file.size > 1_000_000) {
                          setPaymentProofFile(null);
                          inputEvent.currentTarget.value = "";
                          setServerError("The payment screenshot must be no larger than 1 MB.");
                          return;
                        }
                        setPaymentProofFile(file);
                        setServerError("");
                      }}
                    />
                    {paymentProofFile && (
                      <span className="mt-2 block text-xs text-muted-foreground">
                        {paymentProofFile.name}
                      </span>
                    )}
                  </Field>
                  <Field
                    label="Previous experience (optional)"
                    error={formState.errors.experience?.message}
                  >
                    <Textarea
                      className="min-h-32"
                      placeholder="Tell us about relevant projects, competitions, or experience..."
                      {...register("experience")}
                    />
                  </Field>
                  <Field
                    label="Why do you want to participate? (optional)"
                    error={formState.errors.motivation?.message}
                  >
                    <Textarea
                      className="min-h-32"
                      placeholder="What excites you about this event?"
                      {...register("motivation")}
                    />
                  </Field>
                  <div className="border-l-4 border-primary bg-background p-5 text-sm text-muted-foreground">
                    <p>
                      You're registering for{" "}
                      <strong className="text-foreground">
                        {getSiteEvent(content, selectedEvent).title}
                      </strong>
                      {selectedEventOption && (
                        <>
                          {" "}
                          (
                          <strong className="text-foreground">
                            {formatEventOption(selectedEventOption)}
                          </strong>
                          )
                        </>
                      )}{" "}
                      as{" "}
                      <strong className="text-foreground">
                        {participationType === "team"
                          ? `team ${watch("teamName") || "—"}`
                          : "an individual entry"}
                      </strong>
                      .
                    </p>
                    <p className="mt-2">
                      By submitting, you confirm that the details provided are accurate and that
                      this payment covers{" "}
                      {selectedEvent === "efootball"
                        ? "your individual entry"
                        : participationType === "team"
                          ? "your full team"
                          : "your individual entry"}
                      .
                    </p>
                  </div>{" "}
                  <section className="border bg-background p-5 sm:p-6">
                    <h3 className="font-display text-xl font-black uppercase italic">
                      Refund Policy
                    </h3>
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                      <li>
                        All registration fees are strictly non-refundable once registration and
                        payment have been successfully completed.
                      </li>
                      <li>
                        No refund will be provided if a participant cannot attend for personal
                        reasons, scheduling conflicts, travel difficulties, or any other individual
                        circumstance. Voluntary withdrawals and failure to attend are not eligible
                        for refunds.
                      </li>
                      <li>
                        Registration fees may not be transferred to another participant or team
                        without prior written approval from the Organizing Committee.
                      </li>
                      <li>
                        If the Organizing Committee cancels or postpones the event, or makes
                        significant changes, any refund or alternative arrangements will be
                        communicated separately, subject to applicable laws and regulations.
                      </li>
                    </ul>
                    <p className="mt-4 text-sm font-medium">
                      Completing registration and payment means you accept this Refund Policy.
                    </p>
                    <label className="mt-4 flex cursor-pointer items-start gap-3 border-t pt-4 text-sm font-semibold">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-primary"
                        {...register("refundPolicyAccepted")}
                      />
                      <span>
                        I have read and accept the Refund Policy.
                        <FieldError message={formState.errors.refundPolicyAccepted?.message} />
                      </span>
                    </label>
                  </section>
                  <details className="border bg-background p-5">
                    <summary className="cursor-pointer font-display font-bold uppercase">
                      Rules & Regulations
                    </summary>
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
                      {content.protocol.map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                    {content.rules[selectedEvent] && (
                      <div className="mt-6 border-t pt-5">
                        <p className="font-display text-lg font-black uppercase italic">
                          Rules for {getSiteEvent(content, selectedEvent).title}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Review the guidance before submitting. Provisional limits are confirmed by
                          organizers.
                        </p>
                        <EventRuleSections
                          sections={content.rules[selectedEvent]!}
                          variant="dark"
                        />
                      </div>
                    )}
                  </details>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mt-10 flex items-center justify-between gap-4 border-t pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStep(previousStep)}
            disabled={step === 0 || formState.isSubmitting}
          >
            <ArrowLeft /> Back
          </Button>
          {step < visibleStepIndices[visibleStepIndices.length - 1]! ? (
            <Button key="next" type="button" variant="hero" size="lg" onClick={nextStep}>
              Continue <ArrowRight />
            </Button>
          ) : (
            <Button
              key="submit"
              type="submit"
              variant="hero"
              size="lg"
              disabled={formState.isSubmitting || !paymentReady}
            >
              {formState.isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" /> Saving registration...
                </>
              ) : (
                <>
                  Submit registration <ArrowRight />
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The payment screenshot could not be read."));
    };
    reader.onerror = () => reject(new Error("The payment screenshot could not be read."));
    reader.readAsDataURL(file);
  });
}

function FormHeading({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-8">
      <p className="eyebrow">Step {number}</p>
      <h2 className="mt-2 font-display text-4xl font-black uppercase italic">{title}</h2>
      <p className="mt-2 text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function CategoryPicker({
  label,
  options,
  selectedValue,
  error,
  onSelect,
}: {
  label: string;
  options: EventOption[];
  selectedValue: string | null | undefined;
  error: string | undefined;
  onSelect: (value: EventOption["value"]) => void;
}) {
  return (
    <fieldset className="mt-8">
      <legend className="field-label">{label}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selectedValue === option.value}
            onClick={() => onSelect(option.value)}
            className={cn(
              "relative border p-5 text-left transition-all",
              selectedValue === option.value
                ? "border-primary bg-primary/10 shadow-orange"
                : "bg-background hover:border-primary/50",
            )}
          >
            <span
              className={cn(
                "block pr-8 font-display text-xl font-black uppercase italic",
                selectedValue === option.value && "text-primary",
              )}
            >
              {option.label}
            </span>
            <span className="mt-1 block text-sm font-normal leading-relaxed text-muted-foreground">
              {option.description}
            </span>
            {selectedValue === option.value && (
              <Check className="absolute right-3 top-3 size-5 text-primary" />
            )}
          </button>
        ))}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      <FieldError message={error} />
    </label>
  );
}

function FieldError({ message }: { message: string | undefined }) {
  return message ? (
    <span role="alert" className="mt-2 block text-sm font-medium text-destructive">
      {message}
    </span>
  ) : null;
}
