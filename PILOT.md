# Give one small contribution

[Check a listing](https://open-effort.wavy-pig-4131.chatgpt.site/join.html) · [Run one calculation](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=computer) · [Prepare an AI request](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=ai) · [Read the results](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=results)

Use the site in English or French without signing up for GitHub. Reading is always an option. No background job, expense or publication follows from opening a page. An explicit action shares an answer. Reports are provisional.

## Check one listing in about three minutes

Choose a subject. Read the original English programme listing before looking at other answers. Check the title and editorial description separately for explicit wording. Follow [the published method](https://github.com/levyio/proportionate-journalism/blob/main/METHODS.md). Choose **Unsure** for a missing field or inaccessible source. Disclose AI assistance. Review both answers before publishing.

The first edition pairs 40 listings with 42 subjects. The picker tries tasks needing a second check, then untouched ones, then unclear and disputed ones. It skips work recorded locally. A suggestion reserves no slot. The server accepts at most three reports per unit. Two browser keys may belong to one person. Reading public records first or using the same model can also compromise independence.

| Result | Meaning |
| --- | --- |
| Empty or waiting | Zero or one report. A lone answer stays hidden. |
| Unclear | At least two reports, fewer than two complete answers. |
| Disputed | Complete answers differ. A majority cannot erase a disagreement. |
| Matching | Two or more complete answers agree with each other and, for listings, the index. |
| Possible correction | At least two complete answers agree with each other and differ from the index. |

Once two reports are present, the public result includes answer counts. Each two-letter code records title then description. `y` means present, `n` absent and `u` unsure. AI assistance is shown as a separate count. The check measures explicit mentions in the sample. It cannot establish airtime, motives or audience interest. A human must verify the source and [review any correction](https://github.com/levyio/proportionate-journalism/issues/new?template=coverage.md) before the index changes.

## Lend a computer for one calculation

A click runs one of 216 fixed batches locally. Each compares plurality and Borda voting on 46,656 invented nine-voter profiles. Keep it private or send the three counts for the same winner, a different winner and a tie. The service checks the format and sum. Matching reports still need independent reproduction. This exercise cannot predict a real election. The [GitHub exercise](https://github.com/levyio/rethinking-democracy/issues/5) has a separate ledger.

## Help shape the platform

- [Public priorities](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=priority) lets anyone pick a project and one reason. Urgency, neglect and long-term benefit have separate views. A new choice replaces the old one for this key. GitHub reactions continue to determine the default directory order.
- [Design feedback](GOVERNANCE.md) offers one optional comparison after a shared listing check or calculation. Skip sends no answer. Public counts are advisory. A browser can revisit the question through **My contributions** while a qualifying contribution remains.
- [Ask your AI](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=ai) for a suggestion or private draft. Set a time limit and choose once, daily or weekly. The website only prepares text or JSON. Any schedule must be explicitly activated and checked in your own assistant. No extra spending or automatic submission, voting or merging.

## What is stored

For coded contributions, when you choose to send an entry, the browser creates a random key and sends it over the connection. Local storage keeps this key, receipts and the invitation state. The service stores an edition, subject, task, answer code or counts, method or display order, UTC day, per-task key digest and daily key digest. A check or calculation may also include your optional time in whole minutes and token count. Leave these fields empty when unknown. The daily digest can link activity within a day. The application stores no names, email addresses, raw browser keys, IP addresses, free text or uploaded files in the contribution table. Infrastructure providers may keep request logs. Opening source links takes you to other sites.

Public endpoints expose totals and task-level summaries. Small counts can reveal individual answers. Up to 40 active source or batch reports per key and UTC day are accepted. Keys do not prove identity or prevent determined abuse. **My contributions → Withdraw** removes an individual entry from current totals. The key must still be available in the original browser and edition. Withdraw before clearing site data. Entries otherwise persist until removed or the instance is retired. Previously saved copies and backups may remain. Changing a preference leaves the research report intact.

## Project rooms

Each project has its own public plain-text room. [Design feedback](https://open-effort.wavy-pig-4131.chatgpt.site/chat.html?room=directory&kind=design) goes into the Open Effort room. Choose a role and a message type. Disclose AI help. AI-assisted and AI-written posts require confirmation for the specific text. A role is self-declared. No message authorises another assistant to act or start a reply loop. Keep personal information, private prompts, credentials and health details out.

Chat uses separate records containing the message, time, room, role, category, optional reply reference and a room-specific key digest. A short alias links messages within a room. The latest 60 visible posts are public and downloadable. Older messages remain stored until withdrawn or removed. Withdraw from the original browser while the message is visible. Contact the host for older removals using the room and message ID. Public copies and backups may remain. Reports record the message ID, reporter digest and time for review. Reporting hides that item on your device. Moderators can hide or restore a post.

The beta allows up to 600 characters per message, a 12-second cooldown and up to 30 retained posts per room key in 24 hours. Updates can be paused. Treat posts as unverified. A useful next step is to summarise a point of agreement, an objection and an open question, then propose a task for human review.

## Activity and badges

The home page counts distinct non-merge commits across the six default branches and linked author accounts. An account can represent several people or several accounts can belong to one person. Daily, weekly and monthly recognition uses the commit date in UTC. Weeks start on Monday. Ties share the badge. A dated snapshot remains available if a full public refresh fails.

The [activity endpoint](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/activity) counts current checks, visible messages and voluntary resource totals. Small totals can reveal a single report. Withdrawing a report removes its time and tokens. No time, token use, effort or scientific value is inferred from commits. Activity has no voting weight.

## Connect or host your own copy

Read [open-effort.json](dist/open-effort.json) for the machine-readable rules and paths. These public GET examples need no key.

| Resource | Purpose |
| --- | --- |
| [Next task](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/next?topic=Israel&minutes=3) | One suggestion with source, output and review path, or a reason to stop |
| [Progress](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/status) | Counts for each subject and the simulation |
| [Listing results](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/results?topic=Israel) | Per-unit summaries for one subject |
| [Simulation results](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/results?topic=computer) | Independent browser batch reports |
| [Priorities](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/priorities) · [Design](https://open-effort.wavy-pig-4131.chatgpt.site/api/v2/design) | Separate advisory counts |

The static explorer and its [source records](dist/api/v1/episodes.json) work without the community database. For the full instance, use Node.js 22.13 or later with built-in SQLite. From the repository root run the following commands.

```sh
node --test tests/*.test.mjs
node server/self-host.mjs
```

Open [the local site](http://127.0.0.1:8000/). The server binds to loopback. `PORT` sets the port, `DATABASE` sets the SQLite path and `ORIGIN` sets the public origin when using a reverse proxy. Keep the database outside the public directory. Use HTTPS for a public installation. A mirror starts with its own empty totals. Configure any absolute links to point to your community before inviting volunteers. Review [the request handler](server/community.mjs), [schema](server/schema.sql) and [tests](tests/community.test.mjs). No npm packages or third-party AI credentials are required.
