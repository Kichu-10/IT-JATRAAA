import type { AdminEventKey, EventKey } from "@/lib/registration-schema";

export type EventOption = {
  value: "freefire_br" | "freefire_cs" | "robo_battle" | "robo_race";
  label: string;
  description: string;
};

export type EventRuleSection = {
  title: string;
  rules: string[];
};

export type EventInfo = {
  key: AdminEventKey;
  title: string;
  tagline: string;
  description: string;
  image: string;
  number: string;
  fee: number;
  highlights: string[];
  options?: EventOption[];
  matchMaps?: string[];
};

const mobileEsportsRules: EventRuleSection = {
  title: "Rules for all mobile esports",
  rules: [
    "Use an Android or iOS phone. Emulators, tablets (unless approved), external triggers, and controllers are not allowed.",
    "Register with your exact in-game name (IGN) and UID. Account sharing or playing on an unregistered account can disqualify you.",
    "Room details are shared around 10–15 minutes before play. Matches start on schedule; arrive ready.",
    "Hacks, scripts, unauthorized GFX tools, exploits, and teaming with opponents are prohibited.",
    "Players are responsible for a stable connection; an individual lag or disconnect does not automatically restart a match.",
    "Capture the final scoreboard after each match. Referee and organizer decisions settle disputes.",
  ],
};

export const events = [
  {
    key: "hackathon",
    title: "HACKATHON",
    tagline: "HACKATHON",
    description: "Build an open-topic project; pitch and present after joining the competition.",
    image: "/events/hackathon.png",
    number: "01",
    fee: 2000,
    highlights: [
      "Open-topic project",
      "Up to 50% AI-assisted work",
      "Pitch and present during the competition",
    ],
  },
  {
    key: "freefire",
    title: "FREE FIRE",
    tagline: "Free Fire",
    description: "Choose BR or CS, then register to compete in that Free Fire mode.",
    image: "/events/freefire.png",
    number: "02",
    fee: 1000,
    highlights: [
      "Choose BR or CS when registering",
      "Compete in your selected Free Fire mode",
      "Final match details announced by organizers",
    ],
    options: [
      {
        value: "freefire_br",
        label: "BR — Battle Royale",
        description: "Squad survival across the selected map rotation.",
      },
      {
        value: "freefire_cs",
        label: "CS — Clash Squad",
        description: "Round-based squad matches; settings announced by organizers.",
      },
    ],
  },
  {
    key: "pubg",
    title: "PUBG",
    tagline: "PUBG",
    description: "Play six selection matches and six finals using the published map order.",
    image: "/events/pubg.png",
    number: "03",
    fee: 1000,
    highlights: [
      "Six matches in selection",
      "Six matches in the final",
      "Same six-match map order in both stages",
    ],
    matchMaps: ["RONDO", "ERANGEL", "ERANGEL", "ERANGEL", "MIRAMAR", "MIRAMAR"],
  },
  {
    key: "efootball",
    title: "EFOOTBALL",
    tagline: "eFootball",
    description: "Face an opponent in a head-to-head eFootball match.",
    image: "/events/efootball.png",
    number: "04",
    fee: 600,
    highlights: [
      "Head-to-head competition",
      "Skill, tactics, and composure",
      "Match format announced by organizers",
    ],
  },
  {
    key: "robotics",
    title: "ROBOTICS",
    tagline: "ROBOTICS",
    description: "Choose Robo Battle or Robo Race and test your engineering skills.",
    image: "/events/robotics.png",
    number: "05",
    fee: 2000,
    highlights: [
      "Choose Robo Battle or Robo Race",
      "Apply practical engineering skills",
      "Compete in a live robotics showdown",
    ],
    options: [
      {
        value: "robo_battle",
        label: "Robo Battle",
        description: "Build a safety-checked bot for a judged arena match.",
      },
      {
        value: "robo_race",
        label: "Robo Race",
        description: "Build a custom bot to complete the obstacle course.",
      },
    ],
  },
] satisfies EventInfo[];

const legacyEvents: EventInfo[] = [
  {
    key: "esports",
    title: "ESPORTS",
    tagline: "Legacy registration",
    description: "Previous esports registration.",
    image: "/events/freefire.png",
    number: "",
    fee: 0,
    highlights: [],
  },
  {
    key: "robo_battle",
    title: "ROBO BATTLE",
    tagline: "Legacy registration",
    description: "Previous Robo Battle registration.",
    image: "/events/robotics.png",
    number: "",
    fee: 0,
    highlights: [],
  },
];

export function getEvent(key: AdminEventKey) {
  return [...events, ...legacyEvents].find((event) => event.key === key)!;
}

export function formatEventOption(value: string | null | undefined) {
  const labels: Record<string, string> = {
    battle_royale: "BR — Battle Royale",
    freefire_br: "BR — Battle Royale",
    freefire_cs: "CS — Clash Squad",
    robo_battle: "Robo Battle",
    robo_race: "Robo Race",
  };
  return value ? (labels[value] ?? value) : "—";
}

export const eventProtocol = [
  "Check in with your registration details and follow the event schedule shared by organizers.",
  "Only registered participants may compete; ask organizers before making any roster changes.",
  "Play fairly and respectfully. Cheating, harassment, or disruption may result in disqualification.",
  "Follow venue safety instructions, keep the space tidy, and report technical issues to staff.",
  "Final match formats, scoring, equipment, and local event rules will be confirmed by organizers.",
];

export const eventRules: Partial<Record<AdminEventKey, EventRuleSection[]>> = {
  hackathon: [
    {
      title: "Open project",
      rules: [
        "Project topics are open. Choose a useful problem and build a solution with your team.",
        "You may prepare your project after registering; there is no pitch or presentation during registration.",
        "Pitching and the final presentation take place after you have joined the competition, during the event.",
      ],
    },
    {
      title: "Responsible AI use",
      rules: [
        "AI tools may assist up to 50% of the project work; at least 50% must be completed manually by the team.",
        "Be ready to explain your own design and implementation, and disclose which AI tools you used and how.",
        "Teams are responsible for checking AI-assisted work for accuracy, originality, and safe use.",
      ],
    },
    {
      title: "Teamwork & judging",
      rules: [
        "Build and present your own work; credit any third-party code, data, assets, or libraries you use.",
        "All team members should understand their contribution and be ready for questions from judges.",
        "Presentation timing and judging criteria will be shared by organizers at the competition.",
      ],
    },
  ],
  freefire: [
    mobileEsportsRules,
    {
      title: "BR — Battle Royale squad",
      rules: [
        "Register four active squad members; one substitute may be registered if allowed by the event roster.",
        "Expected map pool: Bermuda, Purgatory, and Kalahari. Organizers may announce Alpine or Nexterra for some rounds.",
        "Any minimum account level will be announced by organizers before registration closes.",
        "Scoring: 1 point per elimination; placement points are 1st 12, 2nd 9, 3rd 8, 4th 7, 5th 6, 6th 5, 7th 4, 8th 3, 9th 2, 10th 1, and 11th–12th 0.",
        "Tie-break order: total Booyahs, total eliminations, then best placement in the final match.",
      ],
    },
    {
      title: "CS — Clash Squad",
      rules: [
        "Register only for the CS category if you intend to play Clash Squad.",
        "Squad limits, maps, round settings, and match format will be published by organizers before play.",
      ],
    },
  ],
  pubg: [
    mobileEsportsRules,
    {
      title: "Squad & map order",
      rules: [
        "Register four active squad members; one or two substitutes may be included if allowed by the event roster.",
        "The existing six-map sequence remains unchanged and is used in both selection and final stages.",
      ],
    },
    {
      title: "Scoring & match conduct",
      rules: [
        "Score 1 point per finish. Placement points: 1st 10, 2nd 6, 3rd 5, 4th 4, 5th 3, 6th 2, 7th–8th 1, and 9th–16th 0.",
        "Custom-room restrictions such as flare guns and red zones are set by organizers. Glitching into map geometry or using unapproved accessories is prohibited.",
        "Tie-break order: total WWCDs, placement points, finish points, then rank in the last match.",
      ],
    },
  ],
  efootball: [
    mobileEsportsRules,
    {
      title: "1v1 match format",
      rules: [
        "Matches are 1v1. Organizers will confirm whether the bracket is single-elimination or group stage followed by knockouts.",
        "Dream Team strength limits or use of Authentic Teams will be announced before play.",
        "Expected match length is 6–8 minutes; use normal player condition and up to five substitutions.",
        "Extra time and penalties are off in group matches and on in knockout matches, unless the published event format states otherwise.",
      ],
    },
    {
      title: "Fair play & pauses",
      rules: [
        "Do not repeatedly pass around the back to waste time after taking a lead.",
        "Pause only when the ball is out of play or during a stoppage, and use pauses for tactical changes.",
      ],
    },
  ],
  robotics: [
    {
      title: "Robo Battle · build & safety",
      rules: [
        "Use the weight class and starting-box dimensions published by organizers. Example classes such as 8 kg, 15 kg, or 30 kg are not final limits unless confirmed.",
        "Bots must be team-built; ready-made commercial RC toys are not allowed.",
        "A visible, accessible master kill switch is required. Wireless bots must stop drive and weapon functions if the controller loses signal.",
        "Secure and protect batteries. Swollen or damaged LiPo batteries are not allowed.",
      ],
    },
    {
      title: "Robo Battle · weapons & matches",
      rules: [
        "Spinners, flippers, lifters, hammers, crushers, and wedges are allowed, subject to the event safety inspection.",
        "Flames, explosives, liquids, corrosives, nets or entanglers, glue, smoke devices, and signal jammers/EMPs are prohibited.",
        "Active weapons need a physical safety lock outside the arena. Matches use a closed safety arena.",
        "Expected round length is 2–3 minutes; the final duration is set by organizers. No controlled movement for 10 seconds may count as a knockout.",
        "Pinning or lifting is limited to the referee's announced time limit (typically 10–15 seconds). If time expires, judges assess damage, aggression, and control.",
      ],
    },
    {
      title: "Robo Race · build & track",
      rules: [
        "Final size and weight limits are set by organizers. A 30 × 30 × 30 cm and 3–5 kg range is a provisional guide only.",
        "Use onboard DC power only; the final voltage limit is announced by organizers (the provided guide is 12–24 V). External AC supplies are prohibited.",
        "Wired or wireless control is allowed; avoid frequency interference. Custom chassis are required; toy RC cars and preassembled kits are not allowed.",
        "Complete the obstacle course as quickly as possible. Runs may be solo timed trials or 1-on-1; all wheels and chassis must remain within track boundaries.",
      ],
    },
    {
      title: "Robo Race · penalties",
      rules: [
        "Touching, flipping, or repositioning your bot incurs a time penalty (typically 10–15 seconds per touch).",
        "After leaving the track, restart from the previous checkpoint and take the announced time penalty.",
        "Skipping obstacles may cause a major time penalty or disqualification. Intentionally damaging the track or obstacles is disqualifying.",
      ],
    },
  ],
};

export function formatFee(fee: number) {
  return `Rs. ${fee.toLocaleString("en-IN")} per team`;
}

export const pubgMatchPlan = ["RONDO", "ERANGEL", "ERANGEL", "ERANGEL", "MIRAMAR", "MIRAMAR"];

export const schedule = [
  {
    day: "POUSH 09",
    nepali: "पौष ०९",
    event: "EVENT LINEUP",
    detail: "Sessions and timings to be announced.",
  },
  {
    day: "POUSH 10",
    nepali: "पौष १०",
    event: "EVENT LINEUP",
    detail: "Sessions and timings to be announced.",
  },
  {
    day: "POUSH 11",
    nepali: "पौष ११",
    event: "EVENT LINEUP",
    detail: "Sessions and timings to be announced.",
  },
  {
    day: "POUSH 12",
    nepali: "पौष १२",
    event: "FINALS & CLOSING",
    detail: "Final sessions and closing details to be announced.",
  },
];
