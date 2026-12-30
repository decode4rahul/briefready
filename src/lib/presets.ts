import { SamplePreset } from "@/types/brief";

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "vague-bakery",
    title: "Vague Website Request",
    subtitle: "Bakery launch • heavy vague buzzwords",
    channel: "WhatsApp",
    text: "Hey, can you build a modern website quickly for our new bakery? Keep it simple and clean, we want to launch ASAP.",
  },
  {
    id: "messy-redesign",
    title: "Messy Redesign Email",
    subtitle: "5 pages & launch date, missing ownership",
    channel: "Email",
    text: "Hi team — we need a fresh redesign of our company website (5 pages total: Home, About, Services, Pricing, Contact) by May 15, 2027. Make it look super clean, professional, and responsive on mobile. We want it fast and user-friendly. Not sure about the exact budget yet, and we'll figure out who writes the new copy and sends updated photos later. Let's jump on this soon!",
  },
  {
    id: "feature-heavy-app",
    title: "Feature-Heavy App Chat",
    subtitle: "Login, payments, dashboard • no stack/dates",
    channel: "Slack",
    text: "Quick ask for the new client portal: we definitely need user login, Stripe payments, and an analytics dashboard. Needs to be scalable and basic enough for v1 so customers find it nice and easy to use. Keep it cheap if possible—no rush on picking the stack yet, just let us know when you can start.",
  },
];
