# Coin-credit rule check

Rule: 10 credits cost 100 coins; a purchase must deduct coins and add usable credits once, and spending must never appear as income.

- Subscription packages, purchase handler and purchase history: read and exercised in a signed-in test account. 100 coins bought 10 credits; insufficient funds left balances unchanged.
- `redeem_coin_credits`, coin wallet, purchased wallet and purchase ledger: read and exercised. Repeated request returned the completed result without another debit. Direct wallet update changed zero rows; another owner's balance was hidden.
- Chat and parallel-chat handlers: read; both use the shared server credit procedure. A real parallel-model chat returned ৪ and used 5 purchased credits after free allowance was exhausted.
- Voice session start/end and shared credit procedures: read and exercised. A voice session used 10 purchased credits; repeating start did not charge again. Audible microphone/media is not verified.
- Credit-status procedure, parser, menu credit box and Subscription credit balance: read; purchased credits remain separate from daily credits. Subscription readback verified.
- Subscription coin history and Master Coin history: read and corrected debit signs. Master Coin summary procedure read and exercised: 300 coins total spent, not earned.
- Admin coin account listing and its procedure: read; current wallet balance and existing Super Admin permission remain authoritative.
- Admin user details and its procedure: read; credit purchases now display as negative. Protected Admin UI not exercised because the test account is not Super Admin.
- Image creation: existing independent authenticated service read; its workspace billing was not changed by coin purchases.
- No scheduled credit-purchase jobs exist in this implementation. Redemption occurs only after the user confirms a package.
- Existing paid, sent, refunded or closed transactions were not changed. Only temporary test-account balances were seeded.
- Money purchases remain disabled pending an owner-specified price.
