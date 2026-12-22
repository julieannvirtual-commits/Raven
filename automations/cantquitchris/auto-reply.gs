/**
 * CantquitChris auto-reply (CQC only)
 *
 * Runs inside the Google account admin@cantquitchris.com, every 5 minutes, even when your computer is off.
 * When someone new emails CQC, it replies once in the same email thread, from admin@cantquitchris.com.
 *
 * It does NOT reply to:
 *   - newsletters, mailing lists and automatic emails (no-reply, notifications, bounces, calendar invites)
 *   - anyone at @cantquitchris.com (your own team)
 *   - the same person again within ONCE_PER_DAYS days
 *   - emails sent to an address in SKIP_TO (for now chris@cantquitchris.com)
 *   - emails that arrived before you ran setup()
 *
 * Every thread it answers gets the Gmail label "CQC auto-replied", and it stays unread so you still see it.
 *
 * To install: see README.md in this folder. In short: paste this into script.google.com while signed in
 * as admin@cantquitchris.com, edit the message below, run sendTestToMyself(), then run setup() once.
 */

// ---------- Edit these ----------

const FROM_NAME = 'CantquitChris';

// The reply. Keep {first_name}: it becomes the sender's first name, or "there" if Gmail doesn't know it.
// Edit the wording and the promise of when you'll reply so it matches what CQC can keep.
const MESSAGE = `Hi {first_name},

Thank you for reaching out to CantquitChris! We received your message and will get back to you as soon as we can, usually within one business day.

Warmly,
The CantquitChris team`;

const ONCE_PER_DAYS = 7; // reply to the same person at most once in this many days
const OWN_DOMAIN = 'cantquitchris.com'; // team emails are never auto-replied
const LABEL = 'CQC auto-replied';

// Emails sent to these addresses never get the auto-reply (for now: Chris's own address).
// To include one again, delete it from the list and Save.
const SKIP_TO = ['chris@cantquitchris.com'];

// Emails whose subject starts with this are left to the AI assistant (ai-assistant.gs), if you install it.
const ASSISTANT_TAG = 'CQC Support';
const ASSISTANT_LABEL = 'CQC assistant'; // threads the assistant is already in

// ---------- No need to edit below ----------

const SKIP_FROM = /(no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?@|bounce|newsletter|calendar-notification|invitations?@)/i;

function autoReply() {
  const props = PropertiesService.getScriptProperties();
  const start = Number(props.getProperty('START') || 0);
  if (!start) throw new Error('Run setup() once first.');
  const replied = JSON.parse(props.getProperty('REPLIED') || '{}');
  const me = Session.getEffectiveUser().getEmail().toLowerCase();
  const label = GmailApp.getUserLabelByName(LABEL) || GmailApp.createLabel(LABEL);
  const now = Date.now();
  const gap = ONCE_PER_DAYS * 24 * 60 * 60 * 1000;

  const threads = GmailApp.search(`in:inbox newer_than:2d -label:"${LABEL}" -from:me`, 0, 50);
  for (const thread of threads) {
    const msgs = thread.getMessages();
    const m = msgs[msgs.length - 1];
    if (m.getDate().getTime() < start) continue;
    const fromRaw = m.getFrom();
    const from = (fromRaw.match(/<([^>]+)>/) || [, fromRaw])[1].trim().toLowerCase();
    if (!from || from === me || from.endsWith('@' + OWN_DOMAIN)) continue;
    if (SKIP_FROM.test(from) || isBulk(m)) { thread.addLabel(label); continue; }
    if (msgs.some((x) => x.getFrom().toLowerCase().includes(me))) continue; // you already answered in this thread
    if (ASSISTANT_TAG && new RegExp('^\\s*((re|fwd?|fw)\\s*:\\s*)*' + ASSISTANT_TAG, 'i').test(thread.getFirstMessageSubject())) continue;
    if (thread.getLabels().some((l) => l.getName() === ASSISTANT_LABEL)) continue;
    const to = (m.getTo() + ',' + m.getCc()).toLowerCase();
    if (SKIP_TO.some((a) => to.includes(a.toLowerCase()))) { thread.addLabel(label); continue; } // sent to a skipped address
    if (replied[from] && now - replied[from] < gap) { thread.addLabel(label); continue; }

    const name = (fromRaw.match(/^\s*"?([^"<@]+?)"?\s*</) || [])[1] || '';
    const first = name.trim().split(/\s+/)[0] || 'there';
    const text = MESSAGE.replace(/\{first_name\}/g, first);
    m.reply(text, { name: FROM_NAME, htmlBody: toHtml(text) });
    thread.addLabel(label);
    replied[from] = now;
  }
  // forget people older than the gap so the list stays small
  for (const k of Object.keys(replied)) if (now - replied[k] > gap) delete replied[k];
  props.setProperty('REPLIED', JSON.stringify(replied));
}

function isBulk(m) {
  const h = (n) => { try { return m.getHeader(n) || ''; } catch (e) { return ''; } };
  if (h('List-Unsubscribe') || h('List-Id')) return true;
  if (/bulk|list|junk/i.test(h('Precedence'))) return true;
  const auto = h('Auto-Submitted');
  if (auto && !/^no$/i.test(auto)) return true;
  if (/text\/calendar/i.test(h('Content-Type'))) return true;
  return false;
}

function toHtml(text) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' + esc.replace(/\n/g, '<br>') + '</div>';
}

// Run once: starts the 5-minute check. Only emails that arrive from now on get a reply.
function setup() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'autoReply').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoReply').timeBased().everyMinutes(5).create();
  PropertiesService.getScriptProperties().setProperty('START', String(Date.now()));
  if (!GmailApp.getUserLabelByName(LABEL)) GmailApp.createLabel(LABEL);
  Logger.log('Auto-reply is on. It checks every 5 minutes.');
}

// Run to stop the automation. Run setup() again to turn it back on.
function turnOff() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'autoReply').forEach((t) => ScriptApp.deleteTrigger(t));
  Logger.log('Auto-reply is off.');
}

// Sends the reply to admin@cantquitchris.com itself, so you can see how it looks before turning it on.
function sendTestToMyself() {
  const me = Session.getEffectiveUser().getEmail();
  const text = MESSAGE.replace(/\{first_name\}/g, 'Julie');
  GmailApp.sendEmail(me, 'Test: CantquitChris auto-reply', text, { name: FROM_NAME, htmlBody: toHtml(text) });
  Logger.log('Test sent to ' + me);
}
