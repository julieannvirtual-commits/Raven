// Local checks for the CantquitChris scripts, with a pretend Gmail and a pretend Claude API.
// Nothing here reaches Google, Anthropic or any mailbox.
// Run from the repository root: node --test automations/cantquitchris/tests/assistant.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ME = 'admin@cantquitchris.com';
const START = Date.parse('2026-01-05T09:00:00Z');
const MIN = 60 * 1000;
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SOURCE = { assistant: read('ai-assistant.gs'), auto: read('auto-reply.gs') };

const answer = ({ escalate = 'no', reason = 'none', reply = 'Hi there,\n\nHere is help.\n\nRaven' } = {}) => ({
  code: 200,
  body: { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: `<escalate>${escalate}</escalate>\n<reason>${reason}</reason>\n<reply>\n${reply}\n</reply>` }] },
});

function mailbox() {
  const box = { now: START, threads: [], labels: new Set(), sent: [], drafts: [], seq: 0, replyError: null };
  box.add = (thread, o) => {
    const id = 'm' + ++box.seq;
    const date = new Date(o.at || box.now);
    const msg = {
      raw: o,
      getId: () => id,
      getDate: () => date,
      getFrom: () => o.from,
      getTo: () => o.to || ME,
      getCc: () => o.cc || '',
      getReplyTo: () => o.replyTo || o.from,
      getSubject: () => o.subject || thread.subject,
      getPlainBody: () => (o.body === undefined ? 'Hello, I need help.' : o.body),
      isDraft: () => !!o.draft,
      getHeader: (n) => (o.headers || {})[n] || '',
      reply: (text, opts) => {
        if (box.replyError) throw new Error(box.replyError);
        box.sent.push({ thread, text, opts, to: o.replyTo || o.from });
        box.add(thread, { from: `${opts.name} <${ME}>`, to: o.from, body: text });
      },
      createDraftReply: (text, opts) => {
        box.drafts.push({ thread, text, opts });
        box.add(thread, { from: `${opts.name} <${ME}>`, to: o.from, body: text, draft: true });
      },
    };
    thread.msgs.push(msg);
    return msg;
  };
  box.mail = (o) => {
    const thread = { id: 't' + ++box.seq, subject: o.subject, msgs: [], labels: new Set() };
    Object.assign(thread, {
      getId: () => thread.id,
      getMessages: () => [...thread.msgs],
      getFirstMessageSubject: () => thread.subject,
      getLabels: () => [...thread.labels].map((n) => ({ getName: () => n })),
      addLabel: (l) => { thread.labels.add(l.getName()); return thread; },
    });
    box.add(thread, o);
    box.threads.unshift(thread);
    return thread;
  };
  // Enough of Gmail search for the two queries the scripts use.
  box.search = (q, from, max) => {
    const days = Number(q.match(/newer_than:(\d+)d/)[1]);
    const notLabel = (q.match(/-label:"([^"]+)"/) || [])[1];
    const tag = (q.match(/subject:"([^"]+)"/) || [])[1];
    const label = (q.match(/OR label:"([^"]+)"/) || [])[1];
    return box.threads
      .filter((t) => t.msgs.some((m) => !m.getFrom().includes(ME) && box.now - m.getDate() < days * 24 * 60 * MIN))
      .filter((t) => !notLabel || !t.labels.has(notLabel))
      .filter((t) => !tag || t.subject.toLowerCase().includes(tag.toLowerCase()) || t.labels.has(label))
      .sort((a, b) => b.msgs.at(-1).getDate() - a.msgs.at(-1).getDate())
      .slice(from, from + max);
  };
  return box;
}

// Loads one script as its own Apps Script project: own properties, triggers and lock, shared mailbox.
function project(box, source, { props = {}, edit = (s) => s } = {}) {
  const p = { props: { ...props }, triggers: [], calls: [], logs: [], api: () => answer(), lockFree: true };
  class FakeDate extends Date {
    constructor(...a) { super(...(a.length ? a : [box.now])); }
    static now() { return box.now; }
  }
  const log = (...a) => p.logs.push(a.join(' '));
  const ctx = {
    Date: FakeDate,
    console: { log, error: log, warn: log },
    Logger: { log },
    Session: { getEffectiveUser: () => ({ getEmail: () => ME }) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in p.props ? p.props[k] : null),
      setProperty: (k, v) => { if (v.length > 9 * 1024) throw new Error('Argument too large: value'); p.props[k] = v; },
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => p.lockFree, releaseLock: () => {} }) },
    ScriptApp: {
      getProjectTriggers: () => [...p.triggers],
      deleteTrigger: (t) => { p.triggers = p.triggers.filter((x) => x !== t); },
      newTrigger: (fn) => ({ timeBased: () => ({ everyMinutes: (n) => ({ create: () => p.triggers.push({ minutes: n, getHandlerFunction: () => fn }) }) }) }),
    },
    GmailApp: {
      search: box.search,
      getUserLabelByName: (n) => (box.labels.has(n) ? { getName: () => n } : null),
      createLabel: (n) => { box.labels.add(n); return { getName: () => n }; },
      sendEmail: () => { throw new Error('sendEmail must not be used in these tests'); },
    },
    UrlFetchApp: { fetch: (url, opts) => {
      const call = { url, headers: opts.headers, payload: JSON.parse(opts.payload) };
      p.calls.push(call);
      const r = p.api(call);
      return { getResponseCode: () => r.code, getContentText: () => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) };
    } },
  };
  vm.createContext(ctx);
  vm.runInContext(edit(source), ctx);
  p.run = (fn) => vm.runInContext(fn + '()', ctx);
  return p;
}

function assistant(o = {}) {
  const box = mailbox();
  const p = project(box, SOURCE.assistant, { props: { ANTHROPIC_API_KEY: 'test-key' }, ...o });
  p.run('assistantSetup');
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { box.now += 5 * MIN; try { p.run('assistantCheck'); } catch (e) { p.lastError = e; } } };
  return { box, p, tick };
}
const HELP = { from: 'Maria Lopez <maria@example.com>', subject: "CQC Support - can't log in" };
const has = (t, l) => t.labels.has(l);
const NEEDS = 'CQC needs Julie';

test('answers a tagged email once, in the thread, and labels it', () => {
  const { box, tick } = assistant();
  const t = box.mail(HELP);
  tick(5);
  assert.equal(box.sent.length, 1);
  assert.equal(box.sent[0].thread, t);
  assert.ok(has(t, 'CQC assistant'));
  assert.ok(!has(t, NEEDS));
});

test('keeps the conversation going, one reply per message', () => {
  const { box, tick } = assistant();
  const t = box.mail(HELP);
  tick(2);
  box.add(t, { from: HELP.from, body: 'Thanks, one more question.' });
  tick(3);
  assert.equal(box.sent.length, 2);
});

test('answers Re: and Fwd: versions of the tag, ignores untagged mail', () => {
  const { box, tick } = assistant();
  box.mail({ ...HELP, subject: 'Re: Fwd: cqc support - hi' });
  box.mail({ ...HELP, subject: 'Question about CQC Support' });
  box.mail({ ...HELP, subject: 'Hello' });
  tick();
  assert.equal(box.sent.length, 1);
});

for (const [name, mail] of Object.entries({
  'no-reply sender': { from: 'no-reply@shop.com' },
  'mailer-daemon': { from: 'Mail Delivery <mailer-daemon@googlemail.com>' },
  'notifications sender': { from: 'notifications@github.com' },
  'mailing list (List-Unsubscribe)': { headers: { 'List-Unsubscribe': '<mailto:x@y.z>' } },
  'mailing list (List-Id)': { headers: { 'List-Id': 'x' } },
  'bulk mail (Precedence)': { headers: { Precedence: 'bulk' } },
  'automatic reply (Auto-Submitted)': { headers: { 'Auto-Submitted': 'auto-replied' } },
  'own domain': { from: 'Someone <someone@cantquitchris.com>' },
  'own domain in capitals': { from: 'Someone <Someone@CantQuitChris.com>' },
  'the inbox itself': { from: ME },
  'sent to Chris': { to: 'Chris <Chris@cantquitchris.com>' },
  'sent to admin and Chris': { to: `${ME}, chris@cantquitchris.com` },
  'copied to Chris': { cc: 'chris@cantquitchris.com' },
  'replies would go to Chris': { replyTo: 'chris@cantquitchris.com' },
  'replies would go to a no-reply address': { replyTo: 'no-reply@shop.com' },
  'arrived before setup': { at: START - MIN },
})) {
  test('skips: ' + name, () => {
    const { box, p, tick } = assistant();
    box.mail({ ...HELP, ...mail });
    tick(2);
    assert.equal(box.sent.length, 0);
    assert.equal(p.calls.length, 0);
  });
}

test('a normal Auto-Submitted: no header is not treated as automatic', () => {
  const { box, tick } = assistant();
  box.mail({ ...HELP, headers: { 'Auto-Submitted': 'no' } });
  tick();
  assert.equal(box.sent.length, 1);
});

test('reads the real address when the display name contains another one', () => {
  const { box, tick } = assistant();
  box.mail({ ...HELP, from: '"Maria <maria@cantquitchris.com>" <maria@example.com>' });
  tick();
  assert.equal(box.sent.length, 1);
});

test('hand-off: sends the holding reply and labels the thread for Julie', () => {
  const { box, p, tick } = assistant();
  p.api = () => answer({ escalate: 'yes', reason: 'refund' });
  const t = box.mail(HELP);
  tick();
  assert.equal(box.sent.length, 1);
  assert.ok(has(t, NEEDS));
});

test('hand-off: stays quiet afterwards, also once Julie has answered, until the label is removed', () => {
  const { box, p, tick } = assistant();
  p.api = () => answer({ escalate: 'yes' });
  const t = box.mail(HELP);
  tick();
  box.add(t, { from: HELP.from, body: 'Any news?' });
  tick(2);
  box.add(t, { from: `Julie Ann <${ME}>`, body: 'I am on it.' });
  tick();
  box.add(t, { from: HELP.from, body: 'Thank you Julie' });
  tick(2);
  assert.equal(box.sent.length, 1);
  p.api = () => answer();
  t.labels.delete(NEEDS);
  tick(2);
  assert.equal(box.sent.length, 2);
});

test('hand-off: a missing or unclear escalate line counts as yes', () => {
  const { box, p, tick } = assistant();
  p.api = () => ({ code: 200, body: { stop_reason: 'end_turn', content: [{ type: 'text', text: '<reply>Hello</reply>' }] } });
  const t = box.mail(HELP);
  tick();
  assert.ok(has(t, NEEDS));
});

test('declined by Claude: no reply, labelled for Julie, not asked again', () => {
  const { box, p, tick } = assistant();
  p.api = () => ({ code: 200, body: { stop_reason: 'refusal', content: [] } });
  const t = box.mail(HELP);
  tick(3);
  assert.equal(box.sent.length, 0);
  assert.equal(p.calls.length, 1);
  assert.ok(has(t, NEEDS));
});

for (const [name, r] of Object.entries({
  '401 bad key': { code: 401, body: { error: { message: 'invalid x-api-key' } } },
  '429 rate limit': { code: 429, body: { error: { message: 'rate limited' } } },
  '529 overloaded': { code: 529, body: { error: { message: 'overloaded' } } },
  '502 with an HTML page': { code: 502, body: '<html>Bad gateway</html>' },
  'cut-off answer': { code: 200, body: { stop_reason: 'max_tokens', content: [{ type: 'text', text: '<escalate>no</escalate><reply>Hi' }] } },
})) {
  test(`API error (${name}): sends nothing, then answers once when it recovers`, () => {
    const { box, p, tick } = assistant();
    p.api = () => r;
    box.mail(HELP);
    tick(2);
    assert.equal(box.sent.length, 0);
    assert.ok(p.logs.some((l) => l.includes(String(r.code === 200 ? 'max_tokens' : r.code))), 'the log names the problem');
    p.api = () => answer();
    tick(3);
    assert.equal(box.sent.length, 1);
  });
}

test('API errors that go on: hands the email to Julie and stops paying for retries', () => {
  const { box, p, tick } = assistant();
  p.api = () => ({ code: 401, body: { error: { message: 'invalid x-api-key' } } });
  const t = box.mail(HELP);
  tick(30);
  assert.equal(box.sent.length, 0);
  assert.ok(has(t, NEEDS));
  assert.ok(p.calls.length <= 6, `${p.calls.length} calls`);
  assert.match(String(p.lastError), /401/, 'the run fails, so Google emails a failure notice');
});

test('one failing email does not hold up the others', () => {
  const { box, p, tick } = assistant();
  p.api = (c) => (c.payload.messages[0].content.includes('POISON') ? { code: 500, body: '{}' } : answer());
  box.mail(HELP);
  box.mail({ ...HELP, body: 'POISON' });
  tick();
  assert.equal(box.sent.length, 1);
});

test('Gmail refuses to send: labelled for Julie, others still answered, no repeat', () => {
  const { box, p, tick } = assistant();
  const t = box.mail(HELP);
  box.replyError = 'Service invoked too many times for one day: email.';
  tick();
  box.replyError = null;
  tick(3);
  assert.equal(p.calls.length, 1);
  assert.equal(box.sent.length, 0);
  assert.ok(has(t, NEEDS));
});

test('no double reply: a second run that overlaps does nothing', () => {
  const { box, p, tick } = assistant();
  box.mail(HELP);
  p.lockFree = false;
  tick();
  assert.equal(p.calls.length, 0);
  p.lockFree = true;
  tick();
  assert.equal(box.sent.length, 1);
});

test('no double reply: a run killed right after sending has already saved what it answered', () => {
  const { box, p, tick } = assistant();
  box.mail({ ...HELP, body: 'first' });
  box.mail({ ...HELP, body: 'second' });
  let saved;
  p.api = () => { if (p.calls.length === 2) saved = p.props.ASSISTANT_HANDLED || ''; return answer(); };
  tick();
  const answered = box.sent[0].thread;
  assert.ok(saved.includes(answered.msgs[0].getId()));
});

test('draft mode: one draft per message, nothing sent, unsent drafts not shown to Claude as sent', () => {
  const { box, p, tick } = assistant({ edit: (s) => s.replace("const MODE = 'send'", "const MODE = 'draft'") });
  p.api = () => answer({ reply: 'DRAFT TEXT' });
  const t = box.mail(HELP);
  tick(3);
  assert.equal(box.drafts.length, 1);
  assert.equal(box.sent.length, 0);
  box.add(t, { from: HELP.from, body: 'More details' });
  tick(3);
  assert.equal(box.drafts.length, 2);
  assert.ok(!p.calls.at(-1).payload.messages[0].content.includes('DRAFT TEXT'));
});

test('stops an endless back-and-forth with another robot', () => {
  const { box, tick } = assistant();
  const t = box.mail(HELP);
  for (let i = 0; i < 40; i++) {
    tick();
    if (t.msgs.at(-1).getFrom().includes(ME)) box.add(t, { from: HELP.from, body: 'Automatic answer' });
  }
  assert.ok(box.sent.length <= 10, `${box.sent.length} replies`);
  assert.ok(has(t, NEEDS));
});

test('a busy few days do not overflow what the script can remember', () => {
  const { box, p, tick } = assistant();
  for (let i = 0; i < 400; i++) {
    const t = box.mail({ ...HELP, body: 'n' + i });
    t.id = '18f0c0ffee' + String(100000 + i);
    if (i % 20 === 19) tick();
  }
  tick(2);
  assert.equal(box.sent.length, 400);
  assert.equal(p.lastError, undefined);
});

test('an answer typed under the quoted email still reaches Claude', () => {
  const { box, p, tick } = assistant();
  box.mail({ ...HELP, body: 'On Mon, Jan 5, 2026 at 9:00 AM Raven <admin@cantquitchris.com> wrote:\n> Which step?\n\nThe password step.' });
  box.mail({ ...HELP, body: 'Hi,\nOn Mon, Jan 5, 2026 at 9:00 AM Raven <admin@cantquitchris.com> wrote:\n> Which step?\n\nThe invite step.' });
  tick();
  const seen = p.calls.map((c) => c.payload.messages[0].content).join('\n');
  assert.ok(seen.includes('The password step.'));
  assert.ok(seen.includes('The invite step.'));
  assert.ok(!seen.includes('> Which step?'));
});

test('signature and request: right wording, no job title, key only from Script Properties', () => {
  const { box, p, tick } = assistant();
  box.mail(HELP);
  tick();
  const c = p.calls[0];
  assert.equal(c.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(c.headers['x-api-key'], 'test-key');
  assert.ok(c.payload.system.includes('\nRaven\nAI assistant to Julie Ann\nCantquitChris | A Vision of Home\n'));
  assert.ok(!/sk-ant-/.test(SOURCE.assistant + SOURCE.auto + read('README.md')));
});

test('assistantTest writes to the log, sends nothing, and works before assistantSetup', () => {
  const box = mailbox();
  const p = project(box, SOURCE.assistant, { props: { ANTHROPIC_API_KEY: 'test-key' } });
  p.run('assistantTest');
  assert.match(p.logs.join('\n'), /Here is help/);
  assert.equal(box.sent.length + box.drafts.length, 0);
});

test('without a key, assistantTest and assistantSetup say so in plain words and nothing is switched on', () => {
  const box = mailbox();
  const p = project(box, SOURCE.assistant);
  assert.throws(() => p.run('assistantTest'), /ANTHROPIC_API_KEY/);
  assert.throws(() => p.run('assistantSetup'), /ANTHROPIC_API_KEY/);
  assert.equal(p.calls.length, 0);
  assert.equal(p.triggers.length, 0);
});

test('assistantSetup twice leaves one 5-minute trigger; assistantTurnOff removes it', () => {
  const { p } = assistant();
  p.run('assistantSetup');
  assert.deepEqual(p.triggers.map((t) => t.minutes), [5]);
  p.run('assistantTurnOff');
  assert.equal(p.triggers.length, 0);
});

test('with auto-reply.gs also installed, each email gets one reply from the right script', () => {
  for (const order of [['auto', 'ai'], ['ai', 'auto']]) {
    const { box, p } = assistant();
    const auto = project(box, SOURCE.auto);
    auto.run('setup');
    const tagged = box.mail(HELP);
    const plain = box.mail({ from: 'Sam <sam@example.com>', subject: 'Hello' });
    const byHand = box.mail({ from: 'Lee <lee@example.com>', subject: 'No tag, labelled by Julie' });
    byHand.labels.add('CQC assistant');
    const toChris = box.mail({ ...HELP, cc: 'chris@cantquitchris.com' });
    for (let i = 0; i < 4; i++) {
      box.now += 5 * MIN;
      for (const who of order) (who === 'ai' ? p.run('assistantCheck') : auto.run('autoReply'));
    }
    const by = (t) => box.sent.filter((s) => s.thread === t).map((s) => s.opts.name);
    assert.deepEqual(by(tagged), ['Raven at CantquitChris']);
    assert.deepEqual(by(plain), ['CantquitChris']);
    assert.deepEqual(by(byHand), ['Raven at CantquitChris']);
    assert.deepEqual(by(toChris), []);
  }
});

test('README names only functions that exist, and puts assistantTest before assistantSetup', () => {
  const readme = read('README.md');
  const section = readme.slice(readme.indexOf('# AI assistant'));
  const named = [...readme.matchAll(/\*\*(assistant\w+|setup|turnOff|sendTestToMyself)\*\*/g)].map((m) => m[1]);
  for (const fn of new Set(named)) assert.match(SOURCE.assistant + SOURCE.auto, new RegExp(`function ${fn}\\(`));
  assert.ok(section.indexOf('**assistantTest**') > 0);
  assert.ok(section.indexOf('**assistantTest**') < section.indexOf('**assistantSetup**'));
});
