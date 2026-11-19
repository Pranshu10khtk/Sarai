# Sarai — Travel and Accommodation Booking Platform

Sarai helps travelers discover places to stay and gives hosts tools to publish and manage accommodation listings.

[Live application](https://sarai-71th.onrender.com/) · [GitHub repository](https://github.com/Pranshu10khtk/Sarai)

## Project Overview

Sarai is a web application for browsing accommodation, viewing property details, and making date-based bookings. Travelers can save stays and leave reviews; hosts can manage their listings and see booking activity.

The project is intended for basic stay discovery and booking. It does not currently process payments.

## Key Features

- Register and sign in with a local username and password. Users can sign in with their username or email.
- Browse listings and search/filter by text, stay category, price range, and tax display.
- View listing details, reviews, and a Mapbox map.
- Create, edit, and delete listings, with ownership checks.
- Upload listing photos to Cloudinary (JPEG/PNG, up to 10 files and 10 MB per file).
- Create bookings with date and guest-count validation, tax calculation, and checks for overlapping bookings and booking your own listing.
- Cancel bookings, save listings to a wishlist, and view host or guest dashboards.
- Post and manage ratings and reviews.
- Use a responsive interface on desktop and mobile.

> Facebook sign-in is not configured; account authentication currently uses Passport Local.

## Screenshots

There are no application screenshots committed to the repository yet. The images in `public/images/` are interface assets, not screenshots.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | EJS, HTML, CSS, JavaScript, Bootstrap, Font Awesome |
| Backend | Node.js 24.18.0, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication and sessions | Passport Local, `passport-local-mongoose`, `express-session`, `connect-mongo` |
| Validation | Joi |
| Image uploads | Multer, Cloudinary |
| Maps | Mapbox GL JS and Mapbox geocoding |
| Testing | Node.js built-in test runner (`node:test`) |

## Project Architecture

```text
Sarai/
├── classroom/router/server.js  # Main Express entry point used by npm scripts
├── app.js                      # Alternate application bootstrap
├── cloudConfig.js              # Cloudinary upload configuration
├── middleware.js               # Authentication, authorization, and validation
├── controllers/                # Request handlers
├── models/                     # Mongoose models
├── routes/                     # Express routes
├── utils/                      # Booking and listing helpers
├── views/                      # EJS pages, layouts, and partials
│   ├── layouts/
│   ├── listings/
│   └── users/
├── public/
│   ├── css/
│   ├── images/
│   └── js/
├── init/                       # Database initialization script
├── test/                       # Unit and MongoDB-backed tests
├── .env.example                # Environment variable template
├── package.json                # Dependencies and npm scripts
└── package-lock.json
```

## Installation and Setup

### Prerequisites

- [Node.js 24.18.0](https://nodejs.org/) and npm
- MongoDB locally or a [MongoDB Atlas](https://www.mongodb.com/atlas) database
- Git

### Run locally

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/Pranshu10khtk/Sarai.git
   cd Sarai
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS, Linux, or Git Bash, use `cp .env.example .env`.

4. Set the environment variables described below. For MongoDB Atlas, use a database connection URI and allow your development machine in the Atlas network access list. If `ATLASDB_URL` is not set, the app uses `mongodb://127.0.0.1:27017/majorproject`.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:8080](http://localhost:8080). The default port is `8080`; set `PORT` to use another port.

For a regular start without Node's watch mode, run `npm start`.

## Environment Variables

The following sample contains placeholders only. Replace them locally; do not commit real credentials.

```dotenv
ATLASDB_URL=mongodb+srv://<username>:<password>@<cluster>/<database>
SESSION_SECRET=replace-with-a-long-random-secret
CLOUD_NAME=
CLOUD_API_KEY=
CLOUDINARY_API_SECRET=
MAP_TOKEN=
NODE_ENV=development
PORT=8080
```

| Variable | Required? | Purpose |
| --- | --- | --- |
| `ATLASDB_URL` | Optional when using local MongoDB | MongoDB connection URI. The app also accepts the legacy name `databaselink`; without either, it uses the local URI above. |
| `SESSION_SECRET` | Set for deployment; recommended locally | Secret used to sign session cookies. |
| `CLOUD_NAME` | Optional | Cloudinary cloud name for listing image uploads. Legacy alias: `CLODE_NAME`. |
| `CLOUD_API_KEY` | Optional | Cloudinary API key. Legacy alias: `CLODE_API_KEY`. |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret. Legacy alias: `API_SECRET`. |
| `MAP_TOKEN` | Optional | Mapbox access token for maps on listing detail pages. It is sent to the browser, so use a public token restricted to your domain. |
| `NODE_ENV` | Optional | Set to `production` when deploying. |
| `PORT` | Optional | HTTP port; defaults to `8080`. |

Image uploads require Cloudinary credentials. Mapbox maps require `MAP_TOKEN`; the rest of the application can run without either integration. URL-encode special characters in MongoDB credentials.

## Application Usage

1. Open the landing page and browse available stays.
2. Register or sign in to access booking and account features.
3. Search or filter listings, then open a property to review its details and map.
4. Select dates and guests to create a booking, or save the stay to your wishlist.
5. Hosts can create and manage listings; guests and hosts can review their booking and listing activity in their dashboards.

## Testing

Run the test suite with:

```bash
npm test
```

The tests use Node's built-in test runner. Tests covering routes and MongoDB-backed sessions need a reachable MongoDB instance; use a development or test database, not production.

## Security and Validation

- Passport Local handles username/password authentication, with sessions stored in MongoDB.
- Listing and review actions include authentication and ownership checks.
- Request data is validated with Joi.
- Session cookies use `httpOnly` and `sameSite` settings; production configuration enables secure cookies and proxy handling.

## Deployment

The live application is hosted on Render: [https://sarai-71th.onrender.com/](https://sarai-71th.onrender.com/).

The repository does not include a Render-specific configuration file. Configure the environment variables in the Render dashboard, connect a MongoDB database, and use `npm start` as the start command. Set `NODE_ENV=production` and provide a strong `SESSION_SECRET`.

## Future Improvements

These are possible enhancements, not implemented features:

- Add payment processing for bookings.
- Configure a supported OAuth provider; Facebook OAuth is not currently set up.
- Add email verification and password recovery.
- Commit screenshots and expand automated browser-level testing.

## Author and Project Links

- GitHub repository: [Pranshu10khtk/Sarai](https://github.com/Pranshu10khtk/Sarai)
- Live application: [sarai-71th.onrender.com](https://sarai-71th.onrender.com/)
- X: [@PRANSHU62133924](https://x.com/PRANSHU62133924)
- Instagram: [@pranahu_khtk](https://www.instagram.com/pranahu_khtk?fqnt=aW56NHJxbHY0dmN6)
- LinkedIn: [Pranshu Khatik](https://www.linkedin.com/in/pranshu-khatik-4118b53b2/)
- License: ISC (declared in `package.json`)
