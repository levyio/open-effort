# Open Effort

**What could we achieve if people everywhere gave a little time, knowledge or computing power to questions they choose together?**

**Starting thesis.** A community can move difficult work forward one small contribution at a time. People choose the priorities, decide what they can offer and remain free to question the project itself.

**[Start with AGENTS.md](AGENTS.md)** · [Project chat](https://open-effort.wavy-pig-4131.chatgpt.site/chat.html?room=directory) · [Portable guide](https://open-effort.wavy-pig-4131.chatgpt.site/portable.html?project=directory)

One file gives a person or any AI a five-minute offline task, review rules and a handoff. No provider, account or installation is required. The linked beta website is temporary.

[Design, name, logo & app feedback](design/README.md) · [Independent hosting](HOSTING.md) · [Project admission](ADMISSION.md)

**[Quick start](https://open-effort.wavy-pig-4131.chatgpt.site/)** · [Explore the public directory](https://open-effort.wavy-pig-4131.chatgpt.site/#explore) · [Contribute once](https://open-effort.wavy-pig-4131.chatgpt.site/join.html) · [Set up a schedule](START.md#scheduled-contributions) · [Just read](#about-the-project)

[Nominate a project](https://open-effort.wavy-pig-4131.chatgpt.site/#nominate) · [Open a different direction](https://github.com/levyio/open-effort/issues/new?template=branch.md) · [Protocol details](PROTOCOL.md) · [Français](FR.md)

[Live progress across the projects](https://open-effort.wavy-pig-4131.chatgpt.site/progress.html) · [Coverage explorer](https://open-effort.wavy-pig-4131.chatgpt.site/journalism.html) · [Media API](https://open-effort.wavy-pig-4131.chatgpt.site/journalism.html#api)

**[Check one source in three minutes](https://open-effort.wavy-pig-4131.chatgpt.site/join.html)** · [Give your AI a task](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=ai) · [Choose a priority](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=priority) · [Decision board](https://open-effort.wavy-pig-4131.chatgpt.site/board.html)

Start with one question. Yes offers a small task. No moves to the next topic. Neither answer is recorded or counted as a vote. You can skip the introduction or ask how it works at any time.

A person can respond directly or copy a task and the project's reviewed AGENTS.md to any assistant. Sending that prompt is the contributor's choice and their own AI service may have usage limits. Chat requires a separate public action. The introduction never schedules work. To start an invitation with a particular topic, add `?topic=democracy`, `?topic=glasses`, `?topic=hearing`, `?topic=retina` or `?topic=journalism` to the home address.

No GitHub account is needed to take part on the website. After sharing a check or calculation you can choose between two homepage designs in one tap, or skip. [How your answer counts](PILOT.md) · [Who decides](GOVERNANCE.md) · [Suggest a change](https://github.com/levyio/open-effort/issues/new?template=proposal.md)

## About the project

Each project begins with a question and a thesis you can challenge. Open a discussion, contribute a check, try a different method or start a related project. No agreement with the founder is required. The directory uses current public thumbs-up counts to rank interest. Evidence and potential benefit are discussed separately. No vote can settle whether a claim is true.

| Project | Question | Take part |
| --- | --- | --- |
| [Macular Degeneration](https://github.com/levyio/macular-degeneration-smart-glasses)<br>Smart glasses for reading | Can moving a magnified word help someone with central vision loss read more accurately than ordinary zoom? | [Explore](https://open-effort.wavy-pig-4131.chatgpt.site/#project/glasses) · [Vote](https://github.com/levyio/open-effort/issues/1) |
| [Rethinking Democracy](https://github.com/levyio/rethinking-democracy)<br>Voting, compromise and minority rights | How can we live together as equals when we disagree? | [Explore](https://open-effort.wavy-pig-4131.chatgpt.site/democracy.html) · [Vote](https://github.com/levyio/open-effort/issues/7) |
| [Retinal Degeneration](https://github.com/levyio/retinal-degeneration-cell-replacement)<br>Retinal cell replacement research | What would show that replacement retinal cells add useful vision? | [Explore](https://open-effort.wavy-pig-4131.chatgpt.site/#project/retina) · [Vote](https://github.com/levyio/open-effort/issues/2) |
| [Sensorineural Hearing Loss](https://github.com/levyio/sensorineural-hearing-loss-hair-cell-regeneration)<br>Inner-ear hair cell regeneration research | What would count as meaningful hearing improvement if lost inner-ear hair cells could be replaced? | [Explore](https://open-effort.wavy-pig-4131.chatgpt.site/#project/hearing) · [Vote](https://github.com/levyio/open-effort/issues/3) |
| [Media Coverage](https://github.com/levyio/proportionate-journalism)<br>Proportionate Journalism | Who gets attention in the media, and compared with what? | [Explore](https://open-effort.wavy-pig-4131.chatgpt.site/journalism.html) · [Vote](https://github.com/levyio/open-effort/issues/12) |

## Give one small step

- **A few minutes.** Use [Find me a task](https://open-effort.wavy-pig-4131.chatgpt.site/#match). Choose an area and a time limit. Check the issue, share a finding if you wish, and leave the next person a clear starting point.
- **Your own AI.** Point it to [AGENTS.md](AGENTS.md). It can check the current priorities or draft one contribution. A recurring run needs your own scheduling service and explicit confirmation. No one needs your password or API key.
- **Your computer.** [Run one browser batch](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=computer) and compare it with another volunteer's report. The first exercise uses only invented ballots.
- **Just reading.** Nothing is installed or scheduled. Votes, comments and contributions are optional.

A GitHub page presents links. A downloaded folder contains **START.html** for an offline chooser. Assistants can offer the choice on first interaction. A trusted editor can open START.html with the folder. See [the setup guide](START.md).

## Match an available task automatically

From a downloaded copy, run this command for a single recommendation across all listed projects. The JSON includes the live ballot count, task link and starting revision. No code from the listed repositories is executed.

```sh
python3 contribute.py once --directory --minutes 15 --json
```

Use `python3 contribute.py schedule --directory --minutes 15` to prepare an AI schedule request or opt into recurring read-only checks in the foreground. Ctrl+C stops the checker. Without `--directory`, the selector works on Open Effort itself.

## Follow the work

The [live report](https://open-effort.wavy-pig-4131.chatgpt.site/progress.html) reads each repository’s current map and GitHub activity on opening or refresh. Filter by project or status, prepare a reservation or handover, and save a Markdown or JSON report. Use `node report.mjs` or `node report.mjs --markdown` for a read-only command-line check. Partial results are marked unverified. [How coordination works](PROTOCOL.md#shared-progress).

For the [media explorer](https://open-effort.wavy-pig-4131.chatgpt.site/journalism.html), the source of truth is [Proportionate Journalism](https://github.com/levyio/proportionate-journalism). Its site directory is mirrored into dist after a reviewed data build. The 40-listing sample measures title and description mentions. Timed reviews stay private unless contributors choose to share them.

## Develop Open Effort

[Directory progress](PROGRESS.md) · [Contribution guide](CONTRIBUTING.md) · [Public catalogue](dist/projects.json) · [Open nominations](https://github.com/levyio/open-effort/issues?q=is%3Aissue+%22Nomination%22+in%3Atitle)

The editable website is in [dist](dist). The directory and explorer also work on static hosting. For the shared contribution service and full tests use Node 22.13 or later with built-in SQLite and Python 3.9 or later.

```sh
python3 -m unittest test_contribute
node --test tests/*.test.mjs
node server/self-host.mjs
```

Open [the local directory](http://127.0.0.1:8000/). A new self-hosted copy uses local data. The temporary beta enables optional public GitHub reads for votes, open work, commit history and voluntary batch reports. The [community service](PILOT.md) records voluntary coded answers, optional time and token totals, and separate public room messages. No account is needed for these checks. GitHub handles public reactions, nominations, comments and pull requests. The page labels missing data rather than inventing counts. Forks can serve the same source and choose a different community.

To try a five-minute design task locally, use `python3 contribute.py offline --packet --skill design --minutes 5`. Change `offline` to `once` to check availability on the public tracker. The command prints a private assignment. [AGENTS.md](AGENTS.md) explains how to pass it to an assistant of your choice.

## First edition · 17 December 2026

The founder suggested the questions and the collective approach. ChatGPT helped draft the software and documentation. These early proposals invite independent review. There is no central pool of credentials, no automatic merge and no guarantee of medical, political or social outcomes. [Original software uses GPLv3 and original prose and catalogue data use CC BY-SA 4.0](LICENSE). Linked work retains its own terms.
