# Golden Safe Ledger

Build an app that Updated Safe Management Business Logic

The cash safe must be automatically updated whenever a sale or purchase is recorded.

Daily opening balance

At the beginning of each business day:

The user manually enters the actual cash available in the safe.

Save this amount as the opening balance for that day.

Do not automatically assume yesterday's closing balance is today's actual opening balance.

Preserve all previous daily records.

Sales

When recording a sale:

Product name.

Gold weight in grams.

Gold karat.

Transaction amount in EGP.

Automatically ADD the transaction amount to the cash safe.

Purchases

When recording a purchase:

Product name.

Gold weight in grams.

Gold karat.

Transaction amount in EGP.

Automatically SUBTRACT the transaction amount from the cash safe.

Manual adjustments

Allow the user to manually add or deduct cash with a description.

Daily closing

Calculate:

Closing Balance = Opening Balance + Sales Amounts - Purchase Amounts + Manual Additions - Manual Deductions.

Display opening and closing balances for every day.

Important

Every financial transaction must update the safe exactly once.

Use atomic PostgreSQL functions.

Prevent duplicate processing.

Never modify historical opening or closing balances when a new day starts.

Record every balance movement in safe_transactions.

All amounts must be stored in EGP with appropriate decimal precision.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2ddff954-898e-4fa2-8469-7090b8a530bb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
