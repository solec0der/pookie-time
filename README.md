# pookie-time 💕

A beautiful app to keep track of your pookie's work schedule. Upload PDF schedules and sync them to your calendar!

## Features

- 📄 **PDF Upload** - Upload work schedule PDFs and automatically extract shifts
- 📅 **Calendar View** - Beautiful calendar showing all upcoming shifts
- 📋 **List View** - Easy-to-scan list of upcoming shifts
- 🔗 **iCal Subscription** - Subscribe to the schedule in your calendar app
- 🔐 **Google Sign-in** - Secure authentication with Google
- 💅 **Beautiful UI** - Warm, playful, and sophisticated design

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Database**: Firebase Firestore
- **Auth**: Firebase Auth (Google Sign-in)
- **PDF Parsing**: pdf-parse
- **Calendar**: ical-generator
- **Animations**: Framer Motion
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- Firebase project with Firestore and Auth enabled
- Vercel account (for deployment)

### Setup

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd pookie-time
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env.local` file based on `env.example`:
   ```bash
   cp env.example .env.local
   ```

4. Fill in your Firebase credentials in `.env.local`

5. Set up Firebase:
   - Create a Firebase project at https://console.firebase.google.com
   - Enable Firestore Database
   - Enable Authentication with Google provider
   - Create a service account for admin SDK
   - Add your credentials to `.env.local`

6. Run the development server:
   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000)

### Firebase Security Rules

Add these rules to your Firestore:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Shifts collection - authenticated users can read/write
    match /shifts/{shiftId} {
      allow read, write: if request.auth != null;
    }
    
    // Settings collection - authenticated users can read/write
    match /settings/{settingId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Deployment

### Vercel

1. Push your code to GitHub
2. Import the project to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

## PDF Format Support

The app supports two PDF formats:

1. **Simple Einsatzplan** - Individual schedules with dates and times
2. **Operateur Tables** - Multi-employee schedule tables

Example supported format:
```
Einsatzplan
Björn Kunz
23.12.2025
12:30-21:00 G / Kioskkasse 3 (Frühdienst)
```

## License

MIT

---

Made with 💕 for pookies everywhere

