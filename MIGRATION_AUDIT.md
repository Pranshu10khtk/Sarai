# SARAI — EJS to MERN Stack Migration Audit (Phase 1)

> **Status:** Phase 1 complete — read-only repository audit and migration blueprint.  
> **No destructive changes, schema edits, route removals, or dependency changes have been made.**

---

## 1. Existing Functionality Inventory

| Domain | Capability | Current Implementation |
| --- | --- | --- |
| **Landing Page** | Editorial landing page with text-focused hero, destination search bar, popular search chips (`Goa`, `Manali`, `Jaipur`, `Udaipur`), `Advanced Search` link, `Choose Your Stay` showcase, `Why SARAI?` section, and social/brand footer | `views/landing.ejs`, `public/css/landing.css`, `listingController.landing` (`GET /`) |
| **About Page** | Brand story, stats bar, feature overview, tech stack summary, and CTAs | `views/about.ejs`, `listingController.about` (`GET /about`, `GET /about-us` redirect) |
| **Listings Discovery** | Browse all stays, category tabs (`All`, `Hotel`, `House`, `Apartment`, `Cabin`, `Guesthouse`, `Other`), text search (`?q=`), price min/max filter, tax-inclusive price toggle (`taxApplicable` + `taxRate`), and deep-link filter drawer (`?filters=open`, `?category=`) | `views/listings/index.ejs`, `public/js/listing-filters.js`, `public/js/script.js`, `listingController.index` (`GET /listings`) |
| **Listing Details** | Multi-photo gallery + full-screen swipe/keyboard modal viewer (`?photo=` URL sync), Share (Web Share API / clipboard), Wishlist Save toggle, host badge, facts, owner Edit/Delete actions, booking form / login prompt, reviews list/form, and Mapbox interactive map with layer toggle (`Default`/`Satellite`/`Terrain`) + traffic overlay | `views/listings/show.ejs`, `public/js/map.js`, `public/js/script.js`, `listingController.show` (`GET /listings/:id`) |
| **Create Listing (Host)** | Multi-step form (Basic Info, Location, Drag-and-Drop Photos + URL fallback, Pricing & Tax toggle), live guest card preview, hosting tips sidebar, Cloudinary upload (JPG/JPEG/PNG, up to 10 files) | `views/listings/new.ejs`, `routes/listing.js` (`uploadListingImages`), `cloudConfig.js`, `listingController.newForm` / `create` |
| **Edit Listing (Host)** | Update listing fields, append additional Cloudinary photos to existing gallery, toggle tax settings | `views/listings/edit.ejs`, `middleware.isOwner`, `listingController.edit` / `update` |
| **Delete Listing (Host)** | Delete listing with ownership check and Mongoose cascade delete of associated reviews | `listingController.remove`, `models/Listing.js` (`findOneAndDelete` post hook) |
| **Bookings (Guest)** | Create booking with check-in/out validation, guest count (`1–16`), owner self-booking guard, overlap conflict detection, server-side total calculation (including tax); view Upcoming/Past/All trips with tab filters and `<dialog>` cancellation modal; cancel own booking | `views/users/bookings.ejs`, `routes/booking.js`, `controllers/bookingController.js`, `utils/bookingUtils.js` |
| **Reviews (Guest)** | Post 1–5 star rating + comment on a listing; delete own review with ownership check and pull reference from `Listing.reviews` | `routes/review.js`, `controllers/reviewController.js`, `middleware.isReviewAuthor` |
| **Wishlist** | Toggle save/unsave stay (supports AJAX JSON + form redirect fallback); guest fallback to `localStorage` (`sarai-favorites`) on browse cards; dedicated wishlist page | `routes/wishlist.js`, `controllers/wishlistController.js`, `views/users/wishlist.ejs`, `public/js/script.js` |
| **User Dashboard** | Time-based greeting, summary stats, top 3 upcoming trips, top 3 saved stays with remove toggle, host section (top 3 user listings or "Become a Host" promo) | `routes/dashboard.js`, `controllers/dashboardController.js`, `views/users/dashboard.ejs` |
| **Authentication** | Local signup (username ≥ 3, email regex, password ≥ 8, duplicate check, auto-login), login by **username or email**, password visibility toggle, `returnTo` open-redirect sanitization, logout, MongoDB-backed session persistence across restarts | `routes/user.js`, `controllers/userController.js`, `classroom/router/server.js` (Passport Local + `connect-mongo`), `views/users/login.ejs`, `views/users/signup.ejs` |
| **Facebook OAuth (Stub)** | Placeholder link that flashes a message explaining OAuth credentials are not configured | `GET /user/facebook` → `userController.facebookSignup` |
| **Error Handling** | Custom `ExpressError`, `CastError` → 404, `MulterError` → 400, fallback 404/500 error page | `utils/ExpressError.js`, `views/errors/404.ejs`, `classroom/router/server.js` |
| **Security Headers** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `trust proxy` in production | `classroom/router/server.js` |
| **Classroom / Demo Routes** | Cookie, stateful/stateless, session, and flash educational routes (`/classroom/*`); non-production `/demouser` creator | `classroom/router/server.js` |
| **Email / Payment Services** | **None present** in repository or `package.json` | N/A |

---

## 2. Existing Route Inventory & Proposed API Mapping

### Existing Express Routes (HTML / Mixed)

| Method & Path | Middleware | Controller Handler | Proposed MERN Equivalent |
| --- | --- | --- | --- |
| `GET /` | — | `listingController.landing` | React `/` (`Home.jsx`) |
| `GET /about` | — | `listingController.about` | React `/about` (`About.jsx`) |
| `GET /about-us` | — | Inline redirect → `/about` | React redirect `/about-us` → `/about` |
| `GET /listings` | — | `listingController.index` | React `/listings` + **`GET /api/listings`** (`?q=`) |
| `GET /listings/new` | `isLoggedIn` | `listingController.newForm` | React `/listings/new` (protected) |
| `POST /listings` | `isLoggedIn`, `uploadListingImages`, `validateListing` | `listingController.create` | **`POST /api/listings`** (multipart or JSON) |
| `GET /listings/:id` | — | `listingController.show` | React `/listings/:id` + **`GET /api/listings/:id`** |
| `GET /listings/:id/edit` | `isLoggedIn`, `isOwner` | `listingController.edit` | React `/listings/:id/edit` (protected + owner check) |
| `PUT /listings/:id` | `isLoggedIn`, `isOwner`, `uploadListingImages`, `validateListing` | `listingController.update` | **`PUT /api/listings/:id`** (multipart or JSON) |
| `DELETE /listings/:id` | `isLoggedIn`, `isOwner` | `listingController.remove` | **`DELETE /api/listings/:id`** |
| `POST /listings/:id/bookings` | `isLoggedIn`, `validateBooking` | `bookingController.create` | **`POST /api/listings/:id/bookings`** |
| `DELETE /listings/:id/bookings/:bookingId` | `isLoggedIn` | `bookingController.remove` | **`DELETE /api/bookings/:bookingId`** (or keep nested `/api/listings/:id/bookings/:bookingId`) |
| `POST /listings/:id/reviews` | `isLoggedIn`, `validateReview` | `reviewController.create` | **`POST /api/listings/:id/reviews`** |
| `DELETE /listings/:id/reviews/:reviewId` | `isLoggedIn`, `isReviewAuthor` | `reviewController.remove` | **`DELETE /api/listings/:id/reviews/:reviewId`** |
| `GET /user/signup` | — | `userController.showSignup` | React `/user/signup` |
| `POST /user/signup` | — | `userController.signup` | **`POST /api/auth/signup`** (alias `/api/users/signup` optional) |
| `GET /user/login` | — | `userController.showLogin` | React `/user/login` |
| `POST /user/login` | `passport.authenticate("local")` | `userController.login` | **`POST /api/auth/login`** |
| `POST /user/logout` | — | `userController.logout` | **`POST /api/auth/logout`** |
| `GET /user/facebook` | — | `userController.facebookSignup` | Keep stub / show informational notification |
| *(new helper)* | — | — | **`GET /api/auth/me`** (returns current session user or `null`) |
| *(new helper)* | — | — | **`GET /api/config`** (returns public runtime config: `mapToken`, `listingCategories`) |
| `GET /user/bookings` | `isLoggedIn` | `bookingController.index` | React `/user/bookings` + **`GET /api/bookings`** |
| `GET /user/dashboard` | `isLoggedIn` | `dashboardController.dashboard` | React `/user/dashboard` + **`GET /api/users/dashboard`** |
| `GET /user/wishlist` | `isLoggedIn` | Redirect → `/wishlist` | React redirect `/user/wishlist` → `/wishlist` |
| `GET /wishlist` | `isLoggedIn` | `wishlistController.index` | React `/wishlist` + **`GET /api/wishlist`** |
| `POST /wishlist/favorite` | `isLoggedIn` | `wishlistController.toggle` | **`POST /api/wishlist/toggle`** (preserve `/wishlist/favorite` JSON support) |
| `GET /classroom/*` | — | Inline demo routes | Keep untouched during migration |
| `GET /demouser` | `!isProduction` | Inline demo route | Keep untouched during migration |

> **Transition rule:** Existing HTML routes will remain active until their React pages and `/api/*` endpoints pass verification. We will mount all `/api/*` endpoints **before** the SPA fallback so API traffic is never intercepted.

---

## 3. EJS Template & Partial → React Mapping

| Existing EJS File | Role | Target React Component / Page |
| --- | --- | --- |
| `views/layouts/boilerplate.ejs` | HTML shell, fonts, Bootstrap/FA/Mapbox CDNs, navbar/flash/body/footer | `client/index.html` + `src/layouts/MainLayout.jsx` + `src/layouts/LandingLayout.jsx` |
| `views/includes/navbar.ejs` | Sticky dark-teal navbar, auth dropdown, mobile slide-out drawer, landing variant | `src/components/Navbar.jsx` |
| `views/includes/footer.ejs` | Site footer + landing footer variant with social icons (`X`, `Instagram`, `LinkedIn`) | `src/components/Footer.jsx` |
| `views/includes/flash-success.ejs` | Success alert banner | `src/components/FlashMessage.jsx` + `src/context/FlashContext.jsx` |
| `views/includes/flash-error.ejs` | Error alert banner | `src/components/FlashMessage.jsx` + `src/context/FlashContext.jsx` |
| `views/includes/loader.ejs` | Animated SVG brand loader (currently unincluded in `boilerplate.ejs`) | `src/components/Loader.jsx` (optional loading state) |
| `views/landing.ejs` | Active homepage (`/`) | `src/pages/Home.jsx` |
| `views/home.ejs` | Legacy homepage (currently unrouted) | Do not duplicate; superseded by `Home.jsx` + `Listings.jsx` |
| `views/about.ejs` | Project overview & story | `src/pages/About.jsx` |
| `views/listings/index.ejs` | Browse, category tabs, search, price/tax filters, card grid | `src/pages/Listings.jsx` + `src/components/ListingCard.jsx` + `src/components/SearchFilterBar.jsx` |
| `views/listings/show.ejs` | Listing detail, gallery/lightbox, share/save, booking widget, reviews, Mapbox map | `src/pages/ListingDetails.jsx` + `src/components/PhotoGallery.jsx` + `src/components/BookingForm.jsx` + `src/components/ReviewsSection.jsx` + `src/components/ListingMap.jsx` |
| `views/listings/new.ejs` | Host listing creator with dropzone + live preview card | `src/pages/NewListing.jsx` |
| `views/listings/edit.ejs` | Edit listing + append Cloudinary images | `src/pages/EditListing.jsx` |
| `views/users/login.ejs` | Login page (username or email + show/hide password) | `src/pages/Login.jsx` |
| `views/users/signup.ejs` | Signup page (email form + Facebook placeholder) | `src/pages/Signup.jsx` |
| `views/users/bookings.ejs` | My Bookings (stats, tabs, cards, cancel `<dialog>`) | `src/pages/Bookings.jsx` |
| `views/users/dashboard.ejs` | Guest + Host dashboard | `src/pages/Dashboard.jsx` |
| `views/users/wishlist.ejs` | Saved stays grid + remove controls | `src/pages/Wishlist.jsx` |
| `views/errors/404.ejs` | Error / Not Found page | `src/pages/ErrorPage.jsx` |

---

## 4. Existing Backend Dependencies, Scripts & Environment

### Runtime & Dependencies (`package.json`)
- **Node Engine:** `24.18.0` (`commonjs`)
- **Server Entry Point:** `classroom/router/server.js` (`npm start` = `node --no-deprecation classroom/router/server.js`, `npm run dev` = `node --watch classroom/router/server.js`). `app.js` re-exports and boots the same server.
- **Core Stack:** `express@^5.3.0`, `mongoose@^9.10.1`, `dotenv@^17.4.2`, `cookie-parser@^1.4.7`, `method-override@^3.0.0`, `joi@^18.2.9`
- **Auth & Sessions:** `passport@^0.7.0`, `passport-local@^1.0.0`, `passport-local-mongoose@^9.1.0`, `express-session@^1.19.0`, `connect-mongo@^6.0.0`, `connect-flash@^0.1.1`
- **Media Uploads:** `multer@^2.4.0`, `cloudinary@^2.11.0`, `multer-storage-cloudinary@^4.0.0`
- **View Engine (remove only in Phase 9):** `ejs@^6.0.1`, `ejs-mate@^4.0.0`
- **Test Runner:** `node --test` (`npm test`)

### Environment Variables (Keys Verified Present in `.env`)
- MongoDB: `ATLASDB_URL`, legacy alias `databaselink` (escaped via `utils/escapeMongoUri.js`)
- Sessions: `SESSION_SECRET`
- Cloudinary: `CLODE_NAME`, `CLODE_API_KEY`, `API_SECRET` (code also supports `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUDINARY_API_SECRET`)
- Mapbox: `MAP_TOKEN` (public browser token — expose only this to client, **never** Cloudinary/DB/session secrets)
- Runtime: `NODE_ENV`, `PORT` (defaults to `8080`)

### External Integrations
- **MongoDB Atlas:** Primary DB (`sessions` collection shared via Mongoose `MongoClient` promise).
- **Cloudinary:** Folder `Sarai_DEV`, formats `png`/`jpg`/`jpeg`, up to 10 files per request, 10 MB per file (`routes/listing.js`).
- **Mapbox:** Client-side GL JS `v3.30.0` + Geocoding v5 (`https://api.mapbox.com/geocoding/v5/mapbox.places/...`) with Bhopal fallback center `[77.4125, 23.2589]` and 5 nearby demo markers.
- **CDNs loaded in `boilerplate.ejs`:** Google Fonts (`Plus Jakarta Sans`), Bootstrap `5.3.8`, Font Awesome `7.3.1`, Mapbox GL JS `v3.30.0`.

---

## 5. Authentication & Session Flow

1. **Strategy:** `passport-local` configured in `classroom/router/server.js`. Looks up `User` by exact `username` OR lowercased `email`, then authenticates via `User.authenticate()` (`passport-local-mongoose` scrypt/salt hash).
2. **Serialization:** `User.serializeUser()` / `User.deserializeUser()` stores `username` in `session.passport.user`.
3. **Session Store:** `connect-mongo` (`collectionName: "sessions"`, `touchAfter: 86400s`), reusing Mongoose's connected `MongoClient`.
4. **Cookie Policy:** `httpOnly: true`, `sameSite: "lax"`, `secure: isProduction` (`trust proxy: 1` when `NODE_ENV === "production"`), `maxAge: 7 days`.
5. **Same-Origin Serving (Initial Render Deployment):** Because Express will serve both `client/dist` and `/api/*` from the same Render origin, session cookies work automatically with `credentials: "include"` / `"same-origin"` without cross-domain cookie changes.
6. **Authorization Guards (`middleware.js`):**
   - `isLoggedIn`: Currently redirects unauthenticated requests to `/user/login`. For `/api/*`, return `401 JSON` instead of a 302 HTML redirect.
   - `isOwner`: Compares `foundListing.owner.equals(req.user._id)`. For `/api/*`, return `403 JSON`.
   - `isReviewAuthor`: Compares `foundReview.author.equals(req.user._id)`. For `/api/*`, return `403 JSON`.
   - Booking create/cancel: Enforces `owner !== req.user` and `booking.guest.equals(req.user._id)`.

---

## 6. Database Relationships

No schema changes are required for the migration.

- **`User` (`models/user.js`):**
  - `email` (String, unique, lowercase, trimmed, required)
  - `username`, `hash`, `salt` (added by `passport-local-mongoose`)
  - `wishlist`: `[ObjectId]` → `ref: "listing"`
- **`listing` (`models/Listing.js`)** *(note lowercase model name!)*:
  - `title` (required), `description`, `price` (min 0, required), `location`, `country`
  - `taxApplicable` (Boolean, default `false`), `taxRate` (0–100, default `0`)
  - `category` (enum: `Hotel`, `House`, `Apartment`, `Cabin`, `Guesthouse`, `Other`, default `Other`)
  - `image` (`{ filename, url }`), `images` (`[{ filename, url }]`)
  - `owner`: `ObjectId` → `ref: "User"` (required)
  - `reviews`: `[ObjectId]` → `ref: "Review"`
  - Post-hook on `findOneAndDelete`: cascade deletes all referenced `Review` documents.
- **`Booking` (`models/booking.js`):**
  - `listing`: `ObjectId` → `ref: "listing"` (required)
  - `guest`: `ObjectId` → `ref: "User"` (required)
  - `checkIn`, `checkOut` (Date, required), `guests` (Number, min 1, required), `totalPrice` (Number, min 0, required), `createdAt`
- **`Review` (`models/review.js`):**
  - `comment` (String, required), `rating` (1–5), `createdAt`, `author`: `ObjectId` → `ref: "User"` (required)
- **`sessions` (managed by `connect-mongo`):**
  - `_id`, `expires`, `session` (JSON string containing `passport.user`, flash messages, `returnTo`).

---

## 7. Potential Migration Risks & Edge Cases

1. **Express 5 SPA Fallback Syntax:** `package.json` uses **`express@^5.3.0`**. Wildcard `app.get("*", ...)` throws a `PathError` in Express 5; the SPA fallback must use Express 5 syntax (e.g., `app.get("/{*splat}", ...)` or a non-`/api` middleware handler) registered *after* all `/api/*`, static, and asset routes.
2. **HTML Redirects vs JSON APIs:** `middleware.js` (`isLoggedIn`, `isOwner`, `isReviewAuthor`) and controllers currently call `req.flash(...)` + `res.redirect(...)`. API routes must return structured JSON with proper HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`) without breaking existing EJS routes during the transition.
3. **Form Payload Shapes:** Joi schemas validate `req.body.listing`, `req.body.booking`, and `req.body.review`. React API calls using `FormData` (for Cloudinary file uploads on create/edit listing) must serialize nested `listing[field]` keys OR API middleware should normalize flat/nested payloads before Joi runs.
4. **Upload Limit Hint Mismatch:** `routes/listing.js` enforces **10 MB** per file (up to 10 photos), and `edit.ejs` says 10 MB, whereas `new.ejs` displays *"up to 5 MB each"*. Align UI copy in React to 10 MB to match backend enforcement.
5. **Unwired UI Controls in Existing Templates:**
   - `views/users/login.ejs` has a `remember` checkbox not currently consumed by `userController.login`.
   - `views/users/signup.ejs` validates `terms` checkbox client-side only (`required`).
   - `views/listings/show.ejs` hardcodes *"New listing"* in `.show-listing-facts` even when reviews exist (average rating is shown in the reviews header).
   - `views/about.ejs` lists `"EJS & EJS-Mate Templates"` in its tech stack pills (update to React/Vite when migrating).
6. **CSS Isolation & Latest Visual State (Commit `819b882`):** `public/css/style.css` is 7,536 lines long and `public/css/landing.css` (1,333 lines) overrides landing styles at the bottom to share the dark-teal `#0d2c2d` navbar and `--sarai-page` palette. Preserve this exact latest styling when porting to React and avoid breaking global class names.
7. **Mapbox Runtime Config & Security:** `MAP_TOKEN` must be provided to the React client via `GET /api/config` (and optional `VITE_MAP_TOKEN` build env fallback) so Render deploys work without renaming existing env vars. Never expose Cloudinary secrets or `SESSION_SECRET`.
8. **Production `Render` Deployment:** Keep `npm start` working smoothly (`build` script builds `client/dist` via Vite before server starts, and Render build command runs `npm install && npm run build`). Preserve `client/public` static assets (favicons, `/images/category-*.png`) so no asset URLs break.
9. **Test Compatibility:** Existing `test/production-readiness.test.js` and `test/session-mongo.test.js` hit HTML form routes (`/user/login`, `/listings`, etc.). Keep those routes working until dedicated `/api/*` tests are added and verified alongside them.
10. **Windows DNS Workaround in `server.js`:** `server.js` lines 7–23 dynamically override DNS on Windows when only `127.*` DNS servers appear. Preserve this safely.
11. **Lowercase Mongoose Model Name:** `"listing"` must remain lowercase so existing MongoDB collections and `ref: "listing"` references stay intact.

---

## 8. Files That Can Be Safely Removed **After** Migration (Phase 9 Only)

> **Do NOT delete any of these during Phases 1–8.** Verify imports/tests before removing.

### Already Unreferenced (Safe Candidates)
- `utils/upload.js` — legacy disk-storage Multer helper; `routes/listing.js` uses `cloudConfig.js` (Cloudinary).
- `classroom/router/routes/user.js` — duplicate legacy user router; `server.js` mounts `routes/user.js`.
- `views/home.ejs` — legacy homepage template; `GET /` renders `views/landing.ejs` (`listingController.home` is unused).
- `public/js/home-map.js` — only loaded by unrouted `views/home.ejs`.
- `views/includes/loader.ejs` — currently not included in `boilerplate.ejs` (only remove if not repurposed).
- `verify-mongo.js` — standalone one-off check script (superseded by `test/escapeMongoUri.test.js`).

### Obsolete After React Cutover & Verification (Phase 9)
- Remaining `views/**/*.ejs` templates and partials (18 files total across `views/`, `views/layouts/`, `views/includes/`, `views/listings/`, `views/users/`, `views/errors/`).
- `public/js/script.js`, `public/js/map.js`, `public/js/listing-filters.js` (logic migrated into React components/hooks/utils).
- `ejs` and `ejs-mate` npm dependencies (only after removing `app.set("view engine", "ejs")` and all `res.render` calls).
- Optionally `public/css/*` copies only once imported/bundled cleanly inside `client/`.
