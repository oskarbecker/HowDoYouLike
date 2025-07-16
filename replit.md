# Replit.md

## Overview

This is a modern full-stack web application built with React and Express.js for rating and managing items. The application provides a clean, responsive interface for users to create, view, edit, and delete rated items with a 0-10 rating system. It uses TypeScript throughout for type safety and includes a comprehensive UI component library based on shadcn/ui.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database**: PostgreSQL with Drizzle ORM
- **Validation**: Zod schemas for request/response validation
- **Session Management**: PostgreSQL session store with connect-pg-simple
- **Development**: Hot reload with custom Vite integration

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Centralized schema definition in `/shared/schema.ts`
- **Migrations**: Drizzle Kit for database migrations
- **Connection**: Neon Database serverless driver

## Key Components

### Data Models
- **RatedItem**: Core entity with id, name, description, rating (0-10), and timestamps
- **Validation**: Zod schemas for insert/update operations with proper TypeScript inference

### API Endpoints
- `GET /api/rated-items` - List all items with optional search
- `GET /api/rated-items/:id` - Get single item by ID
- `POST /api/rated-items` - Create new item
- `PUT /api/rated-items/:id` - Update existing item
- `DELETE /api/rated-items/:id` - Delete item
- `GET /api/wikipedia/search` - Search Wikipedia for items
- `POST /api/rated-items/from-wikipedia` - Create item from Wikipedia search result

### UI Components
- **RatingCard**: Displays individual items with edit/delete functionality
- **AddItemModal**: Modal form for creating new items
- **RatingInput**: Custom slider component for 0-10 rating selection
- **WikipediaSearch**: Component for searching Wikipedia and creating items from results
- **Home**: Main page with search, filtering, sorting, and Wikipedia integration

### Storage Layer
- **Interface**: IStorage abstraction for data operations
- **Implementation**: MemStorage for development (in-memory storage)
- **Future**: Database storage implementation ready for production

## Data Flow

1. **Client Request**: React components trigger API calls via TanStack Query
2. **API Layer**: Express routes handle validation and business logic
3. **Storage Layer**: IStorage interface abstracts data persistence
4. **Response**: JSON responses with proper error handling
5. **UI Update**: Query cache invalidation triggers automatic re-renders

## External Dependencies

### Core Dependencies
- **Database**: @neondatabase/serverless for PostgreSQL connectivity
- **ORM**: drizzle-orm with drizzle-kit for migrations
- **UI Library**: @radix-ui/* components for accessible UI primitives
- **Forms**: react-hook-form with @hookform/resolvers for validation
- **Validation**: zod with drizzle-zod for schema integration
- **Query Management**: @tanstack/react-query for server state
- **Styling**: tailwindcss with class-variance-authority for component variants

### Development Tools
- **Build**: vite with @vitejs/plugin-react
- **TypeScript**: Full TypeScript support with strict configuration
- **Replit Integration**: Custom plugins for Replit environment

## Deployment Strategy

### Development
- **Command**: `npm run dev` - Starts development server with hot reload
- **Database**: `npm run db:push` - Push schema changes to database
- **Type Checking**: `npm run check` - TypeScript validation

### Production Build
- **Frontend**: Vite builds optimized React bundle to `dist/public`
- **Backend**: esbuild bundles Node.js server to `dist/index.js`
- **Database**: Drizzle migrations applied via `drizzle-kit push`

### Environment Variables
- **DATABASE_URL**: PostgreSQL connection string (required)
- **NODE_ENV**: Environment setting (development/production)

### Architecture Decisions

**Monorepo Structure**: Chosen for shared TypeScript types and schemas between frontend and backend, reducing duplication and ensuring consistency.

**In-Memory Storage**: Currently using MemStorage for development simplicity, with IStorage interface designed for easy database implementation.

**Drizzle ORM**: Selected for type-safe database operations with excellent TypeScript integration and migration support.

**shadcn/ui**: Provides high-quality, accessible UI components with Tailwind CSS styling, reducing development time while maintaining design consistency.

**TanStack Query**: Handles server state management, caching, and synchronization, reducing boilerplate and improving user experience.

**Zod Validation**: Ensures runtime type safety and validation across API boundaries, with shared schemas between client and server.