

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import { 
  initFirebase, 
  onAuthChange,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOutUser,
  updateUserPassword,
  createArtisanProfile,
  updateArtisanProfile,
  isUserArtisan,
  seedDatabase, 
  getArtisans, 
  getFeaturedArtisans,
  getArtisanById, 
  getFeedbackForArtisan,
  addFeedback as addFeedbackToDb,
  getCommunities,
  getMessagesForCommunity,
  sendMessageToCommunity,
  getChatListForUser,
  getDirectMessages,
  sendDirectMessage as sendDirectMessageToDb,
  findOrCreateChat,
  markChatAsRead,
  getJoinedCommunitiesForUser,
  isUserMemberOfCommunity,
  joinCommunity,
  markCommunityAsRead
} from './services/firebaseService';
import { Artisan, Feedback, Message, Community, Chat } from './types';
import { ARTISAN_SEED_DATA } from './constants';
import { HomeIcon, DiscoverIcon, CommunityIcon, SettingsIcon, MessagesIcon, StarIcon, SendIcon, CloseIcon, GoogleIcon, UserIcon, UsersIcon, LogoutIcon, MenuIcon, ReplyIcon, LockIcon, EditIcon } from './components/Icons';
import { Timestamp } from 'firebase/firestore';

// Initialize Firebase
initFirebase();

// --- HELPER & GENERIC COMPONENTS ---

const Spinner: React.FC<{ fullScreen?: boolean; size?: 'sm' | 'md' | 'lg' }> = ({ fullScreen = false, size = 'md' }) => {
    const sizeClasses = {
        sm: 'h-6 w-6',
        md: 'h-16 w-16',
        lg: 'h-24 w-24',
    };
    return (
        <div className={`flex justify-center items-center ${fullScreen ? 'h-screen' : 'h-full py-10'}`}>
            <div className={`animate-spin rounded-full border-t-2 border-b-2 border-green-500 ${sizeClasses[size]}`}></div>
        </div>
    );
};

const Header: React.FC<{ user: User; isArtisan: boolean; onToggleMenu: () => void; onLogout: () => void; onCommunityClick: () => void; onProfileClick: () => void; }> = ({ user, isArtisan, onToggleMenu, onLogout, onCommunityClick, onProfileClick }) => (
  <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-30">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center h-16">
        <div className="flex items-center">
            <button onClick={onToggleMenu} className="md:hidden mr-4 text-gray-400 hover:text-white">
                <MenuIcon className="h-6 w-6" />
            </button>
            <h1 className="text-2xl font-bold text-green-400">Artisana</h1>
        </div>
        <div className="flex items-center space-x-4">
            <button onClick={onCommunityClick} title="Communities" className="text-gray-400 hover:text-white">
                <CommunityIcon className="h-7 w-7"/>
            </button>
             <button onClick={onLogout} title="Logout" className="text-gray-400 hover:text-white">
                <LogoutIcon className="h-7 w-7"/>
            </button>
            <button onClick={onProfileClick} title={isArtisan ? "View My Profile" : "My Account"}>
                {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="h-9 w-9 rounded-full border-2 border-gray-600 hover:border-green-500 transition" />
                ) : (
                    <UserIcon className="h-9 w-9 text-gray-400 p-1 bg-gray-700 rounded-full border-2 border-gray-600 hover:border-green-500 transition"/>
                )}
            </button>
        </div>
      </div>
    </div>
  </header>
);

const StarRating: React.FC<{ rating: number, setRating?: (rating: number) => void, interactive?: boolean }> = ({ rating, setRating, interactive = false }) => {
    const [hoverRating, setHoverRating] = useState(0);
    return (
        <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
                <StarIcon
                    key={star}
                    className={`h-5 w-5 ${interactive ? 'cursor-pointer' : ''} ${
                        (hoverRating || rating) >= star ? 'text-yellow-400' : 'text-gray-600'
                    }`}
                    onClick={() => interactive && setRating && setRating(star)}
                    onMouseEnter={() => interactive && setHoverRating(star)}
                    onMouseLeave={() => interactive && setHoverRating(0)}
                />
            ))}
        </div>
    );
};

const ArtisanCard: React.FC<{ artisan: Artisan; onSelect: (id: string) => void }> = ({ artisan, onSelect }) => (
  <div onClick={() => onSelect(artisan.id)} className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden cursor-pointer transform hover:-translate-y-1 transition-transform duration-200 shadow-lg hover:shadow-green-500/20">
    <img className="w-full h-40 object-cover" src={artisan.profilePicUrl} alt={artisan.name} />
    <div className="p-4">
      <h3 className="text-lg font-semibold text-gray-100">{artisan.name}</h3>
      <p className="text-sm text-green-400">{artisan.skill}</p>
      <div className="flex items-center mt-2">
        <StarRating rating={artisan.rating} />
        <span className="text-xs text-gray-400 ml-2">({artisan.feedbackCount})</span>
      </div>
    </div>
  </div>
);

// --- AUTHENTICATION VIEW ---

const LoginView: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleAuthAction = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            if (isSignUp) {
                await signUpWithEmail(email, password);
            } else {
                await signInWithEmail(email, password);
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setLoading(true);
        setError(null);
        try {
            await signInWithGoogle();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
            <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700">
                <h1 className="text-3xl font-bold text-center text-green-400 mb-2">Artisana</h1>
                <p className="text-center text-gray-400 mb-8">Connect with Skilled Artisans</p>
                
                {error && <p className="bg-red-900 border border-red-700 text-red-300 p-3 rounded-md mb-6 text-center">{error}</p>}
                
                <form onSubmit={handleAuthAction} className="space-y-6">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" required className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500" />
                    <button type="submit" disabled={loading} className="w-full bg-green-600 text-white font-bold py-3 rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-500 flex justify-center items-center">
                        {loading ? <Spinner size="sm" /> : (isSignUp ? 'Create Account' : 'Sign In')}
                    </button>
                </form>
                
                <div className="mt-6 flex items-center justify-center">
                    <button onClick={() => setIsSignUp(!isSignUp)} className="text-sm text-green-400 hover:underline">
                        {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                    </button>
                </div>
                
                <div className="my-6 flex items-center">
                    <div className="flex-grow border-t border-gray-600"></div>
                    <span className="flex-shrink mx-4 text-gray-400">OR</span>
                    <div className="flex-grow border-t border-gray-600"></div>
                </div>
                
                <button onClick={handleGoogleSignIn} disabled={loading} className="w-full bg-gray-700 text-white font-bold py-2 px-4 rounded-md hover:bg-gray-600 transition-colors flex items-center justify-center space-x-2 disabled:bg-gray-500">
                    <GoogleIcon className="h-6 w-6" />
                    <span>Sign in with Google</span>
                </button>
            </div>
        </div>
    );
};


// --- PAGE/VIEW COMPONENTS ---

const HomeView: React.FC<{ 
    user: User;
    joinedCommunities: Community[];
    onSelectArtisan: (id: string) => void;
    onSearch: (term: string) => void;
    onNavigateToDiscover: () => void;
    onSelectCommunity: (id: string) => void;
}> = ({ user, joinedCommunities, onSelectArtisan, onSearch, onNavigateToDiscover, onSelectCommunity }) => {
    const [featuredArtisans, setFeaturedArtisans] = useState<Artisan[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFeatured = async () => {
            try {
                const artisans = await getFeaturedArtisans();
                setFeaturedArtisans(artisans);
            } catch (error) {
                console.error("Failed to fetch featured artisans:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchFeatured();
    }, []);

    const categories = [...new Set(ARTISAN_SEED_DATA.map(a => a.skill))].slice(0, 10);

    return (
        <div className="p-4 md:p-6 space-y-8">
            <div>
                <h2 className="text-xl font-bold text-gray-100 mb-4">My Communities</h2>
                {joinedCommunities.length > 0 ? (
                    <div className="flex overflow-x-auto space-x-4 pb-4 custom-scrollbar">
                        {joinedCommunities.map(community => {
                            const unreadCount = community.unreadCounts?.[user.uid] || 0;
                            return (
                                <div key={community.id} onClick={() => onSelectCommunity(community.id)} className="flex flex-col items-center space-y-2 cursor-pointer w-20 flex-shrink-0">
                                    <div className="relative">
                                        <div className="h-16 w-16 bg-gray-700 rounded-full flex items-center justify-center border-2 border-gray-600 group-hover:border-green-500 transition">
                                            <CommunityIcon className="h-8 w-8 text-green-400"/>
                                        </div>
                                        {unreadCount > 0 && (
                                            <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-gray-900">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-center text-gray-300 truncate w-full">{community.name.replace(' Community', '')}</p>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="bg-gray-800 border border-dashed border-gray-600 rounded-lg p-4 text-center">
                        <p className="text-gray-400 text-sm">You haven't joined any communities yet. Go to the Communities tab to explore!</p>
                    </div>
                )}
            </div>

            <div className="relative" onClick={onNavigateToDiscover}>
                <div className="w-full p-4 pr-10 border border-gray-600 rounded-lg bg-gray-800 text-gray-400 cursor-pointer shadow-inner">
                    Search for a plumber, tailor, welder...
                </div>
                <DiscoverIcon className="h-6 w-6 text-gray-500 absolute top-1/2 right-3 -translate-y-1/2" />
            </div>

            <div>
                <h2 className="text-xl font-bold text-gray-100 mb-4">Categories</h2>
                <div className="flex overflow-x-auto space-x-3 pb-4 custom-scrollbar">
                    {categories.map(category => (
                        <button key={category} onClick={() => onSearch(category)} className="flex-shrink-0 bg-gray-700 border border-gray-600 rounded-full px-5 py-2 text-sm font-medium text-gray-200 hover:bg-gray-600 transition-colors">
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <h2 className="text-xl font-bold text-gray-100 mb-4">Featured Artisans</h2>
                {loading ? <Spinner /> : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {featuredArtisans.map(artisan => (
                            <ArtisanCard key={artisan.id} artisan={artisan} onSelect={onSelectArtisan} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const DiscoverView: React.FC<{ onSelectArtisan: (id: string) => void; initialSearchTerm?: string }> = ({ onSelectArtisan, initialSearchTerm = '' }) => {
    const [artisans, setArtisans] = useState<Artisan[]>([]);
    const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = getArtisans((data) => {
            setArtisans(data);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredArtisans = artisans.filter(a =>
        a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.skill.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-6">
            <input
                type="text"
                placeholder="Search by skill or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 mb-6 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                autoFocus={!!initialSearchTerm}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {filteredArtisans.length > 0 ? filteredArtisans.map(artisan => (
                    <ArtisanCard key={artisan.id} artisan={artisan} onSelect={onSelectArtisan} />
                )) : (
                    <p className="text-gray-400 col-span-full text-center">No artisans found matching your search.</p>
                )}
            </div>
        </div>
    );
};

const ArtisanProfileView: React.FC<{ artisanId: string; user: User; isOwnProfile: boolean; onMessage: (artisan: Artisan) => void; onRequestDemo: (artisan: Artisan) => void; onBack: () => void; onEdit: (artisan: Artisan) => void; }> = ({ artisanId, user, isOwnProfile, onMessage, onRequestDemo, onBack, onEdit }) => {
    const [artisan, setArtisan] = useState<Artisan | null>(null);
    const [feedback, setFeedback] = useState<Feedback[]>([]);
    const [loading, setLoading] = useState(true);
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [newRating, setNewRating] = useState(0);
    const [newComment, setNewComment] = useState('');

    useEffect(() => {
        const fetchArtisan = async () => {
            setFeedbackError(null);
            setLoading(true);
            const artisanData = await getArtisanById(artisanId);
            setArtisan(artisanData);
            setLoading(false);
        };
        fetchArtisan();

        const unsubscribe = getFeedbackForArtisan(artisanId, setFeedback, (error: any) => {
            setFeedbackError(`An error occurred: ${error.message}`);
        });
        return () => unsubscribe();
    }, [artisanId]);

    const handleFeedbackSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newRating > 0 && newComment && user && artisan) {
            await addFeedbackToDb(artisan.id, user.uid, newRating, newComment);
            setNewRating(0);
            setNewComment('');
        }
    };

    if (loading) return <Spinner />;
    if (!artisan) return <p>Artisan not found.</p>;

    return (
        <div className="p-4 md:p-6">
            <button onClick={onBack} className="text-green-400 mb-4">&larr; Back to Discover</button>
            <div className="bg-gray-800 rounded-lg border border-gray-700 shadow-xl p-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
                    <img src={artisan.profilePicUrl} alt={artisan.name} className="w-24 h-24 rounded-full object-cover border-4 border-green-800"/>
                    <div className="flex-grow text-center sm:text-left">
                        <h2 className="text-3xl font-bold text-gray-100">{artisan.name}</h2>
                        <p className="text-green-400 font-semibold">{artisan.skill}</p>
                        <div className="flex items-center mt-2 justify-center sm:justify-start">
                            <StarRating rating={artisan.rating} />
                            <span className="text-sm text-gray-300 ml-2">{artisan.rating.toFixed(1)} ({artisan.feedbackCount} reviews)</span>
                        </div>
                    </div>
                     {isOwnProfile && (
                        <button onClick={() => onEdit(artisan)} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2">
                            <EditIcon className="w-5 h-5" />
                            <span>Edit Profile</span>
                        </button>
                    )}
                </div>

                <div className="mt-6 border-t border-gray-700 pt-6">
                    <h3 className="text-xl font-semibold mb-2 text-gray-100">Services Offered</h3>
                    <ul className="list-disc list-inside text-gray-300">
                        {artisan.services.map(s => <li key={s}>{s}</li>)}
                    </ul>
                </div>
                
                 <div className="mt-6">
                    <h3 className="text-xl font-semibold mb-2 text-gray-100">Past Work</h3>
                    <div className="flex space-x-4">
                    {artisan.socialLinks.length > 0 ? artisan.socialLinks.map(link => (
                        <a key={link.platform} href={link.url} target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline">{link.platform}</a>
                    )) : <p className="text-gray-400">No links available.</p>}
                    </div>
                </div>

                {!isOwnProfile && (
                    <div className="mt-6 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                        <button onClick={() => onMessage(artisan)} className="flex-1 bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition-colors">Message {artisan.name}</button>
                        <button onClick={() => onRequestDemo(artisan)} className="flex-1 bg-gray-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors">Request Demo</button>
                    </div>
                )}


                <div className="mt-8 border-t border-gray-700 pt-6">
                    <h3 className="text-xl font-semibold mb-4 text-gray-100">Feedback</h3>
                    {!isOwnProfile && (
                        <form onSubmit={handleFeedbackSubmit} className="mb-6 bg-gray-700 p-4 rounded-lg">
                            <h4 className="font-semibold mb-2 text-gray-200">Leave a review</h4>
                            <StarRating rating={newRating} setRating={setNewRating} interactive={true} />
                            <textarea value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Share your experience..." className="w-full mt-2 p-2 bg-gray-800 border border-gray-600 rounded-md" rows={3}/>
                            <button type="submit" className="mt-2 bg-green-600 text-white px-4 py-2 rounded-md disabled:bg-gray-500" disabled={!newRating || !newComment}>Submit</button>
                        </form>
                    )}
                    
                    {feedbackError && (<div className="bg-red-900 border-l-4 border-red-500 text-red-300 p-4 my-4" role="alert"><p className="font-bold">Error</p><p>{feedbackError}</p></div>)}

                    <div className="space-y-4">
                        {feedback.length > 0 ? (
                            feedback.map(f => (
                                <div key={f.id} className="border-b border-gray-700 pb-2">
                                    <StarRating rating={f.rating} />
                                    <p className="text-gray-300 mt-1">{f.comment}</p>
                                    <p className="text-xs text-gray-500 mt-1">By User...{f.userId.slice(-6)} on {f.timestamp ? f.timestamp.toDate().toLocaleDateString() : 'Just now'}</p>
                                </div>
                            ))
                        ) : (
                            !feedbackError && <p className="text-gray-400">No feedback yet. Be the first to leave a review!</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- COMMUNITY COMPONENTS ---
const JoinCommunityModal: React.FC<{ communityName: string; onConfirm: () => void; onCancel: () => void }> = ({ communityName, onConfirm, onCancel }) => (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
        <div className="bg-gray-800 rounded-lg shadow-2xl p-6 w-full max-w-sm border border-gray-700">
            <h2 className="text-lg font-bold text-white mb-4">Join Community</h2>
            <p className="text-gray-300 mb-6">Are you sure you want to join the <span className="font-semibold text-green-400">{communityName}</span>?</p>
            <div className="flex justify-end space-x-4">
                <button onClick={onCancel} className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-500 transition-colors">Cancel</button>
                <button onClick={onConfirm} className="bg-green-700 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors">Join</button>
            </div>
        </div>
    </div>
);


const CommunityChatView: React.FC<{ user: User, communityId: string, onBack: () => void }> = ({ user, communityId, onBack }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isMember, setIsMember] = useState<boolean | null>(null);

    useEffect(() => {
        const checkMembership = async () => {
            const memberStatus = await isUserMemberOfCommunity(communityId, user.uid);
            setIsMember(memberStatus);
            if (memberStatus) {
                markCommunityAsRead(communityId, user.uid);
            }
        };
        checkMembership();
    }, [communityId, user.uid]);

    useEffect(() => {
        if (isMember) {
            const unsubscribe = getMessagesForCommunity(communityId, setMessages);
            return () => unsubscribe();
        }
    }, [communityId, isMember]);

    const handleSendMessage = (text: string) => {
        sendMessageToCommunity(communityId, user.uid, user.displayName || 'User', text);
    };
    
    const handleJoin = async () => {
        await joinCommunity(communityId, user.uid);
        setIsMember(true);
    };

    if (isMember === null) return <Spinner fullScreen />;

    if (!isMember) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-4 bg-gray-900 text-center">
                <CommunityIcon className="w-20 h-20 text-gray-600 mb-4" />
                <h2 className="text-2xl font-bold mb-4">Join the {communityId} Community</h2>
                <p className="text-gray-400 mb-6 max-w-sm">You need to join this community to view conversations and send messages. Become a part of the discussion!</p>
                <button onClick={handleJoin} className="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition-colors">
                    Join Community
                </button>
                 <button onClick={onBack} className="text-green-400 mt-8">&larr; Back to Communities</button>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            <div className="p-4 bg-gray-800 border-b border-gray-700 flex items-center">
                <button onClick={onBack} className="text-green-400 mr-4">&larr; Back</button>
                <h2 className="text-lg font-bold">{communityId} Community</h2>
            </div>
            <div className="flex-1 overflow-hidden">
                <ConversationView messages={messages} onSendMessage={handleSendMessage} user={user} isDirectMessage={false} />
            </div>
        </div>
    );
};

const CommunityCard: React.FC<{ community: Community; onSelect: () => void; onJoin: () => void; isMember: boolean; }> = ({ community, onSelect, onJoin, isMember }) => (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 flex flex-col justify-between">
        <div>
            <h3 className="font-bold text-lg text-green-400">{community.name}</h3>
            <div className="flex items-center space-x-4 text-xs text-gray-400 my-2">
                <span className="flex items-center"><UsersIcon className="w-4 h-4 mr-1"/>{community.memberCount || 0} Members</span>
                <span className="flex items-center"><MessagesIcon className="w-4 h-4 mr-1"/>{community.messageCount || 0} Messages</span>
            </div>
            <p className="text-sm text-gray-400 mt-2 h-10 overflow-hidden">
                {community.lastMessage ? (
                    <>
                        <span className="font-semibold">{community.lastMessage.senderName}:</span>
                        <span className="opacity-80"> {community.lastMessage.text}</span>
                    </>
                ) : `No messages yet. Start the conversation!`}
            </p>
        </div>
        <div className="mt-4 flex flex-col sm:flex-row justify-between items-center pt-4 border-t border-gray-700">
             <p className="text-xs text-gray-500 mb-2 sm:mb-0">
                {community.lastMessage?.timestamp ? `Last active: ${community.lastMessage.timestamp.toDate().toLocaleString()}` : ''}
            </p>
            <button onClick={isMember ? onSelect : onJoin} className={`px-4 py-2 rounded-md font-semibold text-sm w-full sm:w-auto ${isMember ? 'bg-gray-600 hover:bg-gray-500' : 'bg-green-600 hover:bg-green-700'} text-white transition-colors`}>
                {isMember ? 'View Chat' : 'Join'}
            </button>
        </div>
    </div>
);

const CommunityListView: React.FC<{ user: User, joinedCommunities: Community[], onSelectCommunity: (id: string) => void }> = ({ user, joinedCommunities, onSelectCommunity }) => {
    const [communities, setCommunities] = useState<Community[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isJoinModalOpen, setJoinModalOpen] = useState(false);
    const [communityToJoin, setCommunityToJoin] = useState<Community | null>(null);

    useEffect(() => {
        const unsubscribe = getCommunities(data => {
            setCommunities(data);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);
    
    const joinedCommunityIds = new Set(joinedCommunities.map(c => c.id));

    const filteredCommunities = communities.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleJoinClick = (community: Community) => {
        setCommunityToJoin(community);
        setJoinModalOpen(true);
    };

    const handleConfirmJoin = async () => {
        if (communityToJoin) {
            await joinCommunity(communityToJoin.id, user.uid);
            setJoinModalOpen(false);
            onSelectCommunity(communityToJoin.id);
            setCommunityToJoin(null);
        }
    };
    
    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-100">Explore Communities</h2>
            <input
                type="text"
                placeholder="Search for a community..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 mb-6 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCommunities.map(comm => (
                    <CommunityCard 
                        key={comm.id} 
                        community={comm}
                        onSelect={() => onSelectCommunity(comm.id)}
                        onJoin={() => handleJoinClick(comm)}
                        isMember={joinedCommunityIds.has(comm.id)}
                    />
                ))}
            </div>
            {isJoinModalOpen && communityToJoin && (
                <JoinCommunityModal 
                    communityName={communityToJoin.name}
                    onConfirm={handleConfirmJoin}
                    onCancel={() => setJoinModalOpen(false)}
                />
            )}
        </div>
    );
};

// --- SETTINGS COMPONENTS ---

const UpdatePasswordForm: React.FC = () => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string|null>(null);
    const [success, setSuccess] = useState<string|null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (newPassword.length < 6) {
            setError("Password should be at least 6 characters.");
            return;
        }
        setError(null);
        setSuccess(null);
        setLoading(true);
        try {
            await updateUserPassword(newPassword);
            setSuccess("Password updated successfully!");
            setNewPassword('');
            setConfirmPassword('');
        } catch (err: any) {
            setError(`Failed to update password: ${err.message}. You may need to sign in again.`);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-gray-700">
             <h3 className="text-lg font-semibold text-gray-200">Update Password</h3>
             {error && <p className="text-red-400 bg-red-900 p-2 rounded">{error}</p>}
             {success && <p className="text-green-400 bg-green-900 p-2 rounded">{success}</p>}
             <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600" required/>
             <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600" required/>
             <button type="submit" className="bg-green-600 px-4 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-500" disabled={loading}>
                {loading ? 'Updating...' : 'Update Password'}
             </button>
        </form>
    );
};

const BecomeArtisanForm: React.FC<{ user: User; onProfileCreated: () => void }> = ({ user, onProfileCreated }) => {
    const [name, setName] = useState('');
    const [skill, setSkill] = useState('');
    const [services, setServices] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string|null>(null);
    const [success, setSuccess] = useState<string|null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setLoading(true);
        try {
            await createArtisanProfile(user, { name, skill, services: services.split(',').map(s => s.trim()) });
            setSuccess("Congratulations! Your artisan profile has been created.");
            onProfileCreated();
        } catch (err: any) {
            setError(`Error creating profile: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4 pt-4 mt-6 border-t border-gray-700">
             <h3 className="text-lg font-semibold text-gray-200">Become an Artisan</h3>
             <p className="text-sm text-gray-400">Register your business on Artisana to connect with clients.</p>
             {error && <p className="text-red-400 bg-red-900 p-2 rounded">{error}</p>}
             {success && <p className="text-green-400 bg-green-900 p-2 rounded">{success}</p>}
             <input type="text" placeholder="Business Name" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600" required />
             <input type="text" placeholder="Primary Skill (e.g., Plumber)" value={skill} onChange={e => setSkill(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600" required />
             <textarea placeholder="Services Offered (comma-separated)" value={services} onChange={e => setServices(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600" rows={3} required />
             <button type="submit" className="bg-green-600 px-4 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-500" disabled={loading}>
                {loading ? 'Creating Profile...' : 'Create Artisan Profile'}
             </button>
        </form>
    );
};

const SettingsView: React.FC<{ user: User; isArtisan: boolean; onProfileCreated: () => void }> = ({ user, isArtisan, onProfileCreated }) => {
    return (
        <div className="p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-6 text-gray-100">Settings</h2>
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 space-y-4 max-w-2xl mx-auto">
                <div className="flex items-center space-x-4">
                    {user.photoURL ? (
                        <img src={user.photoURL} alt="Profile" className="h-16 w-16 rounded-full" />
                    ) : (
                         <UserIcon className="h-16 w-16 text-gray-400 p-2 bg-gray-700 rounded-full"/>
                    )}
                    <div>
                        <p className="font-semibold text-lg">{user.displayName || 'Artisan User'}</p>
                        <p className="text-sm text-gray-400">{user.email}</p>
                    </div>
                </div>
                <UpdatePasswordForm />
                {!isArtisan && <BecomeArtisanForm user={user} onProfileCreated={onProfileCreated} />}
            </div>
        </div>
    );
};

// --- DIRECT MESSAGE COMPONENTS ---

const MessageBubble: React.FC<{ message: Message; isOwnMessage: boolean; onReply: (message: Message) => void }> = ({ message, isOwnMessage, onReply }) => (
    <div className={`flex group ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
        <div className="flex items-end max-w-xs md:max-w-md">
            {!isOwnMessage && (
                 <button onClick={() => onReply(message)} className="hidden group-hover:block text-gray-500 hover:text-gray-300 p-1 mr-1">
                    <ReplyIcon className="w-4 h-4" />
                </button>
            )}
            <div className={`${isOwnMessage ? 'bg-green-900 text-white' : 'bg-gray-700 text-gray-200'} rounded-lg p-3 relative shadow`}>
                {message.replyTo && (
                    <div className="border-l-2 border-green-400 pl-2 mb-2 opacity-80">
                        <p className="text-xs font-semibold">{message.replyTo.senderName}</p>
                        <p className="text-sm truncate">{message.replyTo.text}</p>
                    </div>
                )}
                <p>{message.text}</p>
                <p className="text-xs opacity-60 text-right mt-1">{message.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
             {isOwnMessage && (
                 <button onClick={() => onReply(message)} className="hidden group-hover:block text-gray-500 hover:text-gray-300 p-1 ml-1">
                    <ReplyIcon className="w-4 h-4" />
                </button>
            )}
        </div>
    </div>
);

const ConversationView: React.FC<{ messages: Message[], onSendMessage: (text: string, replyTo?: Message) => void, user: User, isDirectMessage: boolean }> = ({ messages, onSendMessage, user, isDirectMessage }) => {
    const [newMessage, setNewMessage] = useState('');
    const [replyingTo, setReplyingTo] = useState<Message|null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);
    
    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim()) {
            onSendMessage(newMessage.trim(), replyingTo || undefined);
            setNewMessage('');
            setReplyingTo(null);
        }
    };
    
    const messagesByDate = messages.reduce((acc, msg) => {
        const date = msg.timestamp?.toDate().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) || 'Today';
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(msg);
        return acc;
    }, {} as Record<string, Message[]>);

    return (
        <div className={`flex flex-col h-full ${isDirectMessage ? 'whatsapp-bg' : 'bg-gray-900'}`}>
            {isDirectMessage && (
                <div className="bg-yellow-900/50 text-yellow-200 text-xs text-center p-3 flex items-center justify-center space-x-2">
                    <LockIcon className="w-4 h-4" />
                    <span>Messages are end-to-end encrypted. No one outside of this chat, not even Artisana, can read them.</span>
                </div>
            )}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                {Object.entries(messagesByDate).map(([date, msgs]) => (
                    <React.Fragment key={date}>
                        <div className="text-center text-xs text-gray-400 py-2 my-2 sticky top-0">
                            <span className="bg-gray-700 px-2 py-1 rounded-full">{date}</span>
                        </div>
                        <div className="space-y-4">
                            {(msgs as Message[]).map(msg => (
                                <div key={msg.id}>
                                    {!isDirectMessage && msg.senderId !== user.uid && (
                                        <p className="text-xs text-green-400 ml-2 mb-1">{msg.senderName}</p>
                                    )}
                                    <MessageBubble message={msg} isOwnMessage={msg.senderId === user.uid} onReply={() => setReplyingTo(msg)} />
                                </div>
                            ))}
                        </div>
                    </React.Fragment>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 bg-gray-800 border-t border-gray-700">
                {replyingTo && (
                    <div className="bg-gray-700 p-2 rounded-t-md flex justify-between items-center text-sm">
                        <div className="border-l-2 border-green-500 pl-2">
                           <p className="font-bold">Replying to {replyingTo.senderId === user.uid ? 'yourself' : replyingTo.senderName}</p>
                           <p className="text-gray-300 truncate">{replyingTo.text}</p>
                        </div>
                        <button onClick={() => setReplyingTo(null)}><CloseIcon className="w-5 h-5"/></button>
                    </div>
                )}
                 <form onSubmit={handleSend} className="flex items-center">
                    <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." className={`flex-1 p-3 bg-gray-700 border border-gray-600 focus:ring-2 focus:ring-green-500 focus:outline-none w-full ${replyingTo ? 'rounded-b-lg' : 'rounded-full'}`} />
                    <button type="submit" className="ml-3 bg-green-600 text-white p-3 rounded-full hover:bg-green-700 transition-colors">
                       <SendIcon className="h-6 w-6"/>
                    </button>
                </form>
            </div>
        </div>
    );
};

const ChatListView: React.FC<{ chats: Chat[], currentUserId: string, onSelectChat: (chatId: string) => void, selectedChatId: string | null }> = ({ chats, currentUserId, onSelectChat, selectedChatId }) => {
    const getOtherParticipant = (chat: Chat) => {
        const otherId = chat.participants.find(p => p !== currentUserId);
        return otherId ? chat.participantDetails[otherId] : { displayName: 'Unknown', photoURL: null };
    };

    return (
        <div className="h-full bg-gray-800 border-r border-gray-700 flex flex-col">
            <div className="p-4 border-b border-gray-700">
                <h2 className="text-xl font-bold text-white">Messages</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {chats.length > 0 ? chats.map(chat => {
                    const otherUser = getOtherParticipant(chat);
                    const unreadCount = chat.unreadCounts?.[currentUserId] || 0;
                    
                    let lastMessagePreview = chat.lastMessage?.text || 'No messages yet';
                    if (chat.lastMessage && chat.lastMessage.senderId === currentUserId) {
                        lastMessagePreview = `You: ${chat.lastMessage.text}`;
                    }

                    return (
                    <div key={chat.id} onClick={() => onSelectChat(chat.id)} className={`p-4 flex items-center space-x-3 cursor-pointer border-l-4 ${selectedChatId === chat.id ? 'border-green-500 bg-gray-700' : 'border-transparent hover:bg-gray-700/50'}`}>
                        {otherUser.photoURL ? (
                             <img src={otherUser.photoURL} alt={otherUser.displayName} className="h-12 w-12 rounded-full"/>
                        ) : (
                             <UserIcon className="h-12 w-12 text-gray-400 p-2 bg-gray-600 rounded-full"/>
                        )}
                        <div className="flex-1 overflow-hidden">
                            <div className="flex justify-between items-center">
                                <h3 className={`font-semibold truncate ${unreadCount > 0 ? 'text-white' : 'text-gray-200'}`}>{otherUser.displayName}</h3>
                                <p className="text-xs text-gray-500">{chat.lastMessage?.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                            <div className="flex justify-between items-start">
                                <p className={`text-sm truncate ${unreadCount > 0 ? 'text-gray-300' : 'text-gray-400'}`}>{lastMessagePreview}</p>
                                {unreadCount > 0 && (
                                    <span className="bg-green-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center ml-2 flex-shrink-0">
                                        {unreadCount}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}) : (
                    <p className="text-center text-gray-400 p-4">No conversations started yet.</p>
                )}
            </div>
        </div>
    );
};

const MessagesView: React.FC<{ user: User; chats: Chat[]; initialSelectedChatId: string | null; onChatSelected: (id: string | null) => void }> = ({ user, chats, initialSelectedChatId, onChatSelected }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [selectedChatId, setSelectedChatId] = useState<string | null>(initialSelectedChatId);
    
    useEffect(() => {
        onChatSelected(selectedChatId);
        if(selectedChatId){
            markChatAsRead(selectedChatId, user.uid);
        }
    }, [selectedChatId, onChatSelected, user.uid]);
    
    useEffect(() => {
        setSelectedChatId(initialSelectedChatId);
    }, [initialSelectedChatId]);

    useEffect(() => {
        if (selectedChatId) {
            const unsubscribe = getDirectMessages(selectedChatId, setMessages);
            return () => unsubscribe();
        } else {
            setMessages([]);
        }
    }, [selectedChatId]);
    
    const handleSendMessage = (text: string, replyTo?: Message) => {
        if (!selectedChatId) return;
        const selectedChat = chats.find(c => c.id === selectedChatId);
        if (!selectedChat) return;
        const receiverId = selectedChat.participants.find(p => p !== user.uid);
        if (!receiverId) return;

        let replyPayload;
        if (replyTo) {
            const senderName = replyTo.senderId === user.uid ? 'You' : (selectedChat.participantDetails[replyTo.senderId]?.displayName || 'Them');
            replyPayload = {
                messageId: replyTo.id!,
                text: replyTo.text,
                senderName: senderName
            }
        }
        
        sendDirectMessageToDb(user.uid, user.displayName || 'User', receiverId, text, replyPayload);
    };

    return (
        <div className="h-full flex">
            <div className="w-1/3 min-w-[300px] hidden md:block">
                <ChatListView chats={chats} currentUserId={user.uid} onSelectChat={setSelectedChatId} selectedChatId={selectedChatId}/>
            </div>
            <div className="flex-1">
                {selectedChatId ? (
                    <ConversationView messages={messages} onSendMessage={handleSendMessage} user={user} isDirectMessage={true}/>
                ) : (
                    <div className="h-full flex items-center justify-center text-gray-500 bg-gray-900 whatsapp-bg">
                        <p className="bg-gray-800 p-4 rounded-lg">Select a conversation to start messaging</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- MODALS & NAVIGATION ---
const LogoutConfirmationModal: React.FC<{ onConfirm: () => void; onCancel: () => void }> = ({ onConfirm, onCancel }) => (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
        <div className="bg-gray-800 rounded-lg shadow-2xl p-6 w-full max-w-sm border border-gray-700">
            <h2 className="text-lg font-bold text-white mb-4">Confirm Logout</h2>
            <p className="text-gray-300 mb-6">Are you sure you want to log out?</p>
            <div className="flex justify-end space-x-4">
                <button onClick={onCancel} className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-500 transition-colors">Cancel</button>
                <button onClick={onConfirm} className="bg-red-700 text-white px-4 py-2 rounded-md hover:bg-red-600 transition-colors">Logout</button>
            </div>
        </div>
    </div>
);

const EditProfileModal: React.FC<{ artisan: Artisan; user: User; onClose: () => void; onProfileUpdated: () => void }> = ({ artisan, user, onClose, onProfileUpdated }) => {
    const [name, setName] = useState(artisan.name);
    const [skill, setSkill] = useState(artisan.skill);
    const [services, setServices] = useState(artisan.services.join(', '));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await updateArtisanProfile(user.uid, { name, skill, services: services.split(',').map(s => s.trim()) });
            onProfileUpdated();
            onClose();
        } catch (err: any) {
            setError(`Failed to update profile: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg shadow-2xl p-6 w-full max-w-lg border border-gray-700">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-white">Edit Profile</h2>
                    <button onClick={onClose}><CloseIcon className="w-6 h-6" /></button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && <p className="text-red-400 bg-red-900 p-2 rounded">{error}</p>}
                    <div>
                        <label className="block text-sm font-medium text-gray-300">Business Name</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full mt-1 bg-gray-700 p-2 rounded border border-gray-600" required />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-300">Primary Skill</label>
                        <input type="text" value={skill} onChange={e => setSkill(e.target.value)} className="w-full mt-1 bg-gray-700 p-2 rounded border border-gray-600" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300">Services (comma-separated)</label>
                        <textarea value={services} onChange={e => setServices(e.target.value)} className="w-full mt-1 bg-gray-700 p-2 rounded border border-gray-600" rows={4} required />
                    </div>
                    <div className="flex justify-end space-x-4 pt-4">
                        <button type="button" onClick={onClose} className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-500 transition-colors">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-500" disabled={loading}>
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const NavItem: React.FC<{ icon: React.FC<{className?: string}>, label: string, view: View, currentView: string, setView: (view: View) => void, badgeCount?: number }> = ({ icon: Icon, label, view, currentView, setView, badgeCount = 0 }) => (
     <button
        onClick={() => setView(view)}
        className={`flex items-center justify-between space-x-3 p-3 w-full text-left rounded-md transition-colors ${currentView === view ? 'bg-green-800 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
      >
        <div className="flex items-center space-x-3">
            <Icon className="h-6 w-6" />
            <span>{label}</span>
        </div>
        {badgeCount > 0 && (
            <span className="bg-green-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {badgeCount}
            </span>
        )}
    </button>
);

const SideNav: React.FC<{ 
    currentView: string; 
    setView: (view: View) => void; 
    isOpen: boolean, 
    onClose: () => void, 
    unreadMessagesCount: number,
    unreadCommunitiesCount: number 
}> = ({ currentView, setView, isOpen, onClose, unreadMessagesCount, unreadCommunitiesCount }) => {
  const navItems = [
    { name: 'Home', view: 'home', icon: HomeIcon, badge: 0 },
    { name: 'Discover', view: 'discover', icon: DiscoverIcon, badge: 0 },
    { name: 'Communities', view: 'community', icon: CommunityIcon, badge: unreadCommunitiesCount },
    { name: 'Messages', view: 'messages', icon: MessagesIcon, badge: unreadMessagesCount },
    { name: 'Settings', view: 'settings', icon: SettingsIcon, badge: 0 },
  ];
  
  const handleSetView = (view: View) => {
      setView(view);
      onClose(); // Close mobile menu on navigation
  }

  const navContent = (
      <nav className="p-4 space-y-2">
            {navItems.map(item => (
              <NavItem key={item.name} label={item.name} view={item.view as View} icon={item.icon} currentView={currentView} setView={handleSetView} badgeCount={item.badge} />
            ))}
      </nav>
  );

  return (
      <>
        {/* Mobile Menu */}
        <div className={`fixed inset-0 bg-gray-900 z-40 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out md:hidden`}>
           <div className="p-4 flex justify-between items-center border-b border-gray-700">
             <h2 className="text-xl font-bold text-green-400">Menu</h2>
             <button onClick={onClose}><CloseIcon className="w-6 h-6"/></button>
           </div>
           {navContent}
        </div>
        {isOpen && <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={onClose}></div>}

        {/* Desktop Sidebar */}
        <aside className="hidden md:block md:w-64 bg-gray-800 border-r border-gray-700 flex-shrink-0">
             {navContent}
        </aside>
      </>
  );
};


// --- MAIN APP COMPONENT ---
type View = 'home' | 'discover' | 'community' | 'settings' | 'profile' | 'communityChat' | 'messages';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isArtisan, setIsArtisan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedArtisanId, setSelectedArtisanId] = useState<string | null>(null);
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [discoverSearchTerm, setDiscoverSearchTerm] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [artisanToEdit, setArtisanToEdit] = useState<Artisan | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);
  const [joinedCommunities, setJoinedCommunities] = useState<Community[]>([]);
  const [totalCommunityUnreadCount, setTotalCommunityUnreadCount] = useState(0);
  
  const checkArtisanStatus = useCallback(async (uid: string) => {
      const status = await isUserArtisan(uid);
      setIsArtisan(status);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            try {
                await checkArtisanStatus(currentUser.uid);
                await seedDatabase(ARTISAN_SEED_DATA);
            } catch (err: any) {
                console.error("Initialization failed:", err);
                setError(`Failed to prepare app data: ${err.message}`);
            }
        } else {
            setChats([]); // Clear chats on logout
            setJoinedCommunities([]);
        }
        setLoading(false);
    });
    return () => unsubscribe();
  }, [checkArtisanStatus]);
  
  useEffect(() => {
      if(user) {
          const unsubscribeChats = getChatListForUser(user.uid, setChats);
          const unsubscribeCommunities = getJoinedCommunitiesForUser(user.uid, setJoinedCommunities);
          return () => {
            unsubscribeChats();
            unsubscribeCommunities();
          }
      }
  }, [user]);

  useEffect(() => {
    if (user && chats.length > 0) {
        const total = chats.reduce((acc, chat) => acc + (chat.unreadCounts?.[user.uid] || 0), 0);
        setTotalUnreadCount(total);
    } else {
        setTotalUnreadCount(0);
    }
  }, [chats, user]);

    useEffect(() => {
        if (user && joinedCommunities.length > 0) {
            const total = joinedCommunities.reduce((acc, community) => acc + (community.unreadCounts?.[user.uid] || 0), 0);
            setTotalCommunityUnreadCount(total);
        } else {
            setTotalCommunityUnreadCount(0);
        }
    }, [joinedCommunities, user]);

  const handleSelectArtisan = (id: string) => {
    setSelectedArtisanId(id);
    setCurrentView('profile');
  };
  
  const handleBackToDiscover = () => {
    setSelectedArtisanId(null);
    setDiscoverSearchTerm('');
    setCurrentView('discover');
  };
  
  const handleSelectCommunity = (id: string) => {
      setSelectedCommunityId(id);
      setCurrentView('communityChat');
  }
  
  const handleBackToCommunityList = () => {
      setSelectedCommunityId(null);
      setCurrentView('community');
  }

  const handleInitiateChat = async (artisan: Artisan) => {
    if(user && user.uid !== artisan.userId){
        const chatId = await findOrCreateChat(user, artisan);
        setSelectedChatId(chatId);
        setView('messages');
    }
  };

  const handleRequestDemo = async (artisan: Artisan) => {
    if (user && user.uid !== artisan.userId) {
        const chatId = await findOrCreateChat(user, artisan);
        const demoMessage = "I'm interested in seeing a demo of your work. Could you please share some examples of what you have created?";
        await sendDirectMessageToDb(user.uid, user.displayName || 'User', artisan.userId, demoMessage);
        setSelectedChatId(chatId);
        setView('messages');
    }
  };

  const handleSearch = (term: string) => {
    setDiscoverSearchTerm(term);
    setCurrentView('discover');
  };

  const handleNavigateToDiscover = () => {
    setDiscoverSearchTerm('');
    setCurrentView('discover');
  };
  
  const handleViewOwnProfile = () => {
      if(user) {
          setSelectedArtisanId(user.uid);
          setCurrentView('profile');
      }
  };
  
  const handleProfileClick = () => {
      if(isArtisan) {
          handleViewOwnProfile();
      } else {
          setView('settings');
      }
  };
  
  const handleOpenEditProfile = (artisan: Artisan) => {
      setArtisanToEdit(artisan);
      setIsEditProfileModalOpen(true);
  };
  
  const handleProfileUpdated = () => {
      if (user) {
         // Force a re-fetch of the artisan profile data by briefly clearing the selected ID
         const currentId = selectedArtisanId;
         setSelectedArtisanId(null);
         setTimeout(() => {
             setSelectedArtisanId(currentId);
         }, 0);
      }
  }
  
  const setView = (view: View) => {
      setSelectedArtisanId(null);
      setSelectedCommunityId(null);
      // Don't clear selectedChatId when switching to messages view
      if (view !== 'messages') {
        setSelectedChatId(null);
      }
      setDiscoverSearchTerm('');
      setCurrentView(view);
  }

  const renderView = () => {
    if (error) {
        return (
            <div className="p-4 flex justify-center items-center h-full">
                <div className="bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-lg max-w-xl text-center" role="alert">
                    <strong className="font-bold text-lg block">Application Error</strong>
                    <span className="block mt-2">{error}</span>
                </div>
            </div>
        );
    }
    
    if(!user) return null;
    
    switch (currentView) {
      case 'profile':
        if (!selectedArtisanId) return <DiscoverView onSelectArtisan={handleSelectArtisan} />;
        return <ArtisanProfileView artisanId={selectedArtisanId} user={user} isOwnProfile={selectedArtisanId === user.uid} onMessage={handleInitiateChat} onRequestDemo={handleRequestDemo} onBack={handleBackToDiscover} onEdit={handleOpenEditProfile}/>;
      case 'community':
        return <CommunityListView user={user} joinedCommunities={joinedCommunities} onSelectCommunity={handleSelectCommunity} />;
      case 'communityChat':
        if (!selectedCommunityId) return <CommunityListView user={user} joinedCommunities={joinedCommunities} onSelectCommunity={handleSelectCommunity} />;
        return <CommunityChatView user={user} communityId={selectedCommunityId} onBack={handleBackToCommunityList} />;
      case 'settings':
        return <SettingsView user={user} isArtisan={isArtisan} onProfileCreated={() => checkArtisanStatus(user.uid)} />;
      case 'discover':
        return <DiscoverView onSelectArtisan={handleSelectArtisan} initialSearchTerm={discoverSearchTerm} />;
      case 'messages':
          return <MessagesView user={user} chats={chats} initialSelectedChatId={selectedChatId} onChatSelected={setSelectedChatId}/>;
      case 'home':
      default:
        return <HomeView user={user} joinedCommunities={joinedCommunities} onSelectArtisan={handleSelectArtisan} onSearch={handleSearch} onNavigateToDiscover={handleNavigateToDiscover} onSelectCommunity={handleSelectCommunity} />;
    }
  };
  
  if (loading) return <Spinner fullScreen />;
  if (!user) return <LoginView />;

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      <Header 
        user={user} 
        isArtisan={isArtisan}
        onToggleMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
        onLogout={() => setIsLogoutModalOpen(true)}
        onCommunityClick={() => setView('community')}
        onProfileClick={handleProfileClick}
      />
      <div className="flex flex-1 overflow-hidden">
        <SideNav 
            currentView={currentView} 
            setView={setView} 
            isOpen={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
            unreadMessagesCount={totalUnreadCount}
            unreadCommunitiesCount={totalCommunityUnreadCount}
        />
        <main className="flex-1 overflow-y-auto">
            {renderView()}
        </main>
      </div>
      {isLogoutModalOpen && (
        <LogoutConfirmationModal 
            onConfirm={() => { signOutUser(); setIsLogoutModalOpen(false); }} 
            onCancel={() => setIsLogoutModalOpen(false)}
        />
      )}
      {isEditProfileModalOpen && artisanToEdit && (
          <EditProfileModal 
            artisan={artisanToEdit} 
            user={user} 
            onClose={() => setIsEditProfileModalOpen(false)}
            onProfileUpdated={handleProfileUpdated}
          />
      )}
    </div>
  );
}

export default App;
