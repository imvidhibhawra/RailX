# 🚆 RailX – Next Generation AI Railway Reservation Platform

RailX is a modern, AI-powered railway reservation system designed to provide a seamless, fast, and secure ticket booking experience. Inspired by modern SaaS applications, RailX combines an elegant user interface with a scalable backend architecture to deliver real-time train search, seat selection, secure payments, and personalized user dashboards.

The project is built using a full-stack TypeScript architecture with **Next.js** on the frontend and **Node.js + Express.js** on the backend. It leverages **PostgreSQL**, **Prisma ORM**, **Redis**, and **JWT Authentication** to provide a production-ready railway booking platform.

---

# ✨ Features

## 🔐 Authentication & Security
- User Registration & Login
- JWT Authentication (Access & Refresh Tokens)
- Google OAuth Login
- GitHub OAuth Login
- Email & SMS OTP Verification
- Two-Factor Authentication (2FA)
- Role-Based Access Control (User, Admin, Super Admin)
- Password Encryption using Bcrypt
- Secure HTTP Cookies
- CSRF Protection
- Helmet Security Headers
- Rate Limiting
- Audit Logging

---

## 🚆 Train Search
- Search trains by source, destination, and journey date
- Live station auto-suggestions
- Class-wise seat availability
- Journey duration and fare details
- Popular routes
- Recent searches
- Train live status

---

## 🎫 Ticket Booking
- Multi-step booking process
- Passenger profile management
- Interactive seat selection
- Auto seat allocation
- Fare calculation
- Meal preferences
- Travel insurance
- Promo code support
- PNR generation
- Booking confirmation

---

## 💳 Payment System
- Razorpay Integration
- UPI Payments
- Credit/Debit Cards
- Net Banking
- Wallet Payments
- Payment Verification
- Refund Management
- Payment History

---

## 👤 User Dashboard
- Upcoming Trips
- Booking History
- Loyalty Points
- User Profile
- Saved Passenger Profiles
- Notification Center
- Spending Analytics
- Rebook Previous Journey

---

## 📱 Responsive Design
- Mobile Friendly
- Tablet Support
- Desktop Support
- Dark Mode
- Light Mode
- Glassmorphism UI
- Smooth Animations using Framer Motion

---

# 🛠️ Tech Stack

## Frontend
- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- ShadCN UI
- Framer Motion
- TanStack Query
- Zustand

## Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis

## Authentication
- JWT
- Passport.js
- Google OAuth
- GitHub OAuth
- OTP Verification

## Database
- PostgreSQL
- Prisma ORM

## Payment Gateway
- Razorpay

## Notifications
- Nodemailer
- Twilio SMS

## Deployment
- Docker
- Docker Compose

---

# 📂 Project Structure

```
railx/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── store/
│   └── types/
│
├── backend/
│   ├── prisma/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── repositories/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       └── types/
│
├── docker-compose.yml
└── README.md
```

---

# 🗄️ Database Models

- User
- Passenger Profile
- Station
- Train
- Train Schedule
- Coach
- Seat
- Booking
- Ticket
- Payment
- Notification
- Loyalty Transaction
- Audit Log

---

# 🚀 Installation

## Clone Repository

```bash
git clone https://github.com/yourusername/railx.git
```

```bash
cd railx
```

---

## Install Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Install Backend

```bash
cd backend
npm install
```

---

## Configure Environment Variables

Create a `.env` file in the backend directory.

Example:

```env
DATABASE_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=

REDIS_URL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
```

---

## Run Database

```bash
npx prisma generate
```

```bash
npx prisma migrate dev
```

```bash
npm run seed
```

---

## Start Backend

```bash
npm run dev
```

---

## Start Frontend

```bash
cd frontend
npm run dev
```

Open your browser:

```
http://localhost:3000
```

---

# 🔒 Security Features

- JWT Authentication
- Refresh Tokens
- Role-Based Access Control
- Password Hashing
- CSRF Protection
- Helmet
- Rate Limiting
- Redis Seat Locking
- Secure Cookies
- Input Validation using Zod

---

# 📈 Performance Optimizations

- Redis Caching
- Database Indexing
- Dynamic Imports
- Next.js Image Optimization
- API Compression
- Optimized Prisma Queries

---

# 🎯 Future Enhancements

- AI-based Train Recommendations
- Predictive Seat Availability
- Voice-Based Ticket Booking
- Chatbot Support
- Live GPS Train Tracking
- Offline Ticket Storage
- PWA Support
- Multi-language Support

---

# 👨‍💻 Developed By

**Vidhi Bhawra**

Full Stack Developer | Frontend Developer | AI & Automation Enthusiast

---

# 📄 License

This project is developed for educational, research, and portfolio purposes.

---

# ⭐ Acknowledgements

- Indian Railways
- IRCTC
- Next.js
- React
- Prisma
- PostgreSQL
- Redis
- Tailwind CSS
- ShadCN UI
- Framer Motion
- Razorpay
- Express.js

---

## 🌟 Project Summary

RailX is a next-generation railway reservation platform that combines modern web technologies with a scalable backend architecture to deliver a fast, secure, and user-friendly ticket booking experience. Built with Next.js, Express.js, PostgreSQL, Redis, and Prisma ORM, the platform offers intelligent train search, real-time seat availability, secure online payments, interactive booking, and personalized user dashboards, making it a production-ready full-stack application.
