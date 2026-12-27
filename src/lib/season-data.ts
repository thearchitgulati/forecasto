import type { SeasonRisk } from "./season";

// Every entry rests on official pages that were read on the `checked` date; `url` supports the risk
// for that place. Where a city has no official advice of its own, the advice is national (NCDC) guidance.

const checked = "2026-12-27";
const bengaluruPlan = "https://cdn.s3waas.gov.in/s33621f1454cacf995530ea53652ddf8fb/uploads/2024/09/2024090646.pdf";

export const SEASON_RISKS: SeasonRisk[] = [
  {
    city: "mumbai", months: [6, 7, 8, 9], risk: "flood", checked,
    text: "Monsoon flooding recurs here, especially when heavy rain meets high tide.",
    advice: "Don’t walk or drive through flooded areas.",
    sourceName: "BMC disaster plan",
    url: "https://dm.mcgm.gov.in/assets/pdf/Disaster%20Management%20Plan-%C2%A0Mumbai%20Suburban%20District.pdf",
  },
  {
    city: "mumbai", months: [4, 5], risk: "heat", checked,
    text: "April and May can turn very hot, above 39°C in 2023 and 2024.",
    advice: "Avoid going out in the sun, especially from 12 noon to 3 pm.",
    sourceName: "BMC heat risk summary",
    url: "https://www.mcgm.gov.in/irj/go/km/docs/documents/Environment/Climate/Mumbai%20Heat%20Risk-%20Summary.pdf",
  },
  {
    city: "mumbai", months: [12, 1, 2], risk: "air", checked,
    text: "Calm winter weather can let air pollution build up.",
    advice: "On poor air days, skip outdoor exercise in the morning and late evening.",
    sourceName: "BMC environment report",
    url: "https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Environment/Docs/Environment%20Status%20Report%20%202024-25%20(English).pdf",
  },
  {
    city: "bengaluru", months: [6, 7, 8, 9, 10, 11], risk: "flood", checked,
    text: "Heavy downpours have flooded the city badly before.",
    advice: "Don’t walk or drive through flooded areas.",
    sourceName: "Bengaluru district disaster plan",
    url: bengaluruPlan,
  },
  {
    city: "bengaluru", months: [3, 4, 5, 6, 7, 8, 9], risk: "storm", checked,
    text: "Lightning usually strikes in the late afternoon or evening.",
    advice: "When you hear thunder, get indoors right away.",
    sourceName: "Karnataka lightning action plan",
    url: "https://revenue.karnataka.gov.in/uploads/media_to_upload1714798788.pdf",
  },
  {
    city: "bengaluru", months: [3, 4, 5], risk: "heat", checked,
    text: "Summer can bring an occasional heat wave.",
    advice: "Avoid going out in the sun, especially from 12 noon to 3 pm.",
    sourceName: "Bengaluru district disaster plan",
    url: bengaluruPlan,
  },
];
