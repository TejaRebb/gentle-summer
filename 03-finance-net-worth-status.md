# Finance · Net worth

Screen 6 of 25 is available at [Net worth](https://gentlesummer.com/#/accounts). On mobile, open **More → Net worth**. On desktop, choose **Finance**.

## Coverage

The 13 reference photos for `finance-net-worth.md` overlap from the opening heading through the final Coverage section. They cover navigation, layout and styling, components, interactions, data, calculations, copy and function references. The implementation lives in `Marginalia/wwwroot/app.js` and `finance.css`. Shared ticket styles come from `styles.css`. The extra ticket treatment from the Plate reference stays scoped to this screen until Plate is implemented.

## How it works

- Add a bank account, cash, savings or fixed deposit, money lent, card, loan or borrowed money. Enter amounts owed as positive numbers. Tap an account balance to correct it directly. Opening amounts and corrections go into account history. They create no income or spending.
- **Pay** records a transfer from an asset account or from outside. It reduces outstanding debt. The account removal action keeps past transactions and offers Undo. A missing account in an old transfer acts like an outside account.
- The next 30 days show outstanding liabilities ordered by due date. The first due date falls strictly after today. Short months use the last available day and the next month returns to the original due day.
- Opening a Finance screen processes scheduled dates through today, up to 240 months per pass. A monthly interest entry comes first, followed by the optional EMI transfer capped at the remaining balance. Interest counts as spending. Transfers do not. Auto-debit records entries in this app only. It requires a due day and positive EMI. There is no connection to a bank.
- The payoff estimate uses the reference formula and assumes a full final instalment, so the interest estimate can be high. The debt-free month uses the latest finite EMI plan. Balances without a plan do not extend that date. Card interest uses the full outstanding balance with no grace period.
- Payback fund sums saved amounts recorded against uses of Kept items. The paid-off count currently compares those savings with the purchase cost, pending the detailed Kept reference. Quiet savings, wishlist progress and Real savings stay separate.
- Existing accounts retain their IDs and balances. Legacy next-due dates are converted from local calendar strings. The app does not opt those accounts into automatic transfers.

## Verification

Run `node build-public.mjs` and `node verify-net-worth.mjs` from the repository root with Playwright installed. Set `NW_PREVIEW` to an existing folder to save example screenshots. The suite uses a disposable local server, isolated Chromium, simulated dates and synthetic accounts. It checks all account types, corrections, payments, cancellation by Undo after deletion, overdue entries, failed storage, an offline reload, month boundaries, long names and responsive grids. The layout checks cover 14 widths from 320 to 1440 pixels and both themes. Real Android hardware remains untested.
