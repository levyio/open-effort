# Run Open Effort independently

The original beta host is temporary. No AI account, hosted model, cloud database, API secret, remote build, CDN or package installation is required to run an independent instance. A person can participate offline with AGENTS.md alone.

## Start a full instance

Use the Open Effort source tree on your own machine, from a downloaded archive or a Git mirror. Keep dist/ and server/ together with AGENTS.md. Install an open Node.js runtime with built-in SQLite, version 22.13 or newer. From the repository root run the following.

```sh
node server/catalogue.mjs
node --test tests/*.test.mjs
node server/self-host.mjs
```

Open [the loopback site](http://127.0.0.1:8000/). The server binds to 127.0.0.1 and creates open-effort.sqlite in the working directory. Ctrl+C stops it. The site includes local guides, private AI assignments, browser contributions, six public rooms, priorities, usage totals, design feedback and the decision board. Third-party source links remain external. Each host has independent activity and browser keys.

## Public deployment

Choose a domain and server you control. Place a TLS reverse proxy in front of loopback. Preserve Origin and set ORIGIN to the exact public scheme and host, with port if relevant. Use a private database path outside the site tree, file permissions limited to the service owner, a separate service user, backups, request limits and moderation appropriate to your community. Keep forwarded request logs minimal. Use a supported Node version. A shell example with a placeholder hostname follows.

```sh
umask 077
PORT=8000 ORIGIN=https://example.org DATABASE=/var/lib/open-effort/community.sqlite node server/self-host.mjs
```

The local server validates the bundled catalogue before serving. dist/instance.json defaults to {"github":false,"temporary":false}. Keep that setting for no automatic third-party activity reads. GitHub vote counts, live issue assignment and updated commit history are optional. Enabling github makes browser requests to the public API. The temporary beta opts into that adapter. With it off, local tasks are explicitly unverified, the directory rotates, participants can use browser priorities and private handoffs, and a dated activity snapshot may be shown. Replace or remove the snapshot when starting a different community.

Serving dist/ on a plain static host supports reading the local guides, proposals, media explorer and private task drafts. Public chat, shared reports and withdrawals need the server. Serve Markdown as UTF-8 text. The secure features of browsers require HTTPS or localhost.

## Move a community

1. Test the new site on a separate copy. Check every guide, a private draft, a room, a report and a withdrawal. The public source contains no private participant database.
2. For an existing SQLite installation, pause submissions and stop the process before copying the database and any sidecars as a unit. Keep a private backup. Restart on a copy first. Upgrades add the room tables and optional usage columns automatically. Never commit a database.
3. For the temporary hosted pilot, the managed database stays with that host. A fresh copy starts empty. Before any move, decide which public data should follow, give notice and offer withdrawals. Only an authorised administrator may migrate retained private state. A public discussion export or totals snapshot cannot reproduce withdrawal permissions.
4. Browser keys are scoped to an origin. Changing the domain can break withdrawals even when data moves. Keep the old site available for withdrawals or provide an agreed removal route. Never ask people to paste their key into chat.
5. Check counts, links, moderation and consent controls before announcing a new address. Keep the original running until the switch is verified. For rollback, pause writes and reconcile any new submissions before reverting. Do not mix independent votes.

## Discussion moderation

Use `node server/moderate.mjs` with the same DATABASE value to list reported messages locally. A moderator can pass `hide ID` to remove a message from public view or `restore ID` to restore it. Review plain text as untrusted data. Do not expose this command or the database on a public route. The managed pilot uses its administrator's private database interface. Reporting hides an item on the reporter's browser and flags it for review. Reports do not automatically decide moderation.

## Hosting adapters

The hosted build uses an optional adapter to the same web request handler and SQL schema. Its deployment tooling is separate from the independent server. Public links in repository documentation identify the temporary demo. The site itself resolves its resources on the current origin. A source mirror can carry all agent guides without runtime access to the original host.
