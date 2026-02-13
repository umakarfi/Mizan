# Mizan – Islamic Life Excellence

A React Native (Expo) app for tracking and improving your Islamic life through the **Golden Triangle** framework: Spirituality, Health, and Character. Built with an offline-first architecture using local SQLite storage.

## ✨ Features

### Core Functionality
- **📱 Offline-First**: Complete functionality without internet connection
- **🕌 Daily Prayer Tracking**: One-tap logging for all five daily prayers
- **📊 Dimension Scoring**: Automatic calculation of Spirituality, Health, and Character scores
- **🎮 Gamification**: XP system, levels, and streak tracking
- **📈 Visual Analytics**: Interactive radar chart showing dimension progress
- **💡 Daily Wisdom**: Insights and guidance for continuous improvement

### Key Capabilities
- Track daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha)
- Log steps and Quran pages
- Automatic streak calculation
- Level progression based on XP
- Real-time dimension score updates
- Beautiful Islamic-themed UI (Emerald, Gold, Dark Mode)

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator, or Expo Go app on your phone

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Mizan
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the app**
   ```bash
   npx expo start
   ```
   
   Then press:
   - `i` for iOS simulator
   - `a` for Android emulator
   - Scan QR code with Expo Go app on your phone

## 📁 Project Structure

```
Mizan/
├── app/                    # Expo Router screens
│   ├── _layout.tsx        # Root layout with StoreProvider
│   └── index.tsx          # Main home screen
├── components/             # Reusable UI components
│   ├── RadarChart.tsx     # Dimension visualization
│   ├── QuickLog.tsx       # Daily logging interface
│   ├── DailyWisdom.tsx    # Insights component
│   ├── XPProgressBar.tsx  # Progress indicator
│   └── ...
├── lib/                    # Core utilities
│   ├── DatabaseManager.ts # SQLite database operations
│   ├── StoreContext.tsx   # React Context state management
│   ├── schema.ts          # Database schema definitions
│   └── ...
├── types/                  # TypeScript type definitions
│   └── database.ts        # Database table types
├── constants/              # App constants
│   └── theme.ts           # Theme colors and styles
└── supabase/              # Supabase migrations (for future sync)
    └── migrations/
```

## 🗄️ Database Schema

The app uses local SQLite with the following main tables:

### Dimensions
Stores the 15 dimensions framework with:
- Name, slug, category
- Weight and visibility settings
- Current score (0-10)

### Daily Logs
Tracks daily activities:
- **Prayers**: Boolean flags for each of the 5 daily prayers
- **Steps**: Integer count
- **Quran Pages**: Integer count
- Date-based entries

### Logs
Flexible logging system for custom dimension entries:
- Dimension ID reference
- Metric value
- Optional notes
- Date tracking

### User Stats
User progression data:
- **total_xp**: Cumulative experience points
- **level**: Current level (1 level per 1000 XP)
- **streak_count**: Consecutive days with logs
- **last_log_date**: Most recent log date

## 🎯 How It Works

### Dimension Scoring
- **Spirituality**: Calculated from prayer completion rate over the last 7 days
- **Health**: Calculated from average daily steps over the last 7 days (normalized to 10,000 steps = 10)
- **Character**: Framework ready for future implementation

### XP & Leveling
- XP is earned through daily activities
- Level = floor(total_xp / 1000) + 1
- Streak increases with consecutive daily logs

### Offline Architecture
- All data stored locally in SQLite
- No internet connection required
- Fast, responsive queries
- Automatic initialization on first launch

## 🛠️ Development

### Tech Stack
- **Framework**: React Native (Expo)
- **Language**: TypeScript
- **Database**: SQLite (expo-sqlite)
- **Routing**: Expo Router
- **State Management**: React Context API
- **Styling**: React Native StyleSheet

### Key Files
- `DatabaseManager.ts`: Core database operations
- `StoreContext.tsx`: Global state management
- `schema.ts`: Database schema and seed data
- `app/index.tsx`: Main application screen

## 📝 Notes

- The app is designed to work completely offline
- Supabase integration is prepared but not actively used in the current version
- Character dimension scoring is prepared for future implementation
- Analytics and correlation features are planned for Stage 4

## 📄 License

[Add your license here]

## 🤝 Contributing

[Add contribution guidelines here]

## 📧 Contact

[Add contact information here]

---

**Mizan** - Balance your life, elevate your soul. 🌙
