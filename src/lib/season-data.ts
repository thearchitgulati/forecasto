import type { SeasonRisk } from "./season";

// Every entry rests on official pages that were read on the `checked` date; `url` supports the risk
// for that place. Where a city has no official advice of its own, the advice is national (NCDC) guidance.

const checked = "2026-12-27";
const tnPlan = "https://ncdc.mohfw.gov.in/uploads/pdf/state27.pdf";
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
  {
    city: "chennai", months: [10, 11, 12], risk: "flood", checked,
    text: "Extremely heavy rain has caused severe floods in Chennai before.",
    advice: "Don’t walk or drive in floodwater. Moving water can wash away even big cars.",
    sourceName: "Tamil Nadu climate and health plan",
    url: tnPlan,
  },
  {
    city: "chennai", months: [10, 11, 12], risk: "cyclone", checked,
    text: "In the northeast monsoon, north Tamil Nadu is especially open to cyclones.",
    advice: "Stay sheltered if the storm lulls, and don’t touch loose wires.",
    sourceName: "India Meteorological Department",
    url: "https://mausam.imd.gov.in/responsive/pdf_viewer_css/met1/Chapter-4%20page%2052-98/Chapter-4%20.3.pdf",
  },
  {
    city: "chennai", months: [4, 5, 6], risk: "heat", checked,
    text: "Tamil Nadu summers run April to June, with heat up to 43°C.",
    advice: "Keep out of the sun from 11 am to 3 pm. If out, stay in shade and wear a hat.",
    sourceName: "Tamil Nadu climate and health plan",
    url: tnPlan,
  },
  {
    city: "hyderabad", months: [4, 5, 6], risk: "heat", checked,
    text: "Temperatures rise considerably in Telangana from April to June.",
    advice: "Avoid outdoor activity from 12 to 3 pm, or keep it light.",
    sourceName: "Telangana heat wave action plan",
    url: "https://mgov.telangana.gov.in/HeatWaveActionPlan.html",
  },
  {
    city: "hyderabad", months: [7, 8], risk: "flood", checked,
    text: "Heavy rain can flood low-lying areas and jam city traffic.",
    advice: "Don’t walk or drive in floodwater. Moving water can wash away even big cars.",
    sourceName: "Telangana government",
    url: "https://www.telangana.gov.in/news/news-and-press-releases/2025/08/cm-shri-a-revanth-reddy-has-directed-officials-to-undertake-a-comprehensive-overhaul-of-hyderabads-urban-systems/",
  },
  {
    city: "delhi", months: [12, 1], risk: "fog", checked,
    text: "Dense fog is a yearly and often deadly hazard in December and January.",
    advice: "Use fog lights, and blinking parking lights when needed, so others can see you.",
    sourceName: "Delhi Traffic Police",
    url: "https://traffic.delhipolice.gov.in/sites/default/files/NEWSLETTER-JAN_0.pdf",
  },
  {
    city: "delhi", months: [12, 1], risk: "air", checked,
    text: "Calm, cold winter weather traps pollution and air quality often spikes.",
    advice: "When AQI is above 200, consider a close-fitting N95 or N99 mask.",
    sourceName: "Press Information Bureau",
    url: "https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1991970&reg=48&lang=2",
  },
  {
    city: "delhi", months: [4, 5, 6], risk: "heat", checked,
    text: "Summer heat builds from April and peaks in late May and early June.",
    advice: "Avoid going out in the sun, especially between 12 noon and 3 pm.",
    sourceName: "Delhi heat action plan",
    url: "https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/final_hap_12.04.2024.pdf",
  },
  {
    city: "delhi", months: [6, 7, 8, 9, 10], risk: "flood", checked,
    text: "Some spots get waterlogged in the rainy season.",
    advice: "Don’t drive over a flooded road; its depth isn’t always obvious.",
    sourceName: "Delhi flood control order",
    url: "https://ifc.delhi.gov.in/sites/default/files/ifc/universal/flood_control_order_2024.pdf",
  },
  {
    city: "kolkata", months: [4, 5], risk: "storm", checked,
    text: "Violent Kal Baisakhi thunderstorms are common in April and May.",
    advice: "Stay indoors and avoid travel if possible.",
    sourceName: "Press Information Bureau",
    url: "https://www.pib.gov.in/newsite/erelcontent.aspx?relid=39118&reg=48&lang=2",
  },
  {
    city: "kolkata", months: [5, 6, 10, 11], risk: "cyclone", checked,
    text: "May–June and October–November are known for severe cyclones.",
    advice: "If a cyclone affects your area, stay indoors.",
    sourceName: "IMD cyclone FAQ",
    url: "https://rsmcnewdelhi.imd.gov.in/images/pdf/faq.pdf",
  },
  {
    city: "kolkata", months: [6, 7, 8, 9], risk: "flood", checked,
    text: "The city has had waterlogging and flooding in the rainy season.",
    advice: "Avoid places that often get waterlogged.",
    sourceName: "Kolkata Municipal Corporation",
    url: "https://www.kmcgov.in/KMCPortal/downloads/Monsoon_Book_2021_07_06_2021.pdf",
  },
  {
    city: "kolkata", months: [10, 11, 12, 1, 2], risk: "air", checked,
    text: "In winter, weather traps pollutants near the ground.",
    advice: "When AQI is above 200, consider a close-fitting N95 or N99 mask.",
    sourceName: "West Bengal Pollution Control Board",
    url: "https://www.wbpcb.gov.in/writereaddata/files/Comprehensive%20Air%20Quality%20Action%20Plan%20Kolkata.pdf",
  },
];
