---
name: Slack
colors:
  primary: "#1264A3"
  secondary: "#FFEEAA"
  surface: "#000000"
  on-surface: "#FFFFFF"
typography:
  body-md:
    fontFamily: Salesforce-Sans
    fontSize: 20px
    fontWeight: 400
rounded:
  md: 16px
---

# Design System Inspired by Slack

## 1. Visual Theme & Atmosphere

Slack's design system embodies a modern, approachable enterprise communication platform with a distinctive personality that blends professionalism with creative flair. The visual language balances bold typography, generous whitespace, and a carefully curated color palette dominated by deep purples and blacks, punctuated with vibrant accent colors. The atmosphere is confident yet inviting, reflecting a platform where teams of all sizes can collaborate seamlessly with AI-powered tools. Illustrations and organic shapes soften the technical nature of the product, while the consistent use of rounded elements creates a friendly, non-intimidating aesthetic. The overall impression is of a mature, sophisticated platform that doesn't take itself too seriously—accessible to new users yet powerful enough for enterprise needs.

**Key Characteristics**

- Bold, modern typography with strong hierarchy and clarity
- Deep purple (`#611F69`, `#4A154B`) as the dominant brand color
- High-contrast black on white for maximum readability
- Soft, organic shapes and curved accents
- Generous whitespace that emphasizes breathing room
- Vibrant accent colors (cyan, gold) used strategically for highlights
- Premium feel balanced with approachability and warmth
- Clean, minimal navigation and interaction patterns

## 2. Color Palette & Roles

### Primary

- **Primary Brand Purple** (`#611F69`): Core brand identity, primary call-to-action buttons, headers, and brand-defining elements across all pages
- **Deep Purple Secondary** (`#4A154B`): Darker variant used for hover states, navigation backgrounds, and emphasis layers
- **Slate Purple** (`#481A54`): Tertiary purple for depth and layering in secondary contexts

### Accent Colors

- **Bright Cyan** (`#1264A3`): Primary interactive accent for links, highlights, and important UI elements; most frequent accent across the system
- **Warm Gold** (`#FFEEAA`): Energetic accent for promotions, featured content, and sections requiring visual separation
- **Vivid Yellow** (`#FCC003`): Warning and alert states, drawing attention to important information

### Interactive

- **Action Blue** (`#1264A3`): Default link color and interactive element highlights
- **Primary Button Purple** (`#611F69`): Solid action buttons for primary CTAs (GET STARTED, CONTACT SALES)
- **Ghost Button Border** (`#1D1D1D`): Border and outline color for secondary button variants

### Neutral Scale

- **Jet Black** (`#000000`): Primary text, strongest hierarchy, dominant text across body copy and headings
- **Charcoal** (`#1D1D1D`): Secondary text, alternative text color for slightly reduced emphasis
- **Stone Gray** (`#696969`): Tertiary text, helper text, placeholder text, and de-emphasized content
- **White** (`#FFFFFF`): Background and inverse text on dark backgrounds; primary surface color

### Surface & Borders

- **Light Blue Tint** (`#EAF5FE`): Subtle background for blue-themed sections and content areas
- **Light Purple Tint** (`#F9F0FF`): Subtle background for purple-themed sections and UI areas
- **Cream Beige** (`#FBF3E0`): Light background for featured sections and highlighting
- **Pale Yellow** (`#FFEEAA`): Light background layer for gold/warning accents
- **Light Cyan** (`#D1F1FF`): Subtle background tint for cyan-accented sections
- **Light Green Tint** (`#EBF7E6`): Background for success states and confirmations
- **Light Pink Tint** (`#FEF0F3`): Background for error states or sensitive content

### Semantic / Status

- **Success Green** (`#45C65A`): Confirmation, completion, and positive feedback states
- **Warning Gold** (`#FCC003`): Warning, caution, and attention-required states
- **Primary Blue** (`#1264A3`): Information, neutral alerts, and secondary actions

## 3. Typography Rules

### Font Family

**Primary: Salesforce-Avant-Garde**
Fallback stack: `Salesforce-Avant-Garde, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`
Used for all headings and display text to establish strong visual hierarchy.

**Secondary: Salesforce-Sans**
Fallback stack: `Salesforce-Sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`
Used for body text, buttons, inputs, and UI copy to ensure legibility and consistency.

### Hierarchy

| Role           | Font                   | Size   | Weight | Line Height | Letter Spacing | Notes                                 |
| -------------- | ---------------------- | ------ | ------ | ----------- | -------------- | ------------------------------------- |
| Display Large  | Salesforce-Avant-Garde | `64px` | 700    | `71.68px`   | `0px`          | Hero headings, major page titles      |
| Display Medium | Salesforce-Avant-Garde | `58px` | 600    | `72.5px`    | `0px`          | Large section headers                 |
| Heading 1      | Salesforce-Avant-Garde | `50px` | 700    | `56px`      | `0px`          | Primary page headings                 |
| Heading 2      | Salesforce-Avant-Garde | `32px` | 700    | `40px`      | `0px`          | Section headers                       |
| Heading 3      | Salesforce-Avant-Garde | `24px` | 700    | `30px`      | `0px`          | Subsection headers                    |
| Heading 4      | Salesforce-Avant-Garde | `14px` | 700    | `18.004px`  | `0px`          | Card titles, sidebar labels           |
| Body Large     | Salesforce-Sans        | `20px` | 400    | `30px`      | `0px`          | Introductory text, featured body copy |
| Body Regular   | Salesforce-Sans        | `18px` | 400    | `27.99px`   | `0px`          | Primary body text                     |
| Body Small     | Salesforce-Sans        | `16px` | 400    | `normal`    | `0px`          | Form inputs, standard UI text         |
| Paragraph      | Salesforce-Sans        | `14px` | 400    | `20.006px`  | `0px`          | Small body text, descriptions         |
| Button         | Salesforce-Sans        | `15px` | 400    | `normal`    | `0px`          | Button labels, action text            |
| Link           | Salesforce-Sans        | `14px` | 700    | `18.004px`  | `0px`          | Hyperlinks, navigation links          |
| Caption        | Salesforce-Sans        | `15px` | 700    | `normal`    | `0px`          | Captions, badges, metadata            |
| Code/Monospace | Salesforce-Sans        | `14px` | 400    | `20.006px`  | `0px`          | Code snippets, technical text         |

### Principles

- **Strong Hierarchy**: Use Salesforce-Avant-Garde for headings to create visual dominance and guide scanning
- **Readability First**: Maintain minimum 16px for body text on all screen sizes to ensure accessibility
- **Generous Line Height**: Use 1.5x–1.8x of font size for body text to maximize legibility and reduce cognitive load
- **Weight Contrast**: Bold (`700`) for interactive elements and headings; regular (`400`) for body copy
- **Consistency**: Maintain consistent sizing across all instances of a role for predictable, scannable patterns
- **Accessibility**: Ensure sufficient contrast (`#000000` on `#FFFFFF` = 21:1) for all text at any size

## 4. Component Stylings

### Buttons

**Primary Button**

- Background: `#611F69`
- Text Color: `#FFFFFF`
- Font: Salesforce-Sans, `15px`, weight `400`
- Padding: `19px 40px 20px 40px`
- Border Radius: `4px`
- Border: `0px none`
- Height: `39px` (auto-fit content)
- Line Height: `18.004px`
- Hover: Background `#4A154B`, scale `1.02`
- Active: Background `#481A54`
- Disabled: Background `#696969`, opacity `0.6`, cursor `not-allowed`

**Secondary Button (Ghost)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `#1D1D1D`
- Font: Salesforce-Sans, `15px`, weight `400`
- Padding: `19px 40px 20px 40px`
- Border Radius: `4px`
- Border: `1px solid #1D1D1D`
- Height: `39px`
- Line Height: `18.004px`
- Hover: Background `#F9F0FF`, border-color `#611F69`
- Active: Background `#E8E0ED`, border-color `#4A154B`
- Disabled: Opacity `0.55`, cursor `not-allowed`

**Tertiary Button (Minimal)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `#1264A3`
- Font: Salesforce-Sans, `15px`, weight `400`
- Padding: `8px 16px`
- Border Radius: `4px`
- Border: `0px none`
- Line Height: `18.004px`
- Hover: Background `#EAF5FE`
- Active: Background `#D1F1FF`, color `#0D4080`
- Disabled: Opacity `0.55`, cursor `not-allowed`

**Icon Button**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `#1D1D1D`
- Font: Salesforce-Sans, `14px`, weight `400`
- Padding: `8px`
- Border Radius: `4px`
- Size: `20px × 20px`
- Hover: Background `#F9F0FF`
- Active: Color `#611F69`
- Disabled: Opacity `0.55`, cursor `not-allowed`

### Cards & Containers

**Standard Card**

- Background: `#FFFFFF`
- Border: `1px solid #EFEFEF` (inferred; not explicitly stated)
- Border Radius: `12px`
- Padding: `24px 32px`
- Box Shadow: `rgba(0, 0, 0, 0.1) 0px 0px 32px 0px`
- Text Color: `#1D1D1D`
- Hover: Box-shadow lift to `rgba(0, 0, 0, 0.15) 0px 8px 40px 0px`

**Pricing Card**

- Background: `#FFFFFF`
- Border: `1px solid #E8E0ED` (inferred purple tint)
- Border Radius: `12px`
- Padding: `32px 24px`
- Box Shadow: `rgba(0, 0, 0, 0.08) 0px 2px 16px 0px`
- Text Color: `#1D1D1D`

**Featured Card (Gold/Accent)**

- Background: `#FFEEAA`
- Border Radius: `12px`
- Padding: `24px 32px`
- Text Color: `#1D1D1D`
- Box Shadow: `rgba(0, 0, 0, 0.12) 0px 4px 24px 0px`

**Subscription Card**

- Background: `#FFFFFF`
- Border: `2px solid #611F69` (featured), or `1px solid #E8E0ED` (standard)
- Border Radius: `12px`
- Padding: `40px 36px`
- Box Shadow: `rgba(0, 0, 0, 0.1) 0px 0px 32px 0px` (featured)

### Inputs & Forms

**Text Input**

- Background: `#FFFFFF`
- Text Color: `#000000`
- Font: Salesforce-Sans, `16px`, weight `400`
- Padding: `12px 16px`
- Border: `1px solid #D0D0D0` (inferred)
- Border Radius: `4px`
- Line Height: `normal`
- Placeholder Color: `#696969`
- Focus: Border `2px solid #1264A3`, box-shadow `0px 0px 0px 3px rgba(18, 100, 163, 0.1)`
- Disabled: Background `#F5F5F5`, opacity `0.6`, cursor `not-allowed`

**Checkbox / Radio**

- Size: `18px × 18px`
- Border: `2px solid #1D1D1D`
- Border Radius: `4px` (checkbox), `50%` (radio)
- Background: `#FFFFFF`
- Checked Background: `#611F69`
- Checked Border: `2px solid #611F69`
- Checked Icon Color: `#FFFFFF`
- Focus: Box-shadow `0px 0px 0px 3px rgba(97, 31, 105, 0.2)`

### Navigation

**Top Navigation Bar**

- Background: `#FFFFFF`
- Height: `80px`
- Padding: `16px 40px`
- Border-bottom: `1px solid #E8E0ED`
- Text Color: `#000000`
- Font: Salesforce-Sans, `16px`, weight `400`

**Navigation Link (Primary)**

- Text Color: `#000000`
- Font: Salesforce-Sans, `16px`, weight `400`
- Padding: `8px 16px`
- Hover: Color `#1264A3`, background `rgba(18, 100, 163, 0.05)`
- Active: Color `#611F69`, border-bottom `3px solid #611F69`

**Navigation Link (Secondary)**

- Text Color: `#696969`
- Font: Salesforce-Sans, `14px`, weight `400`
- Padding: `8px 12px`
- Hover: Color `#1D1D1D`
- Active: Color `#611F69`

**Sidebar Navigation**

- Background: `#4A154B` (dark purple)
- Text Color: `#FFFFFF`
- Item Padding: `16px 20px`
- Item Height: `48px`
- Border Radius: `8px`
- Hover Background: `rgba(255, 255, 255, 0.1)`
- Active Background: `#611F69`
- Icon Size: `24px`

### Badges

**Status Badge (Success)**

- Background: `#EBF7E6`
- Text Color: `#45C65A`
- Border: `1px solid #45C65A`
- Font: Salesforce-Sans, `12px`, weight `600`
- Padding: `6px 12px`
- Border Radius: `16px`

**Status Badge (Warning)**

- Background: `#FBF3E0`
- Text Color: `#FCC003`
- Border: `1px solid #FCC003`
- Font: Salesforce-Sans, `12px`, weight `600`
- Padding: `6px 12px`
- Border Radius: `16px`

**Tag Badge**

- Background: `#F9F0FF`
- Text Color: `#611F69`
- Border: `1px solid #611F69`
- Font: Salesforce-Sans, `12px`, weight `500`
- Padding: `6px 12px`
- Border Radius: `20px`

### Links

**Standalone Link (Default)**

- Text Color: `#1264A3`
- Font: Salesforce-Sans, `14px`, weight `700`
- Line Height: `18.004px`
- Text Decoration: none
- Hover: Text Color `#0D4080`, text-decoration `underline`
- Active: Text Color `#0A2540`

**Link in Text**

- Text Color: `#1264A3`
- Font: Salesforce-Sans, `15px`, weight `400`
- Line Height: `23.325px`
- Text Decoration: none
- Hover: Text Decoration `underline`, color `#0D4080`
- Active: Color `#0A2540`

## 5. Layout Principles

### Spacing System

**Base Unit: 8px**

All spacing follows an 8px grid system for consistency and alignment. The complete spacing scale:

- `4px`: Micro-spacing between inline elements, tight groupings
- `8px`: Compact spacing, internal padding for small components
- `12px`: Standard spacing, padding in buttons and form elements
- `16px`: Common margin/padding for cards, sections
- `20px`: Elevated margins between content blocks
- `24px`: Gap between major layout sections
- `32px`: Large padding for container insides
- `36px`: Container horizontal padding for large screens
- `40px`: Maximum comfortable horizontal padding for prime reading width
- `72px`: Hero section top/bottom margins

**Usage Context:**

- Micro-spacing (`4px–8px`): Icon spacing, tight component pairs, inline elements
- Component spacing (`12px–16px`): Button padding, form field spacing, card internals
- Section spacing (`24px–32px`): Between cards, stacked components, logical groupings
- Container spacing (`36px–40px`): Horizontal padding on desktop layouts
- Page spacing (`72px`): Top/bottom margins on hero sections, full-width breaks

### Grid & Container

- **Max Width**: `1440px` (full desktop width)
- **Container Max Width**: `1230px` (main content area on full page)
- **Column Strategy**: 12-column grid with 8px gutters
- **Padding**: `36px–40px` horizontal on desktop, reducing to `20px–24px` on tablet, `16px` on mobile
- **Content Width**: Optimal reading width of ~600–800px for body text; wider layouts for data/cards

**Section Patterns:**

- Hero sections: Full-width with centered content, max-width 1230px
- Card grids: 3–4 columns on desktop, 2 on tablet, 1 on mobile (pricing uses 4 columns)
- Feature sections: Alternating text/image layout with 40px gap
- Footer: Full-width background with 1440px container, 4-column layout

### Whitespace Philosophy

Slack's design prioritizes breathing room and visual clarity. Generous whitespace reduces cognitive load and creates an upscale, premium feeling. Spacing is used to establish relationships between elements—tighter spacing groups related items, while larger gaps create visual hierarchy and separation. Margins and padding are generous rather than cramped; for example, card padding of `32px` creates a spacious interior. The product imagery is surrounded by white or light-tinted backgrounds, never crowded or overlapped, to emphasize the interface's clarity and the power of the communication.

### Border Radius Scale

- `4px`: Buttons, small form controls, subtle containers
- `8px`: Input fields, small cards, icon backgrounds
- `12px`: Standard cards, container backgrounds, modal dialogs
- `16px`: Large cards, pricing cards, feature containers
- `20px`: Badge/tag shapes
- `30px`: Large rounded buttons (CTA variants)
- `50% / 999px`: Fully rounded elements (circular avatars, pill-shaped buttons)

### Border Widths

- **Thin**: `1px` — Form inputs, card borders, dividers, subtle separation
- **Medium**: `2px` — Selected/active states, featured cards, focus indicators, emphasized borders
- **Thick**: `3px` — Active navigation indicators, strong emphasis, prominent separators

## 6. Depth & Elevation

| Level         | Treatment                               | Use                                  |
| ------------- | --------------------------------------- | ------------------------------------ |
| None (Flat)   | `box-shadow: none`; background only     | Text areas, light UI, sections       |
| Raised (sm)   | `rgba(0, 0, 0, 0.1) 0px 0px 32px 0px`   | Standard cards, floating content     |
| Lifted (md)   | `rgba(0, 0, 0, 0.15) 0px 8px 40px 0px`  | Card hover state, elevated sections  |
| Floating (lg) | `rgba(0, 0, 0, 0.2) 0px 16px 48px 0px`  | Modals, overlays, dropdowns          |
| Highest (xl)  | `rgba(0, 0, 0, 0.25) 0px 20px 56px 0px` | Toast notifications, priority alerts |

**Shadow Philosophy:**

Slack uses subtle, expansive shadows that create soft depth rather than hard contrast. Shadows are diffused and large-radius, suggesting floating content without appearing harsh or overly dimensional. The system uses elevation strategically—cards have modest shadows to indicate interactive potential, while modals and notifications employ stronger shadows to establish clear layering and demand attention. Shadows respect the overall minimalist aesthetic by remaining soft and never dominating the visual hierarchy. The black shadow color at reduced opacity (`0.1–0.25`) maintains consistency across the dark and light color scheme.

### Opacity Levels

- **100%** (`1.0`): Fully opaque, default for all UI elements and text
- **80%** (`0.8`): Hover states on secondary elements, interactive feedback
- **60%** (`0.6`): Disabled states, reduced emphasis on inactive content
- **55%** (`0.55`): Disabled buttons, de-emphasized text, placeholder states
- **40%** (`0.4`): Overlay backgrounds, semi-transparent modals
- **20%** (`0.2`): Subtle background tints, borders on light surfaces
- **10%** (`0.1`): Hover backgrounds for minimal button variants, focus rings

### Z-index / Layering

- **Base Content** (`z-index: 1`): Default document flow, body text, cards
- **Elevated Components** (`z-index: 2`): Slightly raised containers, secondary navigation
- **Sticky Elements** (`z-index: 3`): Sticky headers, fixed toolbars
- **Dropdown/Menu** (`z-index: 10`): Dropdown menus, floating actions
- **Overlay Backdrop** (`z-index: 99`): Modal backdrops, overlay backgrounds
- **Modal / Dialog** (`z-index: 100`): Modal dialogs, full-screen overlays, top-level interactions

## 7. Do's and Don'ts

### Do

- Use **Salesforce-Avant-Garde** for all heading levels to establish clear visual hierarchy and brand identity
- Maintain **generous padding and margins** (minimum `16px` for cards, `24px` for sections) to create breathing room
- Apply **consistent border radius** (`4px` for buttons, `12px` for cards) across all components
- Use **primary purple (`#611F69`)** for all primary call-to-action buttons to ensure brand consistency
- Leverage **cyan (`#1264A3`)** for links and secondary interactive elements to create visual distinction
- Group **related content with tighter spacing** (`8px–12px`) and **separate logical sections with larger gaps** (`24px–40px`)
- Ensure **minimum touch target size of `44px × 44px`** for all interactive elements on mobile
- Use **high-contrast text** (`#000000` on `#FFFFFF` or `#FFFFFF` on `#611F69`) for accessibility (minimum 4.5:1 ratio)
- Apply **subtle shadows** (`rgba(0, 0, 0, 0.1) 0px 0px 32px 0px`) to cards for depth without visual noise
- Test **color combinations** against the WCAG AA accessibility standard before shipping

### Don't

- Don't use **light gray text** (under `#696969`) for body copy; maintain strong contrast with `#000000` or `#1D1D1D`
- Don't apply **border radius greater than `12px`** to cards unless creating a specific pill-shaped component
- Don't mix **Salesforce-Sans and Salesforce-Avant-Garde** within a single heading; pick one and stick with it per role
- Don't use **secondary purple (`#4A154B`)** for primary CTAs; reserve it for hover states and dark contexts only
- Don't create **buttons smaller than `39px` tall**; respect minimum touch targets for accessibility
- Don't apply **multiple box-shadows** to a single element; layer elements instead if more depth is needed
- Don't use **opacity alone** to disable interactive elements; pair opacity (`0.6`) with `cursor: not-allowed` and disable the `pointer-events`
- Don't place **critical content in light backgrounds** near `#FBF3E0` or `#FFEEAA`; ensure sufficient contrast with text
- Don't break the **8px grid**; all spacing, padding, and margin values must be multiples of `8px` (except `1px` borders)
- Don't create **orphaned links** without sufficient spacing; maintain minimum `16px` from other elements

## 8. Responsive Behavior

### Breakpoints

| Name          | Width           | Key Changes                                                                    |
| ------------- | --------------- | ------------------------------------------------------------------------------ |
| Mobile        | `320px–767px`   | Single column, `16px` padding, `24px` gaps, touch targets `48px` minimum       |
| Tablet        | `768px–1023px`  | 2-column grids, `24px` padding, `32px` gaps, navigation collapses to hamburger |
| Desktop       | `1024px–1439px` | 3–4 column grids, `36px` padding, `40px` gaps, full navigation visible         |
| Large Desktop | `1440px+`       | Full layout with `1440px` max-width, centered content, extended spacing        |

**Specific Adaptations:**

- **Typography**: Reduce heading sizes by 10–15% on tablet, 20% on mobile (e.g., H1: `50px` → `42px` → `32px`)
- **Cards**: Switch from 4-column (pricing) → 2-column (tablet) → 1-column (mobile)
- **Navigation**: Full horizontal menu on desktop → collapsed hamburger menu on tablet/mobile
- **Padding**: `40px` (desktop) → `24px` (tablet) → `16px` (mobile)
- **Gaps**: `24px–40px` (desktop) → `16px–24px` (tablet) → `12px–16px` (mobile)

### Touch Targets

- **Minimum Size**: `44px × 44px` on all interactive elements for comfortable touch interaction
- **Spacing Between**: Minimum `8px` between adjacent touch targets to prevent accidental activation
- **Button Height**: Maintain `39px` as baseline; increase to `48px` on mobile for easier selection
- **Link Padding**: Increase to `12px` on mobile from `8px` on desktop
- **Form Fields**: Minimum `44px` height on mobile, `40px` on desktop
- **Icon Buttons**: At least `40px × 40px` on mobile, `32px × 32px` on desktop

### Collapsing Strategy

- **Hero Section**: Full-bleed on desktop → padded container on tablet → single-column stack on mobile
- **Pricing Grid**: 4 columns (desktop) → 2 columns (tablet, landscape) → 1 column (tablet, portrait) → 1 column (mobile)
- **Feature Sections**: Text + Image side-by-side (desktop) → stacked with image first (tablet) → image-first single column (mobile)
- **Navigation**: Horizontal menu (desktop) → collapsed menu (tablet/mobile) with slide-out drawer
- **Buttons**: Full-width CTAs on mobile, side-by-side on desktop (when space allows)
- **Typography**: Scale headings down proportionally; maintain readable line-height on all sizes
- **Modals**: Full-screen on mobile, centered modal on tablet/desktop with 16px margins on mobile

## 9. Agent Prompt Guide

### Quick Color Reference

- **Primary CTA Buttons**: Primary Brand Purple (`#611F69`)
- **Secondary Buttons**: Ghost with border (`#1D1D1D` text, transparent background, `1px` border)
- **Links & Interactive**: Action Blue (`#1264A3`)
- **Headings Text**: Jet Black (`#000000`)
- **Body Text**: Charcoal (`#1D1D1D`) or Jet Black (`#000000`)
- **Helper / Disabled Text**: Stone Gray (`#696969`)
- **Backgrounds**: White (`#FFFFFF`) or light tints (`#EAF5FE`, `#F9F0FF`)
- **Cards & Containers**: White with `rgba(0, 0, 0, 0.1) 0px 0px 32px 0px` shadow
- **Success States**: Success Green (`#45C65A`)
- **Warning States**: Warning Gold (`#FCC003`)
- **Borders & Dividers**: Charcoal (`#1D1D1D`) at `1px` or subtle neutrals

### Iteration Guide

1. **Always use Salesforce-Avant-Garde for headings (H1–H4) and Salesforce-Sans for body/UI copy** — this distinction creates the primary visual hierarchy and brand recognition.

2. **Primary buttons are always `#611F69` on white or light backgrounds, with `#FFFFFF` text** — this is the main conversion point and must be instantly recognizable; secondary actions use ghost or minimal styles.

3. **Maintain 8px spacing grid discipline** — all margins, padding, gaps, and border-radius values must be multiples of 8px (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `36px`, `40px`, `72px`).

4. **Cards always receive a soft shadow** (`rgba(0, 0, 0, 0.1) 0px 0px 32px 0px`) and either `12px` or `16px` border radius — this signals elevation and interactivity.

5. **Text contrast must meet WCAG AA minimum 4.5:1 for body text, 3:1 for large text** — use `#000000` or `#1D1D1D` for dark text on white/light, `#FFFFFF` for light text on `#611F69` or darker.

6. **Links are always `#1264A3` and underlined on hover** — this maintains scanability and accessible link recognition across the entire product.

7. **Responsive design uses these breakpoints: mobile (320–767px), tablet (768–1023px), desktop (1024–1439px), large (1440px+)** — adapt grid columns, padding, and font sizes proportionally.

8. **Touch targets on mobile must be minimum `44px × 44px` with `8px` spacing between them** — buttons increase from `39px` (desktop) to `48px` (mobile).

9. **Disabled states apply `opacity: 0.6`, `cursor: not-allowed`, and optionally a muted color** — never rely on opacity alone; always disable pointer events and provide visual feedback.

10. **Modals and overlays use `z-index: 100` with a backdrop at `z-index: 99` and `rgba(0, 0, 0, 0.4)` opacity** — sticky headers use `z-index: 3`, dropdowns use `z-index: 10`, ensuring predictable layering.
