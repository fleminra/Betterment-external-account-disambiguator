# Betterment External Account Disambiguator

UserScript to disambiguate external accounts whose display titles are identical.

## The problem

Betterment's withdrawal flow shows linked bank accounts by institution name and last four digits only. If you have two accounts at the same institution that share the same last four digits, they look identical and there's no way to tell them apart in the UI.

| Before | After |
|--------|-------|
| ![Before: two identical entries reading "SAN FRANCISCO FIRE CREDIT UNION ••••0010"](Select_an_account_BEFORE.png) | ![After: each entry now shows a "Last used" date](Select_an_account_AFTER.png) |

## How it works

The `last_transacted_at` timestamp is already present in Betterment's API response — it just isn't shown in the UI. This script intercepts the XHR request Betterment makes to fetch your linked bank accounts, reads that timestamp for each account, and injects a "Last used: [date]" label next to each entry in the selector.

## Installation

1. Install [Violentmonkey](https://violentmonkey.github.io/) for Firefox (or any userscript manager that supports the standard `@grant` / `@run-at` metadata).
2. Open [`betterment-show-bank-xact-dates.user.js`](betterment-show-bank-xact-dates.user.js) — your userscript manager should offer to install it automatically.

## Compatibility

Tested on Firefox with Violentmonkey. Should work in any browser with a compatible userscript manager.
