export type AntiSlopPresetId =
  | "WARM_TERRACOTTA"
  | "EDITORIAL_FOREST"
  | "SWISS_COBALT"
  | "NORDIC_CHARCOAL";

export interface AntiSlopPreset {
  id: AntiSlopPresetId;
  name: string;
  vibe: string[];
  headingFont: string;
  bodyFont: string;
  canvasBg: string;
  surfaceBg: string;
  borderHex: string;
  textPrimary: string;
  textMuted: string;
  accentHex: string;
  accentSoftBg: string;
  radiusIntent: string;
}

export const ANTI_SLOP_PRESETS: AntiSlopPreset[] = [
  {
    id: "WARM_TERRACOTTA",
    name: "Kertas Suam & Terracotta",
    vibe: ["mesra", "editorial", "berasaskan-kraf"],
    headingFont: "Bricolage Grotesque",
    bodyFont: "Public Sans",
    canvasBg: "#FAF8F5",
    surfaceBg: "#FFFFFF",
    borderHex: "#E7E2D8",
    textPrimary: "#1C1917",
    textMuted: "#57534E",
    accentHex: "#C2410C",
    accentSoftBg: "#FFEDD5",
    radiusIntent: "rounded-xl (12px) untuk kad, rounded-full untuk butang tindakan utama",
  },
  {
    id: "EDITORIAL_FOREST",
    name: "Batu Cerah & Hijau Hutan",
    vibe: ["tenang", "dipercayai", "profesional"],
    headingFont: "Fraunces",
    bodyFont: "Plus Jakarta Sans",
    canvasBg: "#F6F7F4",
    surfaceBg: "#FFFFFF",
    borderHex: "#DFE3DC",
    textPrimary: "#14201A",
    textMuted: "#4B5952",
    accentHex: "#15803D",
    accentSoftBg: "#DCFCE7",
    radiusIntent: "rounded-lg (8px) konsisten untuk rasa perisian kewangan/operasi yang kemas",
  },
  {
    id: "SWISS_COBALT",
    name: "Swiss Ink & Biru Kobalt",
    vibe: ["tepat", "berketumpatan-tinggi", "moden-klasik"],
    headingFont: "Plus Jakarta Sans",
    bodyFont: "Instrument Sans",
    canvasBg: "#F8FAFC",
    surfaceBg: "#FFFFFF",
    borderHex: "#CBD5E1",
    textPrimary: "#0F172A",
    textMuted: "#475569",
    accentHex: "#1D4ED8",
    accentSoftBg: "#DBEAFE",
    radiusIntent: "rounded-md (6px) tajam ala alat produktiviti Swiss",
  },
  {
    id: "NORDIC_CHARCOAL",
    name: "Nordic Sand & Arang",
    vibe: ["minimalis", "premium", "kontras-tinggi"],
    headingFont: "Syne",
    bodyFont: "Plus Jakarta Sans",
    canvasBg: "#121316",
    surfaceBg: "#1B1D22",
    borderHex: "#2D3139",
    textPrimary: "#F4F4F5",
    textMuted: "#A1A1AA",
    accentHex: "#D97706",
    accentSoftBg: "#451A03",
    radiusIntent: "rounded-xl (12px) dengan garis sempadan nipis 1px tanpa bayang berlebihan",
  },
];

export const ANTI_SLOP_RULES_CHECKLIST = [
  "Larangan fon Inter lalai — guna pasangan fon berkarakter (Heading + Body berbeza)",
  "Peraturan Warna 60-30-10 (60% permukaan neutral, 30% struktur/teks, 10% aksen jenama)",
  "Larangan gradien ungu/indigo klise (indigo-600/purple-500) & butang bercahaya berlebihan",
  "Pecahkan formula 3 kad seragam — bina susun atur mengikut aliran kerja data sebenar",
  "Ritma jarak 4px/8px ketat & responsif penuh pada skrin telefon tegak (375px)",
];

export function getPresetById(id?: string): AntiSlopPreset {
  return ANTI_SLOP_PRESETS.find((p) => p.id === id) || ANTI_SLOP_PRESETS[0];
}

export function buildDesignMdContent(
  projectTitle: string,
  presetId?: AntiSlopPresetId
): string {
  const p = getPresetById(presetId);
  return `# DESIGN.md — Human-Crafted Design Contract for ${projectTitle}

> **MANDATORY:** Read this file BEFORE writing any UI component or CSS.
> This contract enforces authentic human-crafted UI and eliminates generic "AI UI slop" (inspired by open-source anti-slop standards such as \`antislop-kit\`, \`AntiSlopUI\`, and \`avoid-ai-design\`).

## 1. Brand Vibe & Aesthetic Direction
- **Selected System:** ${p.name}
- **3 Vibe Words:** ${p.vibe.join(", ")}

## 2. Typography Contract (No Default \`Inter\`)
- **Heading / Display Font:** \`${p.headingFont}\` (load via \`next/font/google\` or Google Fonts)
- **Body / UI Font:** \`${p.bodyFont}\`
- **Scale Discipline:** Use at most 4 text sizes and 2 weights (Regular 400 + Semibold/Bold 600–700). Avoid arbitrary font sizes.

## 3. Color System (Strict 60-30-10 Rule)
- **60% Dominant Canvas:** \`${p.canvasBg}\`
- **Surface / Cards:** \`${p.surfaceBg}\`
- **30% Structural Text & Borders:** Text \`${p.textPrimary}\`, Muted \`${p.textMuted}\`, Border \`${p.borderHex}\`
- **10% Intentional Brand Accent:** \`${p.accentHex}\` (Soft highlight: \`${p.accentSoftBg}\`)

## 4. Hard Bans (Anti-AI-Slop Filter)
1. **NO** generic purple/indigo gradients (\`from-indigo-600 to-purple-600\`) unless explicitly requested as the brand color.
2. **NO** cookie-cutter SaaS hero with 3 identical icon-in-a-box feature cards.
3. **NO** outline icon overload — use icons purposefully (navigation, status, primary actions), not on every label.
4. **NO** arbitrary spacing — stick strictly to the 4px/8px grid (\`p-4\`, \`p-6\`, \`gap-4\`).

## 5. Geometry & Responsive Layout Intent
- **Border Radius Philosophy:** ${p.radiusIntent}
- **Mobile Portrait (375px):** Single-column layout, collapsible navigation drawer or bottom tab bar, zero horizontal overflow, tap targets >= 40px.
- **Desktop (>= 1024px):** Dedicated workspace grid tailored to real operational data density.
`;
}
