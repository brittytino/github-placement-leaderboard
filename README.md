# ChallengeKit

Run a coding challenge for your club, class, bootcamp or team from one GitHub repo. People submit with pull requests, tests grade them in 11 languages, and the leaderboard publishes itself to GitHub Pages.

There is no server, database or sign-up to manage, and public repos can run it for free.

![The home page, with the challenge list and the top five participants](docs/home.png)

## What you get

- **Auto-graded pull requests.** Each submission runs against your tests. The author sees which tests failed and can run the same ones locally.
- **A leaderboard site.** Search, team standings, a page per participant, light and dark themes, and a phone layout.
- **Identity without accounts.** Everyone's work lives in `submissions/<github-username>/`, and the check rejects changes to anyone else's folder.
- **Fair scoring.** Partial credit, due dates, late penalties and a bonus for the first solve, all set in one file.
- **Cards to share.** Every participant gets an image of their rank for their GitHub profile.
- **Six starter challenges**, from a first pull request to a pathfinding problem.

![The leaderboard, showing who solved which challenge](docs/leaderboard.png)

## Start your own

You can do all of this in the browser.

1. Copy this repo to your account: choose **Use this template** if you see it, otherwise **Fork**. In a fork, open the **Actions** tab and enable workflows.
2. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Go to **Actions → Set up my challenge → Run workflow** and enter a name. This removes the demo participants and publishes your site.
4. Share the link to your site's **Join** page.

GitHub asks you to approve the first workflow run from each new contributor. You can change that under **Settings → Actions → General**.

## Write a challenge

```sh
node ck.mjs new 07-sum-it-up --title "Sum it up" --points 20
```

This creates a folder with everything a challenge needs:

| File | What it is for |
| --- | --- |
| `challenge.json` | Title, summary, points, difficulty, tags, and optional `opens` and `due` dates |
| `README.md` | The task, shown on the site and on GitHub |
| `tests.json` | A list of tests, each with a `name`, the `input` sent to the program, and the `expected` output |
| `starter/` | Optional files that participants begin with |

For work that tests cannot judge, leave out `tests.json` and list the files you expect, such as `"requires": ["README.md"]`. It earns full points once you merge it, so your review is the grade.

Dates look like `2027-01-31` and use UTC. A due date includes that whole day. Everything in a public repo is visible, including tests and challenges that have not opened yet.

Run `node ck.mjs lint` to check your work.

## Settings

Everything is in [`challenge.config.json`](challenge.config.json).

| Setting | What it does |
| --- | --- |
| `title`, `tagline` | Shown on the site |
| `accent` | Highlight color. Pick a light one, since it sits on dark green |
| `scoring.latePenalty` | Share of points lost after the due date, from `0` to `1` |
| `scoring.firstSolveBonus` | Extra points for the first person to fully solve a challenge |
| `teams` | A list of `id` and `name`. Use `[]` for no teams |
| `repo`, `branch` | The repo is detected for you. Set `repo` to `owner/name` to override it |

**Auto-merge** is off by default. To merge passing submissions without review, add a repository variable called `AUTO_MERGE` with the value `true` under **Settings → Secrets and variables → Actions → Variables**. It only merges pull requests that stay inside the author's own folder.

## Languages

Python, JavaScript, TypeScript, Go, Rust, C, C++, Java, Ruby, PHP and Bash. A solution is one file named `solution.py`, `solution.go` and so on. It reads standard input and prints its answer. Each test has 10 seconds.

To add a language, add a line to `LANGUAGES` in [`cli/runner.mjs`](cli/runner.mjs).

## How it works

```text
pull request ──► check.yml    checks ownership, runs the tests, read-only token
     merge   ──► deploy.yml   grade ─► score ─► build ─► GitHub Pages
```

Scores are never stored. Each deploy works them out again from the submissions and git history, so fixing a test corrects everyone's score.

### Security

Submissions are other people's code, so they only run in jobs with a read-only token and no secrets, with a time limit. Scoring happens in a separate job that never runs submissions and caps every result at the challenge's maximum.

This is not a cheat-proof exam system. Tests and other people's solutions are public, and a determined participant could write code that fools the grader. Review submissions before merging if prizes are at stake.

## Work on ChallengeKit

You need Node.js 22.18 or newer.

```sh
npm install
npm run dev        # http://localhost:3000
npm test
```

`npm run build` writes a static site to `out/`, which any host can serve. Deadlines and first-solve bonuses need full git history, and some hosts only fetch recent commits.

See [CONTRIBUTING.md](CONTRIBUTING.md) to help out. New challenges and languages are good first contributions.

## Choosing something else

If you hand out private assignments and need grades per student, look at [Classroom 50](https://github.com/foundation50/classroom50), a free replacement for GitHub Classroom. ChallengeKit is for public, shared challenges.

## License

[MIT](LICENSE)
