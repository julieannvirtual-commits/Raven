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
