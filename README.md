# DreamHomez Interiors

Responsive website with a room gallery, quote form, optional WhatsApp follow-up, D1 enquiry storage and password-protected Excel download. This is an independent Cloudflare Workers deployment. It does not copy customer records or change the existing private site.

## Local preview

Install Node.js 22.13 or later and npm. Run these commands in the repository root.

```sh
npm install
npm test
npm run db:local
npm run dev
```

Open the local URL printed by Wrangler. Use fictional enquiry details. The Excel endpoint is disabled unless EXPORT_PASSWORD is set. For local export testing, use a unique random ASCII password of at least 24 characters in an untracked .dev.vars file.

## First deployment

1. Run `npx wrangler login` and select the intended Cloudflare account.
2. Create the database with `npx wrangler d1 create dreamhomez-enquiries`. Replace the all-zero database_id in wrangler.jsonc with the returned ID. Keep one DB binding.
3. Run `npx wrangler d1 migrations apply DB --remote` to create the enquiries table in the new database.
4. Run `npm run build` for a dry run. Confirm the business is ready for public access before running `npm run deploy`.
5. Use `npx wrangler secret put EXPORT_PASSWORD` to set a strong, unique random ASCII password of at least 24 characters. Never put passwords in source control.
6. Visit /api/enquiries.xlsx on the deployed HTTPS domain. Use the username admin and the password from step 5. Only share the password with authorised staff.
7. Before promoting the site, confirm both WhatsApp contacts and photo rights, review the privacy notice, and configure request limits for the submission endpoint.

The frontend is in public/. The handler and workbook generator are in worker/. The schema lives in migrations/. GitHub Pages alone cannot run these APIs.

## Owner dashboard

Go to /api/admin and sign in with the same admin credentials used for the Excel export. Apply migration 0002 before updating an existing deployment. Changes to stage, visit date (IST), notes and quotation items are saved with Save changes. Print / Save PDF produces a customer-facing quotation without internal notes. Visits are recorded in the dashboard only. Review the quote before sharing it.

For optional email alerts, set ENQUIRY_OWNER to the owner's email address and ALERT_ENCRYPTION_KEY to a unique random 32-byte secret using Wrangler secrets. Retain the key for future deployments. Never commit these values. Open Email alerts and connect a sending-only Resend API key. Alternatively set RESEND_API_KEY and ALERT_FROM as server secrets alongside ENQUIRY_OWNER. A verified sender is needed for production. Alerts contain a short enquiry ID only. Accepted means Resend accepted the request, not that it reached the inbox. Retry failed alerts from the enquiry. Connecting does not send historical alerts.
