# Releasing

How a change reaches the live site. Several builders release to `main` in parallel, so every step guards against
main moving underneath you.

## Branches

- Work in your own git worktree on a branch: `course/<id>` for a course, `feature/<name>` or `fix/<name>` for
  anything else: `git worktree add ../avioweave-ground-school-<name> -b course/<id> main`.
- A course touches only `src/courses/<id>/`, maybe `src/tools/<tool>/`, one line in `src/courses/index.js` and
  its `data/catalog.json` / `docs/CURRICULUM.md` rows. `src/app.js` and other shared files change in their own
  release.
- Squash your branch to one commit before release, so a rebase stops at most once.

## Versions and tags

- Semantic versions: a new course or feature is a minor release (`0.37.0`), a fix is a patch (`0.36.1`).
- `package.json` `version` and `VERSION` in `src/index.js` always match.
- **Count the next version from the highest tag** (`git tag --sort=-v:refname | head -1`), not from your branch's
  `package.json`: main can move while you work, and versions once shipped below an earlier tag.
- **Tags never move and are never reused.** A mistake is fixed forward with a new patch release.
- Each release adds one entry at the top of [CHANGELOG.md](CHANGELOG.md) (under `## Changes`): what changed, what
  was checked, and the fact-check corrections.

## Steps

1. Take the release lock, so two releases never race main: `flock ~/.hermes/cache/gs-release.lock <script>`
   (on Kaylee; other hosts use their own queue).
2. `git fetch` and rebase onto the latest `origin/main`. On conflicts in `scripts/suites.sh` or
   `test/leak-browser.mjs`, take main's file; registry lines (`src/courses/index.js`, catalog rows) keep both
   sides. Run `node --check` on every resolved `.js`/`.mjs` file and grep for conflict markers before continuing.
3. Bump the version from the highest tag, add the changelog entry, commit.
4. Test your own work only ([TESTING.md](TESTING.md)): `npm test`, plus `npm run test:course -- <id>` for a
  course or `npm run test:framework` when shared code changed. After a rebase that only touched registry lines,
  `npm test` is enough. The whole run must never take more than 5 minutes.
5. Merge into `main` (fast-forward, or `--no-ff` for a branch merge). Commit author and committer: Lewis Moten.
   The message ends with `Revert: git revert vX.Y.Z` (merge releases: `git revert -m 1 vX.Y.Z`) and the
   `Co-authored-by:` line of the helper that built it.
6. Annotated tag `vX.Y.Z`; push `main` and the tag to both remotes (the private Forgejo `origin` and the public
  GitHub `github`).
7. Wait for GitHub Pages to build a commit that contains yours (`gh api
   repos/lewismoten/avioweave-ground-school/pages/builds/latest`; a later release may have superseded your build,
   so check with `git merge-base --is-ancestor <yours> <built>`), then check the live site:
   `npm run test:live -- <id>` for a course, `npm run test:live` for the framework, from a checkout at the built
   commit.
8. Only then tell Lewis it's live.

## Pitfalls

- GitHub Pages skips folders starting with `_` unless `.nojekyll` exists; keep it.
- The live page can lag the build by a minute: wait until `src/index.js` serves the new `VERSION`.
- Never kill other people's processes or servers by name; stop your own by process id.
