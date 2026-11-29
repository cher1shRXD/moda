# Moda

Moda is a local-first iOS personal finance app built with SwiftUI.
It assumes the connected account is the user's spending account, not their main payroll account.

The product centers on one recurring question:

> 오늘 얼마까지 써도 괜찮은가?

## How the daily number works

```
오늘 하루 예산 = (실제 잔액 − 최소 잔액 − 목표 + 오늘 쓴 돈) ÷ 다음 입금일까지 남은 날
```

- The bank balance is the only source of truth. Nothing accumulates between days, so a wrong
  number yesterday cannot carry into today.
- There is no fixed month. The next payday is estimated from recurring large deposits
  (similar amount, about a month apart). Weekend paydays shift to Friday. If the expected
  day arrives without the deposit, the rest is split over two days instead of one.
- Every deposit (salary, allowance, money moved from another account) is spendable right away.
- Leftover money is not moved anywhere; it stays in the balance and raises the next days' budget.
  Goals (a trip, a purchase) reserve part of the balance.
- An outgoing transfer to your own name (`MODA_OWNER_NAME`) is not counted as today's spending.
  Any withdrawal can be marked "지출 아님" from the day sheet.
- Categories are for insight only and never feed the daily number.

APNs is wired on the app side through notification permission requests, remote notification registration, and device token capture. Sending push notifications still requires an Apple Developer account, valid provisioning, and a server or provider that sends notifications to APNs.

The backend intentionally stores only atomic data:

- current account balance and minimum balance
- goals
- incoming and outgoing transactions (with an optional `excluded` override)
- APNs device tokens

The backend does not persist derived budget calculations; `/today` is recomputed from the balance on every request. The only exception is a server-side transient calculation after bank polling so it can decide whether to send a push notification.

## Server

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

Set `MODA_API_KEY` in `.env`, then call protected endpoints with:

```bash
X-MODA-API-KEY: your-key
```

The iOS app reads backend settings from build settings expanded into `Info.plist`, or from `UserDefaults` overrides:

- `MODAServerBaseURL` comes from `MODA_SERVER_BASE_URL`.
- `MODAServerAPIKey` comes from `MODA_SERVER_API_KEY`.

App secrets live in `ios/Config/ModaSecrets.xcconfig`, which is ignored by git. For local testing, set `MODA_API_KEY` there to the same value as `server/.env`'s `MODA_API_KEY`. On a real device, use your Mac's LAN address instead of `127.0.0.1`.

Core endpoints:

- `GET /health`
- `GET /snapshot?from=2026-08-01T00:00:00.000Z&to=2026-08-31T23:59:59.999Z`
- `GET /balance`
- `PUT /balance`
- `PUT /balance/current`
- `GET /today`
- `GET /transactions?from=...&to=...`
- `GET /transactions/day/:yyyy-mm-dd`
- `POST /transactions`
- `PATCH /transactions/:id`
- `DELETE /transactions/:id`
- `POST /apns/device-tokens`
- `POST /sync/bankapi`
- `POST /notifications/spending/check`
- `POST /notifications/spending/daily`
- `POST /notifications/ai/daily` (AI 트레이더 국내 하루 손익 푸시. `{ "date": "YYYY-MM-DD", "force": true }`로 다시 보낼 수 있음. 평소엔 국내 종가 정산 뒤 자동 발송)

Bank API polling is disabled by default. To enable the server-side 5-minute polling loop, fill in the `MODA_BANKAPI_*` values and set `MODA_BANKAPI_SYNC_ENABLED=true`.

The Bank API adapter matches `bankapi.co.kr` transaction lookup:

- `POST https://api.bankapi.co.kr/v1/transactions`
- `Authorization: Bearer {apiKey}:{secretKey}`
- `bankCode=KB` by default
- request dates use `YYYYMMDD`
- `deposit` becomes `income`, `withdrawal` becomes `expense`
- `accountInfo.balance` updates `currentBalance`

Account number, account password, and resident number are read from environment variables only and are not written to SQLite.

After each Bank API polling run, the server compares the newly calculated available amount with the previous polling result. If it changed, APNs sends:

- today's available amount
- percentage used against today's spending amount

The notification uses the same `/today` calculation as the app, plus the previous available amount from `notification_state`.

Separately, the server sends a daily summary every day at 08:00 KST: today's budget, why it changed since yesterday, and how many days are left until the next expected deposit. It stores only the sent date in `notification_state` to prevent duplicate sends for the same day.

## Build

Open `ios/Moda.xcodeproj` in Xcode, select the `Moda` scheme, and run on an iOS simulator or device.

For command-line simulator builds:

```bash
xcodebuild -project ios/Moda.xcodeproj -scheme Moda -destination 'platform=iOS Simulator,name=iPhone 17' CODE_SIGNING_ALLOWED=NO build
```
