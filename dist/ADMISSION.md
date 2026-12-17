# How to add a project

Anyone can nominate a public project or propose a branch of an existing question. The same test applies to a founder, a partner, a community vote and a third-party submission. A vote can prioritise a review. It cannot waive the test.

## Start with one file

Copy the [template](AGENTS-template.md) to `AGENTS.md` at the root of your project. Fill in every placeholder and keep the headings. Put all participation instructions there. Documents, datasets, software and optional tools can live beside it. Avoid separate instructions for different assistants.

1. Begin with a question and a thesis that someone can challenge. Identify who could benefit and who could be left out.
2. Include one five-minute step with its inputs, a check and an example of a useful outcome. Someone reading the file offline must be able to finish it with pencil and paper.
3. Offer one contribution, an explicitly agreed schedule, or reading only. Keep drafts private by default. Include a task list, review route and a plain-text handoff that another person or model can use.
4. Describe evidence standards, safety limits, authorship, open reuse terms and known restrictions. Include a way to challenge claims and preserve minority views.
5. Share the public source address, exact revision, guide and licence through the [nomination form](https://github.com/levyio/open-effort/blob/main/.github/ISSUE_TEMPLATE/nomination.md) or an equivalent Markdown note to a reviewer. An independent host can receive nominations without GitHub.

## Title and build instructions

Use the main issue in one to three words as the public title. Use the recognised disease or diagnostic term for medical projects. Put the proposed solution or research method on the line below it in the catalogue's `solution` field. Keep a proposed device or treatment clearly labelled as a proposal.

As soon as a project has something another person can build, publish a plain `BUILD.md` alongside the source and link it from the README. Identify exactly which version is reproducible. Include editable files, licences and attribution, tools, parts, cost, instructions, checks, expected results, limits, and how to report a failed attempt. Document safety review before presenting any hardware as ready to reproduce. A simulation, bench prototype and tested device are different stages.

## Review and retest

Give only the file to a new reader with no network or private context. Ask them to choose one task, show a result, identify a limitation and leave one next step. Give the handoff and the same guide to another reader. Record any missing input or required service. Do not import or execute a candidate's scripts for this review.

With the trusted Open Effort checkout, a reviewer can run these optional structural checks.

```sh
node server/catalogue.mjs --candidate /path/to/candidate
node server/catalogue.mjs
node --test tests/*.test.mjs
```

The first command reads the candidate and prints the guide's SHA-256 digest. It rejects missing sections and common competing instruction files. These checks cannot assess the safety, truth or real-world usefulness of a task. A reviewer must still check the offline exercise, licensing and risks.

Record the outcome, reasons, concerns, conflicts of interest, revision and any required corrections on the nomination. Invite a second review or an appeal. Keep rejected submissions out of the catalogue until corrected.

## Publish a reviewed entry

Copy the exact guide into `dist/guides/<id>/AGENTS.md`. Add the entry to [projects.json](projects.json), including `guide_sha256`, the exact question and thesis, safe task summaries, a unique ID and a stable owner/project identifier. For another code host, add a canonical HTTPS `source` link without authentication, query string or fragment. Keep its tasks local until that source has a reviewed live adapter. Add a ballot only through the community's chosen voting process. Update matching room and task tests before release.

Use `node server/catalogue.mjs --siblings ..` when all source directories are available side by side. The site validates each bundled guide against its recorded digest. Review new versions and update the guide and digest together. When the current guide cannot be verified, do not claim a live assignment. Keep the dated offline copy clearly labelled. If a listing is removed, record the reason and the route for reconsideration.
