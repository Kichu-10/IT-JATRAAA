import hackathonArt from "@/assets/hackathon-illustration.png.asset.json";
import esportsArt from "@/assets/esports-illustration.png.asset.json";
import roboBattleArt from "@/assets/robo-battle-illustration.png.asset.json";
import type { AdminEventKey, EventKey } from "@/lib/registration-schema";

export type EventOption = {
  value: "battle_royale" | "robo_battle" | "robo_race";
  label: string;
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

export const events: EventInfo[] = [
  {
    key: "hackathon", title: "HACKATHON", tagline: "Code & Innovate",
    description: "Build creative solutions, collaborate with talented participants, and turn ideas into working projects.",
    image: hackathonArt.url, number: "01", fee: 2000,
    highlights: ["Collaborate on an original idea", "Turn concepts into working projects", "Present your solution to the IT JATRAA community"],
  },
  {
    key: "freefire", title: "FREE FIRE", tagline: "Battle Royale",
    description: "Drop into the Battle Royale arena, outplay rival squads, and fight to be the last team standing.",
    image: esportsArt.url, number: "02", fee: 1000,
    highlights: ["Battle Royale format", "Team strategy and survival", "Selection and final details announced by organizers"],
    options: [{ value: "battle_royale", label: "Battle Royale" }],
  },
  {
    key: "pubg", title: "PUBG", tagline: "Six Matches. Two Stages.",
    description: "Compete through both selection and final stages, with six matches in each stage and a fixed map rotation.",
    image: esportsArt.url, number: "03", fee: 1000,
    highlights: ["Six matches in selection", "Six matches in the final", "Same six-match map order in both stages"],
    matchMaps: ["RONDO", "ERANGEL", "ERANGEL", "ERANGEL", "MIRAMAR", "MIRAMAR"],
  },
  {
    key: "efootball", title: "EFOOTBALL", tagline: "Own the Pitch",
    description: "Take control, read your opponent, and prove your skill in head-to-head eFootball competition.",
    image: esportsArt.url, number: "04", fee: 600,
    highlights: ["Head-to-head competition", "Skill, tactics, and composure", "Match format announced by organizers"],
  },
  {
    key: "robotics", title: "ROBOTICS", tagline: "Build. Race. Battle.",
    description: "Choose Robo Battle or Robo Race and put your engineering, design, and control skills to the test.",
    image: roboBattleArt.url, number: "05", fee: 2000,
    highlights: ["Choose Robo Battle or Robo Race", "Apply practical engineering skills", "Compete in a live robotics showdown"],
    options: [{ value: "robo_battle", label: "Robo Battle" }, { value: "robo_race", label: "Robo Race" }],
  },
];

const legacyEvents: EventInfo[] = [
  { key: "esports", title: "ESPORTS", tagline: "Legacy registration", description: "Previous esports registration.", image: esportsArt.url, number: "", fee: 0, highlights: [] },
  { key: "robo_battle", title: "ROBO BATTLE", tagline: "Legacy registration", description: "Previous Robo Battle registration.", image: roboBattleArt.url, number: "", fee: 0, highlights: [] },
];

export function getEvent(key: AdminEventKey) {
  return [...events, ...legacyEvents].find((event) => event.key === key)!;
}

export function formatFee(fee: number) {
  return `Rs. ${fee.toLocaleString("en-IN")} per participant`;
}

export const pubgMatchPlan = ["RONDO", "ERANGEL", "ERANGEL", "ERANGEL", "MIRAMAR", "MIRAMAR"];

export const schedule = [
  { day: "POUSH 09", nepali: "पौष ०९", event: "EVENT LINEUP", detail: "Sessions and timings to be announced." },
  { day: "POUSH 10", nepali: "पौष १०", event: "EVENT LINEUP", detail: "Sessions and timings to be announced." },
  { day: "POUSH 11", nepali: "पौष ११", event: "EVENT LINEUP", detail: "Sessions and timings to be announced." },
  { day: "POUSH 12", nepali: "पौष १२", event: "FINALS & CLOSING", detail: "Final sessions and closing details to be announced." },
];
