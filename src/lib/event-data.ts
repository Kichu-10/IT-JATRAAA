import type { AdminEventKey, EventKey } from "@/lib/registration-schema";

export type EventOption = {
  value: "freefire_br" | "freefire_cs" | "robo_battle";
  label: string;
  description: string;
  fee?: number | undefined;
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
      "Prize: 1st Rs. 10,000 · 2nd Rs. 6,000 · 3rd Rs. 3,000",
    ],
  },
  {
    key: "freefire",
    title: "FREE FIRE",
    tagline: "Free Fire",
    description: "Choose BR — Battle Royale or CS — Clash Squad and compete in your selected mode.",
    image: "/events/freefire.png",
    number: "02",
    fee: 800,
    highlights: [
      "BR — Battle Royale squad competition",
      "CS — Clash Squad competition",
      "Four required players and one optional fifth player",
      "Final match details announced by organizers",
      "Prize: 1st Rs. 8,000 · 2nd Rs. 6,000 · 3rd Rs. 1,000 · MVP Rs. 1,000",
    ],
    options: [
      {
        value: "freefire_br",
        label: "BR — Battle Royale",
        description: "Squad survival across the selected map rotation. Rs. 800 per team.",
        fee: 800,
      },
      {
        value: "freefire_cs",
        label: "CS — Clash Squad",
        description: "Compete in Clash Squad mode. Rs. 500 per team.",
        fee: 500,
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
    fee: 800,
    highlights: [
      "Six matches in selection",
      "Six matches in the final",
      "Same six-match map order in both stages",
      "Prize: 1st Rs. 8,000 · 2nd Rs. 6,000 · 3rd Rs. 1,000 · MVP Rs. 1,000",
    ],
    matchMaps: ["RONDO", "ERANGEL", "ERANGEL", "ERANGEL", "MIRAMAR", "MIRAMAR"],
  },
  {
    key: "efootball",
    title: "EFOOTBALL",
    tagline: "eFootball",
    description: "Compete individually in a head-to-head eFootball match.",
    image: "/events/efootball.png",
    number: "04",
    fee: 600,
    highlights: [
      "Individual registration only",
      "Head-to-head competition",
      "Skill, tactics, and composure",
      "Match format announced by organizers",
      "Prize: 1st Rs. 2,500",
    ],
  },
  {
    key: "robotics",
    title: "ROBOTICS",
    tagline: "ROBOTICS",
    description: "Build a safety-checked robot and compete in the Robo Battle arena.",
    image: "/events/robotics.png",
    number: "05",
    fee: 2000,
    highlights: [
      "Robo Battle arena competition",
      "Apply practical engineering skills",
      "Compete in a live robotics showdown",
      "Prize: 1st Rs. 10,000 · 2nd Rs. 6,000 · 3rd Rs. 3,000",
    ],
    options: [
      {
        value: "robo_battle",
        label: "Robo Battle",
        description: "Build a safety-checked bot for a judged arena match.",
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
  };
  return value ? (labels[value] ?? value) : "—";
}

export const eventProtocol = [
  "Check in with your registration details and follow the event schedule shared by organizers.",
  "Every participant must bring and carry a valid College/School Identity Card (ID Card) throughout IT Jatra 2083.",
  "Present your ID card during registration verification or whenever requested by the Organizing Committee. Participants without valid identification may be denied entry or participation until their student identity is verified.",
  "Only registered participants may compete; any change to a registration must be approved by organizers.",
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
      title: "Free Fire BR · 1. Team Requirements",
      rules: [
        "Each team must consist of exactly four main players. One substitute player is allowed as an optional fifth player.",
        "Every team must appoint one Team Captain.",
        "All players must have valid Free Fire accounts and may not register for multiple teams.",
        "Team names must be appropriate and must not contain offensive language.",
      ],
    },
    {
      title: "Free Fire BR · 2. Registration Details",
      rules: [
        "Submit the team name and team logo.",
        "Submit the Team Captain's full name and contact number.",
        "Submit the full name and Free Fire UID for each of the four main players.",
        "If registering a substitute, submit their name and Free Fire UID.",
        "Submit the college or institution name.",
      ],
    },
    {
      title: "Free Fire BR · 3. Registration Conditions",
      rules: [
        "Complete registration before the official deadline. Incomplete or incorrect details may result in rejection.",
        "Once registration is confirmed, player changes require approval from the organizing committee.",
        "Registration fees are non-refundable once paid.",
        "Only successfully registered teams may participate. The organizing committee may verify player identities.",
      ],
    },
    {
      title: "Free Fire BR · 4. Reporting & Attendance",
      rules: [
        "All registered players must report to the venue before their assigned reporting time.",
        "Players must bring a valid college/school ID card or another accepted identity document.",
        "Late teams may face penalties or disqualification.",
        "All players must attend the tournament briefing and follow organizer-assigned seating.",
      ],
    },
    {
      title: "Free Fire BR · 5. Device & Account Requirements",
      rules: [
        "Players must bring their own smartphones and use their registered Free Fire accounts.",
        "Emulators, hacks, scripts, and modified applications are prohibited.",
        "Players are responsible for internet connectivity and device readiness, subject to LAN arrangements announced by organizers.",
        "Players must ensure their game is updated before arriving.",
      ],
    },
    {
      title: "Free Fire BR · 6. Team Responsibility",
      rules: [
        "The Team Captain is the team's official representative and must handle communications with organizers.",
        "Teams are responsible for their members' conduct.",
        "Cheating, account sharing, or intentional misconduct may result in team disqualification.",
        "The Head Referee and Organizing Committee have final authority over tournament disputes.",
      ],
    },
    {
      title: "Free Fire BR · 7. Declaration",
      rules: [
        "By registering, every team agrees to follow the official IT Jatra Mania 2083 tournament rules. Failure to comply may result in warnings, penalties, or disqualification.",
        "Organized by Orbit College & IT Club of Orbit.",
      ],
    },
    {
      title: "Free Fire BR · Registration Contacts",
      rules: ["Binaya Khatiwoda — WhatsApp: 9764667410.", "Royam Nagila — WhatsApp: 9703907559."],
    },
    {
      title: "BR — Battle Royale squad",
      rules: [
        "Register four required squad members; a fifth player is optional. Provide the in-game UID for every registered player.",
        "Expected map pool: Bermuda, Purgatory, and Kalahari. Organizers may announce Alpine or Nexterra for some rounds.",
        "Any minimum account level will be announced by organizers before registration closes.",
        "Scoring: 1 point per elimination; placement points are 1st 12, 2nd 9, 3rd 8, 4th 7, 5th 6, 6th 5, 7th 4, 8th 3, 9th 2, 10th 1, and 11th–12th 0.",
        "Tie-break order: total Booyahs, total eliminations, then best placement in the final match.",
      ],
    },
  ],
  pubg: [
    mobileEsportsRules,
    {
      title: "Squad & map order",
      rules: [
        "Register four required squad members; a fifth player is optional. Provide the in-game UID for every registered player.",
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
      title: "RoboBattle 2083 · Official Rules & Organizer",
      rules: ["Organized by IT Club of Orbit & Orbit College, Bh-5."],
    },
    {
      title: "RoboBattle 2083 · 1.1 Weight Limit",
      rules: [
        "Minimum robot weight is 5 kg; maximum weight is 6 kg, with a 100 g tolerance.",
        "The maximum permitted weight including all onboard components is 6.1 kg.",
        "Robots exceeding the permitted weight may be disqualified unless approved by the technical committee.",
      ],
    },
    {
      title: "RoboBattle 2083 · 1.2 Size Limit",
      rules: [
        "Standard robot dimensions are 30 cm × 30 cm. Maximum permitted dimensions with tolerance are 30.7 cm × 30.7 cm.",
        "Dimensions include all attachments, weapons, wheels, and external components.",
        "Robots must fit within the official measurement frame during inspection.",
      ],
    },
    {
      title: "RoboBattle 2083 · 1.3 Construction",
      rules: [
        "Robots must be remotely controlled or operate through an approved control system.",
        "Robots must be mechanically stable and securely assembled; loose components and exposed wiring must be secured.",
        "Teams must ensure their robots can operate safely inside the arena.",
      ],
    },
    {
      title: "RoboBattle 2083 · 2. Team Requirements",
      rules: [
        "Each team must consist of registered participants. Only registered team members may operate or handle their robot.",
        "Each team must nominate one primary operator.",
        "Teams must bring their own robots, controllers, batteries, chargers, and required equipment.",
        "Participants must carry valid college/school identification cards and follow instructions from organizers and technical officials.",
      ],
    },
    {
      title: "RoboBattle 2083 · 3. Permitted Robot Systems",
      rules: [
        "Pushing and lifting mechanisms, wedge-based robots, rotating and spinning mechanisms, and flipping mechanisms are permitted, subject to technical inspection.",
        "Pneumatic or hydraulic mechanisms require prior approval.",
        "Other innovative mechanical combat mechanisms require technical committee approval.",
      ],
    },
    {
      title: "RoboBattle 2083 · 4. Prohibited Weapons & Systems",
      rules: [
        "Firearms, bullets, and projectile-launching weapons are prohibited.",
        "Explosives, fireworks, and pyrotechnics are prohibited.",
        "Chemical, biological, toxic, and liquid-based weapons, including corrosive substances, are prohibited.",
        "Flame-throwing and other fire-based weapons, electrical shock weapons, and radio-frequency jamming devices are prohibited.",
        "Any weapon or mechanism designed to damage the arena or endanger people, and any unapproved high-pressure system, is prohibited.",
        "The technical committee may reject any unsafe weapon or mechanism.",
      ],
    },
    {
      title: "RoboBattle 2083 · 5. Battery & Electrical Safety",
      rules: [
        "Batteries must be securely mounted inside the robot. Damaged, swollen, or leaking batteries are prohibited.",
        "All electrical connections must be properly insulated.",
        "An accessible master power switch and an emergency power-disconnection mechanism are mandatory.",
        "Batteries must be disconnected before servicing or repairing the robot.",
        "Charging is allowed only in designated areas; unattended battery charging is strictly prohibited.",
      ],
    },
    {
      title: "RoboBattle 2083 · 6. Arena & Match Regulations",
      rules: [
        "Matches take place inside the designated RoboBattle arena. Only authorized officials and operators may enter restricted areas.",
        "Participants must operate robots from assigned pilot stations.",
        "Robots must not intentionally damage the arena, and teams must not physically interfere with an opponent's robot.",
        "Once a match begins, no team member may touch or manually control the robot.",
        "Organizers will announce match duration and tournament format before competition. The referee's decision is final during match proceedings.",
      ],
    },
    {
      title: "RoboBattle 2083 · 7. Match Rules",
      rules: [
        "Both robots must pass technical inspection before entering the arena. A match begins only after the referee's signal.",
        "Robots must remain within arena boundaries.",
        "A robot that becomes immobilized, cannot move, or does not respond for the period specified by the referee may be declared unable to continue.",
        "A robot that exits the arena or becomes unable to continue may lose the match.",
        "Deliberate interference with an opponent's controller or communication system is prohibited.",
        "Matches may be stopped immediately if a safety hazard occurs.",
      ],
    },
    {
      title: "RoboBattle 2083 · 8. Winning Criteria",
      rules: [
        "A match may be decided by knockout (immobilization), ring-out or arena-boundary elimination where applicable, referee decision, or points-based judging if time expires.",
        "Judges may consider effective aggression, control and maneuverability, damage inflicted, defensive performance, and overall combat effectiveness.",
      ],
    },
    {
      title: "RoboBattle 2083 · 9. Technical Inspection",
      rules: [
        "Every robot must pass weight, dimension, mechanical safety, battery and electrical, wireless communication, and weapon/mechanism safety inspections before competing.",
        "The technical committee may reject unsafe robots, request modifications, reinspect robots, and disqualify robots that fail requirements.",
      ],
    },
    {
      title: "RoboBattle 2083 · 10. Repair & Maintenance",
      rules: [
        "Teams may repair robots between matches within the time allocated by organizers.",
        "Replacement components must comply with the same technical requirements.",
        "Unauthorized modifications after technical inspection are prohibited. Major modifications may require another inspection.",
      ],
    },
    {
      title: "RoboBattle 2083 · 11. Disqualification",
      rules: [
        "Disqualification may result from violating weight or dimension restrictions, using prohibited weapons or mechanisms, or deliberately damaging the arena.",
        "Interfering with another team's robot, violating safety instructions, or using unauthorized operators may result in disqualification.",
        "Misconduct, cheating, unsportsmanlike behavior, or refusing official instructions may result in disqualification.",
      ],
    },
    {
      title: "RoboBattle 2083 · 12. Safety & Discipline",
      rules: [
        "Participants must maintain proper conduct throughout the event and must not cross safety barriers without authorization.",
        "Robots must remain powered off outside authorized testing and competition periods and may be activated only in designated testing zones.",
        "Organizers may suspend any match if an unsafe situation develops.",
        "Participants are responsible for safe handling and transportation of their robots.",
      ],
    },
    {
      title: "RoboBattle 2083 · 13. Final Authority",
      rules: [
        "The technical committee and appointed referees have final authority over technical compliance and match decisions.",
        "Organizers may modify match schedules, formats, and procedures for safety or event management. Any situation not covered by these rules will be decided by the organizing and technical committees.",
        "By registering for RoboBattle 2083, all participants agree to comply with these rules and regulations.",
      ],
    },
  ],
};

export function formatEventFee(event: EventKey, fee: number) {
  const unit = event === "efootball" ? "per participant" : "per team";
  return `Rs. ${fee.toLocaleString("en-IN")} ${unit}`;
}

export function formatEventPricing(
  event: EventKey,
  fee: number,
  options?: EventOption[],
) {
  if (event !== "freefire" || !options?.length) return formatEventFee(event, fee);
  return options
    .map((option) => {
      const optionFee = option.fee ?? fee;
      return `${formatEventOption(option.value)}: ${formatEventFee(event, optionFee)}`;
    })
    .join(" · ");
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
];
