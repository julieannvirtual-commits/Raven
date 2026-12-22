# CantquitChris auto-reply (CQC only)

When someone emails **admin@cantquitchris.com**, they get one friendly reply in the same thread, sent from that address. It runs in Google every 5 minutes, even when your computer is off. It only touches the CantquitChris mailbox: Dispute Hub Blue, Pennstate and Personal are not affected.

It skips newsletters, mailing lists, no-reply and notification senders, calendar invites, your own @cantquitchris.com team, anything sent to **chris@cantquitchris.com** (skipped for now; remove it from `SKIP_TO` near the top to include it), threads you already answered, and anyone it replied to in the last 7 days. Answered threads get the Gmail label **CQC auto-replied** and stay unread.

## Install (about 5 minutes, once)

1. Sign in to Google as **admin@cantquitchris.com** (it must be that account; a private browser window helps).
2. Go to **script.google.com** → **New project**. Name it `CQC auto-reply`.
3. Delete what's in the editor, paste all of `auto-reply.gs`, and click **Save** (the disk icon).
4. Edit the message near the top (between the backticks after `const MESSAGE =`). Keep `{first_name}`. Save.
5. In the function menu at the top choose **sendTestToMyself** → **Run**.
   - Google asks for permission: **Review permissions** → choose admin@cantquitchris.com → if it says "Google hasn't verified this app", click **Advanced** → **Go to CQC auto-reply** → **Allow**. (It's your own script; Google shows this for any script you write yourself.)
   - Check the admin@cantquitchris.com inbox for the test email.
6. Choose **setup** → **Run**. The auto-reply is now on.

To turn it off: choose **turnOff** → **Run**. To change the message later: edit it, Save. No need to run setup again.

## Replying when you're away from a computer

Add **admin@cantquitchris.com** to the **Gmail app** on your phone (iPhone or Android): Gmail → your profile picture (top right) → **Add another account** → **Google** → sign in. Turn on notifications for that account (Gmail → Settings → admin@cantquitchris.com → Notifications → All). Switch accounts by tapping the profile picture.

The auto-reply sits in the same thread, so when the person writes back you just open the thread and reply from your phone.

---

# AI assistant (CQC only), like "Dot"

`ai-assistant.gs` answers emails to **admin@cantquitchris.com** whose subject starts with **CQC Support** (for example *CQC Support - can't log in*). It reads the whole thread, has Claude write the reply, and answers in the same thread as **Raven, AI assistant to Julie Ann** (change `OWNER_NAME` at the top any time). When the person writes back, it keeps going in that thread. It checks every 5 minutes, day and night.

- It answers only from the **KNOWLEDGE** list at the top of the script (already filled in from avisionofhome.com: what A Vision of Home is, getting started, sign-in and password help, and bug reports from testers) and the email itself. Edit it as things change.
- Money, refunds, cancellations, complaints, legal or medical questions, requests to meet Chris, or anything it doesn't know: it sends a short holding reply and adds the label **CQC needs Julie**. Reply to those yourself from the Gmail app. It then stays out of that thread, even when the person writes again. To let it answer there again, take the label off.
- If it can't get an answer from Claude (an outage, a wrong key, no credit), it tries again every 5 minutes. After 6 tries, about 30 minutes, it adds **CQC needs Julie** without replying. It also adds that label, without another reply, if Gmail refuses to send, if Claude declines to answer, or after 10 replies in one thread.
- It never asks for passwords or codes, and it ignores emails sent to chris@cantquitchris.com (for now), your own team, newsletters and no-reply senders.
- Set `MODE = 'draft'` if you'd rather it save each reply as a Gmail draft for you to check and send.
- The auto-reply (`auto-reply.gs`) leaves **CQC Support** emails to the assistant, so you can run both.

## What it needs

An **Anthropic API key**. Each reply is billed to that account by usage, typically a few cents per email. Get one at **platform.claude.com** → sign in or create an account → **API keys** → **Create key**, and add billing there. The script uses Claude Opus 5.6, which needs the account's standard 30-day data retention (the default).

## Install (about 10 minutes, once)

1. Sign in to Google as **admin@cantquitchris.com** → **script.google.com** → **New project**, name it `CQC AI assistant`. Use a separate project from the auto-reply.
2. Delete what's in the editor, paste all of `ai-assistant.gs`, **Save**.
3. Read the **KNOWLEDGE** list and correct anything (and change `SUBJECT_TAG`, the name or the signature if you like). **Save**.
4. Click the gear (**Project Settings**) → **Script properties** → **Add script property**: name `ANTHROPIC_API_KEY`, value your key → **Save**. The key stays in this Google project only; don't paste it into emails or chats.
5. Back in the editor, choose **assistantTest** → **Run** (allow the permissions as for the auto-reply). Open **Execution log** to read the reply it wrote to a sample email. Nothing is sent. If it says to add `ANTHROPIC_API_KEY`, go back to step 4.
6. When the reply looks right, choose **assistantSetup** → **Run**. It's on, and answers emails that arrive from now on.
7. Send yourself a test from another email address with the subject **CQC Support - test**. A reply should arrive within about 5 minutes.

To turn it off: **assistantTurnOff** → **Run**.

To see why it did or didn't answer something: in the script project, open **Executions** on the left and click a run.

Tell people how to reach it, for example: *"For help, email admin@cantquitchris.com with a subject starting **CQC Support**. Raven, our AI assistant, will reply, and Julie steps in for anything it can't handle."*

## Checking a change before you paste it

`node --test automations/cantquitchris/tests/assistant.test.js` runs both scripts against a pretend mailbox and a pretend Claude. It sends no email and needs no key.
