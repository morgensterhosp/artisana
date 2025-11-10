import { initializeApp, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  Firestore, 
  collection, 
  getDocs, 
  doc, 
  writeBatch,
  query,
  onSnapshot,
  addDoc,
  serverTimestamp,
  where,
  orderBy,
  getDoc,
  limit,
  setDoc,
  Timestamp,
  updateDoc,
  increment,
  arrayUnion,
  runTransaction,
  FieldValue
} from 'firebase/firestore';
import { 
    getAuth, 
    Auth, 
    User,
    GoogleAuthProvider,
    signInWithPopup,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updatePassword
} from 'firebase/auth';
import { Artisan, Feedback, Message, Community, Chat } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyAeNQaGwisBnPLSsWI3WD4YwOxbmxlQZqo",
  authDomain: "artisana-899b3.firebaseapp.com",
  projectId: "artisana-899b3",
  storageBucket: "artisana-899b3.firebasestorage.app",
  messagingSenderId: "205174721269",
  appId: "1:205174721269:web:5946c705bad6fbfaf993bc"
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

export const initFirebase = () => {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
};

// --- AUTHENTICATION ---

export const onAuthChange = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, callback);
};

export const signInWithGoogle = async (): Promise<User> => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    await setDoc(doc(db, "users", user.uid), {
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL
    }, { merge: true });
    return user;
};

export const signUpWithEmail = async (email: string, password: string):Promise<User> => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const user = result.user;
    await setDoc(doc(db, "users", user.uid), {
        displayName: email.split('@')[0], // Default display name
        email: user.email,
        photoURL: null
    }, { merge: true });
    return user;
}

export const signInWithEmail = async (email: string, password: string):Promise<User> => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
}

export const signOutUser = (): Promise<void> => {
    return signOut(auth);
}

export const updateUserPassword = (newPassword: string): Promise<void> => {
    const user = auth.currentUser;
    if (user) {
        return updatePassword(user, newPassword);
    }
    return Promise.reject(new Error("No user is signed in."));
};

// --- USER & ARTISAN PROFILE MANAGEMENT ---

export const isUserArtisan = async (userId: string): Promise<boolean> => {
    const artisanDocRef = doc(db, 'artisans', userId);
    const artisanDoc = await getDoc(artisanDocRef);
    return artisanDoc.exists();
};

export const createArtisanProfile = async (user: User, profileData: { name: string, skill: string, services: string[] }) => {
    const artisanDocRef = doc(db, 'artisans', user.uid);
    const artisanDoc = await getDoc(artisanDocRef);

    if (artisanDoc.exists()) {
        throw new Error("An artisan profile already exists for this account.");
    }
    
    await setDoc(artisanDocRef, {
        userId: user.uid,
        name: profileData.name,
        skill: profileData.skill,
        services: profileData.services,
        profilePicUrl: user.photoURL || `https://picsum.photos/seed/${user.uid}/100`,
        socialLinks: [],
        rating: 0,
        feedbackCount: 0,
    });

    // Dynamically create a community for the skill if it doesn't exist
    const communityDocRef = doc(db, 'communities', profileData.skill);
    const communityDoc = await getDoc(communityDocRef);
    if (!communityDoc.exists()) {
        await setDoc(communityDocRef, {
            name: `${profileData.skill} Community`,
            description: `A place for all ${profileData.skill}s and enthusiasts to connect.`,
            memberCount: 0,
            messageCount: 0,
            memberIds: [],
            unreadCounts: {},
            lastMessage: null,
        });
    }
};

export const updateArtisanProfile = async (userId: string, data: { name: string, skill: string, services: string[] }) => {
    const artisanDocRef = doc(db, 'artisans', userId);
    await updateDoc(artisanDocRef, data);

    // Dynamically create a community for the new skill if it doesn't exist
    const communityDocRef = doc(db, 'communities', data.skill);
    const communityDoc = await getDoc(communityDocRef);
    if (!communityDoc.exists()) {
        await setDoc(communityDocRef, {
            name: `${data.skill} Community`,
            description: `A place for all ${data.skill}s and enthusiasts to connect.`,
            memberCount: 0,
            messageCount: 0,
            memberIds: [],
            unreadCounts: {},
            lastMessage: null,
        });
    }
};


export const getUserProfileById = async (userId: string) => {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()){
        return docSnap.data() as { displayName: string, photoURL: string | null };
    }
    // Fallback for seeded artisans without a user profile
    const artisanRef = doc(db, 'artisans', userId);
    const artisanSnap = await getDoc(artisanRef);
    if (artisanSnap.exists() && userId.startsWith('seeded_')) {
        const artisanData = artisanSnap.data();
        return { displayName: artisanData.name, photoURL: artisanData.profilePicUrl };
    }
    return null;
}

// --- DATABASE SEEDING ---

const seedCommunities = async (seedData: Omit<Artisan, 'id'>[]) => {
    console.log("Checking and seeding communities...");
    const uniqueSkills = [...new Set(seedData.map(a => a.skill))];
    const communitiesCollection = collection(db, 'communities');
    const batch = writeBatch(db);
    let communitiesToCreate = 0;

    for (const skill of uniqueSkills) {
        const docRef = doc(communitiesCollection, skill);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            communitiesToCreate++;
            batch.set(docRef, {
                name: `${skill} Community`,
                description: `A place for all ${skill}s and enthusiasts to connect.`,
                memberCount: 0,
                messageCount: 0,
                memberIds: [],
                unreadCounts: {},
                lastMessage: null,
            });
        }
    }

    if (communitiesToCreate > 0) {
        await batch.commit();
        console.log(`${communitiesToCreate} new communities seeded.`);
    } else {
        console.log("All communities already exist.");
    }
};

export const seedDatabase = async (seedData: Omit<Artisan, 'id' | 'userId'>[]) => {
  const artisansCollection = collection(db, 'artisans');
  const artisansSnapshot = await getDocs(artisansCollection);
  if (artisansSnapshot.empty) {
    console.log('Database is empty, seeding artisans...');
    const batch = writeBatch(db);
    seedData.forEach(artisan => {
      // Use a consistent, predictable ID for seeded data for easier lookup
      const seededId = `seeded_${artisan.name.replace(/\s+/g, '')}`;
      const docRef = doc(artisansCollection, seededId);
      batch.set(docRef, { ...artisan, userId: seededId });
    });
    await batch.commit();
    console.log('Artisans seeded successfully!');
  }
  // Always attempt to seed communities, the function itself will check if it's needed
  await seedCommunities(seedData as any);
};

// --- ARTISAN DATA ---

export const getArtisans = (callback: (artisans: Artisan[]) => void) => {
    const q = query(collection(db, "artisans"));
    return onSnapshot(q, (querySnapshot) => {
        const artisans: Artisan[] = [];
        querySnapshot.forEach((doc) => {
            artisans.push({ id: doc.id, ...doc.data() } as Artisan);
        });
        callback(artisans);
    });
};

export const getFeaturedArtisans = async (): Promise<Artisan[]> => {
    const artisansRef = collection(db, "artisans");
    const q = query(artisansRef, where("rating", ">=", 4.8), limit(6));
    const querySnapshot = await getDocs(q);
    const artisans: Artisan[] = [];
    querySnapshot.forEach((doc) => {
        artisans.push({ id: doc.id, ...doc.data() } as Artisan);
    });
    return artisans;
};

export const getArtisanById = async (id: string): Promise<Artisan | null> => {
    const docRef = doc(db, 'artisans', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Artisan;
    }
    return null;
}

// --- FEEDBACK ---

export const getFeedbackForArtisan = (artisanId: string, callback: (feedback: Feedback[]) => void, onError: (error: Error) => void) => {
    const q = query(collection(db, "feedback"), where("artisanId", "==", artisanId));
    return onSnapshot(q,
        (querySnapshot) => {
            const feedbackList: Feedback[] = [];
            querySnapshot.forEach((doc) => {
                feedbackList.push({ id: doc.id, ...doc.data() } as Feedback);
            });
            feedbackList.sort((a, b) => {
                const timeA = a.timestamp ? a.timestamp.toMillis() : Infinity;
                const timeB = b.timestamp ? b.timestamp.toMillis() : Infinity;
                return timeB - timeA;
            });
            callback(feedbackList);
        },
        (error) => {
            console.error("Feedback listener error:", error);
            // Fix: The `onSnapshot` error callback provides a `FirestoreError`, which is not directly assignable to `Error`.
            // We create a new `Error` object from its message to satisfy the function's contract.
            onError(new Error(error.message));
        }
    );
};

export const addFeedback = async (artisanId: string, userId: string, rating: number, comment: string) => {
    await addDoc(collection(db, "feedback"), {
        artisanId,
        userId,
        rating,
        comment,
        timestamp: serverTimestamp()
    });
};

// --- COMMUNITY CHAT ---

export const getCommunities = (callback: (communities: Community[]) => void) => {
    const q = query(collection(db, "communities"), orderBy("name"));
    return onSnapshot(q, (snapshot) => {
        const communities: Community[] = [];
        snapshot.forEach(doc => {
            communities.push({ id: doc.id, ...doc.data() } as Community);
        });
        callback(communities);
    });
};

export const getJoinedCommunitiesForUser = (userId: string, callback: (communities: Community[]) => void) => {
    const q = query(collection(db, "communities"), where("memberIds", "array-contains", userId));
    return onSnapshot(q, (snapshot) => {
        const communities: Community[] = [];
        snapshot.forEach(doc => {
            communities.push({ id: doc.id, ...doc.data() } as Community);
        });
        callback(communities);
    });
};

export const isUserMemberOfCommunity = async (communityId: string, userId: string): Promise<boolean> => {
    const docRef = doc(db, "communities", communityId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return data.memberIds?.includes(userId) || false;
    }
    return false;
};

export const joinCommunity = async (communityId: string, userId: string) => {
    const communityRef = doc(db, "communities", communityId);
    await updateDoc(communityRef, {
        memberIds: arrayUnion(userId),
        memberCount: increment(1)
    });
};

export const markCommunityAsRead = async (communityId: string, userId: string) => {
    const communityRef = doc(db, "communities", communityId);
    const docSnap = await getDoc(communityRef);
    if (docSnap.exists() && (docSnap.data().unreadCounts?.[userId] || 0) > 0) {
        await updateDoc(communityRef, {
            [`unreadCounts.${userId}`]: 0
        });
    }
};

export const getMessagesForCommunity = (communityId: string, callback: (messages: Message[]) => void) => {
    const messagesRef = collection(db, "communities", communityId, "messages");
    const q = query(messagesRef, orderBy("timestamp", "asc"));
    return onSnapshot(q, (querySnapshot) => {
        const messages: Message[] = [];
        querySnapshot.forEach((doc) => {
            messages.push({ id: doc.id, ...doc.data() } as Message);
        });
        callback(messages);
    });
}

export const sendMessageToCommunity = async (communityId: string, senderId: string, senderName: string, text: string) => {
    const communityRef = doc(db, "communities", communityId);
    const messagesRef = collection(db, "communities", communityId, "messages");

    await runTransaction(db, async (transaction) => {
        const communityDoc = await transaction.get(communityRef);
        if (!communityDoc.exists()) {
            throw "Community does not exist!";
        }
        
        const communityData = communityDoc.data();
        const memberIds = communityData.memberIds || [];
        const unreadUpdates: { [key: string]: FieldValue } = {};
        
        memberIds.forEach((memberId: string) => {
            if (memberId !== senderId) {
                unreadUpdates[`unreadCounts.${memberId}`] = increment(1);
            }
        });
        
        const newMessage = {
            senderId,
            senderName,
            text,
            timestamp: serverTimestamp()
        };

        const updatePayload = {
            messageCount: increment(1),
            lastMessage: {
                senderId: newMessage.senderId,
                senderName: newMessage.senderName,
                text: newMessage.text,
                timestamp: Timestamp.now()
            },
            ...unreadUpdates
        }

        transaction.update(communityRef, updatePayload);

        transaction.set(doc(messagesRef), {
            ...newMessage,
            timestamp: Timestamp.now(),
        });
    });
};


// --- DIRECT MESSAGES ---

const getChatId = (userId1: string, userId2: string) => {
    return [userId1, userId2].sort().join('_');
}

export const findOrCreateChat = async (currentUser: User, otherArtisan: Artisan): Promise<string> => {
    const chatId = getChatId(currentUser.uid, otherArtisan.userId);
    const chatDocRef = doc(db, "chats", chatId);
    const chatDoc = await getDoc(chatDocRef);

    if (!chatDoc.exists()) {
        await setDoc(chatDocRef, {
            participants: [currentUser.uid, otherArtisan.userId],
            lastUpdated: serverTimestamp(),
            unreadCounts: { [currentUser.uid]: 0, [otherArtisan.userId]: 0 },
            participantDetails: {
                [currentUser.uid]: {
                    displayName: currentUser.displayName || 'You',
                    photoURL: currentUser.photoURL || null
                },
                [otherArtisan.userId]: {
                    displayName: otherArtisan.name,
                    photoURL: otherArtisan.profilePicUrl
                }
            }
        }, { merge: true });
    }
    return chatId;
};

export const getChatListForUser = (userId: string, callback: (chats: Chat[]) => void) => {
    const q = query(collection(db, "chats"), where("participants", "array-contains", userId));
    
    return onSnapshot(q, async (querySnapshot) => {
        const chatListPromises = querySnapshot.docs.map(async (docSnap) => {
            const chatData = docSnap.data();
            const lastMessageQuery = query(collection(db, "chats", docSnap.id, "messages"), orderBy("timestamp", "desc"), limit(1));
            const lastMessageSnapshot = await getDocs(lastMessageQuery);
            const lastMessage = lastMessageSnapshot.empty ? null : { id: lastMessageSnapshot.docs[0].id, ...lastMessageSnapshot.docs[0].data() } as Message;

            // Use stored participant details if they exist, otherwise fetch
            let participantDetails = chatData.participantDetails || {};
            if (Object.keys(participantDetails).length < chatData.participants.length) {
                for(const pid of chatData.participants) {
                    if (!participantDetails[pid]) {
                        const userProfile = await getUserProfileById(pid);
                        participantDetails[pid] = {
                            displayName: userProfile?.displayName || 'User',
                            photoURL: userProfile?.photoURL || null
                        };
                    }
                }
            }
            
            return {
                id: docSnap.id,
                participants: chatData.participants,
                lastMessage,
                lastUpdated: chatData.lastUpdated,
                participantDetails,
                unreadCounts: chatData.unreadCounts || {}
            } as Chat;
        });

        const chatList = await Promise.all(chatListPromises);
        chatList.sort((a,b) => (b.lastUpdated?.toMillis() || 0) - (a.lastUpdated?.toMillis() || 0));
        callback(chatList);
    });
};

export const getDirectMessages = (chatId: string, callback: (messages: Message[]) => void) => {
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("timestamp", "asc"));
    return onSnapshot(q, (querySnapshot) => {
        const messages: Message[] = [];
        querySnapshot.forEach((doc) => {
            messages.push({ id: doc.id, ...doc.data() } as Message);
        });
        callback(messages);
    });
}

export const sendDirectMessage = async (senderId: string, senderName: string, receiverId: string, text: string, replyTo?: object) => {
    const chatId = getChatId(senderId, receiverId);
    
    const chatDocRef = doc(db, "chats", chatId);
    const message = {
        senderId,
        senderName,
        text,
        timestamp: serverTimestamp(),
        ...(replyTo && { replyTo })
    };

    const batch = writeBatch(db);
    
    const updatePayload: { [key: string]: any } = {
        lastUpdated: serverTimestamp(),
        [`unreadCounts.${receiverId}`]: increment(1)
    };

    const chatDocSnap = await getDoc(chatDocRef);
    if (!chatDocSnap.exists()) {
        const senderProfile = await getUserProfileById(senderId);
        const receiverProfile = await getUserProfileById(receiverId);
         batch.set(chatDocRef, {
            participants: [senderId, receiverId],
            lastUpdated: serverTimestamp(),
            unreadCounts: { [senderId]: 0, [receiverId]: 1 },
            participantDetails: {
                [senderId]: { displayName: senderProfile?.displayName || senderName, photoURL: senderProfile?.photoURL || null },
                [receiverId]: { displayName: receiverProfile?.displayName || 'User', photoURL: receiverProfile?.photoURL || null }
            }
        }, { merge: true });
    } else {
         batch.update(chatDocRef, updatePayload);
    }
   
    const messagesCollectionRef = collection(db, "chats", chatId, "messages");
    batch.set(doc(messagesCollectionRef), message);
    
    await batch.commit();
};

export const markChatAsRead = async (chatId: string, userId: string) => {
    const chatDocRef = doc(db, "chats", chatId);
    const chatDoc = await getDoc(chatDocRef);
    if(chatDoc.exists() && (chatDoc.data().unreadCounts?.[userId] || 0) > 0) {
        await updateDoc(chatDocRef, {
            [`unreadCounts.${userId}`]: 0
        });
    }
};
