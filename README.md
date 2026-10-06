# 🏡 SARAI — Boutique Stays & Travel Discovery Platform

[![Node.js](https://img.shields.io/badge/Node.js-v24.x-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-v5.x-lightgrey.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen.svg)](https://www.mongodb.com/atlas)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)
[![Tests Passing](https://img.shields.io/badge/Tests-45%20Passing-success.svg)](#-testing--quality-assurance)

**Sarai** is a full-stack web application for discovering, booking, and hosting unique accommodations and serene escapes. Built with modern Node.js, Express.js, MongoDB Atlas, and EJS, Sarai delivers a polished, responsive user experience backed by robust security, authentication, and cloud media management.

---

## 🌟 Key Features

### 🔍 Discovery & Stay Browsing
- **Search & Category Filters**: Search stays in real-time by title, description, city, or country. Filter across categories including *Hotels, Houses, Apartments, Cabins, Guesthouses, and more*.
- **Dynamic Pricing & Tax Calculator**: Interactive nightly rate sliders with real-time tax inclusion toggles.
- **Interactive Mapbox Integration**: Explore listing coordinates and geographic surroundings using Mapbox GL JS with terrain and satellite layer controls.

### 🏡 Host Listing Management (CRUD)
- **Host Stays**: Create listings with detailed descriptions, location details, nightly base pricing, and tax specifications.
- **Media Uploads via Cloudinary**: Upload up to 10 high-resolution photos per listing (JPG/PNG, up to 10 MB each) or use online image URLs.
- **Owner Controls & Protection**: Only the host who created a listing can edit or delete it.

### 📅 Booking & Reservation System
- **Booking Engine**: Guests can select check-in and check-out dates along with guest capacity (up to 16 guests).
- **Conflict & Overlap Prevention**: Prevents duplicate or overlapping bookings for already reserved dates.
- **Business Logic Validations**: Blocks past dates, enforces check-out after check-in, and prevents hosts from booking their own stays.
- **Reservation Management**: Guests can view upcoming and past trips and cancel upcoming reservations when needed.

### ⭐ Reviews & Community Feedback
- **5-Star Rating System**: Guests can leave star ratings and personal reviews on visited listings.
- **Author Authorization**: Reviews can only be deleted by the author who wrote them.
- **Cascade Deletion**: When a host deletes a listing, all associated reviews are automatically cleaned up in MongoDB.

### ❤️ Wishlist & User Dashboard
- **Wishlist Toggle**: One-click heart icon to save favorite stays to the user's personal wishlist.
- **Unified Dashboard**: Separate overview for upcoming reservations, trip history, and hosted properties.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Backend Runtime** | Node.js (CommonJS), Express.js 5 |
| **Database & ODM** | MongoDB Atlas, Mongoose 9 |
| **Session Storage** | `express-session`, `connect-mongo` (MongoDB Atlas session collection) |
| **Authentication** | Passport.js, `passport-local`, `passport-local-mongoose` |
| **Templating Engine** | EJS, `ejs-mate` (Boilerplate layouts) |
| **Frontend Styling** | Custom Vanilla CSS (Design system), Bootstrap 5.3, FontAwesome |
| **Cloud Storage** | Cloudinary v2, `multer`, `multer-storage-cloudinary` |
| **Mapping Engine** | Mapbox GL JS v3 |
| **Input Validation** | Joi validation schemas |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## 📂 Project Architecture

```text
MajorProject/
├── app.js                       # Primary application entrypoint & server bootstrap
├── cloudConfig.js               # Cloudinary and Multer storage configuration
├── middleware.js                # Auth guards, ownership middleware, and Joi validation schemas
├── package.json                 # Project dependencies, scripts, and Node engines
├── .env.example                 # Template for required environment variables
├── .gitignore                   # Excludes node_modules, uploads, and all .env files
│
├── classroom/
│   └── router/
│       └── server.js            # Express app configuration, middleware pipeline & routes
│
├── controllers/                 # MVC Controllers (Business logic)
│   ├── bookingController.js     # Reservation processing, date validation & cancellations
│   ├── dashboardController.js   # Host and guest dashboard views
│   ├── listingController.js     # Listing CRUD, search, and image processing
│   ├── reviewController.js      # Review creation and author-only deletion
│   ├── userController.js        # Registration, login, logout, and safe redirection
│   └── wishlistController.js    # Wishlist toggle and listing favorites
│
├── models/                      # Mongoose Database Schemas
│   ├── booking.js               # Booking schema (guest, listing, dates, totalPrice)
│   ├── Listing.js               # Listing schema with post-remove cascade review cleanup
│   ├── review.js                # Review schema (rating, comment, author ref)
│   └── user.js                  # User schema with unique email & passport plugin
│
├── routes/                      # Express Route Handlers
│   ├── booking.js               # /listings/:id/bookings
│   ├── dashboard.js             # /user/dashboard
│   ├── listing.js               # /listings
│   ├── review.js                # /listings/:id/reviews
│   ├── user.js                  # /user (auth, profile)
│   └── wishlist.js              # /wishlist
│
├── utils/                       # Helper Utilities
│   ├── bookingUtils.js          # Nights calculation, pricing, date overlap checks
│   ├── escapeMongoUri.js        # Safely escapes special characters in MongoDB URI
│   ├── ExpressError.js          # Custom error class with HTTP status codes
│   ├── listingOptions.js        # Allowed category constants
│   └── wrapAsync.js             # Async error handling wrapper
│
├── views/                       # EJS Views & Layouts
│   ├── errors/                  # Custom 404 and error pages
│   ├── includes/                # Navbar, footer, flash alerts
│   ├── layouts/                 # boilerplate.ejs master layout
│   ├── listings/                # Index, show, new, edit templates
│   └── users/                   # Login, signup, bookings, wishlist, dashboard
│
├── public/                      # Static Assets
│   ├── css/style.css            # Responsive custom styles
│   └── js/                      # Frontend scripts (filters, maps, UI scripts)
│
├── init/
│   └── index.js                 # Database seed script for demo data
└── test/                        # Automated Test Suites
    ├── escapeMongoUri.test.js   # MongoDB URI parser tests
    ├── session-mongo.test.js    # MongoDB-backed session persistence tests
    └── production-readiness.test.js # 33 end-to-end integration and security tests
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have installed:
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [Git](https://git-scm.com/)
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB)
- A free [Cloudinary](https://cloudinary.com/) account for photo uploads
- *(Optional)* A [Mapbox](https://www.mapbox.com/) public token for map exploration

---

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Pranshu10khtk/Sarai.git
   cd Sarai
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Copy the `.env.example` file to create your `.env`:
   ```bash
   cp .env.example .env
   ```

   Fill in your credentials in `.env`:
   ```env
   # MongoDB Atlas Connection URI
   ATLASDB_URL=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/sarai?retryWrites=true&w=majority

   # Express Session Secret
   SESSION_SECRET=your_long_random_session_secret_string

   # Cloudinary Media Configuration
   CLOUD_NAME=your_cloudinary_cloud_name
   CLOUD_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret

   # Mapbox Public Access Token (Optional)
   MAP_TOKEN=your_mapbox_public_token

   # Environment Mode
   NODE_ENV=development
   PORT=8080
   ```

4. **(Optional) Seed Database with Sample Stays:**
   ```bash
   node init/index.js
   ```

5. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   *Or for production start:*
   ```bash
   npm start
   ```

6. **Open in Browser:**
   Navigate to [http://localhost:8080](http://localhost:8080).

---

## 🧪 Testing & Quality Assurance

Sarai includes a comprehensive automated test suite powered by the native Node.js test runner:

```bash
npm test
```

### What is Tested:
- **Security Headers**: Verifies `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Authentication & Registration**:
  - Rejection of passwords shorter than 8 characters.
  - Rejection of invalid email formats.
  - Prevention of duplicate email and duplicate username signups.
  - Successful user login with username or email.
  - Prevention of Open Redirect attacks on post-login redirects.
- **Authorization & IDOR Protection**:
  - Unauthenticated access blocks on protected routes.
  - Cross-user editing and deletion prevention on listings.
  - Prevention of hosts booking their own property.
  - Non-author deletion prevention on reviews.
  - Cross-user cancellation prevention on reservations.
- **Booking Logic**:
  - Rejection of check-outs scheduled before check-in.
  - Rejection of bookings overlapping existing reservations.
- **Database & Cascade Operations**:
  - Verifies that deleting a listing cascade-deletes all related reviews.
  - Graceful 404 handling on malformed MongoDB ObjectIds (`CastError`).
- **Session Management**:
  - MongoDB Atlas session persistence and multi-server restart durability.

---

## 🔒 Security Hardening

- **HTTPS-Aware Cookie Security**: Cookies are configured with `httpOnly: true`, `sameSite: "lax"`, and `secure: true` in production environments.
- **Reverse Proxy Support**: Configured with `app.set("trust proxy", 1)` for cloud deployments behind load balancers.
- **Input Sanitization & Validation**:
  - Joi schema validation for all incoming listing, booking, and review payloads.
  - Server-side email format regex checks and case-normalization.
  - Open Redirect mitigation on `returnTo` and `Referrer` redirection headers.
- **NoSQL Injection Resistance**: Safe parameter typing and parameterized Mongoose queries.
- **XSS Mitigation**: Contextual EJS HTML-escaping across all user-generated content.

---

## 🚢 Production Deployment

Sarai is production-ready and can be deployed to platforms like **Render**, **Railway**, **Heroku**, or **AWS**:

1. **Set Environment Variables on Hosting Platform**:
   - `NODE_ENV=production`
   - `ATLASDB_URL=<your-mongodb-atlas-uri>`
   - `SESSION_SECRET=<strong-random-secret>`
   - `CLOUD_NAME=<your-cloud-name>`
   - `CLOUD_API_KEY=<your-api-key>`
   - `CLOUDINARY_API_SECRET=<your-api-secret>`
   - `MAP_TOKEN=<your-mapbox-token>`
2. **Build & Start Commands**:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start` *(or `node app.js`)*
3. **Dynamic Port**: Sarai automatically reads `process.env.PORT` provided by the cloud host.

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).
