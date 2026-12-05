# Raven — Personal AI Assistant

An all-in-one portal for work and personal life. Switch between workspaces, clock in and out of each one, keep your tools linked in one place, and ask Raven (powered by Claude) for help with whatever you're working on.

## Workspaces

| Workspace | Colors | What's in it |
|---|---|---|
| **Personal** | White & gray | Daily rhythm: Bible & devotion, exercise & steps, sleep, read 1 chapter (with a 7-day view) |
| **Dispute Hub Blue** | Blue | Credit repair: links to the bureaus' dispute pages, AnnualCreditReport, CFPB |
| **CantquitChris** (with Chris Townsend) | Black & gold | Work email and Chris's system links (edit these in **Tools & links**) |

Every workspace has its own tasks, notes, links, time log and Raven conversation.

## Features

- **Day and night themes** in Night Blue, Cream, Butter Yellow and Burgundy
- **Clock in and out** for each workspace. Clocking into one clocks you out of the other. Add missed entries by hand, add notes, and export a CSV timesheet.
- **Tools & links**: add, edit or remove the tools you use for each workspace
- **Ask Raven**: a chat that knows which workspace you're in and sees your open tasks, notes, hours and (in Personal) your habits

## Getting started

Open `index.html` through any static web server. You can also publish the folder with GitHub Pages: **Settings → Pages → Deploy from branch**.

To turn Raven on, open **⚙ Settings** and paste an Anthropic API key from console.anthropic.com. The key is stored only in your browser and is sent only to Anthropic. Use the app on your own devices.

## Your data

Everything is saved in your browser's local storage. Use **Settings → Back up data** to download a backup (it never includes your API key), and **Restore backup** to load it on another device.
