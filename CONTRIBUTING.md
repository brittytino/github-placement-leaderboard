# Contributing

There are two ways to contribute, and they need separate pull requests.

## Take part in the challenge

Solve a challenge on the site and submit it from there, or run:

```sh
node ck.mjs join <your-github-username>
node ck.mjs start <your-github-username> 02-fizzbuzz --lang py
node ck.mjs test <your-github-username> 02-fizzbuzz
```

Then open a pull request that only changes `submissions/<your-github-username>/`.

## Improve ChallengeKit

Good places to start:

- **A new challenge.** Run `node ck.mjs new 13-your-idea`, and include tests for the edge cases you mention in the task.
- **A new language.** Add it to `LANGUAGES` in `cli/runner.mjs`, plus a program in `tests/runner.test.mjs`.
- **A bug.** Open an issue with what you did, what you expected and what happened.

Before you open a pull request, run:

```sh
npm test
npm run build
npm run typecheck
```

Where things are:

| Path | Contents |
| --- | --- |
| `ck.mjs` | The command line |
| `cli/` | Grading, scoring and validation. Keep it free of dependencies, so participants never need `npm install` |
| `app/`, `components/` | The site (Next.js, exported as static files) |
| `challenges/`, `submissions/` | The content |
