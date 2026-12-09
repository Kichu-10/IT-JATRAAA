import hackathonArt from "@/assets/hackathon-illustration.png.asset.json";
import esportsArt from "@/assets/esports-illustration.png.asset.json";
import roboBattleArt from "@/assets/robo-battle-illustration.png.asset.json";
import type { EventKey } from "@/lib/registration-schema";

export type EventInfo = {
  key: EventKey;
  title: string;
  tagline: string;
  description: string;
  image: string;
  number: string;
  highlights: string[];
};

export const events: EventInfo[] = [
  {
    key: "hackathon",
    title: "HACKATHON",
    tagline: "Code & Innovate",
    description:
      "Build creative solutions, collaborate with talented participants, and turn ideas into working projects.",
    image: hackathonArt.url,
    number: "01",
    highlights: ["Collaborate on an original idea", "Turn concepts into working projects", "Share your solution with the TECHFEST community"],
  },
  {
    key: "esports",
    title: "ESPORTS",
    tagline: "Compete & Conquer",
    description:
      "Challenge other players, demonstrate your gaming skills, and compete for victory.",
    image: esportsArt.url,
    number: "02",
    highlights: ["Put your gaming skills to the test", "Compete with focus and sportsmanship", "Experience the energy of a live showdown"],
  },
  {
    key: "robo_battle",
    title: "ROBO BATTLE",
    tagline: "Build & Battle",
    description:
      "Design, build, and compete with robots in an exciting engineering showdown.",
    image: roboBattleArt.url,
    number: "03",
    highlights: ["Apply practical engineering skills", "Design and prepare your robot", "Test your build in an engineering showdown"],
  },
];

export function getEvent(key: EventKey) {
  return events.find((event) => event.key === key)!;
}

export const schedule = [
  { day: "POUSH 09", nepali: "पौष ०९", event: "HACKATHON", detail: "Session timing and format to be announced." },
  { day: "POUSH 09", nepali: "पौष ०९", event: "ESPORTS", detail: "Match schedule and game details to be announced." },
  { day: "POUSH 10", nepali: "पौष १०", event: "ROBO BATTLE", detail: "Battle timing and technical details to be announced." },
  { day: "POUSH 10", nepali: "पौष १०", event: "ALL EVENTS", detail: "Final sessions and closing details to be announced." },
];
