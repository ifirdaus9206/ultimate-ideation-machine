import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import type {
  BrandThemeColor,
  ProjectStoryboard,
  ScreenBlockType,
  ScreenTemplateType,
  StoryboardScreen,
  UimProject,
} from "@/types/uim";

function sid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 6)}`;
}

export function createScreenFromTemplate(
  template: ScreenTemplateType,
  brandName: string
): StoryboardScreen {
  const map: Record<ScreenTemplateType, Omit<StoryboardScreen, "id">> = {
    SPLASH: {
      title: "Splash & Welcome",
      subtitle: `Skrin alu-aluan rasmi ${brandName}`,
      template: "SPLASH",
      blocks: [
        { id: sid("blk"), type: "HERO_SPLASH", label: `Selamat Datang ke ${brandName}`, detail: "Selesaikan tugasan utama dengan pantas" },
        { id: sid("blk"), type: "CTA_BUTTON", label: "Mula Sekarang", detail: "Log masuk e-mel atau Google" },
      ],
    },
    AUTH: {
      title: "Log Masuk & Daftar",
      subtitle: "Pengesahan e-mel, kata laluan & OTP",
      template: "AUTH",
      blocks: [
        { id: sid("blk"), type: "AUTH_FORM", label: "Borang Log Masuk", detail: "E-mel, Kata Laluan, Lupa Kata Laluan" },
        { id: sid("blk"), type: "CTA_BUTTON", label: "Teruskan dengan Google", detail: "Pengesahan 1-klik" },
      ],
    },
    HOME: {
      title: "Halaman Utama",
      subtitle: "Ringkasan tawaran, carian & pintasan pantas",
      template: "HOME",
      blocks: [
        { id: sid("blk"), type: "SEARCH_BAR", label: "Cari item, menu atau rekod...", detail: "Carian masa nyata" },
        { id: sid("blk"), type: "PROMO_BANNER", label: "Tawaran / Sorotan Utama", detail: "Diskaun 30% atau ringkasan hari ini" },
        { id: sid("blk"), type: "CATEGORY_CHIPS", label: "Kategori Pantas", detail: "Popular · Baharu · Disyorkan" },
        { id: sid("blk"), type: "CARD_GRID", label: "Senarai Pilihan Utama", detail: "Kad visual bergambar & rating" },
      ],
    },
    CATALOG: {
      title: "Katalog & Carian",
      subtitle: "Penapisan kategori & senarai penuh",
      template: "CATALOG",
      blocks: [
        { id: sid("blk"), type: "SEARCH_BAR", label: "Tapis mengikut kata kunci", detail: "Penapis pintar" },
        { id: sid("blk"), type: "CATEGORY_CHIPS", label: "Tag Kategori", detail: "Tapisan pelbagai kriteria" },
        { id: sid("blk"), type: "CARD_GRID", label: "Grid Item / Vendor", detail: "Harga, masa & skor ulasan" },
      ],
    },
    DETAIL: {
      title: "Butiran Produk / Rekod",
      subtitle: "Maklumat terperinci & pilihan tambahan",
      template: "DETAIL",
      blocks: [
        { id: sid("blk"), type: "DETAIL_VIEW", label: "Paparan Butiran Penuh", detail: "Penerangan, harga & variasi pilihan" },
        { id: sid("blk"), type: "CTA_BUTTON", label: "Tambah Ke Pesanan / Simpan", detail: "Tindakan utama pengguna" },
      ],
    },
    CHECKOUT: {
      title: "Troli & Pembayaran",
      subtitle: "Ringkasan pesanan, jumlah & pengesahan",
      template: "CHECKOUT",
      blocks: [
        { id: sid("blk"), type: "ORDER_CART", label: "Senarai Item Dipilih", detail: "Kuantiti, caj tambahan & jumlah" },
        { id: sid("blk"), type: "CTA_BUTTON", label: "Sahkan & Bayar", detail: "Resit automatik" },
      ],
    },
    TRACKING: {
      title: "Penjejakan & Analitik",
      subtitle: "Status masa nyata, peta atau graf prestasi",
      template: "TRACKING",
      blocks: [
        { id: sid("blk"), type: "MAP_TRACKER", label: "Status Langsung / Peta", detail: "Anggaran masa siap & laluan" },
        { id: sid("blk"), type: "STATS_METRICS", label: "Ringkasan KPI", detail: "Prestasi & penjimatan masa nyata" },
      ],
    },
    PROFILE: {
      title: "Profil & Tetapan",
      subtitle: "Akaun pengguna, sejarah & sokongan",
      template: "PROFILE",
      blocks: [
        { id: sid("blk"), type: "PROFILE_MENU", label: "Menu Akaun Pengguna", detail: "Profil, Sejarah, Alamat, Bayaran, Bantuan" },
      ],
    },
    CUSTOM: {
      title: "Skrin Tersuai Baharu",
      subtitle: "Ubah suai tajuk dan blok mengikut keperluan anda",
      template: "CUSTOM",
      blocks: [
        { id: sid("blk"), type: "STATS_METRICS", label: "Blok Utama", detail: "Sunting atau tambah komponen di bawah" },
        { id: sid("blk"), type: "CTA_BUTTON", label: "Tindakan Utama", detail: "Butang CTA" },
      ],
    },
  };

  return { id: sid("scr"), ...map[template] };
}

export async function generateStoryboardForProject(
  project: UimProject,
  deviceMode: "MOBILE" | "WEB" = "MOBILE"
): Promise<ProjectStoryboard> {
  const selectedIdea =
    project.ideas.find((i) => i.id === project.selectedIdeaId) || project.ideas[0];
  const brandName = selectedIdea?.title?.split("—")[0]?.trim() || project.title;
  const lower = `${project.title} ${project.intake?.problemStatement || ""}`.toLowerCase();

  let defaultColor: BrandThemeColor = "indigo";
  if (/food|makan|restoran|restaurant|delivery|kafe/.test(lower)) defaultColor = "orange";
  else if (/kewangan|quotation|invois|stok|inventory/.test(lower)) defaultColor = "emerald";
  else if (/klinik|kesihatan|booking|tempahan/.test(lower)) defaultColor = "sky";

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.UIM_GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Anda ialah Pereka UI/UX Kanan dalam Ultimate Ideation Machine (UIM).
Hasilkan Storyboard Visual 8 skrin lengkap untuk projek ini supaya pengguna dapat melihat keseluruhan aliran aplikasi/website dan boleh tambah/padam skrin sendiri.

Projek: ${project.title}
Masalah: ${project.intake?.problemStatement || ""}
Sasaran Pengguna: ${project.intake?.targetUsers || ""}
Idea Dipilih: ${selectedIdea?.title || project.title}
Fungsi Must-Have: ${JSON.stringify(project.architecture?.mustHaveFeatures || [])}

Jenis template dibenarkan: "SPLASH"|"AUTH"|"HOME"|"CATALOG"|"DETAIL"|"CHECKOUT"|"TRACKING"|"PROFILE"|"CUSTOM"
Jenis block dibenarkan: "HERO_SPLASH"|"AUTH_FORM"|"SEARCH_BAR"|"PROMO_BANNER"|"CATEGORY_CHIPS"|"CARD_GRID"|"DETAIL_VIEW"|"ORDER_CART"|"MAP_TRACKER"|"STATS_METRICS"|"PROFILE_MENU"|"CTA_BUTTON"

Pulangkan HANYA JSON sah dalam Bahasa Melayu:
{
  "brandName": string,
  "brandColor": "orange"|"indigo"|"emerald"|"sky"|"rose",
  "screens": [
    {
      "title": string,
      "subtitle": string,
      "template": "SPLASH"|"AUTH"|"HOME"|"CATALOG"|"DETAIL"|"CHECKOUT"|"TRACKING"|"PROFILE"|"CUSTOM",
      "blocks": [{ "type": string, "label": string, "detail": string }]
    }
  ]
}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.45,
        },
      });
      const text = response.text?.trim();
      if (text) {
        const parsed = JSON.parse(text) as {
          brandName: string;
          brandColor: BrandThemeColor;
          screens: {
            title: string;
            subtitle: string;
            template: ScreenTemplateType;
            blocks: { type: ScreenBlockType; label: string; detail?: string }[];
          }[];
        };
        if (parsed.screens?.length >= 4) {
          return {
            brandName: parsed.brandName || brandName,
            brandColor: parsed.brandColor || defaultColor,
            deviceMode,
            screens: parsed.screens.map((sc) => ({
              id: sid("scr"),
              title: sc.title,
              subtitle: sc.subtitle,
              template: sc.template || "CUSTOM",
              blocks: (sc.blocks || []).map((b) => ({
                id: sid("blk"),
                type: b.type || "CARD_GRID",
                label: b.label,
                detail: b.detail,
              })),
            })),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } catch (err) {
      console.error("[Storyboard Gemini fallback]:", err);
    }
  }

  // Rich fallback storyboard (8 complete screens modeled after full app flow)
  const templates: ScreenTemplateType[] = [
    "SPLASH",
    "AUTH",
    "HOME",
    "CATALOG",
    "DETAIL",
    "CHECKOUT",
    "TRACKING",
    "PROFILE",
  ];

  return {
    brandName,
    brandColor: defaultColor,
    deviceMode,
    screens: templates.map((tpl) => createScreenFromTemplate(tpl, brandName)),
    updatedAt: new Date().toISOString(),
  };
}
