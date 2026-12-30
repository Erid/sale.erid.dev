---
name: work-on-issue
description: Take a GitHub issue from plan to pull request in this repo. Read it, agree a plan, post the plan on the issue, branch, implement in reviewed sub-steps, then push and open a PR with screenshots. Use when the user asks to work on, start or pick up an issue (for example "let's do issue #4").
---

# Work on a GitHub issue

Follow AGENTS.md ("Work on a GitHub issue"). The user commits by hand. You never commit unless asked, but you create the branch, post the plan and open the PR.

## 1. Understand and plan

```sh
gh issue view <n> --comments
```

Read the files the issue names and the page in `docs/features/` for each feature it touches. Ask about real choices. Write a plan covering the approach, the feature rules it adds, changes or removes (for example `SALES-4`), the files, the tests and the verification, and get it approved before any edit. If the code and the page disagree, say so in the plan.

## 2. Start, right after approval

```sh
git status --short                 # must be clean; otherwise ask
git switch main && git pull --ff-only
git switch -c <n>-<short-slug>
gh issue comment <n> --body-file <scratchpad>/issue-<n>-plan.md
```

The issue comment is the plan for reviewers. Include the approach, the feature rules affected, the changes, the tests and the verification. Leave out chat-only details and work outside the issue's scope.

## 3. Implement in sub-steps

After each review-sized sub-step:

1. Update the feature page if behaviour changed, so it is reviewed with the code, and name the rules each new test proves in its title.
2. Run `pnpm fix` and the smallest relevant tests.
3. Report what changed, what ran and any gaps.
4. End the report with a commit message in a code block, as AGENTS.md describes ("Suggest a commit message"). Read `git diff` and `git status` first, so it matches what the user is about to commit.
5. Stop and wait for the user to review, commit and say continue.

Before the last sub-step ends, run `pnpm check`. Run `pnpm e2e` when the change crosses the browser, API or database boundary. It starts local Supabase if needed. If anything is missing, run `pnpm run setup`.

If the change includes a migration, tell the user it must reach the hosted database before the pull request is merged, because merging deploys. They run `pnpm db:push` and then `pnpm db:check --remote`. Never push it yourself without their go-ahead.

## 4. Screenshots for visible changes

Capture before and after where it helps, at narrow and wide widths. Use the demo collection or other dummy data, in both languages when text changed, and never real customers, phone numbers or emails. `gh` can't upload images, so the user drags them into the PR description and then deletes the folder. Make that easy:

- Capture in the session scratchpad. Copy only the images meant for the PR to `~/Downloads/sale-pr-<n>/`, where `<n>` is the issue number.
- Number the files in the order of the PR and name what they show: `01-home-phone-before.png`, `02-home-phone-after.png`, `03-sign-in-wide-es.png`.
- Look at each image before copying it. It must show the right screen and only dummy data.
- Keep nothing else in the folder. If it already holds files you didn't put there, ask before replacing them.
- In the PR body, give each image its own line with the file name and what it shows, in the same order.

## 5. Open the pull request, when the user says it's ready

```sh
git status --short                 # nothing uncommitted that belongs in the PR
git push -u origin HEAD
gh pr create --base main --title "<type>(<scope>): <subject>" --body-file <scratchpad>/pr-<n>.md
```

The title becomes the commit on `main`, so it follows "Suggest a commit message" in AGENTS.md and covers the whole branch, for example `refactor(shop): give the shop its own layout`. Take the type from what the branch does as a whole: a feature that needed a refactor first is still `feat`.

Use this body:

```md
Closes #<n>

## Summary

<one or two sentences: the problem and what the change does about it>

## Changes

- <grouped by intent, with the key files>

## Feature docs

- <page updated and the rules added, changed or removed, or "No behaviour change">

## Screenshots

<!-- Drag each image over its file name -->

**<what the image shows>**

`01-<name>.png`

## Verification

- [x] <command or manual check that ran, with its result>

## Gaps and follow-ups

- <what isn't covered, or "None">
```

End it with the attribution line from the system instructions, if one is given. If nothing visible changed, write "None, nothing visible changes." under Screenshots.

Then open the folder, so it is ready beside the PR:

```sh
open ~/Downloads/sale-pr-<n>       # macOS; elsewhere give the path
```

Give the user the PR URL and the folder's path, say how many images it holds, and remind them that they can delete it after uploading.
