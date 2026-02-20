# StudySprint

A smart academic workload planner that automatically turns deadlines into daily study sessions. Built for university and nursing students managing multiple courses.

## Overview

StudySprint is not a normal to-do list. The system calculates remaining days and distributes study effort realistically so students always know exactly what to study today. If a day is missed, the plan recalculates automatically.

## Features

### Core Functionality
- **Course Management**: Create courses with name, lecturer, difficulty level, and weekly available hours
- **Task Creation**: Add assignments, readings, exams, and projects with deadlines, effort estimates, and priorities
- **Auto-Generated Daily Schedule**: Smart algorithm distributes study sessions across available days
- **Today View**: Shows exact study actions and time required for the current day
- **Dynamic Adjustments**: Schedule recalculates as tasks are completed or skipped
- **Progress Tracking**: Monitor completion rates and study hours across courses
- **Deadline Alerts**: Visual indicators for upcoming and overdue tasks

### Pages
- **Dashboard**: Overview with stats, upcoming deadlines, and course summary
- **Today**: Daily study plan with session completion tracking
- **Courses**: Manage all courses and their tasks
- **Planner**: Week-by-week calendar view of study sessions
- **Analytics**: Progress tracking and study time breakdown

## Technology Stack

- **Framework**: Vanilla JavaScript (Static HTML)
- **Styling**: Tailwind CSS (CDN)
- **Storage**: LocalStorage (persistent data)
- **Theme**: Clean Light (white/gray with soft shadows)

## Design Philosophy

Clean, minimal interface with production-ready polish. Mobile-responsive design with dedicated navigation for both mobile and desktop. Soft borders, subtle shadows, and calm color palette for a premium study planning experience.

## Scheduling Algorithm

The app uses a priority-based scheduling algorithm:

1. Tasks are sorted by priority (high > medium > low) and deadline
2. Remaining hours are calculated (total effort - completed hours)
3. Sessions are distributed across available days until deadline
4. Daily sessions respect course weekly hour limits (max 2h per session)
5. Overdue tasks are automatically scheduled for today
6. Schedule recalculates on every task update or completion

## Data Persistence

All data is stored in browser LocalStorage:
- User profile
- Courses and their configurations
- Tasks with completion status
- Generated schedule sessions

## Usage

1. Create your student profile
2. Add your courses with difficulty and weekly time availability
3. Add tasks for each course with deadlines and effort estimates
4. View your auto-generated daily study plan in the "Today" section
5. Complete sessions to track progress
6. Monitor analytics to see your study patterns

## Browser Compatibility

Works on all modern browsers with LocalStorage support:
- Chrome/Edge
- Firefox
- Safari
- Mobile browsers