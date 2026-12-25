# ChallengeKit

Run a coding challenge for your club, class, bootcamp or team from one GitHub repo. People solve challenges right on the site, submit with a pull request, and watch their tower of blocks grow.

There is no server, database or sign-up to manage, and public repos can run it for free.

![The home page, where every solved challenge is a block on someone's tower](docs/home.png)

## What you get

- **A playground on every challenge.** Write JavaScript or Python in the browser, run the tests, and submit without installing anything.
- **Auto-graded pull requests.** Each submission runs against your tests. The author sees which tests failed and can run the same ones locally.
- **A race you can replay.** Press play on the leaderboard to watch the ranks change from the first merge to now. Teams, profiles, dark mode and phones are covered too.
- **Identity without accounts.** Everyone's work lives in `submissions/<github-username>/`, and the check rejects changes to anyone else's folder.
- **Fair scoring.** Partial credit, due dates, late penalties and a bonus for the first solve, all set in one file.
- **Cards to share.** Every participant gets an image of their rank for their GitHub profile.
- **Twelve starter challenges**, from FizzBuzz to a Sudoku solver.

![Replaying the leaderboard as participants overtake each other](docs/race.gif)

![Solving a challenge in the browser](docs/play.png)

## Start your own

You can do all of this in the browser.

1. Copy this repo to your account: choose **Use this template** if you see it, otherwise **Fork**. In a fork, open the **Actions** tab and enable workflows.
2. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Go to **Actions → Set up my challenge → Run workflow** and enter a name. This removes the demo participants and publishes your site.
4. Share the link to your site's **Join** page.

GitHub asks you to approve the first workflow run from each new contributor. You can change that under **Settings → Actions → General**.

### Or host it on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbrittytino%2Fgithub-placement-leaderboard)

Import the repo as a new project and keep the default settings. There are no environment variables to add, and you can skip the GitHub Pages step above.

On Vercel, grading happens inside the build, so do not store secrets in that project, and review submissions before you merge them.

## Write a challenge

```sh
node ck.mjs new 13-sum-it-up --title "Sum it up" --points 20
```

This creates a folder with everything a challenge needs:

| File | What it is for |
| --- | --- |
| `challenge.json` | Title, summary, points, difficulty, tags, and optional `opens` and `due` dates |
| `README.md` | The task, shown on the site and on GitHub |
| `tests.json` | A list of tests, each with a `name`, the `input` sent to the program, and the `expected` output |
| `starter/` | Optional files that participants begin with, such as `solution.js` |

For work that tests cannot judge, leave out `tests.json` and list the files you expect, such as `"requires": ["README.md"]`. It earns full points once you merge it, so your review is the grade.

Dates look like `2027-01-31` and use UTC. A due date includes that whole day. Everything in a public repo is visible, including tests and challenges that have not opened yet.

Run `node ck.mjs lint` to check your work.

## Settings

Everything is in [`challenge.config.json`](challenge.config.json).

| Setting | What it does |
| --- | --- |
| `title`, `tagline` | Shown on the site |
| `accent` | Color of the main buttons. Pick a light one, since the text on it is black |
| `scoring.latePenalty` | Share of points lost after the due date, from `0` to `1` |
| `scoring.firstSolveBonus` | Extra points for the first person to fully solve a challenge |
| `teams` | A list of `id` and `name`. Use `[]` for no teams |
| `repo`, `branch` | The repo is detected for you. Set `repo` to `owner/name` to override it |

**Auto-merge** is off by default. To merge passing submissions without review, add a repository variable called `AUTO_MERGE` with the value `true` under **Settings → Secrets and variables → Actions → Variables**. It only merges pull requests that stay inside the author's own folder.

## Languages

The playground runs JavaScript and Python. Pull requests can also use TypeScript, Go, Rust, C, C++, Java, Ruby, PHP and Bash. A solution is one file named `solution.py`, `solution.go` and so on. It reads standard input and prints its answer. Each test has 10 seconds.

To add a language, add a line to `LANGUAGES` in [`cli/runner.mjs`](cli/runner.mjs).

## How it works

```text
pull request ──► check.yml    checks ownership, runs the tests, read-only token
     merge   ──► deploy.yml   grade ─► score ─► build ─► GitHub Pages
```

Scores are never stored. Each deploy works them out again from the submissions and git history, so fixing a test corrects everyone's score.

### Security

Submissions are other people's code. On GitHub they only run in jobs with a read-only token and no secrets, with a time limit, and scoring happens in a separate job that never runs submissions and caps every result at the challenge's maximum.

This is not a cheat-proof exam system. Tests and other people's solutions are public, and a determined participant could write code that fools the grader. Review submissions before merging if prizes are at stake.

## Work on ChallengeKit

You need Node.js 22.18 or newer.

```sh
npm install
npm run dev        # http://localhost:3000
npm test
```

`npm run build` writes a static site to `out/`, which any host can serve. Deadlines and first-solve bonuses need full git history. GitHub Pages and Vercel are handled for you; other hosts may only fetch recent commits.

See [CONTRIBUTING.md](CONTRIBUTING.md) to help out. New challenges and languages are good first contributions.

## Choosing something else

If you hand out private assignments and need grades per student, look at [Classroom 50](https://github.com/foundation50/classroom50), a free replacement for GitHub Classroom. ChallengeKit is for public, shared challenges.

## License

[MIT](LICENSE)
