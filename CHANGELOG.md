# Changelog

All notable changes to the Mizan project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-02-13

### Added

#### Core Features
- **Offline-First Architecture**: Complete local SQLite database implementation for full offline functionality
- **Database Manager**: Comprehensive `DatabaseManager` class for managing all database operations
- **Golden Triangle Framework**: Implementation of the three core dimensions (Spirituality, Health, Character)

#### Daily Logging
- **One-Tap Prayer Logging**: Quick log interface for tracking daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha)
- **Daily Logs System**: Track prayers, steps, and Quran pages per day
- **Flexible Logging**: Support for custom dimension entries with metric values and notes

#### Gamification & Progress
- **XP System**: Experience points earned through daily activities
- **Level System**: Automatic level calculation based on XP (1 level per 1000 XP)
- **Streak Tracking**: Automatic streak calculation for consecutive daily logs
- **XP Progress Bar**: Visual progress indicator for current level

#### Dimensions & Scoring
- **15 Dimensions Framework**: Complete dimension system with categories, weights, and visibility
- **Auto-Calculated Scores**: Automatic dimension score calculation from daily logs
  - Spirituality: Calculated from prayer completion over last 7 days
  - Health: Calculated from average steps over last 7 days
  - Character: Framework ready for future implementation
- **Dimension Management**: CRUD operations for dimensions with score updates

#### User Interface
- **Radar Chart Visualization**: Interactive radar chart displaying dimension scores
- **Quick Log Component**: Fixed bottom component for fast daily logging
- **Daily Wisdom**: Insights and wisdom display component
- **Level Up Celebration**: Animated celebration when user levels up
- **Unlock Notifications**: Notifications for newly unlocked dimensions
- **XP Animations**: Visual feedback for XP gains

#### State Management
- **Store Context**: React Context-based state management for app-wide data
- **Real-time Updates**: Automatic recalculation of dimensions and stats on log updates

#### Database Schema
- **Dimensions Table**: Stores dimension definitions with categories, weights, and scores
- **Daily Logs Table**: Tracks daily activities (prayers, steps, Quran pages)
- **Logs Table**: Flexible logging system for custom dimension entries
- **User Stats Table**: Stores XP, level, streak, and last log date
- **Indexes**: Optimized database indexes for performance

#### Technical Infrastructure
- **Expo Router**: File-based routing system
- **TypeScript**: Full type safety throughout the application
- **SQLite Integration**: Expo SQLite for local database storage
- **Theme System**: Centralized theme constants (Islamic Excellence: Emerald, Gold, Dark Mode)
- **Schema Definitions**: Type-safe database schema with TypeScript types

#### Developer Experience
- **Type Definitions**: Complete TypeScript types for database tables and app state
- **Error Handling**: Comprehensive error handling in database operations
- **Code Organization**: Clean folder structure (app/, components/, lib/, types/, constants/)

### Technical Details

#### Database Features
- Automatic table creation and initialization
- Dimension seeding on first launch
- User stats initialization
- Boolean to INTEGER conversion for SQLite compatibility
- Date-based queries with SQLite date functions
- Upsert operations for daily logs and custom logs

#### Performance Optimizations
- Memoization support for radar chart rendering
- Efficient database queries with proper indexing
- Singleton pattern for database manager
- Lazy initialization of database connection

#### Platform Support
- iOS support
- Android support
- Web platform detection with appropriate warnings

### Notes

- This is the initial release of Mizan
- The app is designed to work completely offline with local SQLite storage
- Supabase integration is prepared but not actively used in this version
- Character dimension scoring is prepared for future implementation
- Analytics and correlation features are planned for Stage 4
