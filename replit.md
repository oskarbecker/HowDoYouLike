# Replit.md

## Overview

This is a modern full-stack web application built with React and Express.js for rating and discovering items. The application functions as a multi-user discovery platform where items are automatically created from Wikipedia search results, and users can browse feeds of random items to rate. Users can rate anything on a scale from 0-10 using an intuitive 11-star rating system, view average ratings across all users, and maintain their personal rating collections. The app uses TypeScript throughout for type safety and includes a comprehensive UI component library based on shadcn/ui.

## User Preferences

Preferred communication style: Simple, everyday language.
User interface preferences: No success popups or notifications - actions should complete silently with immediate visual feedback only. Error notifications are acceptable when things go wrong.

## Recent Changes (January 2025)

✓ **Multi-User Rating System**: Implemented average ratings across all users with total rating counts
✓ **11-Star Rating Interface**: Replaced slider with intuitive star system (1st star = 0/10 red, 2nd-11th stars = 1-10/10 golden)
✓ **Improved User Experience**: Removed success popups, prevented item movement after rating for smoother interaction
✓ **Clean Interface Design**: Updated to show average ratings with Ø symbol positioned right, removed rating count text and standardized font sizes
✓ **Enhanced Data Model**: Extended ItemWithRating type to include averageRating and totalRatings fields
✓ **Real-time Updates**: Implemented immediate rating feedback with client-side cache updates, maintaining item positions
✓ **Optimized Performance**: Modified mutation handling to update local cache without server refetching or item reordering
✓ **Visual Enhancement**: Added placeholder system with "No picture available" text for items without working images
✓ **Streamlined Interface**: Removed tab navigation and focused on Discover-only experience with rating functionality
✓ **Unified Search System**: Combined filtering and search into single bar with chevron dropdown for filter/sort options
✓ **Integrated Wikipedia Search**: Search results show both existing items and new Wikipedia items automatically
✓ **Auto-Item Creation**: Wikipedia items are automatically created in database when users rate them
✓ **Smart Duplicate Prevention**: System prevents duplicate items by checking existing names before showing Wikipedia results
✓ **Clean Chevron Interface**: Simplified search bar with visible chevron icon on right side for accessing filter/sort dropdown
✓ **Fixed Wikipedia Search**: Resolved null rating errors and query issues - search now displays Wikipedia articles correctly
✓ **Search Mode Enhancement**: Disabled all filters during search to show complete results from existing items and Wikipedia
✓ **Dynamic Search Icons**: Added X icon that appears when typing to clear search, automatically switches back to chevron dropdown when empty
✓ **Image Preservation Fix**: Fixed Wikipedia item creation to preserve images by correcting API parameter mapping (thumbnail → imageUrl)
✓ **Existing Items Image Restoration**: Updated Frankfurt, Los Angeles, and Brad Pitt with proper Wikipedia images via API calls
✓ **User Integration into Discovery System**: Users now appear as searchable items alongside regular Wikipedia items in unified interface
✓ **User-to-User Rating System**: Implemented separate rating system for user items with proper database schema and API routing
✓ **All Users Filter**: Added dropdown filter option to show only user items, replacing separate Users page navigation
✓ **Unified Item System**: Extended items table with isUser and userId fields to distinguish user items from regular items
✓ **Streamlined Filter Menu**: Simplified dropdown to essential options - All Items (Recent/Oldest/Rating High-Low), All Users
✓ **Self-Rating System**: Added "You" user item with full self-rating capability and real-time header display updates
✓ **Barcode Scanning Feature**: Implemented mobile-friendly barcode scanner using jsQR library with camera access
✓ **Product Lookup Integration**: Added dual database system with UPCitemdb and OpenGTINDB APIs for comprehensive product coverage
✓ **Auto-Product Creation**: Scanned products automatically become rateable items in the discovery system
✓ **Scanner UI Component**: Clean modal interface with camera preview and scanning guides for mobile devices
✓ **Duplicate Prevention**: Enhanced barcode system to prevent duplicate items from being created for the same barcode
✓ **Description Truncation**: Implemented smart text truncation limiting product descriptions to 3 lines maximum
✓ **Fallback System**: Added robust fallback for unknown barcodes with appropriate messaging
✓ **Enhanced Product Coverage**: Integrated OpenGTINDB alongside UPCitemdb for improved barcode recognition accuracy
✓ **Hybrid Scanner Solution**: Fixed video element errors with smart ZXing + jsQR fallback system for reliable mobile scanning
✓ **Professional Scanning Engine**: ZXing library primary with jsQR automatic fallback prevents initialization failures
✓ **Enhanced Error Recovery**: Improved video element timing, camera permissions handling, and multi-library support
✓ **Immediate Scanning Interface**: Scanner opens directly to camera view, removing extra button clicks for streamlined UX
✓ **Enhanced Detection Reliability**: Flexible barcode validation (6+ digit codes), multiple inversion methods, higher camera resolution
✓ **Clean Scanner UI**: Removed redundant close buttons, added centered title, maintained comprehensive fallback options
✓ **Immediate Item Appearance**: Scanned products now appear instantly at top of feed with optimistic cache updates
✓ **Complete Success Popup Removal**: Eliminated all success notifications for clean, uninterrupted user experience
✓ **Enhanced API Response Format**: Barcode-created items return proper rating structure for seamless integration
✓ **Wikipedia Image Restoration**: Fixed all broken item images by updating to correct Wikipedia Commons URLs with verified 200 status responses
✓ **Item Detail Layout Reorganization**: Moved images to top of detail pages with all information sections positioned below for mobile-friendly design
✓ **Rating Display Simplification**: Removed "/10" suffix from all average rating displays, showing clean numbers with dash "-" for no ratings
✓ **Consistent Right-Side Rating Position**: Positioned average ratings on right side of detail pages with score above total count for visual consistency
✓ **Header Design Enhancement**: Replaced text-based user display with circular avatar placeholder icon and reorganized rating layout
✓ **Navigation Streamlining**: Removed back button from item detail pages for cleaner interface, logo serves as main navigation
✓ **Progress Heart Indicator**: Added red heart icon on right side of headers that gradually fills from bottom to top as user rates items (0-25 scale)
✓ **Rating Navigation Fix**: Only item names are clickable for navigation; rating stars work independently without page switching
✓ **Progressive Heart Fill**: Heart visually fills up proportionally with each rating until completely filled at 25 total ratings
✓ **Action Buttons on Detail Pages**: Added cancel rating, share, and report buttons below rating interface for enhanced user interaction
✓ **Smart Rating Cancellation**: Cancel rating button only appears when user has rated an item, removes rating when clicked
✓ **Native Sharing Integration**: Share button uses device's native sharing API when available, falls back to clipboard copy
✓ **Follow Button Repositioning**: Moved follow button under follower counter in right-side info panel for better organization
✓ **Mobile-Optimized Detail Pages**: Responsive layout with stacked elements on mobile, compact buttons, and proper text sizing
✓ **Dropdown Menu System**: Organized cancel rating and report functions into three-dots menu for cleaner interface
✓ **Wikipedia ID Fix**: Resolved large Wikipedia page ID conflicts by using string-based temporary IDs instead of numeric ones
✓ **Database Schema Fix (July 2025)**: Resolved startup issues by updating PostgreSQL users table schema to match Replit Auth requirements
✓ **Application Stability**: Fixed TypeScript compilation errors and database column mismatches for reliable deployment
✓ **Wikipedia Search Restoration**: Fixed search functionality by correcting API endpoints and parameter handling for proper Wikipedia integration
✓ **Rating System Fix**: Resolved rating acceptance issues by simplifying cache updates to use server responses directly instead of complex client-side calculations
✓ **User Avatar Navigation Fix**: Fixed clickable user avatars in both home page and item detail headers to properly navigate to user profile pages
✓ **Wikipedia Content Display Fix**: Fixed item detail pages to show rich descriptions from database instead of fetching generic Wikipedia content, displaying meaningful biographical information for items like Putin
✓ **Description Length Standardization**: Ensured consistent one-sentence descriptions under pictures across all pages (main page cards and detail pages) while keeping full biographical information in About sections
✓ **Enhanced Logout Functionality**: Improved logout process to properly clear sessions, cookies, and client-side cache for complete user logout experience
✓ **Location Validation & Autocomplete System (July 2025)**: Implemented comprehensive geocoding system with real-time location suggestions for accurate distance-based matching
✓ **Real-time Location Search**: Added autocomplete dropdown with OpenStreetMap integration showing verified city suggestions as users type
✓ **Geographic Coordinate Storage**: Enhanced profile system to automatically convert valid locations to latitude/longitude coordinates for precise distance calculations
✓ **Smart Distance Filtering**: Updated matching algorithm to use real geographic coordinates for accurate distance-based user matching within specified radius limits
✓ **Comprehensive Three Dots Menu**: Added dropdown menu to three dots button with Settings, Feedback, Legal, Safety Share, and Logout options with proper icons and navigation
✓ **Profile Management Settings Page**: Implemented comprehensive settings page allowing users to update names and manage profile pictures
✓ **Image Upload System**: Added secure profile picture upload with multer, file validation, preview functionality, and deletion capabilities
✓ **Real-time Profile Updates**: Profile changes instantly sync across the application including user items and header display
✓ **Clean Settings Interface**: Optimized settings page layout with natural header spacing and streamlined navigation
✓ **App Sharing Functionality**: Implemented native share button in settings menu to share the entire app with others, includes fallback to clipboard
✓ **Comprehensive Legal Menu**: Added expandable Legal submenu with 8 legal options including Terms of Use, Privacy Policy, Imprint, Pre-contractual Information, License Data Sources, Open Source Licenses, Disclaimer of Liability, and Dispute Resolution
✓ **Dedicated Legal Page**: Created comprehensive legal information page with sidebar navigation and detailed content for all 8 legal sections including professional styling and structured layout
✓ **Profile Picture in Header**: Updated header to display user's uploaded profile picture in upper left corner with fallback to default user icon
✓ **Interest-Based Matching System**: Implemented heart-clickable navigation to matches page with compatibility algorithm based on rating similarities
✓ **Smart Match Algorithm**: Users get 5 matches per 25 ratings with percentage compatibility calculated from shared item ratings (minimum 3 shared items required)
✓ **Comprehensive Matches Interface**: Created matches page with user statistics, progress tracking, compatibility percentages, and common item displays
✓ **Progressive Match Unlocking**: Visual progress bar showing ratings needed to unlock next batch of 5 matches with achievement system
✓ **Heart Progress Navigation**: Heart icon maintains original percentage-based filling (0-100% per 25 ratings) while also serving as clickable link to matches page
✓ **Enhanced Duplicate Prevention**: Fixed Wikipedia item creation to prevent multiple identical items by checking exact name matches before creating new entries
✓ **Database Cleanup**: Removed duplicate Film items and strengthened duplicate prevention logic for all Wikipedia search results
✓ **Trial Matches Interface**: Added 5 trial matches with horizontal profile layout showing profile pictures, compatibility percentages, and names for testing
✓ **Enhanced Matches Display**: Redesigned matches page with horizontal new matches section at top and detailed match information below
✓ **Fresh Match System Optimization (July 2025)**: Simplified AI user system to exactly 5 users matching user preferences for consistent fresh matches
✓ **Streamlined AI User Pool**: Replaced complex 21-user system with targeted 5-user pool (Luna, Nina, Mila, Elena, Zara) - all female, ages 24-29, Frankfurt area
✓ **Guaranteed Fresh Matches**: Heart reset now consistently provides 5 completely new matches without recycling previous users
✓ **Additive Match System (July 2025)**: Modified reset logic to add new matches to existing collection rather than replacing them
✓ **Persistent Chat Preservation**: All existing chats and matches are permanently preserved during heart resets unless manually deleted by users
✓ **Cumulative Match Collection**: Each heart reset expands the user's total match pool, creating a growing collection of connections over time
✓ **Fresh Matches Display Order (July 2025)**: Modified backend sorting to display matches by creation date (newest first) ensuring fresh matches appear on the left side, pushing older matches to the right
✓ **AI User Cleanup (July 2025)**: Removed duplicate AI users and associated data from previous iterations, maintaining only the current 5-user pool (Luna, Nina, Mila, Elena, Zara)
✓ **Comprehensive Chat System (July 2025)**: Implemented full chat functionality with database schema for chats and messages tables
✓ **AI-Generated Conversation Starters**: Added intelligent conversation starter generation based on rating similarities and differences between matched users
✓ **Click-to-Chat Functionality**: Implemented seamless chat creation when clicking on matches - automatically creates chat with personalized starter and opens chat page
✓ **Complete Chat Interface**: Built comprehensive chat page with message history, real-time messaging, and conversation starter display
✓ **Existing Chats Display**: Added "Your Chats" section below new matches showing recent conversations with last message previews
✓ **Chat Database Integration**: Extended storage layer with full chat management including chat creation, message handling, and user chat retrieval
✓ **Fixed Header Navigation (July 2025)**: Implemented fixed header in chat pages to keep match name and back button visible during scroll for seamless navigation
✓ **Persistent Rating System (July 2025)**: Modified progress system to preserve all user ratings permanently while allowing heart progress to cycle every 25 ratings for new matches
✓ **Enhanced Heart Progress Logic**: Heart progress now cycles 0-25 repeatedly (using modulo) while maintaining complete rating history in database
✓ **Rating Preservation**: All user ratings and rating history are now permanently saved and never deleted, ensuring data integrity and user investment protection
✓ **Gender Preferences Persistence Fix (July 2025)**: Resolved gender and looking for selection persistence issues by updating backend API to properly handle these fields in profile updates
✓ **Select Component Display Fix**: Fixed React Select components to correctly display selected values using key props for proper re-rendering and value synchronization
✓ **Database Schema Fix (July 2025)**: Fixed database startup issues by adding missing date_of_birth column to users table for Replit Auth compatibility
✓ **Profile Update Fix (July 2025)**: Resolved "Assignment to constant variable" error in profile update route by changing age calculation variable from const to let
✓ **Trial User Schema Fix (July 2025)**: Updated trial user object structure to match complete User schema with all required fields for proper TypeScript compatibility
✓ **Profile Completion Warning Fix (July 2025)**: Fixed profile completion check timing issue where warning persisted briefly during form data loading
✓ **Mandatory Profile System Implementation (July 2025)**: Created comprehensive onboarding flow requiring all profile information before accessing app features
✓ **Database Schema Compliance Fix (July 2025)**: Added missing date_of_birth column to resolve Replit Auth compatibility issues  
✓ **Profile Completion Enforcement (July 2025)**: Implemented redirects and checks to ensure complete profiles before accessing matching and rating features
✓ **Enhanced Settings Navigation (July 2025)**: Added automatic redirection to home page after successful profile completion with welcome message
✓ **User Badge Layout Enhancement (July 2025)**: Repositioned "User" badge to display inline with item names at same height for cleaner visual hierarchy
✓ **Multi-Image Profile System (July 2025)**: Implemented comprehensive multiple profile image support with 6-field grid layout
✓ **Enhanced Database Schema**: Added profileImages column to store array of image URLs for up to 6 profile pictures
✓ **Click-to-Upload Interface**: Redesigned settings page with individual clickable fields for photo uploads
✓ **Profile Image Migration**: Added automatic migration system to convert single profile images to array format
✓ **Visual Indicators**: Added numbered badges (1-6) on each photo field and maintained "Main" label for first image
✓ **Photo Carousel System (July 2025)**: Implemented comprehensive image carousel for items with multiple pictures
✓ **Interactive Navigation**: Added left/right arrow buttons and dot indicators for seamless photo browsing
✓ **Smart Image Counter**: Displays current position indicator (e.g., "1 / 3") for multi-image items
✓ **User Profile Integration**: Carousel automatically displays all user profile images when viewing user items
✓ **Responsive Design**: Maintains single image display for items with only one picture, activates carousel for multiple images
✓ **Perfect Chat System Implementation (July 2025)**: Finalized Tinder-style chat with optimal user experience
✓ **Fixed Header**: Positioned at top-16 with back button, profile picture, and match name always visible
✓ **Fixed Input Bar**: Always visible at bottom with integrated send button and rounded design
✓ **Hidden Scrollbars**: Invisible scroll bars using scrollbar-hide CSS class across all browsers
✓ **Auto-Scroll to Bottom**: Chat always opens at bottom and stays scrolled down with multiple fallback methods
✓ **Smooth Message Flow**: Messages appear at bottom with automatic scrolling after sending
✓ **Clean Semantic Structure**: Uses fixed positioning with proper z-index and padding adjustments
✓ **Enhanced Conversation Starter**: Prominently displayed with emoji and clean blue styling
✓ **Smart Matching Algorithm with User Preferences (July 2025)**: Enhanced matching system to consider user settings and preferences
✓ **Gender Preference Matching**: Users are only matched with people of their preferred gender (everyone/men/women) with mutual preference checking
✓ **Age Range Filtering**: Implemented mutual age preference matching using minAge and maxAge settings for both users
✓ **Comprehensive Preference System**: Matching algorithm now considers gender, age, distance, and rating compatibility for optimal pairing
✓ **Mutual Compatibility**: Both users must match each other's preferences (gender and age) for successful pairing
✓ **Real User Matching Only (July 2025)**: Removed all trial/fake user logic - only shows real matches when sufficient users are available
✓ **No Fake Matches**: System no longer generates fake matches when insufficient real users exist, maintaining authentic user experience
✓ **User Location Display System (July 2025)**: Implemented comprehensive location visibility feature with privacy controls across all user items
✓ **Privacy-Controlled Location Sharing**: Added showLocation toggle in user settings allowing users to control location visibility on their profiles
✓ **Location Display Integration**: User locations appear with 📍 icon in rating cards and item detail pages when privacy setting permits
✓ **Clean User Profile Layout**: Removed description and item information sections from user profile detail pages for streamlined user experience
✓ **Cross-Platform Location Support**: Location display works consistently in main feed cards (desktop/mobile) and individual item detail pages
✓ **Email Authentication System (July 2025)**: Implemented comprehensive dual authentication supporting both Replit Auth and email/password registration
✓ **Database Schema Enhancement**: Extended users table with password hashing, email verification, and password reset capabilities
✓ **Unified Authentication Backend**: Created seamless authentication flow supporting both Replit OAuth and traditional email login methods
✓ **Complete Registration Flow**: Built email registration with password validation, verification emails, and account activation system
✓ **Password Management**: Added forgot password, password reset, and secure password hashing using bcryptjs with proper token management
✓ **Frontend Authentication UI**: Created comprehensive landing page with tabbed login/register interface supporting both authentication methods
✓ **Email Verification Pages**: Implemented dedicated email verification and password reset pages with proper error handling and user feedback
✓ **Session Management**: Enhanced session handling to work seamlessly with both Replit Auth and email-based authentication flows
✓ **Domain Integration (July 2025)**: Updated email verification and password reset URLs to use custom domain www.howdoyoulike.net for working verification links
✓ **Email Delivery Fix**: Resolved SMTP hostname issues and successfully configured email system to send verification emails with clickable links
✓ **Custom Domain Configuration (July 2025)**: Successfully added www.howdoyoulike.net to Replit deployments with domain verification in progress
✓ **React Hooks Fix (July 2025)**: Resolved React hooks order error in Home component by ensuring all hooks are called before conditional returns
✓ **Password Field UI Fix (July 2025)**: Removed duplicate eye icons in password fields by removing custom visibility toggles, letting browser handle natively
✓ **Comprehensive User Cleanup System (July 2025)**: Implemented automatic cleanup for unverified email accounts and complete user data deletion
✓ **Scheduled Cleanup Jobs**: Added automatic cleanup every 6 hours to remove unverified users older than 24 hours
✓ **Database Hygiene Management**: Created comprehensive data cleanup covering ratings, chats, follows, feedback, and profile items
✓ **Admin Cleanup API**: Added endpoints for manual cleanup operations including user deletion and unverified user management
✓ **Rating System Persistence Fix (July 2025)**: Resolved rating display inconsistency where user item ratings disappeared after page refresh
✓ **Dual Rating System Integration**: Fixed getItemsWithRatings and getRatedItems methods to properly handle both regular item ratings and user-to-user ratings
✓ **Complete Rating Synchronization**: Ensured 100% rating consistency across main page cards, detail pages, and all views for both regular items and user profiles
✓ **Enhanced Database Layer**: Added getUserToUserRatingsGiven method for comprehensive rating retrieval covering all rating types
✓ **AI Users System Implementation (July 2025)**: Added comprehensive AI user system to supplement real users for matching when insufficient users are available
✓ **Intelligent AI User Creation**: System automatically creates 8 realistic AI profiles with diverse names, ages, locations, and professional profile pictures
✓ **Enhanced Matching Algorithm**: Updated matching system to include AI users when fewer than 10 real users are available, ensuring users always have matches
✓ **AI User Identification**: Added clear purple "AI" badges in matching interface and chat sections to distinguish AI users from real users
✓ **Smart Compatibility Scoring**: AI users generate realistic rating patterns for compatibility calculations with enhanced base ratings
✓ **Simplified Authentication**: Temporarily removed email authentication system (saved as backup) to use only Replit Auth for streamlined testing
✓ **Database Schema Enhancement**: Added isAI boolean field to users table and extended storage layer for AI user management
✓ **Heart Progress System Fix (July 2025)**: Fixed getUserRatedItemsCount to return actual total instead of modulo value, allowing heart to properly display 100% at completion
✓ **AI User Location Fix (July 2025)**: Updated AI user profiles to be located near Frankfurt, Germany to match user's location preferences and enable proper matching
✓ **AI User Profile Fix (July 2025)**: Fixed broken AI user images by replacing non-working Unsplash URLs with reliable RandomUser.me portraits
✓ **Dual Conversation Starter System (July 2025)**: AI users get simple fixed conversation starters, real users get rating-based conversation topics from shared item ratings
✓ **Purple AI Badge Persistence**: Fixed AI user badges to remain purple after rating by properly including isAI field in API responses
✓ **Enhanced Wikipedia Descriptions (July 2025)**: Improved Wikipedia search to extract 3-sentence page content instead of generic search snippets, removing "Wikipedia article" references
✓ **Fight Club Poster Fix**: Updated Fight Club item with correct Wikipedia poster image URL for proper display
✓ **Item Information Restoration**: Added descriptions back to main page cards for non-user items, showing 2 lines on desktop and 3 lines on mobile
✓ **Location Display Cleanup**: Removed location pin icons from user profiles, showing plain text location for cleaner appearance
✓ **Wikipedia Filter Enhancement (July 2025)**: Added filtering to exclude disambiguation pages, list pages, and generic link sites from search results
✓ **Database Cleanup**: Removed existing disambiguation and list items from database for cleaner content discovery
✓ **Performance Optimization (July 2025)**: Implemented comprehensive speed improvements including optimized database queries, caching, and indexing
✓ **Database Indexing**: Added indexes for user_ratings, user_to_user_ratings, follows, and items tables for faster query performance
✓ **Optimized Storage Layer**: Replaced N+1 queries with single batch queries using Map lookups for O(1) access to related data
✓ **Response Caching**: Added HTTP caching headers and client-side query caching to reduce server load and improve user experience
✓ **Query Optimization**: Consolidated multiple database calls into single batch operations with in-memory processing for faster item loading
✓ **Wikipedia Description Display Fix (July 2025)**: Resolved critical issue where Wikipedia search results appeared without descriptions until rated
✓ **Cache Corruption Prevention**: Fixed cache update logic that incorrectly marked Wikipedia items as users, preventing description display
✓ **Data Integrity Enforcement**: Added explicit isUser=false preservation in all cache updates and database cleanup for Wikipedia items
✓ **Search Result Enhancement**: Wikipedia items now show proper 3-sentence descriptions immediately in search results before rating
✓ **User Badge Fix**: Eliminated incorrect "User" badges appearing on Wikipedia items by strengthening data integrity checks
✓ **Smart Logo Click Functionality (July 2025)**: Implemented intelligent logo click behavior that clears search bar when text is present, otherwise navigates/refreshes normally
✓ **Search Context System**: Created centralized search state management using React Context to enable communication between header and home components
✓ **Enhanced User Experience**: Logo now provides dual functionality - search clearing for active searches and standard navigation for empty search states
✓ **Enhanced X Button Functionality (July 2025)**: Improved search clear button to automatically focus input field after clearing, enabling immediate typing without additional clicks
✓ **Seamless Search Interaction**: Users can now clear search and start typing new queries in one fluid motion, improving overall search experience
✓ **Optimized Rating System Performance (July 2025)**: Dramatically improved rating speed by reducing database queries from 6-8 to 2-3 per operation
✓ **Transaction-Based Rating Operations**: Implemented database transactions for improved data consistency and faster processing
✓ **SQL Aggregation Optimization**: Replaced client-side rating calculations with server-side SQL aggregations for better performance
✓ **PostgreSQL Compatibility Fix**: Fixed ROUND function syntax error by removing SQL ROUND and using JavaScript Math.round instead
✓ **SQL Query Simplification**: Simplified database queries to use basic AVG function without complex casting for maximum compatibility
✓ **Wikipedia Image Display Fix (July 2025)**: Fixed missing image for "Paris Paris" item by updating database with correct Wikipedia movie poster URL
✓ **Rating System Performance Verification**: Confirmed optimized rating system working with 400-500ms response times, significant improvement from previous 800+ ms performance
✓ **Comprehensive Image Repair System (July 2025)**: Implemented automatic image repair system to fix missing Wikipedia images across all items
✓ **Mass Image Restoration**: Fixed images for major items including Chemistry, Mathematics, Star Trek, Avengers: Endgame, Man of Steel, Superman Returns, and Superman
✓ **Wikipedia Image API Integration**: Created automated system to fetch and verify Wikipedia images for items with missing pictures
✓ **Database Image Updates**: Systematically updated 8+ items with proper Wikipedia images, reducing missing images from 29 to 22 items
✓ **Image Repair API Endpoint**: Added /api/repair-images endpoint for batch processing missing images with Wikipedia data enrichment
✓ **Working Image URLs Verified**: Fixed broken Wikipedia URLs by using correct Wikipedia REST API endpoints for authentic images
✓ **Database Image Status**: Successfully maintained 97 items with images, reduced missing images to 22 remaining items (down from 29)
✓ **Core Items Image Restoration**: Verified working images for Man of Steel, Avengers Endgame, Superman Returns, Superman, and other major items
✓ **Real-time Image Repair System (July 2025)**: Implemented automatic image repair that fixes broken images on-the-fly when users encounter them
✓ **Comprehensive Missing Image Fix**: Resolved widespread "No pic" problem by systematically fixing 15+ items and reducing missing images from 29 to only 7 remaining
✓ **Smart Image Recovery**: Built /api/repair-image endpoint that automatically fetches working Wikipedia images when image URLs fail to load
✓ **Enhanced Database Coverage**: Increased total items with images to 111, providing 94% image coverage across the platform
✓ **Runtime Error Resolution (July 2025)**: Fixed "Cannot read properties of undefined (reading 'frame')" errors by converting async onError handlers to synchronous with setTimeout
✓ **Image Loading Stability**: Enhanced error handling across all image components to prevent crashes while maintaining auto-repair functionality
✓ **Star Trek Image Fix**: Updated Star Trek item with working Wikipedia image URL provided by user, confirming image repair system effectiveness
✓ **Unified Auto-Repair System**: Extended auto-repair functionality to both desktop and mobile rating card views for consistent image recovery across all interfaces
✓ **Superman (2025) Poster Fix**: Corrected Superman (2025 film) image from generic flying image to official theatrical release poster with proper movie artwork
✓ **Immediate Placeholder Display**: Modified image error handling to show "No picture available" instantly while running background repair for future loads
✓ **Miss Universe Image Fix (July 2025)**: Updated Miss Universe item with correct Wikipedia Commons logo image URL, demonstrating working image system
✓ **Enhanced Wikipedia Image Extraction**: Improved Wikipedia service to try multiple image sizes for better image coverage and quality
✓ **Expanded AI User Pool (July 2025)**: Added 6 additional AI users (total 14) located near Frankfurt to ensure sufficient matches for all users
✓ **Improved Match Threshold**: Increased AI user activation threshold from 10 to 15 eligible users for better matching experience
✓ **Stable Compatibility System (July 2025)**: Implemented database-backed matches table to permanently store compatibility percentages and prevent dynamic recalculation
✓ **Persistent Match Percentages**: Compatibility percentages now remain stable and only change when users get new real matches based on updated ratings
✓ **Enhanced Match Storage**: Added comprehensive match management with user pair ordering, common items storage, and conflict resolution for duplicate prevention
✓ **Deterministic Matching System Implementation (July 2025)**: Completely replaced complex matching algorithm with simple, stable approach that only shows existing matches
✓ **Predictable Match Behavior**: Eliminated all random match additions/removals - matches now only change when user explicitly clicks 100% heart progress for exactly 5 fresh matches
✓ **Cumulative Match Collection**: Match system now preserves all previous matches permanently, creating growing collection over time without any deletions or random changes
✓ **Massive AI User Pool Expansion (July 2025)**: Successfully generated 400 AI users (200 male, 200 female) with realistic German names and Frankfurt area locations
✓ **Comprehensive Bulk Generation System**: Built automated AI user creation with 100 male and 100 female German first names, authentic last names, and 15 Frankfurt area locations
✓ **Optimized AI User Creation**: Implemented efficient bulk generation with limited ratings (3-6 per user) and comprehensive profile data including ages 18-54
✓ **Large-Scale Matching Pool**: Created substantial user base for enhanced matching experiences with diverse age ranges, locations, and preferences
✓ **Production-Ready AI Users**: All 400 users feature authentic German naming, realistic age distributions, varied profile pictures, and proper location data
✓ **Matching Performance Optimization (July 2025)**: Dramatically improved matching page load times by limiting processing to 50-100 users maximum instead of all 400+
✓ **Early Termination Algorithm**: Added smart early termination that stops processing once sufficient matches are found, reducing load times from 40+ seconds to under 5 seconds
✓ **Server Startup Integration**: AI user generation now runs automatically during server startup, ensuring full 400-user pool is always available
✓ **Load Balancing Strategy**: Optimized algorithm processes newer users first and terminates early when target match count is reached for optimal performance
✓ **Infinite Scrolling Implementation (July 2025)**: Replaced manual "Load More" button with automatic infinite scrolling for seamless user experience
✓ **Smooth Auto-Loading**: Items automatically load when scrolling within 300px of bottom with optimized throttling and duplicate prevention
✓ **Enhanced Performance**: Fixed duplicate key warnings, prevented excessive API calls, and added deduplication logic for stable scrolling
✓ **Refined Scroll Logic**: Added fetch tracking to prevent simultaneous requests and improved scroll detection for reliable infinite loading
✓ **Search Pagination Fix (July 2025)**: Fixed user item search visibility by correcting infinite scroll pagination to reset query keys when searching, ensuring searches start from page 1
✓ **Case-Insensitive Search**: Enhanced search functionality to handle different capitalization and improved search query performance
✓ **User Item Search Restoration**: Resolved issue where user profiles like "Oskar Becker" weren't appearing in search results due to pagination conflicts
✓ **Chat Profile Picture Modal (July 2025)**: Added clickable profile picture in chat header that opens modal with larger image view and user information
✓ **Enhanced Chat User Interface**: Profile pictures now show hover effects and open detailed modal with age, location, and larger profile image when clicked
✓ **Real User Matching Priority (July 2025)**: Fixed matching algorithm to prioritize real users over AI users - real users always get preference in fresh matches
✓ **Improved Match Quality**: AI users now only appear in matches when insufficient real users are available, ensuring authentic connections take priority

## Image Discovery and Repair System

### How the App Finds Pictures

The application uses a multi-layered approach to discover and maintain images for items:

#### 1. Initial Image Sources
- **Wikipedia Integration**: When items are created from Wikipedia search results, images are automatically extracted from Wikipedia's REST API
- **Manual Image URLs**: Items can have images manually assigned via database updates
- **Product Barcodes**: Scanned products get images from UPCitemdb and OpenGTINDB APIs
- **User Profile Pictures**: Users can upload up to 6 profile images stored in the profileImages array

#### 2. Real-Time Image Repair System
The app includes an automatic image repair system that activates when images fail to load:

**Components with Auto-Repair:**
- Main page rating cards (both desktop and mobile layouts)
- Item detail pages
- User profile pages

**Auto-Repair Process:**
1. When an image fails to load (`onError` event), the system first checks if repair was already attempted
2. If not attempted, it calls `/api/repair-image/:itemId` endpoint asynchronously
3. The repair service tries to fetch a working Wikipedia image using the item's Wikipedia URL
4. If a working image is found, it updates the database and replaces the broken image immediately
5. If repair fails, a "No picture available" placeholder is shown

#### 3. Image Repair API Endpoints
- **`POST /api/repair-image/:itemId`**: Attempts to repair a single item's image
- **`POST /api/repair-images`**: Batch repair for multiple items (used for maintenance)

#### 4. Wikipedia Image API Integration
The repair system uses Wikipedia's REST API to find authentic images:
- Fetches page summaries from `https://en.wikipedia.org/api/rest_v1/page/summary/:title`
- Extracts thumbnail images from the API response
- Validates image URLs before storing in database
- Falls back gracefully when Wikipedia content is unavailable

#### 5. Error Handling and Fallbacks
- **Synchronous Error Handling**: Prevents runtime crashes by using setTimeout for async operations
- **DOM Safety Checks**: Validates DOM elements exist before manipulation
- **Graceful Degradation**: Shows appropriate placeholders when images cannot be repaired
- **Duplicate Prevention**: Checks if repair was already attempted to avoid infinite loops

#### 6. Performance Optimizations
- **Lazy Repair**: Only attempts repair when users actually encounter broken images
- **One-Time Repair**: Each image only gets one repair attempt per session
- **Immediate Fallback**: Shows placeholder immediately while repair happens in background
- **Database Persistence**: Successful repairs are saved to prevent future repair attempts

This system ensures users see working images whenever possible while maintaining app stability and performance.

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
- **Item**: Core entity with id, name, description, imageUrl, wikipediaUrl, and timestamps
- **UserRating**: User's rating for an item with id, itemId, rating (0-10), and timestamps
- **ItemWithRating**: Combined view with item data and user rating information
- **Chat**: Chat entity with id, user1Id, user2Id, suggestedTopic, and timestamps
- **ChatMessage**: Message entity with id, chatId, senderId, message, and timestamps
- **ChatWithUsers**: Extended chat view including full user information for both participants
- **Validation**: Zod schemas for insert/update operations with proper TypeScript inference

### API Endpoints
- `GET /api/items` - List all items with optional search or random selection
- `GET /api/items/:id` - Get single item by ID with user rating
- `POST /api/items/:id/rate` - Rate an item (create or update rating)
- `GET /api/my-ratings` - Get user's rated items only
- `GET /api/wikipedia/search` - Search Wikipedia for items with images
- `POST /api/items/from-wikipedia` - Create item from Wikipedia search result with image
- `GET /api/barcode/:code` - Lookup product information from barcode using UPCitemdb API
- `POST /api/items/from-barcode` - Create item from barcode scan with automatic product lookup

### UI Components
- **RatingCard**: Displays individual items with multi-user rating functionality, Wikipedia images, and average ratings
- **RatingInput**: Interactive 11-star rating component (0-10 scale) with red star for 0, golden stars for 1-10
- **WikipediaSearch**: Component for searching Wikipedia and creating items from results with images
- **Home**: Main page with unified search and discovery experience for rating items
- **Unified Search Interface**: Single search bar with integrated Wikipedia search, filtering, and sorting via chevron dropdown
- **Auto-Creation System**: Wikipedia search results become rateable items that are automatically added to database when rated

### Search & Discovery Features
- **Unified Search Bar**: Single interface with "Search..." placeholder for finding existing and new items
- **Integrated Wikipedia**: Search automatically includes Wikipedia results for items not yet in database
- **Smart Filtering**: Chevron dropdown with 15 combined filter/sort options (All/Rated/Unrated × Recent/Oldest/Rating/Name)
- **Auto-Item Creation**: Wikipedia results become rateable items, automatically added to database when rated
- **Duplicate Prevention**: System checks existing items to prevent duplicates in search results

### Rating System Features
- **11-Star Interface**: Click 1st star = 0/10 (red), click 2nd-11th stars = 1-10/10 (golden)
- **Multi-User Support**: Average ratings calculated across all users with rating count display
- **Seamless Experience**: No popups after rating, items don't move until page reload
- **Clean Display**: Average ratings shown with Ø symbol, positioned on the right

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