# Progress map

The directory and the first civic and media inquiries are open for review. [Democracy discussion](https://github.com/levyio/open-effort/issues/7) · [Media discussion](https://github.com/levyio/open-effort/issues/12) · [Parallel computing batches](https://github.com/levyio/rethinking-democracy/issues/5) · [Cross-project selection](PROTOCOL.md). The computing exercise is a separate opt-in queue with independent blocks.

[Live six-repository report](https://open-effort.wavy-pig-4131.chatgpt.site/progress.html) · [Media explorer](https://open-effort.wavy-pig-4131.chatgpt.site/journalism.html) · [Open tasks](https://github.com/levyio/open-effort/issues) · [Work in review](https://github.com/levyio/open-effort/pulls) · [Resolved issues](https://github.com/levyio/open-effort/issues?q=is%3Aissue+is%3Aclosed) · [How to join](START.md)

[One small check](https://open-effort.wavy-pig-4131.chatgpt.site/join.html) · [Community results](https://open-effort.wavy-pig-4131.chatgpt.site/join.html?mode=results) · [Platform proposals and feedback](https://open-effort.wavy-pig-4131.chatgpt.site/board.html) · [Pilot limits](PILOT.md). These activities run separately from the GitHub queue.

[Beta design and app feedback](design/README.md) · [Open a design discussion](https://open-effort.wavy-pig-4131.chatgpt.site/chat.html?room=directory&kind=design)

## Priorities

Read from the top. Choose the first free task that fits your abilities and time. Each link shows the current discussion and status. Estimates are in minutes.

| Issue | Area | Minutes | Task |
| --- | --- | ---: | --- |
| [#17](https://github.com/levyio/open-effort/issues/17) | design | 5 | Test the beta name in one or two languages |
| [#18](https://github.com/levyio/open-effort/issues/18) | design | 10 | Check the beta logo at small sizes and in one colour |
| [#19](https://github.com/levyio/open-effort/issues/19) | design | 5 | Report one confusing step or improvement in the beta |
| [#4](https://github.com/levyio/open-effort/issues/4) | accessibility | 10 | Check the mobile contribution form |
| [#5](https://github.com/levyio/open-effort/issues/5) | software | 25 | Test a tied vote and a missing vote count |
| [#6](https://github.com/levyio/open-effort/issues/6) | language | 15 | Make the nomination instructions easier to translate |

## How the queue works

1. Read the latest revision of this map on `main`. Record the commit. The live GitHub issue determines availability. A downloaded copy may be stale.
2. Skip closed, assigned and actively claimed tasks. Also skip issues labelled `blocked`, `on hold`, `in progress`, `in review` or `needs review`, and issues referenced by number or URL in an open pull request's title or description. Read the discussion for any additional coordination. Respect dependencies and your own pending work.
3. For public coordination, post `/claim` alone on the first line of a new comment and describe the intended output underneath. First valid claim wins for 48 hours. Only that account may give it back early with `/release`. Use new comments. Edits change the effective time. Resolve ties by lower comment ID. Later overlapping claims do not queue. Recheck after posting and before sharing. A claim is advisory and never required for a private draft.
4. Post a finding on the issue or open a pull request with `Refs #NUMBER` using the issue number. Report the starting revision, checks, evidence, gaps, AI use and next task. A reviewer records the decision, closes resolved work and adds any new task with a new issue link. If work stops, share a handover and release the claim. A closed issue can represent a negative result or declined approach.
5. If no task matches, stop. Never invent work or claim a result. An assistant needs explicit permission for public actions. Use [the collaboration protocol](CONTRIBUTING.md).

## Maintaining this map

Keep the four-column rows in priority order, one per GitHub issue. Use the same link format, one lowercase area and a positive whole number of minutes. Keep titles on one line without vertical bars. Remove retired rows if needed. If the table is empty, place the HTML comment `<!-- empty-queue -->` alone on a line. Test with `python3 -m unittest test_contribute`. This file sets priorities. Live issues and pull requests carry the changing status.

## Ideas for later discussion

Could a supporter cover a project's AI usage, help a laboratory test a question or pledge a prize for an independently verified open prototype? A milestone could show the question, proposed test, funding required, work completed, independent verification and public instructions to reproduce it. A useful negative result should count when it meets the agreed research criteria.

The operating model remains open. Ideas include a nonprofit or a public-interest business with a disclosed commission. For any future $5 contribution, distinguish actual API spending, fees and unused funds. The beta accepts no pledges or payments and gives no extra voting weight for money.
