# Qurix backend

Python + FastAPI + MySQL. Settings come from `backend/.env`:

| Setting | What it is |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | The MySQL database |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | The mailbox that sends the 6-digit login codes, e.g. `no-reply@qurix.lk` on `mail.qurix.lk`, port `465` (or `587`). Without these nobody can log in or register: no code can be sent |
| `GOOGLE_CLIENT_ID` | The "Continue with Google" button (a Web client id from Google Cloud). Leave it out and the button stays greyed out |

Set up once, from the `backend` folder:

    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements-dev.txt
    .venv\Scripts\python -m app.setup_db      # creates or updates the tables; safe to run again

Run:

    .venv\Scripts\python -m app               # http://localhost:3001, add --reload while changing code
    .venv\Scripts\python -m pytest

Try every request at http://localhost:3001/docs (it only opens on the computer the server runs on)

Putting it online: see [deploy/README.md](../deploy/README.md).

## API

| Request | What it does |
|---|---|
| `GET /api/products` | The shop's products. `price` is what the customer pays today; with an offer, `listPrice` is the full price |
| `POST /api/orders` | Saves an order. Names and prices always come from the database |
| `POST /api/quotes` | Saves a quote request and its files |
| `POST /api/quotes/analyze?type=stl` | Measures a 3D model |
| `POST /api/auth/register` | Emails a 6-digit code. The normal user is made, and logged in, once the code is typed in |
| `POST /api/auth/login` | Checks the password, then emails a code. Customers on a browser they chose to remember are logged in at once; admins always get a code |
| `POST /api/auth/code`, `/code/resend` | Types in the emailed code (5 tries, 10 minutes, once), or asks for a new one (once a minute, 5 an hour per email) |
| `POST /api/auth/google`, `GET /api/auth/config` | "Continue with Google": customers are logged in at once, admins get a code too. An account with the same email is linked |
| `POST /api/auth/logout` | Logs out |
| `GET /api/auth/me` | Who is logged in |
| `GET /api/account` | The customer's own orders and quote requests, for the dashboard |
| `GET /api/account/designs/{id}` | Downloads a file they uploaded |
| `PATCH /api/auth/me`, `POST /api/auth/password` | Changes your own name or password |
| `GET /api/services` | The services customers can ask for right now |
| `/api/admin/...` | The admin panel: main admins, and 2nd admins for what they're allowed. Every request is listed at `/docs` |

## Admins

Everyone who registers is a normal user. Make the first admin in MySQL Workbench:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Log out and in again, and you land in the admin panel (`/admin`). Other admins are added there, under Users.

| Role | Can do |
|---|---|
| `admin` (Main admin) | Everything, and gives others access |
| `staff` (2nd admin) | Only what is ticked for them under Users, e.g. billing only |
| `user` (Customer) | Nothing in the panel |

- The list of permissions is in `app/access.py`. The server checks it on every request; the panel only hides what isn't allowed.
- **New admin request?** It's for main admins only until you put `@allow("...")` under its `@router...` line. Add it to the list in `tests/test_access.py` too, or the tests fail.
- Changing someone's access needs the main admin's own password and logs that person out everywhere.
- Admins and 2nd admins are logged out after 12 hours.
- Recent activity keeps who did what. Only main admins see it.
Postman works too: `POST /api/auth/login` first (it keeps the cookie), then any `/api/admin/...` request.

## How the panel counts

- **Orders**: shop orders, plus quotes the customer accepted. Before that they are under Quotes.
- **Active projects**: confirmed or accepted, in production, or ready.
- **Revenue**: every confirmed order and accepted quote, on the day it was ordered, before delivery and discounts. Money actually received is under Billing.
- **Customers**: everyone who ordered, asked for a quote, registered, or was added by hand, matched by account and phone number.

## Billing

- Confirmed orders and accepted quotes can be billed once; their items and prices come from the database. Other work can be typed in.
- A saved bill or payment is never edited or deleted, only cancelled with a reason. Don't change these tables by hand either.
- A payment can't be more than what is left to pay.
- An order with a bill can't be cancelled or get another price until its bill is cancelled.
- Numbers go up by one without gaps: INV-00001, INV-00002...

## Everyday jobs

Use the admin panel for orders, quotes, prices, products, stock, photos and offers.

Offers: a product can have its own offer price (on the product's page), and Offers gives % off a category or the whole shop between two dates. They don't add up: the customer pays the lowest price. Dates are Sri Lanka dates.
After updating the code, run `python -m app.setup_db` again: it adds new tables and columns.

Orders and quotes sent while logged in belong to that account. Sent while logged out, they don't show on any dashboard.

Back up both the database and `backend/uploads/`. Uploaded files come from strangers: scan them before opening.
