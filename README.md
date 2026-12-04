# Project Pulse
Joint weekly progress reporting for Huawei and Nokia Zambia operations.

## Included in this first milestone
- React + TypeScript + Vite application.
- Imported operational register: 20 Nokia sites and 18 Huawei microwave links.
- Searchable site/link register with province, location, team and status.
- Weekly status updates, challenge logging and consolidated report preview.
- Browser print-to-PDF report layout.
- Responsive dark operations dashboard.
- Supabase database schema prepared in `supabase/schema.sql`.

## Run locally
```bash
npm install
npm run dev
```

## Current data behaviour
This initial frontend milestone saves updates in the current browser using localStorage. It is not yet shared between Samuel and Jason. The Supabase schema is included, but cloud authentication and live synchronization must be configured before the two coordinator accounts can collaborate across devices.

## Cloud setup (next milestone)
1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Create Auth users for Samuel and Jason.
4. Add their matching rows to `public.profiles`, assigning Huawei to Samuel and Nokia to Jason.
5. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using `.env.local`.
6. Enable the Supabase client integration and migrate the imported register into `public.assets`.

Do not put a Supabase service-role key in the browser or commit secrets to GitHub.

## Source data notes
- Nokia source register: 20 site records.
- Huawei source workbook: 18 populated link records.
- The source register's original status and milestone data are preserved as seed/reference fields. Weekly status changes are recorded separately.
- Huawei source province information sometimes contains multiple regions or inconsistent formatting; validate these against the official project register before using province totals for management decisions.
