# Artisana

> Connecting Communities with Skilled Local Artisans.

Artisana is a modern, responsive web application designed to bridge the gap between skilled local artisans and the communities that need their services. It provides a centralized, user-friendly platform for discovering, communicating with, and engaging with a wide variety of tradespeople.

## The Problem

In many communities, finding reliable, skilled artisans like plumbers, tailors, or welders can be a challenge. Information is often scattered across word-of-mouth recommendations, outdated listings, or fragmented social media posts. This leads to several problems:

-   **For Users**: Difficulty in finding and verifying the quality of local artisans, inefficient communication methods, and a lack of a single platform to compare services.
-   **For Artisans**: Limited visibility to potential clients, challenges in managing a professional online presence, and a lack of tools to engage with their community and build a reputation.

## Our Solution

Artisana addresses these challenges by providing a comprehensive ecosystem that benefits both users and artisans:

-   **A Centralized Discovery Hub**: Users can easily search, filter, and discover artisans based on their skills.
-   **Rich Artisan Profiles**: Artisans can showcase their services, receive feedback, and build a trusted online reputation.
-   **Seamless Communication**: An integrated, real-time messaging system allows for direct and efficient communication.
-   **Community Engagement**: Skill-based community forums foster discussion, knowledge sharing, and a sense of belonging among users and artisans alike.

## Core Features

### 1. Authentication & User Management
-   **Secure Sign-Up/Login**: Users can create an account using Email/Password or their Google account.
-   **Settings Page**: Users can manage their account, update their password, and log out securely.
-   **Artisan Registration**: Standard users can easily register to become an artisan, creating their own public-facing profile.

### 2. Artisan Discovery & Profiles
-   **Home Page**: A dynamic landing page featuring a personalized dashboard of joined communities, featured artisans, and browsable categories.
-   **Discover Page**: A powerful search and filtering tool to find artisans by skill or name.
-   **Detailed Artisan Profiles**: Each artisan has a profile displaying their skills, services offered, user ratings, and detailed feedback.

### 3. Direct Messaging
-   **1-on-1 Real-time Chat**: A professional, two-pane messaging interface for direct conversations with artisans.
-   **WhatsApp-Inspired UI**: Features a familiar chat background and layout for an intuitive user experience.
-   **Reply to Messages**: Users can reply to specific messages for clearer, threaded conversations.
-   **Unread Message Badges**: The app displays unread message counts on the navigation and within the chat list.
-   **Privacy Notice**: A banner in each chat informs users that messages are private.

### 4. Community Hub
-   **Skill-Based Forums**: Each artisan category (e.g., "Plumber," "Tailor") has its own dedicated community chat room.
-   **Community Discovery**: Users can browse and search for communities of interest.
-   **Join/Leave Mechanism**: Users must join a community to participate, fostering a more engaged member base.
-   **Real-time Group Chat**: Live messaging within communities, with sender names displayed for clarity.
-   **Unread Notifications**: The home page dashboard and main navigation show badges for unread messages in joined communities.

### 5. Artisan Profile Management
-   **Profile Ownership**: Artisans can view their own profile via a dedicated header icon.
-   **Edit Profile**: An easy-to-use modal allows artisans to update their business name, skill, and services.

## Application Workflow (User Journey)

1.  **Onboarding**: A new user arrives at the login screen and signs up using their email or Google account.
2.  **Exploration**: They land on the **Home** page, where they see a dashboard of communities they can join and a list of featured, top-rated artisans.
3.  **Discovery**: The user navigates to the **Discover** page and searches for a "Carpenter." They browse the grid of matching artisan cards.
4.  **Verification**: They click on an interesting profile to view the carpenter's specific services, ratings, and feedback from previous clients.
5.  **Communication**:
    -   The user clicks **"Request Demo"** to automatically send a pre-written message asking to see past work.
    -   They are taken to the **Messages** page, where the chat with the carpenter is now active. They can continue the conversation in real-time.
6.  **Community Engagement**: The user goes to the **Communities** page, finds the "Carpenter Community," and joins it to ask for advice on a project.
7.  **Becoming an Artisan**: If the user is an artisan themselves, they can navigate to the **Settings** page and fill out the "Become an Artisan" form to create their own profile on the platform.

## Tech Stack

-   **Frontend**: React with TypeScript & JSX
-   **Styling**: Tailwind CSS
-   **Backend & Database**: Firebase (Firestore, Authentication)
-   **Build/Setup**: Vite (via an online development environment)

This combination provides a highly responsive, real-time, and scalable application with a modern developer experience.
