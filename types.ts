import { Timestamp } from 'firebase/firestore';

export interface Artisan {
  id: string;
  name: string;
  skill: string;
  services: string[];
  socialLinks: { platform: string; url: string }[];
  profilePicUrl: string;
  rating: number;
  feedbackCount: number;
  userId: string; // Link to the user who owns this profile
}

export interface Feedback {
  id?: string;
  artisanId: string;
  userId: string;
  rating: number;
  comment: string;
  timestamp: Timestamp;
}

export interface Message {
  id?: string;
  text: string;
  senderId: string;
  senderName?: string; 
  timestamp: Timestamp;
  replyTo?: {
    messageId: string;
    text: string;
    senderName: string;
  }
}

export interface Community {
  id: string;
  name: string;
  description: string;
  lastMessage?: Message | null;
  memberIds: string[];
  memberCount?: number;
  messageCount?: number;
  unreadCounts?: {
      [uid: string]: number;
  };
}

export interface Chat {
    id: string;
    participants: string[];
    participantDetails: {
        [uid: string]: {
            displayName: string;
            photoURL: string | null;
        }
    };
    lastMessage: Message | null;
    lastUpdated: Timestamp;
    unreadCounts?: {
        [uid: string]: number;
    };
}