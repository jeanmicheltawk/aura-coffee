# AURA Coffee Pass

Built by Jay Motion for AURA Board Games (Jounieh, Lebanon).

A customer pays **$10 cash** and gets **one free coffee a day (any drink), from 8:00 AM to 11:30 PM Beirut time, for one year**. The owner can change the hours (half-hour steps) in Owner → Settings.

- **Customer card:** `/`, on the customer's phone.
- **Staff + owner app:** `/staff/`, on the counter phone or tablet.

## Why one customer can't give the card to a friend

| Friend tries to… | What stops it |
|---|---|
| Use the login | There is no username or password. The card is a **passkey** locked to the customer's phone and opened with Face ID, fingerprint or screen lock. |
| Use the activation QR too | It works once and dies after 20 minutes. |
| Use a screenshot of the QR | Each QR lives 25 seconds and works once. The card also shows a live clock and moving colours, so a frozen image is obvious. |
| Borrow the phone | Face ID. On every scan, the barista also sees the member's **photo** in full screen and checks the face. |
| Get a 2nd coffee the same day | The database allows one coffee per pass per Beirut day. |
| Buy a 2nd pass | One pass per phone number. |

## How the counter works

1. **New pass.** Collect $10. Take a photo, enter the name and phone, then tap **Create pass**. A QR appears. The customer scans it with their phone camera and taps **Lock it with Face ID**.
2. **Coffee.** The customer opens their card with Face ID. The staff member taps **Scan** and points the camera at the card. They get a **green ✓ with the photo** (serve, after checking the face) or a **red ✕ with the reason**.
3. **New or lost phone.** Open the member, check their face, then tap **Move to a new phone**. The old phone stops working immediately.
4. **Renew.** Expired passes, or passes expiring within 30 days, show **Renew 1 year**.

The owner logs in with the owner password and also sees:
- an overview: coffees, cash, active members, refused scans, busiest hours and regulars
- the full scan log, including refused scans
- staff accounts (name + 6-digit PIN; 5 wrong PINs lock the account for 15 minutes)
- settings: hours, price and currency

## Stack

Static pages, Vercel Functions (Node, ESM) and Neon Postgres. Tables are created automatically.

| File | Role |
|---|---|
| `api/member.js` | Passkey registration and unlock, rotating QR |
| `api/staff.js` | Staff login, sell, scan, members, owner panel |
| `api/_lib.js` | Database, signing, Beirut time, settings |
| `public/` | Customer card (`index.html`, `card.js`) and staff app (`staff/`). Libraries are self-hosted in `public/vendor`. |

### Vercel environment variables

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `APP_SECRET` | Random string, 32+ characters. Signs every QR and session. Changing it logs everyone out and invalidates QR codes, but not passkeys. |
| `OWNER_KEY` | Owner password, 6+ characters (5 wrong tries lock owner login for 15 min) |
| `RP_ID` | *(optional)* Pin passkeys to one domain, e.g. `aura-coffee.jaymotion.tech`. |

⚠️ **Passkeys belong to the domain.** If the domain changes later, every customer must re-link their phone. Pick the final domain before launch.

### Local

```bash
npm install
npm test          # 32-check end-to-end test, with real passkey crypto and in-memory Postgres
npm run dev       # http://localhost:3000 (owner password: owner-pass-123)
```
