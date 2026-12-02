# MuraiCare — Design System & Brand Architecture

## 1. Brand Identity & Migration

- **Product Name:** **MuraiCare** (*Murai* refers to turn, sequence, and order, paired with thoughtful healthcare).
- **Tagline:** *Every turn matters.*
- **Hero Headline:** *Less waiting. More caring.*
- **Brand Migration Note:** The project was originally scaffolded and verified under the working title **ClinicFlow** (preserved in `v1.0-stable` and historical logs). On branch `redesign/muraicare`, the presentation layer was rebranded to **MuraiCare** without modifying the database schema, RLS policies, RPC contracts, or authentication logic.
- **Brand Components:**
  - `src/components/brand/BrandMark.tsx`: Original SVG emblem combining a 3-bar queue motif and completion check mark, rendered at 16px (`public/favicon.svg`), 28–44px navigation/sidebar sizes, and printable queue slips.
  - `src/components/brand/BrandLogo.tsx`: Supports `light` and `dark` tones and optional tagline.

---

## 2. Color Tokens (`src/index.css`)

| Token | Hex | Usage |
|---|---|---|
| `--mc-forest` | `#173D36` | Primary brand actions, staff sidebar, login brand panel, public display cards |
| `--mc-ivory` | `#F5F2EB` | Main workspace and public editorial background |
| `--mc-sage` | `#DCE7D7` | Soft highlights, active badges, timeline completed steps |
| `--mc-lime` | `#D0E787` | High-contrast active queue tokens & dark-surface highlights (never default text on light backgrounds) |
| `--mc-charcoal` | `#182320` | Primary body and heading text |
| `--mc-muted` | `#4F5D57` | Secondary labels and metadata |
| `--mc-terracotta` | `#C77C59` | Waiting/stale/error accents (`#8F4A2B` / `#9D4E2E` text on `#FBF2EC` for contrast) |
| `--mc-border` | `#DCD8CE` | Refined 1px structural borders |

---

## 3. Typography (Locally Bundled via `@fontsource`)

- **Headings (`font-heading`):** `Manrope` (600, 700)
- **Body & Controls:** `Inter` (400, 500, 600)
- **Queue Tokens (`font-token`):** `Space Grotesk` (700) with `font-variant-numeric: tabular-nums`
- **Tamil Script:** `Noto Sans Tamil` (400, 600, 700) with `Latha` / `Vijaya` fallbacks

---

## 4. Layout & Accessibility Decisions

- **Public Landing (`LandingPage.tsx`):** Asymmetric editorial hero with an explicitly labeled illustrative queue graphic, 3-step workflow, and verified capabilities list.
- **Staff Login (`LoginPage.tsx`):** Desktop split-screen (forest-green brand panel + warm ivory login panel) and compact mobile-first layout.
- **Staff Shell (`StaffLayout.tsx`):** Persistent forest-green desktop sidebar (`w-64`) showing only role-authorized links (`desk` vs `doctor`) + accessible mobile navigation drawer.
- **Front Desk & Doctor Workspaces:** Clinic-slip printable ticket (`QueueTokenConfirmation`), 3-step `PatientTimeline`, horizontal-scroll desktop history table + mobile cards, and consultation-focused `CurrentPatientCard` (`Call Next` primary when idle; `Done` primary when serving).
- **Public Display (`DisplayPage.tsx`):** Deep forest (`#0F2A25` / `#173D36`) signage with `#D0E787` lime tokens, `English | தமிழ்` switch, `prefers-reduced-motion` support, and zero patient PII.
- **Accessibility:** Minimum `44px` touch targets, `2px` `#173D36` focus-visible rings, semantic landmarks, and zero horizontal overflow verified across `1440x900`, `1280x800`, `768x1024`, `390x844`, `360x800`, and `1920x1080`.
- **Production Release:** Merged to `main` at `01f4fd2547cf0f25d0d673621273ed562ec1a5fa` and verified live on `https://clinicflow-lejju.vercel.app/`.

