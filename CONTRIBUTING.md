# How to work together

**[AGENTS.md](AGENTS.md) is the single participation protocol.** This page explains the optional shared review route. A private Markdown draft can be prepared, checked and handed over offline.

[Choose a one-off contribution, a schedule or reading](START.md) · [Check priorities](PROGRESS.md)

Start with a question. Tell us what you think might be true and what could change your mind. You can join an existing inquiry, open a competing one or simply point out something we missed. A few sentences in your own language are enough. No qualification, AI subscription or code is required.

## Explore a different direction

Open a [branch discussion](https://github.com/levyio/open-effort/issues/new?template=branch.md). Link the parent question and suggest a first step. Anyone can do this without the original author's agreement. A line of inquiry can live in an issue, a folder, a Git branch or a fork. Keep links in both directions. Document disagreement even if one approach is later set aside.

## Take a step

- Read the live issue and check active pull requests. If you want to reserve a task publicly, use the [48-hour claim process](PROGRESS.md#how-the-queue-works). Private drafts are welcome. Never reserve a whole parallel computing exercise.
- Post a short finding or submit a pull request through a fork. Include `Refs #NUMBER` with the task number, your starting commit, any sources, what you tried, the result, limitations and a next step. Label invented examples, disagreements and null results.
- State where AI helped. Check claims against primary sources and ask a different person to review significant work. Leave the conclusion provisional until reviewed. A maintainer records the decision on the issue and updates the queue in a pull request.
- Participation is optional. Do not trade accounts, credentials or identity information. Do not publish private ballots, profiles, personal stories or sensitive data. Critique arguments without targeting people. Public voting sets discussion priorities and cannot decide factual accuracy.
- Confirm you have the right to contribute under [the existing licences](LICENSE). Give credit and disclose conflicting interests and known rights restrictions. Keep original sources accessible and avoid proprietary material. This is open work with no project royalties. No guarantee about third-party patent claims is implied.

## Reproduce the checks

Run `python3 -m unittest test_contribute` in this folder with Python 3.9 or later. These offline tests check task selection and opt-in handling. For the directory and interactive examples, see the [shared source and tests](https://github.com/levyio/open-effort).
