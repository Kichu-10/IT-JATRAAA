import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, LoaderCircle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSiteContent } from "@/components/site-content-provider";
import { getEvent } from "@/lib/event-data";
import {
  comboPackageDefinitions,
  comboRegistrationSchema,
  getComboPricing,
  type ComboPackageKey,
  type ComboPriceSettings,
  type ComboRegistrationData,
  type ComboRegistrationInput,
} from "@/lib/combo-packages";
import { submitComboRegistration } from "@/lib/registrations.functions";
import type { EventKey } from "@/lib/registration-schema";
import { cn } from "@/lib/utils";

const gradeOptions = ["Grade 9", "Grade 10", "Grade 11", "Grade 12"] as const;
type ComboSuccess = {
  registrationCode: string;
  packageKey: ComboPackageKey;
  packageName: string;
  originalPrice: number;
  discountedPrice: number;
  savings: number;
  fullName: string;
  statusEmail: { emailSent: boolean; emailError?: string };
};

function defaultValues(packageKey: ComboPackageKey): ComboRegistrationInput {
  const isGaming = packageKey !== "tech";
  return {
    packageKey,
    fullName: "",
    email: "",
    phone: "",
    school: "",
    grade: "Grade 9",
    address: "",
    freefireCategory: undefined,
    teamName: "",
    teamSize: isGaming ? 4 : 2,
    teamLeaderName: "",
    teamLeaderEmail: "",
    teamLeaderPhone: "",
    teamLeaderFreefireUid: "",
    teamLeaderPubgUid: "",
    teamMembers: Array.from({ length: 4 }, () => ({
      fullName: "",
      freefireUid: "",
      pubgUid: "",
    })),
    teamMemberNames: "",
    experience: "",
    motivation: "",
    paymentReference: "",
    refundPolicyAccepted: false,
  };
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

export function ComboRegistrationForm({
  packageKey,
  settings,
  availability,
}: {
  packageKey: ComboPackageKey;
  settings: ComboPriceSettings;
  availability: Array<{ event: EventKey; is_open: boolean }>;
}) {
  const content = useSiteContent();
  const definition = comboPackageDefinitions[packageKey];
  const pricing = getComboPricing(packageKey, settings);
  const hasGaming = packageKey !== "tech";
  const isAvailable =
    settings[packageKey].enabled &&
    definition.events.every(
      (event) => availability.find((item) => item.event === event)?.is_open ?? true,
    );
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [teamLogoDataUrl, setTeamLogoDataUrl] = useState<string | null>(null);
  const [teamLogoFileName, setTeamLogoFileName] = useState("");
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState<ComboSuccess | null>(null);
  const submit = useServerFn(submitComboRegistration);
  const form = useForm<ComboRegistrationInput, unknown, ComboRegistrationData>({
    resolver: zodResolver(comboRegistrationSchema),
    defaultValues: defaultValues(packageKey),
  });
  const { register, handleSubmit, watch, formState } = form;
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
  const paymentReady = paymentRecipients.every(
    (recipient) => recipient.qrUrl && recipient.name && recipient.phone,
  );

  async function onSubmit(data: ComboRegistrationData) {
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
      setSuccess(
        await submit({
          data: {
            ...data,
            paymentProofDataUrl,
            ...(teamLogoDataUrl ? { teamLogoDataUrl } : {}),
          },
        }),
      );
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Registration failed. Please try again.",
      );
    }
  }

  if (success) {
    return (
      <section className="paper-panel mt-12 p-8 text-center md:p-14">
        <CheckCircle2 className="mx-auto size-16 text-primary" />
        <p className="eyebrow mt-6">Combo registration submitted · Pending approval</p>
        <h2 className="mt-3 font-display text-5xl font-black uppercase italic md:text-7xl">
          You're in, {success.fullName.split(" ")[0]}!
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg opacity-75">
          Your {success.packageName} registration includes{" "}
          {comboPackageDefinitions[success.packageKey].events
            .map((event) => getEvent(event).title)
            .join(", ")}
          .
        </p>
        <p className="mt-5 font-display text-2xl font-black">
          Paid: NPR {success.discountedPrice.toLocaleString("en-IN")} · Saved: NPR{" "}
          {success.savings.toLocaleString("en-IN")}
        </p>
        <p className="mt-3 font-display text-xl font-black text-primary">
          {success.registrationCode}
        </p>
        {!success.statusEmail.emailSent && success.statusEmail.emailError && (
          <p
            role="status"
            className="mx-auto mt-4 max-w-lg border-l-4 border-destructive bg-destructive/10 p-3 text-left text-sm"
          >
            {success.statusEmail.emailError}
          </p>
        )}
        <Button
          type="button"
          variant="ink"
          size="lg"
          className="mt-7"
          onClick={() => {
            form.reset(defaultValues(packageKey));
            setSuccess(null);
            setPaymentProofFile(null);
          }}
        >
          <RotateCcw /> Register another participant
        </Button>
      </section>
    );
  }

  return (
    <section id="registration-card" className="mt-12 border bg-card shadow-poster">
      <header className="border-b bg-navy-deep p-5 text-paper sm:p-8">
        <p className="eyebrow">Combo package registration</p>
        <h2 className="mt-2 font-display text-3xl font-black uppercase italic sm:text-4xl">
          {definition.name}
        </h2>
        <p className="mt-3 text-sm text-paper/75">
          Includes {definition.events.map((event) => event.replaceAll("_", " ")).join(" · ")}
        </p>
      </header>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 p-5 sm:p-8 md:p-10">
        {serverError && (
          <p role="alert" className="border-l-4 border-destructive bg-destructive/10 p-4 text-sm">
            {serverError}
          </p>
        )}
        {!isAvailable && (
          <p role="alert" className="border-l-4 border-destructive bg-destructive/10 p-4 text-sm">
            This combo package is currently unavailable.
          </p>
        )}
        <section>
          <SectionHeading title="Participant information" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" error={formState.errors.fullName?.message}>
              <Input className="h-12" autoComplete="name" {...register("fullName")} />
            </Field>
            <Field label="Email address" error={formState.errors.email?.message}>
              <Input className="h-12" type="email" autoComplete="email" {...register("email")} />
            </Field>
            <Field label="Phone number" error={formState.errors.phone?.message}>
              <Input className="h-12" type="tel" autoComplete="tel" {...register("phone")} />
            </Field>
            <Field label="School / College" error={formState.errors.school?.message}>
              <Input className="h-12" autoComplete="organization" {...register("school")} />
            </Field>
            <Field label="Grade" error={formState.errors.grade?.message}>
              <select
                className="h-12 w-full rounded-md border border-input bg-background px-3"
                {...register("grade")}
              >
                {gradeOptions.map((grade) => (
                  <option key={grade}>{grade}</option>
                ))}
              </select>
            </Field>
            <Field label="Address" error={formState.errors.address?.message}>
              <Input className="h-12" autoComplete="street-address" {...register("address")} />
            </Field>
          </div>
        </section>

        <section>
          <SectionHeading title="Team registration" />
          <p className="mb-5 text-sm text-muted-foreground">
            The team is registered for the included team competitions. The team leader is the
            E-Football entry.
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Team name" error={formState.errors.teamName?.message}>
              <Input className="h-12" {...register("teamName")} />
            </Field>
            {hasGaming && (
              <Field label="Team logo (optional; JPEG, PNG, or WebP; up to 1 MB)">
                <Input
                  className="h-12 py-2"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0] ?? null;
                    if (!file) {
                      setTeamLogoDataUrl(null);
                      setTeamLogoFileName("");
                      return;
                    }
                    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                      setTeamLogoDataUrl(null);
                      setTeamLogoFileName("");
                      event.currentTarget.value = "";
                      setServerError("Choose a JPEG, PNG, or WebP team logo.");
                      return;
                    }
                    if (file.size > 1_000_000) {
                      setTeamLogoDataUrl(null);
                      setTeamLogoFileName("");
                      event.currentTarget.value = "";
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
              label="Team members (including leader)"
              error={formState.errors.teamSize?.message}
            >
              <Input
                className="h-12"
                type="number"
                min={hasGaming ? 4 : 2}
                max={hasGaming ? 5 : 10}
                {...register("teamSize", { valueAsNumber: true })}
              />
            </Field>
            <Field label="Team leader name" error={formState.errors.teamLeaderName?.message}>
              <Input className="h-12" {...register("teamLeaderName")} />
            </Field>
            <Field label="Team leader email" error={formState.errors.teamLeaderEmail?.message}>
              <Input className="h-12" type="email" {...register("teamLeaderEmail")} />
            </Field>
            <Field label="Team leader phone" error={formState.errors.teamLeaderPhone?.message}>
              <Input className="h-12" type="tel" {...register("teamLeaderPhone")} />
            </Field>
          </div>
          {hasGaming ? (
            <div className="mt-5 space-y-5">
              <Field label="Free Fire category" error={formState.errors.freefireCategory?.message}>
                <select
                  className="h-12 w-full rounded-md border border-input bg-background px-3"
                  {...register("freefireCategory")}
                >
                  <option value="">Choose category</option>
                  <option value="freefire_br">BR — Battle Royale</option>
                  <option value="freefire_cs">CS — Clash Squad</option>
                </select>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Team leader Free Fire UID"
                  error={formState.errors.teamLeaderFreefireUid?.message}
                >
                  <Input className="h-12" {...register("teamLeaderFreefireUid")} />
                </Field>
                <Field
                  label="Team leader PUBG UID"
                  error={formState.errors.teamLeaderPubgUid?.message}
                >
                  <Input className="h-12" {...register("teamLeaderPubgUid")} />
                </Field>
              </div>
              {Array.from({ length: 4 }, (_, index) => {
                const optional = index === 3;
                return (
                  <fieldset key={index} className="grid gap-4 border p-4 sm:grid-cols-3">
                    <legend className="px-2 text-xs font-bold uppercase text-primary">
                      Player {index + 2}
                      {optional ? " · Optional" : " · Required"}
                    </legend>
                    <Field
                      label="Full name"
                      error={formState.errors.teamMembers?.[index]?.fullName?.message}
                    >
                      <Input className="h-12" {...register(`teamMembers.${index}.fullName`)} />
                    </Field>
                    <Field
                      label="Free Fire UID"
                      error={formState.errors.teamMembers?.[index]?.freefireUid?.message}
                    >
                      <Input className="h-12" {...register(`teamMembers.${index}.freefireUid`)} />
                    </Field>
                    <Field
                      label="PUBG UID"
                      error={formState.errors.teamMembers?.[index]?.pubgUid?.message}
                    >
                      <Input className="h-12" {...register(`teamMembers.${index}.pubgUid`)} />
                    </Field>
                  </fieldset>
                );
              })}
            </div>
          ) : (
            <Field
              label="Other team member names — one per line"
              error={formState.errors.teamMemberNames?.message}
              className="mt-5"
            >
              <Textarea
                className="min-h-28"
                placeholder={`Enter ${teamSize - 1} names, one per line`}
                {...register("teamMemberNames")}
              />
            </Field>
          )}
        </section>

        <section>
          <SectionHeading title="Package price & payment" />
          <div className="grid gap-6 border bg-background p-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div>
              <p className="font-display text-xl font-black uppercase italic">{definition.name}</p>
              <p className="mt-3 text-sm text-muted-foreground line-through">
                Original: NPR {pricing.originalPrice.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 font-display text-3xl font-black text-primary">
                Pay: NPR {pricing.discountedPrice.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 font-semibold text-primary">
                You save NPR {pricing.savings.toLocaleString("en-IN")}
              </p>
              <p className="mt-4 text-sm leading-relaxed">{content.payment.instructions}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {paymentRecipients.map((recipient, index) => (
                <div key={index} className="border bg-white p-3 text-center">
                  {recipient.qrUrl ? (
                    <img
                      src={recipient.qrUrl}
                      alt={`eSewa QR code for ${recipient.name}`}
                      className="mx-auto aspect-square w-full max-w-56 object-contain"
                    />
                  ) : (
                    <p className="flex aspect-square items-center justify-center text-sm text-muted-foreground">
                      QR code not configured
                    </p>
                  )}
                  <p className="mt-2 text-sm font-bold">{recipient.name || "Recipient"}</p>
                  <p className="text-sm text-muted-foreground">
                    {recipient.phone || "Number not configured"}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field
              label="eSewa transaction reference"
              error={formState.errors.paymentReference?.message}
            >
              <Input className="h-12" autoComplete="off" {...register("paymentReference")} />
            </Field>
            <Field label="Payment screenshot (JPEG, PNG, or WebP; up to 1 MB)">
              <Input
                className="h-12 py-2"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0] ?? null;
                  if (!file) return setPaymentProofFile(null);
                  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    setPaymentProofFile(null);
                    event.currentTarget.value = "";
                    setServerError("Choose a JPEG, PNG, or WebP payment screenshot.");
                  } else if (file.size > 1_000_000) {
                    setPaymentProofFile(null);
                    event.currentTarget.value = "";
                    setServerError("The payment screenshot must be no larger than 1 MB.");
                  } else {
                    setPaymentProofFile(file);
                    setServerError("");
                  }
                }}
              />
              {paymentProofFile && (
                <span className="mt-2 block text-xs text-muted-foreground">
                  {paymentProofFile.name}
                </span>
              )}
            </Field>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Previous experience (optional)">
              <Textarea className="min-h-24" {...register("experience")} />
            </Field>
            <Field label="Why do you want to participate? (optional)">
              <Textarea className="min-h-24" {...register("motivation")} />
            </Field>
          </div>
        </section>

        <section className="border bg-background p-5">
          <h3 className="font-display text-xl font-black uppercase italic">Refund Policy</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Registration fees are non-refundable after payment. They cannot be transferred without
            written organizer approval. Any arrangements following cancellation or significant event
            changes will be communicated by the organizers.
          </p>
          <label className="mt-4 flex cursor-pointer items-start gap-3 border-t pt-4 text-sm font-semibold">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              {...register("refundPolicyAccepted")}
            />
            <span>
              I have read and accept the Refund Policy.
              {formState.errors.refundPolicyAccepted?.message && (
                <span className="mt-1 block text-sm text-destructive">
                  {formState.errors.refundPolicyAccepted.message}
                </span>
              )}
            </span>
          </label>
        </section>
        <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Final payable:{" "}
            <strong className="text-foreground">
              NPR {pricing.discountedPrice.toLocaleString("en-IN")}
            </strong>
          </p>
          <Button
            type="submit"
            variant="hero"
            size="lg"
            disabled={formState.isSubmitting || !paymentReady || !isAvailable}
          >
            {formState.isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" /> Saving registration...
              </>
            ) : (
              "Submit combo registration"
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}

function SectionHeading({ title }: { title: string }) {
  return <h3 className="mb-5 font-display text-2xl font-black uppercase italic">{title}</h3>;
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string | undefined;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-destructive">{error}</span>}
    </label>
  );
}
