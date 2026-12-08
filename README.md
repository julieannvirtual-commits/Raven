# Raven — Personal AI Assistant

An all-in-one portal for work and personal life. Switch between workspaces, clock in and out of each one, keep your tools linked in one place, and ask Raven (powered by Claude) for help with whatever you're working on.

## Workspaces

| Workspace | Colors | What's in it |
|---|---|---|
| **Personal** | White & gray | Daily rhythm: Bible & devotion, exercise & steps, sleep, read 1 chapter (with a 7-day view) |
| **Dispute Hub Blue** | Blue | Credit repair: a CRM (leads, pipeline, sales, email marketing), the team@ and disputehubblue@ inboxes, and links to the bureaus' dispute pages, AnnualCreditReport, CFPB |
| **Pennstate LLC** | Burgundy & black | Credit repair business, kept separate from Dispute Hub Blue. Links to the **Team Reports** dashboard, GHL (Data Command Center and Customer Support opportunities) and the team's Slack channels |
| **CantquitChris** (with Chris Townsend) | Black & gold | The admin@cantquitchris.com inbox and a link to Chris's system (set its address in **Tools & links**) |

Every workspace has its own tasks, notes, links, time log and Raven conversation.

## Features

- **Day and night themes** in Night Blue, Cream, Butter Yellow and Burgundy
- **Clock in and out** for each workspace. Clocking into one clocks you out of the other. Add missed entries by hand, add notes, and export a CSV timesheet.
- **CRM for Dispute Hub Blue**:
  - **Pipeline** board from New lead → Contacted → Consultation booked → Proposal sent → Signed client → Disputes in progress → Completed (or Lost). Drag cards between stages. Overdue follow-ups show in red.
  - **Leads** list with search, stage filter, CSV import and export.
  - **Sales**: totals this month and this year, open pipeline value, close rate, and a list of signed clients.
  - **Email marketing**: write a campaign (or have Raven draft it), choose who gets it, then open a personalized email for each person in your inbox, copy the list for BCC, or export it to an email marketing service. Only leads marked as opted in are included, and a footer with your mailing address and an unsubscribe line is added.
- **Email shortcuts**: each workspace shows its inbox on the dashboard. Choose Gmail, Outlook or your computer's mail app in Settings. Your personal email is entered in Settings so it isn't stored in the code.
- **Files in every workspace**, with two sections:
  - **Documents**: PDFs, Word files, spreadsheets, scans. Shown as a list.
  - **Media**: photos, videos and audio. Shown as a picture grid.
  - Drag and drop to upload, sort into folders (in Dispute Hub Blue, your client names are suggested as folders), search, preview, rename, move, and **Download all** as a zip.
  - Files are stored in this browser's IndexedDB and are not in the Settings backup. Use **Download all** to keep copies.
- **Pennstate Team Reports**: a live dashboard on claude.ai that reads the team's EODs from Slack each time it opens:
  - **Dispute team** (#ph-ph-dispute-team-ph-ph): the previous workday's scheduled and completed disputes, new clients, can't-process counts, client issues (docs/POA, CM billing, on hold, not due yet, 0 deletions), highlights and challenges, and weekly totals per processor.
  - **Customer support** (V2 Credit Coaches Dept): each coach's hours, reach outs, real conversations and talk time for the previous workday, their outcome counts, and weekly totals.
  - Open it from **Tools & links** in the Pennstate workspace. It uses your own Slack connection on claude.ai.
- **Tools & links**: add, edit or remove the tools you use for each workspace
- **Ask Raven**: a chat that knows which workspace you're in and sees your open tasks, notes, hours and (in Personal) your habits

## Getting started

Open `index.html` through any static web server. You can also publish the folder with GitHub Pages: **Settings → Pages → Deploy from branch**.

To turn Raven on, open **⚙ Settings** and paste an Anthropic API key from console.anthropic.com. The key is stored only in your browser and is sent only to Anthropic. Use the app on your own devices.

## Your data

Everything is saved in your browser's local storage. Use **Settings → Back up data** to download a backup (it never includes your API key or your files), and **Restore backup** to load it on another device.
