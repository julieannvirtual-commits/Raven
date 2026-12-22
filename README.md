# Raven — Personal AI Assistant

An all-in-one portal for work and personal life. Switch between workspaces, clock in and out of each one, keep your tools linked in one place, and ask Raven (powered by Claude) for help with whatever you're working on.

## Workspaces

| Workspace | Colors | What's in it |
|---|---|---|
| **Personal** | White & gray | Daily rhythm: Bible & devotion, exercise & steps, sleep, read 1 chapter (with a 7-day view) |
| **Dispute Hub Blue** | Blue | Credit repair: a CRM (leads, pipeline, sales, email marketing), the team@ and disputehubblue@ inboxes, a **Book a call** link to the team Calendly, and links to the bureaus' dispute pages, AnnualCreditReport, CFPB |
| **Pennstate LLC** | Burgundy & black | Credit repair business, kept separate from Dispute Hub Blue. Links to the **Team Reports** dashboard, DisputeFox, Dispute Engine, the RG Pennstar Mastersheets, GHL (Data Command Center and Customer Support opportunities) and the team's Slack channels |
| **CantquitChris** (with Chris Townsend) | Black & gold | The admin@cantquitchris.com inbox, a link to Chris's system (avisionofhome.com dashboard), and a **WhatsApp** tab with a daily 12 PM update |

Every workspace has its own tasks, notes, links, time log and Raven conversation.

## Features

- **Day and night themes** in Night Blue, Cream, Butter Yellow and Burgundy
- **Clock in and out** for each workspace. Clocking into one clocks you out of the other. Add missed entries by hand, add notes, and export a CSV timesheet.
- **CRM for Dispute Hub Blue**:
  - **Pipeline** board from New lead → Contacted → Consultation booked → Proposal sent → Signed client → Disputes in progress → Completed (or Lost). Drag cards between stages. Overdue follow-ups show in red.
  - **Lead records**: click any lead to open its record. On the left: the stage bar (click a stage to move the lead), contact details, **Status** (Lead, Active client, Paused, Non-payment), **Tag** (Direct client, Partner referral with who referred them, or Partner), **Assigned rep**, deal value, follow-up date and Opt in / Opt out. On the right: **Activity** (everything that happened, newest first), **Conversations** (calls, emails, texts, WhatsApp, meetings, both ways), **Tasks** (with due date, time and who they're for) and **Notes**. Changes on the left are kept when you click **Save** at the bottom; **Cancel** drops them, and closing with ✕ or Esc asks whether to save. Stage, status, rep and opt-in changes are recorded automatically, and so is every email Raven sends.
  - **Task reminders**: give a task a time and Raven reminds you 10 minutes before, with a notification and a chime. Allow notifications when your browser asks. Reminders come while Raven is open (a browser tab, or the app installed on your phone's home screen).
  - **Search** at the top of the Pipeline and the Leads list finds leads by name, email, phone, rep, source or stage.
  - **Leads** list with search and stage, tag, status and rep filters, CSV import and export. It shows each lead's status, rep, last activity and open tasks.
  - **Opt in / Opt out** buttons on every pipeline card and leads-list row mark whether that person agreed to marketing emails. Undo appears for a few seconds after each change.
  - **Tags**: mark each lead as a **Direct client** or a **Partner** (in the lead's details, or many at once). The tag shows on the pipeline cards and in the leads list, and CSV import reads a "Type" or "Tag" column.
  - **Select and change many leads at once**: tick the boxes on the pipeline cards or in the leads list (or tick a stage's heading, the leads list's header, or **Select all**), then click **Opt in** or **Opt out**, tag them, move them to a stage, or delete them. Dragging one selected card moves all the selected ones.
  - **Sales**: totals this month and this year, open pipeline value, close rate, and a list of signed clients.
  - **Email marketing**: write a campaign (or have Raven draft it), choose who gets it (direct clients, partners or both, and which stage), then send it from Raven with your connected Gmail (or open a personalized email for each person in your inbox), copy the list for BCC, or export it to an email marketing service. Only leads marked as opted in are included, and a footer with your mailing address and an unsubscribe line is added.
    - The message editor has the usual formatting: paragraph or heading, font, size, bold, italic, underline, strikethrough, text and highlight colour, bullets and numbering, indent, alignment, links (Ctrl+K), pictures from your computer or a web address, a divider line, the {first_name} field, clear formatting, undo and redo. Pasting from Word or Google Docs keeps simple formatting.
    - **Draft with Raven** can use pictures you add (describe each one, e.g. "our logo"); Raven places them where they fit or where you say, and can use bold, links and bullets.
    - **Open email** copies each person's formatted email and opens a blank email to them: paste it into the message and press Send. **Copy formatted email** and **Download HTML** are for email marketing services.
    - Pictures from your computer are shrunk to at most 1000px and kept inside the email. Some email apps don't show pictures pasted this way, so send yourself a test first; a picture's web address (https://…) is the most reliable.
- **Email shortcuts**: each workspace shows its inbox on the dashboard. Choose Gmail, Outlook or your computer's mail app in Settings. Your personal email is entered in Settings so it isn't stored in the code.
- **Files in every workspace**, with two sections:
  - **Documents**: PDFs, Word files, spreadsheets, scans. Shown as a list.
  - **Media**: photos, videos and audio. Shown as a picture grid.
  - Drag and drop to upload, sort into folders (in Dispute Hub Blue, your client names are suggested as folders), search, preview, rename, move, and **Download all** as a zip.
  - Files are stored in this browser's IndexedDB and are not in the Settings backup. Use **Download all** to keep copies.
- **Pennstate Team Reports**: a live dashboard on claude.ai that reads the team's EODs from Slack each time it opens:
  - **Dispute team** (#ph-ph-dispute-team-ph-ph): the EOD summary for the previous workday per disputer, and the **Weekly EOD Audit** in the same layout as the audit workbooks: week totals per disputer and team, the daily summary (one row per EOD, target 15 completed per shift), clients flagged 0 deletions, and a week-by-week history that starts from the audited weeks of Nov 16, Nov 23 and Nov 30, 2026. Each client is sorted as processed, blocked (CS fix needed), ready / next shift, onboarding, on hold, not due yet, no outcome or other. Verified in DisputeFox / Dispute Engine stays a manual check.
  - **Customer support** (V2 Credit Coaches Dept): each coach's hours, reach outs, real conversations and talk time for the previous workday, their outcome counts, and weekly totals.
  - Open it from **Tools & links** in the Pennstate workspace. It uses your own Slack connection on claude.ai.
- **WhatsApp (CantquitChris)**: a daily update of your WhatsApp conversations with Chris and A Vision of Home, covering 12 PM to 12 PM Philippine time:
  - WhatsApp doesn't let other apps read your chats, so Raven works from WhatsApp's own **Export chat** files (.txt or .zip, iPhone or Android). Import them in the WhatsApp tab; importing a chat again only adds the new messages.
  - WhatsApp Channels can't be exported: copy new channel posts and paste them in **Paste messages**.
  - After 12 PM PH, Raven writes the update by itself when it's open (with your API key it's a written summary: what Chris said and asked, A Vision of Home updates, your to-dos, and what's still open). **What's new since 12 PM** catches you up mid-day, and **Remind me at 12 PM** shows a notification while Raven is open.
  - Ask Raven in CantquitChris knows the latest update, so you can ask things like "What did Chris ask me to do today?".
  - Messages are kept in this browser for 60 days.
- **Tools & links**: add, edit or remove the tools you use for each workspace
- **Ask Raven**: a chat that knows which workspace you're in and sees your open tasks, notes, hours and (in Personal) your habits

## Sending email from Raven (Gmail)

Connect the Gmail or Google Workspace account you send from (for example team@frontervirtual.com). Raven then sends campaigns and one-to-one emails itself, and picks up replies from your leads into their records. Replies that ask to unsubscribe turn that lead's emails off.

One-time setup (about 5 minutes, free), signed in to Google as the account you'll send from:

1. Open console.cloud.google.com and create a project (name it Raven).
2. Go to **APIs & Services → Library**, search for **Gmail API** and click **Enable**.
3. Go to **Google Auth Platform** (or **OAuth consent screen**) and click **Get started**. App name: Raven. Audience: **Internal** if you use a Google Workspace address like @frontervirtual.com (only your team can use it, and no Google review is needed). For a personal Gmail choose **External**, then add your own address under **Test users**.
4. Go to **Clients → Create client**, choose **Web application**, and under **Authorized JavaScript origins** add your Raven address, for example https://your-raven.netlify.app (no slash at the end). Click **Create** and copy the **Client ID**.
5. In Raven, go to **Dispute Hub Blue → CRM → Email marketing**, open **Gmail setup**, paste it into **Google client ID** and Save.
6. In **CRM → Email marketing**, click **Connect Gmail** and allow both permissions (send email, and view email so Raven can find replies).

Keep the same Raven address: always use the official address (see **Publishing Raven** below), and add it to your OAuth client's Authorized JavaScript origins, or Google won't recognise it. Google's sign-in lasts about an hour; after that, click **Connect Gmail** again (it's one click).

Sending limits: Google Workspace sends about 2,000 emails a day, personal Gmail about 500. Raven sends about 50 a minute, shows its progress, can be stopped, and remembers who already got each campaign, so a big list can go out over several days. For very large lists, an email marketing service is gentler on your sender reputation.

## Publishing Raven

The official Raven is **https://julieannvirtual-commits.github.io/Raven/** (GitHub Pages). It updates by itself a few minutes after each change on GitHub. Settings shows the version (for example *Raven version: Dec 22, 2026 · with sync*).

The old Netlify address (stalwart-rugelach-cd0a93.netlify.app) is retired. It shows a *Raven has moved* page from `retired-netlify/`. If that browser still has Raven data saved there, the page offers a download first, which you can load in the official Raven with **Settings → Restore backup**.

## Sync across devices (Google Drive)

Click **☁ Sync devices** in the sidebar → **Turn on sync** and sign in with Google. Raven keeps one private copy of its data in a hidden app folder in your own Google Drive, so the MacBook, iMac, phone and any browser show the same leads, pipeline, campaigns, tasks and notes. Not synced: the Anthropic key and the files in each workspace's Files tab.

- Every browser at the official address asks to turn sync on until it is.
- Google's sign-in lasts about an hour. The next click after that reconnects by itself (a Google window may flash open and close).
- An empty browser never replaces data that has leads. If two devices both changed while offline, Raven asks: **Combine both** (recommended), Google Drive's copy, or this browser's. Whatever isn't kept is saved as a backup, in the browser and on Drive (the last 10).

One-time Google setup, in the same Google Cloud project as Gmail: **APIs & Services → Library → Google Drive API → Enable**, and in **Credentials → your OAuth client → Authorized JavaScript origins** add `https://julieannvirtual-commits.github.io`.

## Getting started

Open `index.html` through any static web server. You can also publish the folder with GitHub Pages: **Settings → Pages → Deploy from branch**.

To turn Raven on, open **⚙ Settings** and paste an Anthropic API key from console.anthropic.com. The key is stored only in your browser and is sent only to Anthropic. Use the app on your own devices.

## On your phone

Raven works on phones and installs to your home screen like an app. It has a compact top bar with your workspace badges, swipeable tabs, and it opens even without a connection. It needs to be on an https address first (GitHub Pages, Netlify or Cloudflare Pages all work):

- **iPhone (Safari)**: open Raven, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome)**: open Raven, tap **⋮**, then **Install app** (or **Add to Home screen**).

Your phone keeps its own copy of your data. To bring your desktop data over, use **Settings → Back up data** on the computer and **Restore backup** on the phone, then paste your API key in Settings on the phone.

## Your data

Everything is saved in your browser's local storage. Use **Settings → Back up data** to download a backup (it never includes your API key or your files), and **Restore backup** to load it on another device.
