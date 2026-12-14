import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Image, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveSiteContent } from "@/lib/site-content.functions";
import { siteContentSchema, type SiteContent } from "@/lib/site-content";

const editorTabs = [
  { key: "branding", label: "Branding & contact" },
  { key: "events", label: "Events & rules" },
  { key: "schedule", label: "Schedule" },
  { key: "protocol", label: "Event protocol" },
  { key: "theme", label: "Theme" },
] as const;

type EditorTab = (typeof editorTabs)[number]["key"];
type SiteEvent = SiteContent["events"][number];
type RuleSection = NonNullable<SiteContent["rules"][SiteEvent["key"]]>[number];
type EventCoordinator = SiteContent["organizers"]["eventCoordinators"][number];

export function SiteContentEditor({
  initialContent,
  updatedAt,
}: {
  initialContent: SiteContent;
  updatedAt: string;
}) {
  const [draft, setDraft] = useState(initialContent);
  const [activeTab, setActiveTab] = useState<EditorTab>("branding");
  const [selectedEventKey, setSelectedEventKey] = useState(initialContent.events[0]!.key);
  const [publishing, setPublishing] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const publishContent = useServerFn(saveSiteContent);
  const router = useRouter();

  useEffect(() => {
    setDraft(initialContent);
  }, [initialContent]);

  const selectedEventIndex = draft.events.findIndex((event) => event.key === selectedEventKey);
  const selectedEvent = draft.events[selectedEventIndex] ?? draft.events[0]!;
  const rules = draft.rules[selectedEvent.key] ?? [];
  const dirty = JSON.stringify(draft) !== JSON.stringify(initialContent);

  function updateBrand<Key extends keyof SiteContent["brand"]>(
    key: Key,
    value: SiteContent["brand"][Key],
  ) {
    setDraft((current) => ({ ...current, brand: { ...current.brand, [key]: value } }));
  }

  function updatePayment<Key extends keyof SiteContent["payment"]>(
    key: Key,
    value: SiteContent["payment"][Key],
  ) {
    setDraft((current) => ({ ...current, payment: { ...current.payment, [key]: value } }));
  }

  function updateOrganizer<Key extends keyof SiteContent["organizers"]>(
    key: Key,
    value: SiteContent["organizers"][Key],
  ) {
    setDraft((current) => ({ ...current, organizers: { ...current.organizers, [key]: value } }));
  }

  function updateEvent(update: (event: SiteEvent) => SiteEvent) {
    setDraft((current) => ({
      ...current,
      events: current.events.map((event, index) =>
        index === selectedEventIndex ? update(event) : event,
      ),
    }));
  }

  function updateRules(nextRules: RuleSection[]) {
    setDraft((current) => ({
      ...current,
      rules: { ...current.rules, [selectedEvent.key]: nextRules },
    }));
  }

  function updateSchedule(index: number, patch: Partial<SiteContent["schedule"][number]>) {
    setDraft((current) => ({
      ...current,
      schedule: current.schedule.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  async function publish() {
    setValidationMessage("");
    const parsed = siteContentSchema.safeParse(draft);
    if (!parsed.success) {
      setValidationMessage(
        parsed.error.issues
          .slice(0, 6)
          .map((issue) => `${issue.path.join(".") || "Content"}: ${issue.message}`)
          .join("\n"),
      );
      return;
    }

    setPublishing(true);
    try {
      const saved = await publishContent({ data: parsed.data });
      setDraft(saved.content);
      toast.success("Changes are live on the website.");
      await router.invalidate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The changes could not be published.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <section className="mt-10 border bg-card p-5 md:p-7">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">Publish to the live site</p>
          <h2 className="mt-2 font-display text-3xl font-black uppercase italic">
            Website settings
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Use the tabs and fields below to update the site. Your edits are not public until you
            select Publish changes.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {updatedAt
            ? `Last published ${new Date(updatedAt).toLocaleString()}`
            : "Not published yet"}
        </p>
      </div>

      <div
        className="mt-6 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Website content sections"
      >
        {editorTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`border px-4 py-2 font-display text-sm font-bold uppercase tracking-wide ${activeTab === tab.key ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-80 border-t pt-6">
        {activeTab === "branding" && (
          <div className="space-y-8">
            <div>
              <h3 className="font-display text-xl font-black uppercase italic">Event identity</h3>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <EditorInput
                  label="Site name"
                  value={draft.brand.title}
                  onChange={(value) => updateBrand("title", value)}
                />
                <EditorInput
                  label="Event year"
                  value={draft.brand.year}
                  onChange={(value) => updateBrand("year", value)}
                />
                <EditorInput
                  label="Main tagline"
                  value={draft.brand.tagline}
                  onChange={(value) => updateBrand("tagline", value)}
                />
                <EditorInput
                  label="English event dates"
                  value={draft.brand.dateEnglish}
                  onChange={(value) => updateBrand("dateEnglish", value)}
                />
                <EditorInput
                  label="Nepali event dates"
                  value={draft.brand.dateNepali}
                  onChange={(value) => updateBrand("dateNepali", value)}
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-black uppercase italic">
                Logo and poster images
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Paste a site image path or an HTTPS image URL. The preview updates as you edit.
              </p>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <ImageField
                  label="Logo image URL"
                  value={draft.brand.logoUrl}
                  onChange={(value) => updateBrand("logoUrl", value)}
                />
                <ImageField
                  label="Hero poster image URL"
                  value={draft.brand.posterUrl}
                  onChange={(value) => updateBrand("posterUrl", value)}
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-black uppercase italic">
                Organizer contact details
              </h3>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <EditorInput
                  label="Contact email"
                  type="email"
                  value={draft.brand.contactEmail}
                  onChange={(value) => updateBrand("contactEmail", value)}
                />
                <EditorInput
                  label="Instagram profile URL"
                  type="url"
                  value={draft.brand.instagramUrl}
                  onChange={(value) => updateBrand("instagramUrl", value)}
                />
                <EditorInput
                  label="Instagram handle"
                  value={draft.brand.instagramHandle}
                  onChange={(value) => updateBrand("instagramHandle", value)}
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-black uppercase italic">
                Organizing committee
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                These names are shown publicly on the About page.
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <EditorInput
                  label="President"
                  value={draft.organizers.president}
                  onChange={(value) => updateOrganizer("president", value)}
                />
                <ImageField
                  label="President photo URL"
                  value={draft.organizers.presidentPhotoUrl}
                  onChange={(value) => updateOrganizer("presidentPhotoUrl", value)}
                />
                <EditorInput
                  label="Vice-president"
                  value={draft.organizers.vicePresident}
                  onChange={(value) => updateOrganizer("vicePresident", value)}
                />
                <ImageField
                  label="Vice-president photo URL"
                  value={draft.organizers.vicePresidentPhotoUrl}
                  onChange={(value) => updateOrganizer("vicePresidentPhotoUrl", value)}
                />
                <EditorInput
                  label="Treasurer"
                  value={draft.organizers.treasurer}
                  onChange={(value) => updateOrganizer("treasurer", value)}
                />
                <ImageField
                  label="Treasurer photo URL"
                  value={draft.organizers.treasurerPhotoUrl}
                  onChange={(value) => updateOrganizer("treasurerPhotoUrl", value)}
                />
                <EditorInput
                  label="Volunteer head"
                  value={draft.organizers.volunteerHead}
                  onChange={(value) => updateOrganizer("volunteerHead", value)}
                />
                <ImageField
                  label="Volunteer head photo URL"
                  value={draft.organizers.volunteerHeadPhotoUrl}
                  onChange={(value) => updateOrganizer("volunteerHeadPhotoUrl", value)}
                />
              </div>
              <div className="mt-5">
                <CoordinatorListEditor
                  values={draft.organizers.eventCoordinators}
                  onChange={(eventCoordinators) =>
                    updateOrganizer("eventCoordinators", eventCoordinators)
                  }
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-black uppercase italic">
                eSewa payment information
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                These details appear on every paid registration. Fees apply once per registered team
                or individual entry, as specified for each event.
              </p>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <ImageField
                  label="Recipient 1 QR image URL"
                  value={draft.payment.recipientOneQrUrl}
                  onChange={(value) => updatePayment("recipientOneQrUrl", value)}
                />
                <EditorTextarea
                  label="Payment instructions"
                  value={draft.payment.instructions}
                  onChange={(value) => updatePayment("instructions", value)}
                />
                <EditorInput
                  label="Recipient 1 name"
                  value={draft.payment.recipientOneName}
                  onChange={(value) => updatePayment("recipientOneName", value)}
                />
                <EditorInput
                  label="Recipient 1 eSewa number"
                  type="tel"
                  value={draft.payment.recipientOnePhone}
                  onChange={(value) => updatePayment("recipientOnePhone", value)}
                />
                <ImageField
                  label="Recipient 2 QR image URL"
                  value={draft.payment.recipientTwoQrUrl}
                  onChange={(value) => updatePayment("recipientTwoQrUrl", value)}
                />
                <EditorInput
                  label="Recipient 2 name"
                  value={draft.payment.recipientTwoName}
                  onChange={(value) => updatePayment("recipientTwoName", value)}
                />
                <EditorInput
                  label="Recipient 2 eSewa number"
                  type="tel"
                  value={draft.payment.recipientTwoPhone}
                  onChange={(value) => updatePayment("recipientTwoPhone", value)}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "events" && (
          <div>
            <div className="flex flex-wrap gap-2" aria-label="Choose event to edit">
              {draft.events.map((event) => (
                <Button
                  key={event.key}
                  type="button"
                  size="sm"
                  variant={event.key === selectedEvent.key ? "hero" : "outline"}
                  onClick={() => setSelectedEventKey(event.key)}
                >
                  {event.title}
                </Button>
              ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(15rem,0.7fr)]">
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <EditorInput
                    label="Event title"
                    value={selectedEvent.title}
                    onChange={(value) => updateEvent((event) => ({ ...event, title: value }))}
                  />
                  <EditorInput
                    label="Short label"
                    value={selectedEvent.tagline}
                    onChange={(value) => updateEvent((event) => ({ ...event, tagline: value }))}
                  />
                  <EditorInput
                    label={
                      selectedEvent.key === "efootball"
                        ? "Registration fee per participant (Rs.)"
                        : "Registration fee per team/entry (Rs.)"
                    }
                    type="number"
                    value={String(selectedEvent.fee)}
                    onChange={(value) => updateEvent((event) => ({ ...event, fee: Number(value) }))}
                  />
                  <EditorInput
                    label="Event number"
                    value={selectedEvent.number}
                    onChange={(value) => updateEvent((event) => ({ ...event, number: value }))}
                  />
                </div>
                <EditorTextarea
                  label="Short description"
                  value={selectedEvent.description}
                  onChange={(value) => updateEvent((event) => ({ ...event, description: value }))}
                />
                <ImageField
                  label="Event photo URL"
                  value={selectedEvent.image}
                  onChange={(value) => updateEvent((event) => ({ ...event, image: value }))}
                />
                <StringListEditor
                  title="Highlights"
                  values={selectedEvent.highlights}
                  addLabel="Add highlight"
                  onChange={(highlights) => updateEvent((event) => ({ ...event, highlights }))}
                />

                {selectedEvent.options && (
                  <div className="space-y-4 border-t pt-5">
                    <h3 className="font-display text-xl font-black uppercase italic">
                      Event categories
                    </h3>
                    {selectedEvent.options.map((option, optionIndex) => (
                      <div
                        key={option.value}
                        className="grid gap-4 border bg-background p-4 md:grid-cols-2"
                      >
                        <EditorInput
                          label={`${option.value === "freefire_br" ? "BR" : option.value === "freefire_cs" ? "CS" : "Robo Battle"} category label`}
                          value={option.label}
                          onChange={(value) =>
                            updateEvent((event) => ({
                              ...event,
                              options: event.options?.map((item, index) =>
                                index === optionIndex ? { ...item, label: value } : item,
                              ),
                            }))
                          }
                        />
                        <EditorInput
                          label="Category description"
                          value={option.description}
                          onChange={(value) =>
                            updateEvent((event) => ({
                              ...event,
                              options: event.options?.map((item, index) =>
                                index === optionIndex ? { ...item, description: value } : item,
                              ),
                            }))
                          }
                        />
                        {selectedEvent.key === "freefire" && (
                          <EditorInput
                            label="Registration fee per team (Rs.)"
                            type="number"
                            value={String(option.fee ?? selectedEvent.fee)}
                            onChange={(value) =>
                              updateEvent((event) => ({
                                ...event,
                                options: event.options?.map((item, index) =>
                                  index === optionIndex ? { ...item, fee: Number(value) } : item,
                                ),
                              }))
                            }
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {selectedEvent.key === "pubg" && (
                  <StringListEditor
                    title="PUBG map order"
                    values={selectedEvent.matchMaps ?? []}
                    addLabel="Add map"
                    onChange={(matchMaps) => updateEvent((event) => ({ ...event, matchMaps }))}
                  />
                )}
              </div>

              <div className="space-y-5">
                <div className="border bg-background p-4">
                  <p className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase">
                    <Image className="size-4 text-primary" /> Photo preview
                  </p>
                  <img
                    src={selectedEvent.image}
                    alt={`${selectedEvent.title} event preview`}
                    className="aspect-[1.2] w-full border object-cover"
                  />
                </div>
                <RuleSectionsEditor sections={rules} onChange={updateRules} />
              </div>
            </div>
          </div>
        )}

        {activeTab === "schedule" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-black uppercase italic">
                  Schedule and timeline
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add or change the event days, sessions, and timing notes.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    schedule: [
                      ...current.schedule,
                      {
                        day: "New day",
                        nepali: "नयाँ दिन",
                        event: "New session",
                        detail: "Add session details and timing.",
                      },
                    ],
                  }))
                }
              >
                <Plus /> Add schedule item
              </Button>
            </div>
            {draft.schedule.map((item, index) => (
              <div
                key={`schedule-${index}`}
                className="grid gap-4 border bg-background p-4 md:grid-cols-2 xl:grid-cols-[0.7fr_0.7fr_1fr_1.5fr_auto]"
              >
                <EditorInput
                  label="Day/date"
                  value={item.day}
                  onChange={(value) => updateSchedule(index, { day: value })}
                />
                <EditorInput
                  label="Nepali date"
                  value={item.nepali}
                  onChange={(value) => updateSchedule(index, { nepali: value })}
                />
                <EditorInput
                  label="Session/event name"
                  value={item.event}
                  onChange={(value) => updateSchedule(index, { event: value })}
                />
                <EditorInput
                  label="Time and details"
                  value={item.detail}
                  onChange={(value) => updateSchedule(index, { detail: value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${item.event}`}
                  disabled={draft.schedule.length === 1}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      schedule: current.schedule.filter((_, itemIndex) => itemIndex !== index),
                    }))
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        )}

        {activeTab === "protocol" && (
          <StringListEditor
            title="Local rules and event protocol"
            values={draft.protocol}
            addLabel="Add protocol rule"
            onChange={(protocol) => setDraft((current) => ({ ...current, protocol }))}
          />
        )}

        {activeTab === "theme" && (
          <div>
            <h3 className="font-display text-xl font-black uppercase italic">Site colors</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose colors; changes preview across the site after publishing.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  ["primary", "Orange accent"],
                  ["primaryForeground", "Orange accent text"],
                  ["background", "Page background"],
                  ["foreground", "Main text"],
                  ["paper", "Light panel"],
                  ["paperForeground", "Light panel text"],
                  ["navyDeep", "Deep navy"],
                  ["secondary", "Aqua accent"],
                  ["secondaryForeground", "Aqua accent text"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 border bg-background p-4"
                >
                  <span className="font-display font-bold uppercase">{label}</span>
                  <input
                    aria-label={label}
                    type="color"
                    value={draft.theme[key]}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        theme: { ...current.theme, [key]: event.target.value },
                      }))
                    }
                    className="size-12 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {validationMessage && (
        <p
          role="alert"
          className="mt-5 whitespace-pre-wrap border-l-4 border-destructive bg-destructive/10 p-4 text-sm text-destructive"
        >
          {validationMessage}
        </p>
      )}
      <div className="mt-6 flex flex-col justify-between gap-4 border-t pt-5 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          {dirty ? "You have unpublished edits." : "All changes are published."} Image files must be
          hosted; paste their URL above.
        </p>
        <Button
          type="button"
          variant="hero"
          size="lg"
          onClick={publish}
          disabled={publishing || !dirty}
        >
          {publishing ? (
            "Publishing..."
          ) : (
            <>
              <Save /> Publish changes live
            </>
          )}
        </Button>
      </div>
    </section>
  );
}

function EditorInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 bg-card"
      />
    </label>
  );
}

function EditorTextarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-24 bg-card"
      />
    </label>
  );
}

function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <EditorInput label={label} value={value} onChange={onChange} />
      <div className="flex h-11 min-w-20 items-center justify-center overflow-hidden border bg-background px-2">
        {value ? (
          <img src={value} alt={`${label} preview`} className="h-full max-w-36 object-contain" />
        ) : (
          <Image className="size-5 text-muted-foreground" />
        )}
      </div>
    </div>
  );
}

function StringListEditor({
  title,
  values,
  addLabel,
  onChange,
}: {
  title: string;
  values: string[];
  addLabel: string;
  onChange: (values: string[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-black uppercase italic">{title}</h3>
        <Button type="button" size="sm" variant="outline" onClick={() => onChange([...values, ""])}>
          <Plus /> {addLabel}
        </Button>
      </div>
      {values.map((value, index) => (
        <div key={`${title}-${index}`} className="flex items-start gap-2">
          <Input
            aria-label={`${title} ${index + 1}`}
            value={value}
            onChange={(event) =>
              onChange(
                values.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)),
              )
            }
            className="bg-background"
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={`Remove ${title} ${index + 1}`}
            disabled={values.length === 1}
            onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
    </div>
  );
}

function CoordinatorListEditor({
  values,
  onChange,
}: {
  values: EventCoordinator[];
  onChange: (values: EventCoordinator[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-black uppercase italic">Event coordinators</h3>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...values, { name: "", photoUrl: "" }])}
        >
          <Plus /> Add coordinator
        </Button>
      </div>
      {values.map((coordinator, index) => (
        <div key={`${coordinator.name}-${index}`} className="space-y-3 border bg-background p-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <EditorInput
                label={`Coordinator ${index + 1}`}
                value={coordinator.name}
                onChange={(name) =>
                  onChange(
                    values.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, name } : item,
                    ),
                  )
                }
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Remove ${coordinator.name || `coordinator ${index + 1}`}`}
              disabled={values.length === 1}
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            >
              <Trash2 />
            </Button>
          </div>
          <ImageField
            label={`${coordinator.name || `Coordinator ${index + 1}`} photo URL`}
            value={coordinator.photoUrl}
            onChange={(photoUrl) =>
              onChange(
                values.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, photoUrl } : item,
                ),
              )
            }
          />
        </div>
      ))}
    </div>
  );
}

function RuleSectionsEditor({
  sections,
  onChange,
}: {
  sections: RuleSection[];
  onChange: (sections: RuleSection[]) => void;
}) {
  return (
    <div className="space-y-4 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-black uppercase italic">Event rules</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit rules in plain text. Add or remove items as needed.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...sections, { title: "New rule section", rules: [""] }])}
        >
          <Plus /> Add section
        </Button>
      </div>
      {sections.map((section, sectionIndex) => (
        <div key={`rule-section-${sectionIndex}`} className="space-y-3 border bg-background p-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <EditorInput
                label="Section heading"
                value={section.title}
                onChange={(value) =>
                  onChange(
                    sections.map((item, index) =>
                      index === sectionIndex ? { ...item, title: value } : item,
                    ),
                  )
                }
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Remove ${section.title}`}
              onClick={() => onChange(sections.filter((_, index) => index !== sectionIndex))}
            >
              <Trash2 />
            </Button>
          </div>
          {section.rules.map((rule, ruleIndex) => (
            <div key={`rule-${sectionIndex}-${ruleIndex}`} className="flex items-start gap-2">
              <Textarea
                aria-label={`${section.title} rule ${ruleIndex + 1}`}
                value={rule}
                onChange={(event) =>
                  onChange(
                    sections.map((item, index) =>
                      index === sectionIndex
                        ? {
                            ...item,
                            rules: item.rules.map((line, lineIndex) =>
                              lineIndex === ruleIndex ? event.target.value : line,
                            ),
                          }
                        : item,
                    ),
                  )
                }
                className="min-h-20 bg-card"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Remove rule ${ruleIndex + 1}`}
                disabled={section.rules.length === 1}
                onClick={() =>
                  onChange(
                    sections.map((item, index) =>
                      index === sectionIndex
                        ? {
                            ...item,
                            rules: item.rules.filter((_, lineIndex) => lineIndex !== ruleIndex),
                          }
                        : item,
                    ),
                  )
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange(
                sections.map((item, index) =>
                  index === sectionIndex ? { ...item, rules: [...item.rules, ""] } : item,
                ),
              )
            }
          >
            <Plus /> Add rule
          </Button>
        </div>
      ))}
    </div>
  );
}
