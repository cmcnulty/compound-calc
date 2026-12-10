# compound-calc

[![CI](https://github.com/cmcnulty/compound-calc/actions/workflows/ci.yml/badge.svg)](https://github.com/cmcnulty/compound-calc/actions/workflows/ci.yml)
[![Coverage](https://cmcnulty.github.io/compound-calc/coverage/badges/lines.svg)](https://cmcnulty.github.io/compound-calc/coverage/)
[![npm](https://img.shields.io/npm/v/compound-calc)](https://www.npmjs.com/package/compound-calc)
[![License](https://img.shields.io/npm/l/compound-calc)](https://www.npmjs.com/package/compound-calc)

Compound interest for JavaScript and TypeScript, with contributions that can change over time. Most interest
calculators take one fixed contribution. This one also takes a list of contributions, or a function that works out
each one, so you can model a savings plan where you raise what you put in every year.

**[Try the demo](https://cmcnulty.github.io/compound-calc/)**

## Install

```bash
npm install compound-calc
```

It's an ES module with TypeScript types, and has no dependencies.

## Usage

```ts
import { compound } from 'compound-calc';

// $1,000 to start, $100 a year for 10 years at 5%, compounded yearly
compound(1000, 100, 10, 0.05).total; // 2886.68

// $100 a month, compounded monthly
compound(1000, 100, 10, 0.05, 12, 12).total; // 17175.24

// $200 a month, raised 3% each year: a function gets the period's index as its second argument
const contribution = (_: unknown, i: number) => 200 * 1.03 ** Math.floor(i / 12);
compound(10000, contribution, 30, 0.06, 12).total; // 340233.76
```

## API

### `compound(initial, amount, years, interest, accrualPeriod?, contributionPeriod?, contributeBeforeInterest?)`

| Parameter                  | Default | Meaning                                                                                                  |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `initial`                  |         | The starting balance                                                                                     |
| `amount`                   |         | A contribution: a number, an array with one amount per accrual period, or a function (see below)         |
| `years`                    |         | How many years to run                                                                                    |
| `interest`                 |         | The yearly interest rate as a decimal: `0.05` for 5%                                                     |
| `accrualPeriod`            | `1`     | How many times a year interest compounds: `1` yearly, `4` quarterly, `12` monthly                        |
| `contributionPeriod`       | `1`     | How many times a year a number `amount` is contributed. Arrays and functions give one per accrual period |
| `contributeBeforeInterest` | `false` | `true` adds each contribution at the start of its period, so it earns interest that period               |

A function `amount` is called once per accrual period, as `amount(undefined, i)` with `i` counting from 0, and
returns that period's contribution. An array shorter than the number of periods contributes nothing after its end.

It returns:

| Property    | Meaning                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `result`    | The balance after each accrual period. `result[0]` is the starting balance |
| `principal` | The contribution made in each accrual period. `principal[0]` is `0`        |
| `total`     | The final balance                                                          |

Amounts are rounded to the cent.

## Development

```bash
npm test               # run the tests
npm run test:coverage  # with coverage
npm run lint           # ESLint and Prettier
npm run typecheck      # type-check the library, tests and demo
npm run demo:dev       # run the demo locally
```

### Releasing

```bash
npm run release:patch  # or release:minor, release:major
```

This checks lint, types and tests, bumps the version, and pushes the commit and tag. The tag starts the
[publish workflow](.github/workflows/publish.yml), which stages the release on npm with provenance and creates the
GitHub Release. To put it live, approve it with 2FA in the package's Staged Packages tab on npmjs.com (or
`npm stage approve <id>`). Don't run `npm publish` yourself.
