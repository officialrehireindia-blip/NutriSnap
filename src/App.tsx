import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useNavigate,
  useLocation,
  Link,
  useParams
} from 'react-router-dom';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { auth, db, signInWithGoogle, handleFirestoreError, OperationType } from './lib/firebase';
import { 
  Home, 
  Camera, 
  BarChart2, 
  User as UserIcon, 
  Flame, 
  Plus, 
  Award,
  ChevronRight,
  TrendingUp,
  ArrowLeft,
  Loader2,
  Upload,
  RotateCcw,
  Check,
  AlertCircle,
  TrendingDown,
  LogOut,
  Target,
  Sparkles,
  Zap,
  Globe,
  Smile,
  Layers,
  Activity,
  CheckCircle2,
  Image as ImageIcon,
  ChevronLeft,
  Users,
  Search,
  Heart,
  MessageCircle,
  Hash,
  Send
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeFoodImage } from './lib/gemini';

// --- Types ---
interface UserProfile {
  uid: string;
  name: string;
  username?: string;
  avatar?: string;
  email: string;
  gender?: 'male' | 'female';
  age?: number;
  weight?: number;
  height?: number;
  targetWeight?: number;
  timelineWeeks?: number;
  goal?: 'Maintain' | 'Weight Loss' | 'Muscle Gain' | 'Lean Aesthetic' | 'Athletic Performance';
  dietaryPreference?: 'Veg' | 'Non-Veg' | 'Vegan' | 'Eggetarian' | 'Jain';
  allergies?: string[];
  mealPreference?: 'High Protein' | 'Low Carb' | 'Keto' | 'Balanced Diet';
  activityLevel?: 'Sedentary' | 'Light' | 'Moderate' | 'Active' | 'Very Active';
  language?: 'English' | 'Hindi' | 'Hinglish';
  targetCalories?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFats?: number;
  streak: number;
  onboardingComplete?: boolean;
  createdAt: any;
}

interface Meal {
  id?: string;
  userId: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  healthScore: number;
  imageUrl?: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  timestamp: any;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface WeightEntry {
  id?: string;
  userId: string;
  weight: number;
  timestamp: any;
}

interface Group {
  id: string;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  goalType: string;
  creatorId: string;
  memberCount: number;
  createdAt: any;
}

interface Post {
  id: string;
  groupId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  imageUrl?: string;
  likes: number;
  createdAt: any;
}

// --- Components ---

function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const getActiveTab = () => {
    if (location.pathname === '/') return 'home';
    if (location.pathname === '/stats') return 'stats';
    if (location.pathname.startsWith('/community')) return 'community';
    if (location.pathname === '/profile') return 'profile';
    return '';
  };

  const activeTab = getActiveTab();

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-slate-50 relative overflow-hidden font-sans border-x border-slate-200">
      <main className="flex-1 overflow-y-auto pb-24 scrollbar-hide">
        {children}
      </main>

      {/* Modern Bottom Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[340px] glass h-20 rounded-[2.5rem] shadow-2xl flex items-center justify-around px-2 z-50">
        <button 
          onClick={() => navigate('/')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'home' ? 'text-brand-purple' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Home size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Home</span>
        </button>
        
        <button 
          onClick={() => navigate('/stats')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'stats' ? 'text-brand-purple' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <BarChart2 size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Stats</span>
        </button>

        <button 
          onClick={() => navigate('/scan')}
          className="w-16 h-16 scan-btn rounded-full -mt-12 border-4 border-white flex items-center justify-center text-white shadow-xl transform active:scale-95 transition-transform bg-brand-purple"
        >
          <Plus size={32} strokeWidth={3} />
        </button>

        <button 
          onClick={() => navigate('/community')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'community' ? 'text-brand-purple' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Users size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Social</span>
        </button>

        <button 
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'profile' ? 'text-brand-purple' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <UserIcon size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Profile</span>
        </button>
      </nav>
    </div>
  );
}

function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to="/" />;

  return (
    <div className="flex flex-col min-h-screen bg-brand-purple relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] right-[-10%] w-80 h-80 bg-brand-lime rounded-full blur-[100px] opacity-20" />
      <div className="absolute bottom-[10%] left-[-10%] w-64 h-64 bg-white rounded-full blur-[80px] opacity-10" />

      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center relative z-10">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="w-28 h-28 bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2.5rem] flex items-center justify-center text-brand-lime text-4xl mb-12 shadow-2xl shadow-brand-purple/50"
        >
          <Zap size={48} strokeWidth={2.5} fill="currentColor" />
        </motion.div>
        
        <motion.h1 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-5xl font-black text-white tracking-tighter mb-6 leading-tight"
        >
          Snap Your Food.<br/>
          <span className="text-brand-lime">Transform Your Body.</span>
        </motion.h1>

        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-brand-purple/20 text-white/70 text-lg mb-16 max-w-[280px] font-medium leading-relaxed"
        >
          Join 50k+ fitness enthusiasts. Track meals, join challenges, and level up together.
        </motion.p>
        
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="w-full space-y-4"
        >
          <button 
            onClick={signInWithGoogle}
            className="w-full py-5 bg-brand-lime text-brand-dark rounded-3xl font-black flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-xl shadow-brand-lime/20"
          >
            Continue with Phone Number
          </button>
          <button 
            onClick={signInWithGoogle}
            className="w-full py-5 bg-white/10 backdrop-blur-lg text-white border border-white/20 rounded-3xl font-bold transition-transform active:scale-95"
          >
            Continue as Guest
          </button>
        </motion.div>
      </div>
      
      <div className="p-8 text-center">
        <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">By continuing you agree to Terms</p>
      </div>
    </div>
  );
}

function Community() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [joinedGroups, setJoinedGroups] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
    if (profile) fetchJoinedGroups();
  }, [profile]);

  const fetchGroups = async () => {
    try {
      const q = query(collection(db, 'groups'), orderBy('memberCount', 'desc'), limit(10));
      const snap = await getDocs(q);
      const fetched: Group[] = [];
      snap.forEach(doc => fetched.push({ id: doc.id, ...doc.data() } as Group));
      setGroups(fetched);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchJoinedGroups = async () => {
    if (!profile) return;
    try {
      const q = query(collection(db, 'groupMembers'), where('userId', '==', profile.uid));
      const snap = await getDocs(q);
      const ids: string[] = [];
      snap.forEach(doc => ids.push(doc.data().groupId));
      setJoinedGroups(ids);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredGroups = groups.filter(g => 
    g.name.toLowerCase().includes(search.toLowerCase()) || 
    g.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="px-6 py-10 pb-32">
      <header className="mb-10 pl-2">
        <h1 className="text-4xl font-black text-brand-dark tracking-tighter">Community</h1>
        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Growth through accountability</p>
      </header>

      {/* Search & Actions */}
      <div className="flex gap-3 mb-10">
        <div className="flex-1 relative">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
          <input 
            type="text" 
            placeholder="Explore groups..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-100 rounded-3xl py-4 pl-12 pr-6 text-sm font-bold text-brand-dark shadow-sm focus:ring-2 focus:ring-brand-purple/10 outline-none"
          />
        </div>
        <button 
          onClick={() => navigate('/community/create')}
          className="w-14 h-14 bg-brand-dark text-white rounded-3xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
        >
          <Plus size={24} strokeWidth={3} />
        </button>
      </div>

      <div className="space-y-12">
        {/* Trending Categories */}
        <section>
          <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2 mb-4 block">Force Categories</label>
          <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide -mx-6 px-6">
            {['Weight Loss', 'Muscle Gain', 'Running', 'Yoga', 'Protein Challenge'].map(cat => (
              <button 
                key={cat} 
                onClick={() => setSearch(cat)}
                className="whitespace-nowrap px-6 py-3 bg-white border border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest text-brand-dark hover:bg-brand-purple hover:text-white transition-all shadow-sm"
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Groups List */}
        <section>
          <div className="flex justify-between items-center mb-6 px-2">
            <h3 className="text-xl font-black text-brand-dark tracking-tight">Active Hubs</h3>
            <span className="text-[10px] font-black text-brand-purple uppercase tracking-widest">{filteredGroups.length} Hubs Found</span>
          </div>

          <div className="space-y-4">
             {loading ? (
                <div className="flex justify-center p-12"><Loader2 className="animate-spin text-brand-purple" /></div>
             ) : filteredGroups.length === 0 ? (
                <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] p-12 text-center">
                  <p className="text-slate-400 font-bold">No groups matching "{search}"</p>
                </div>
             ) : (
                filteredGroups.map(group => (
                  <GroupCard 
                    key={group.id} 
                    group={group} 
                    isJoined={joinedGroups.includes(group.id)}
                    onClick={() => navigate(`/community/group/${group.id}`)} 
                  />
                ))
             )}
          </div>
        </section>
      </div>
    </div>
  );
}

function GroupCard({ group, isJoined, onClick }: { group: Group, isJoined: boolean, onClick: () => void }) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="bg-white rounded-[2.5rem] border border-slate-100 p-6 flex items-center gap-6 shadow-sm hover:shadow-xl transition-all cursor-pointer relative overflow-hidden"
    >
      <div className="w-16 h-16 rounded-2xl bg-brand-purple/10 flex items-center justify-center text-brand-purple overflow-hidden">
        {group.imageUrl ? (
          <img src={group.imageUrl} className="w-full h-full object-cover" />
        ) : (
          <Hash size={24} />
        )}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="font-black text-brand-dark leading-tight">{group.name}</h4>
          {isJoined && <div className="w-2 h-2 bg-brand-lime rounded-full" />}
        </div>
        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{group.category} • {group.memberCount} Members</p>
      </div>
      <ChevronRight size={20} className="text-slate-200" />
    </motion.div>
  );
}

function GroupDetail() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [isJoined, setIsJoined] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (groupId) {
      fetchGroup();
      fetchPosts();
      if (profile) checkMembership();
    }
  }, [groupId, profile]);

  const fetchGroup = async () => {
    try {
      const docSnap = await getDoc(doc(db, 'groups', groupId!));
      if (docSnap.exists()) setGroup({ id: docSnap.id, ...docSnap.data() } as Group);
    } catch (err) { console.error(err); }
  };

  const checkMembership = async () => {
    if (!profile || !groupId) return;
    const q = query(
      collection(db, 'groupMembers'),
      where('groupId', '==', groupId),
      where('userId', '==', profile.uid)
    );
    const snap = await getDocs(q);
    setIsJoined(!snap.empty);
  };

  const fetchPosts = async () => {
    try {
      const q = query(collection(db, 'posts'), where('groupId', '==', groupId), orderBy('createdAt', 'desc'), limit(50));
      const snap = await getDocs(q);
      const fetched: Post[] = [];
      snap.forEach(doc => fetched.push({ id: doc.id, ...doc.data() } as Post));
      setPosts(fetched);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleJoin = async () => {
    if (!profile || !groupId || !group) return;
    try {
      await addDoc(collection(db, 'groupMembers'), {
        groupId,
        userId: profile.uid,
        joinedAt: serverTimestamp()
      });
      // Increment count
      await setDoc(doc(db, 'groups', groupId), { memberCount: group.memberCount + 1 }, { merge: true });
      setIsJoined(true);
      setGroup({ ...group, memberCount: group.memberCount + 1 });
    } catch (err) { console.error(err); }
  };

  const handlePost = async () => {
    if (!profile || !groupId || !newPostContent.trim()) return;
    setPosting(true);
    try {
      const postData: Partial<Post> = {
        groupId,
        userId: profile.uid,
        userName: profile.name,
        userAvatar: profile.avatar || '',
        content: newPostContent,
        likes: 0,
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'posts'), postData);
      setNewPostContent('');
      fetchPosts();
    } catch (err) { console.error(err); }
    finally { setPosting(false); }
  };

  if (loading || !group) return <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin text-brand-purple" /></div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-32">
      <header className="relative h-64 bg-brand-dark overflow-hidden">
        {group.imageUrl ? (
          <img src={group.imageUrl} className="w-full h-full object-cover opacity-50" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand-purple to-brand-dark opacity-30" />
        )}
        <div className="absolute inset-x-8 top-12 flex justify-between items-center">
          <button onClick={() => navigate(-1)} className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white active:scale-90 transition-transform">
            <ChevronLeft size={24} />
          </button>
        </div>
        <div className="absolute inset-x-8 bottom-8 text-white">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-lime">{group.category}</span>
          </div>
          <h1 className="text-3xl font-black tracking-tighter">{group.name}</h1>
          <p className="text-xs text-white/60 font-bold mt-1 uppercase tracking-widest">{group.memberCount} Warriors Active</p>
        </div>
      </header>

      <div className="px-8 -mt-8 relative z-10 flex-1">
        <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-slate-50 mb-10">
          <p className="text-slate-400 font-medium text-sm leading-relaxed mb-8">{group.description}</p>
          {!isJoined ? (
            <button 
              onClick={handleJoin}
              className="w-full py-5 bg-brand-purple text-white rounded-3xl font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-purple/20 transition-all active:scale-95"
            >Join Resistance</button>
          ) : (
             <div className="flex items-center justify-center gap-2 py-4 bg-emerald-50 text-emerald-600 rounded-3xl">
                <Check size={18} strokeWidth={3} />
                <span className="text-xs font-black uppercase tracking-widest">Active Member</span>
             </div>
          )}
        </div>

        {isJoined && (
          <div className="space-y-10">
             <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-50 flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-purple/10 overflow-hidden flex-shrink-0">
                  <img src={profile?.avatar} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 space-y-4">
                  <textarea 
                    placeholder="Share progress, meal or question..."
                    value={newPostContent}
                    onChange={e => setNewPostContent(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm font-medium text-brand-dark focus:ring-1 focus:ring-brand-purple/20 outline-none min-h-[100px] resize-none"
                  />
                  <div className="flex justify-end">
                    <button 
                      onClick={handlePost}
                      disabled={posting || !newPostContent.trim()}
                      className="bg-brand-dark text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 disabled:opacity-50 transition-all active:scale-95"
                    >
                      {posting ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />} Post
                    </button>
                  </div>
                </div>
             </div>

             <div className="space-y-6">
                <h3 className="text-xl font-black text-brand-dark tracking-tighter px-2">Feed</h3>
                {posts.length === 0 ? (
                  <div className="p-12 text-center opacity-30 italic font-bold">The feed is silent. Be the first to shout!</div>
                ) : (
                  posts.map(post => (
                    <PostCard key={post.id} post={post} />
                  ))
                )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PostCard({ post }: { post: Post }) {
  const [liked, setLiked] = useState(false);
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-slate-100 flex flex-col gap-5"
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-brand-purple/5 overflow-hidden">
          <img src={post.userAvatar} className="w-full h-full object-cover" />
        </div>
        <div>
          <h5 className="font-black text-brand-dark text-sm leading-tight">{post.userName}</h5>
          <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Just now</p>
        </div>
      </div>
      <p className="text-slate-500 font-medium text-sm leading-relaxed px-1">
        {post.content}
      </p>
      <div className="flex items-center gap-6 pt-2 border-t border-slate-50 px-1">
        <button 
          onClick={() => setLiked(!liked)} 
          className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors ${liked ? 'text-red-500' : 'text-slate-300'}`}
        >
          <Heart size={16} fill={liked ? "currentColor" : "none"} /> {post.likes + (liked ? 1 : 0)}
        </button>
        <button className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-300">
          <MessageCircle size={16} /> Comment
        </button>
      </div>
    </motion.div>
  );
}

function CreateGroup() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Weight Loss',
    imageUrl: '',
    goalType: 'Streak'
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!profile || !formData.name) return;
    setSaving(true);
    try {
      const docRef = await addDoc(collection(db, 'groups'), {
        ...formData,
        creatorId: profile.uid,
        memberCount: 1,
        createdAt: serverTimestamp()
      });
      // Add creator as member
      await addDoc(collection(db, 'groupMembers'), {
        groupId: docRef.id,
        userId: profile.uid,
        joinedAt: serverTimestamp()
      });
      navigate(`/community/group/${docRef.id}`);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] px-8 py-12 flex flex-col">
       <header className="flex items-center justify-between mb-12">
          <button onClick={() => navigate(-1)} className="w-12 h-12 bg-white border border-slate-50 rounded-2xl flex items-center justify-center text-brand-dark shadow-sm">
            <ChevronLeft size={24} />
          </button>
          <h2 className="text-xl font-black text-brand-dark tracking-tighter">New <span className="text-brand-purple">Squad</span></h2>
          <div className="w-12" />
       </header>

       <div className="space-y-8 flex-1">
          <div>
            <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Squad Label</label>
            <input 
              type="text" 
              placeholder="e.g. Protein Warriors"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-lg font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Mission Brief</label>
            <textarea 
              placeholder="Describe the group's goal..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-medium text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none min-h-[120px] resize-none"
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Territory</label>
            <select 
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
              className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-black text-brand-dark appearance-none outline-none"
            >
              {['Weight Loss', 'Muscle Gain', 'Running', 'Yoga', 'Protein Challenge', 'Nutrition'].map(cat => (
                <option key={cat}>{cat}</option>
              ))}
            </select>
          </div>
       </div>

       <button 
        onClick={handleSave}
        disabled={saving || !formData.name}
        className="w-full py-7 bg-brand-dark text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 mt-12 transition-all active:scale-95 flex items-center justify-center gap-3"
       >
        {saving ? <Loader2 className="animate-spin" /> : <>Found Squad <Target size={20} /></>}
       </button>
    </div>
  );
}

function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (profile) {
      fetchTodayMeals();
    }
  }, [profile]);

  const fetchTodayMeals = async () => {
    if (!profile) return;
    try {
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const q = query(
        collection(db, 'mealLogs'),
        where('userId', '==', profile.uid),
        where('timestamp', '>=', today),
        orderBy('timestamp', 'desc')
      );
      
      const snap = await getDocs(q);
      const fetched: Meal[] = [];
      snap.forEach(doc => fetched.push({ id: doc.id, ...doc.data() } as Meal));
      setMeals(fetched);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'mealLogs');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return null;

  const totalConsumed = meals.reduce((acc, meal) => acc + meal.calories, 0);
  const targetCalories = profile.targetCalories || 2000;
  const caloriesLeft = targetCalories - totalConsumed;

  const totalProtein = meals.reduce((acc, meal) => acc + meal.protein, 0);
  const totalCarbs = meals.reduce((acc, meal) => acc + meal.carbs, 0);
  const totalFats = meals.reduce((acc, meal) => acc + meal.fats, 0);

  return (
    <div className="px-6 py-8">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 px-2">
        <div>
          <h1 className="text-3xl font-black text-brand-dark tracking-tighter">Hi, {profile.name}!</h1>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">@{profile.username || 'user'}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-brand-lime px-4 py-2 rounded-2xl shadow-sm border border-brand-lime/10">
            <span className="text-brand-dark text-xs font-black flex items-center gap-1">
              <Flame size={14} fill="currentColor" /> {profile.streak}
            </span>
          </div>
          <div className="w-12 h-12 rounded-[1.25rem] bg-brand-purple border-2 border-white shadow-lg overflow-hidden flex items-center justify-center">
            {profile.avatar ? (
              <img src={profile.avatar} className="w-full h-full object-cover" />
            ) : (
              <span className="text-white font-black">{profile.name.charAt(0)}</span>
            )}
          </div>
        </div>
      </header>
      
      {/* Main Stats Card */}
      <div className="bg-brand-dark rounded-[2.5rem] p-8 mb-8 relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 bg-brand-purple rounded-full blur-[80px] opacity-20" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="88" cy="88" r="78" stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="transparent" />
              <motion.circle 
                cx="88" cy="88" r="78" 
                stroke="#D8FF63" strokeWidth="12" fill="transparent" 
                strokeDasharray="490" 
                initial={{ strokeDashoffset: 490 }}
                animate={{ strokeDashoffset: 490 * (1 - Math.min(1, totalConsumed / targetCalories)) }}
                strokeLinecap="round" 
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-black text-white leading-none">{Math.max(0, caloriesLeft)}</span>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">kcal left</span>
            </div>
          </div>
          
          <div className="space-y-6 flex-1 ml-10">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Consumed</p>
              <div className="flex items-center gap-2">
                <div className="text-2xl font-black text-white">{totalConsumed}</div>
                <div className="text-xs font-bold text-slate-500 italic">kcal</div>
              </div>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target</p>
              <div className="flex items-center gap-2">
                <div className="text-2xl font-black text-brand-lime">{targetCalories}</div>
                <div className="text-xs font-bold text-slate-500 italic">kcal</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Macros Grid */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <MacroCard title="Protein" current={totalProtein} target={profile.targetProtein || 150} color="purple" />
        <MacroCard title="Carbs" current={totalCarbs} target={profile.targetCarbs || 200} color="lime" />
        <MacroCard title="Fats" current={totalFats} target={profile.targetFats || 68} color="dark" />
      </div>

      {/* Daily Log Section */}
      <section className="mb-12">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-black text-brand-dark tracking-tighter">Daily Log</h3>
          <Link to="/stats" className="text-brand-purple text-[10px] font-black uppercase tracking-widest bg-brand-purple/5 px-4 py-2 rounded-xl">
            See All
          </Link>
        </div>
        
        <div className="space-y-4">
          {loading ? (
             <div className="flex justify-center p-8"><Loader2 className="animate-spin text-brand-purple" /></div>
          ) : meals.length === 0 ? (
            <div className="bg-white p-10 rounded-[2.5rem] border-2 border-dashed border-slate-100 flex flex-col items-center text-center">
               <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-300 mb-4">
                  <Upload size={32} />
               </div>
               <p className="text-slate-400 text-sm font-medium">Nothing logged yet</p>
               <button 
                 onClick={() => navigate('/scan')}
                 className="mt-4 text-brand-purple font-black text-[10px] uppercase tracking-widest"
               >Start Scanning →</button>
            </div>
          ) : (
            meals.map(meal => (
              <MealItem 
                key={meal.id}
                name={meal.foodName} 
                time={`${meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)} • Logged`} 
                kcal={meal.calories} 
                healthScore={meal.healthScore}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function MacroCard({ title, current, target, color }: { title: string, current: number, target: number, color: 'purple' | 'lime' | 'dark' }) {
  const percent = Math.min(100, (current / target) * 100);
  const theme = {
    purple: { bg: 'bg-brand-purple/10', fill: 'bg-brand-purple', text: 'text-brand-purple' },
    lime: { bg: 'bg-brand-lime/10', fill: 'bg-brand-lime', text: 'text-brand-lime' },
    dark: { bg: 'bg-brand-dark/10', fill: 'bg-brand-dark', text: 'text-brand-dark' }
  };

  return (
    <div className="bg-white p-5 rounded-[2.25rem] border border-slate-100 shadow-sm transition-transform active:scale-95">
      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</span>
        <span className={`text-[10px] font-black ${theme[color].text}`}>{Math.round(percent)}%</span>
      </div>
      <div className={`w-full ${theme[color].bg} h-1.5 rounded-full mb-3 overflow-hidden`}>
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`${theme[color].fill} h-full rounded-full`} 
        />
      </div>
      <p className="text-base font-black text-brand-dark">
        {current}<span className="text-slate-300 text-[10px] font-bold tracking-tight ml-0.5">/{target}g</span>
      </p>
    </div>
  );
}

function MealItem({ name, time, kcal, healthScore }: { name: string, time: string, kcal: number, healthScore: number }) {
  return (
    <div className="flex items-center p-5 bg-white rounded-[2rem] border border-slate-50 shadow-sm transition-all hover:shadow-md">
      <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-2xl relative">
        <span className="z-10">{kcal > 500 ? '🥘' : kcal > 300 ? '🥪' : '🥗'}</span>
        <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${healthScore > 7 ? 'bg-brand-lime' : healthScore > 4 ? 'bg-orange-400' : 'bg-red-400'}`} />
      </div>
      <div className="ml-4 flex-1">
        <h4 className="font-bold text-brand-dark leading-tight">{name}</h4>
        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-1">{time}</p>
      </div>
      <div className="text-right">
        <p className="font-black text-brand-dark text-lg">{kcal}</p>
        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest leading-none">kcal</p>
      </div>
    </div>
  );
}

function Stats() {
  const { profile } = useAuth();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'daily' | 'weekly' | 'weight'>('daily');
  const [weightInput, setWeightInput] = useState('');
  const [loggingWeight, setLoggingWeight] = useState(false);

  useEffect(() => {
    if (profile) {
      fetchAllData();
    }
  }, [profile]);

  const fetchAllData = async () => {
    if (!profile) return;
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      sevenDaysAgo.setHours(0,0,0,0);

      // Fetch 7 days of meals
      const mealQ = query(
        collection(db, 'mealLogs'),
        where('userId', '==', profile.uid),
        where('timestamp', '>=', sevenDaysAgo),
        orderBy('timestamp', 'asc')
      );
      const mealSnap = await getDocs(mealQ);
      const fetchedMeals: Meal[] = [];
      mealSnap.forEach(doc => fetchedMeals.push({ id: doc.id, ...doc.data() } as Meal));
      setMeals(fetchedMeals);

      // Fetch weight history
      const weightQ = query(
        collection(db, 'weightHistory'),
        where('userId', '==', profile.uid),
        orderBy('timestamp', 'asc')
      );
      const weightSnap = await getDocs(weightQ);
      const fetchedWeight: WeightEntry[] = [];
      weightSnap.forEach(doc => fetchedWeight.push({ id: doc.id, ...doc.data() } as WeightEntry));
      setWeightHistory(fetchedWeight);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogWeight = async () => {
    if (!profile || !weightInput) return;
    setLoggingWeight(true);
    try {
      const val = Number(weightInput);
      await addDoc(collection(db, 'weightHistory'), {
        userId: profile.uid,
        weight: val,
        timestamp: serverTimestamp()
      });
      // Also update current weight in profile
      const userRef = doc(db, 'users', profile.uid);
      await setDoc(userRef, { weight: val }, { merge: true });
      
      setWeightInput('');
      fetchAllData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'weightHistory');
    } finally {
      setLoggingWeight(false);
    }
  };

  if (loading || !profile) return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="animate-spin text-brand-purple" size={32} />
    </div>
  );

  const today = new Date();
  today.setHours(0,0,0,0);
  const todayMeals = meals.filter(m => {
    const d = m.timestamp?.toDate();
    return d && d >= today;
  });

  const dailyTotals = {
    calories: todayMeals.reduce((acc, m) => acc + m.calories, 0),
    protein: todayMeals.reduce((acc, m) => acc + m.protein, 0),
    carbs: todayMeals.reduce((acc, m) => acc + m.carbs, 0),
    fats: todayMeals.reduce((acc, m) => acc + m.fats, 0),
  };

  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    const dayMeals = meals.filter(m => {
      const mDate = m.timestamp?.toDate();
      return mDate && mDate >= d && mDate < new Date(d.getTime() + 86400000);
    });
    return {
      name: d.toLocaleDateString('en-US', { weekday: 'short' }),
      calories: dayMeals.reduce((acc, m) => acc + m.calories, 0),
    };
  });

  const lastWeight = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1].weight : profile.weight;
  const healthScore = Math.min(100, Math.round((profile.streak * 5 + (dailyTotals.calories > 0 ? 30 : 0) + (profile.weight ? 20 : 0))));
  const weeksToGoal = profile.targetWeight ? Math.round(Math.abs((profile.weight || 70) - profile.targetWeight) / 0.5) : 0;
  const progressPercent = profile.targetWeight ? Math.min(100, Math.round((Math.abs((profile.weight || 70) - (lastWeight || 0)) / Math.abs((profile.weight || 70) - profile.targetWeight)) * 100)) || 0 : 0;
  const trend = profile.weight! > (lastWeight || 0) ? 'losing' : 'gaining';

  return (
    <div className="px-6 py-8 pb-32">
      <header className="mb-8 pl-2">
        <h1 className="text-3xl font-black text-brand-dark tracking-tighter">Insights</h1>
        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Data Driven Nutrition</p>
      </header>

      <div className="flex bg-slate-50 p-1.5 rounded-[2rem] mb-8">
        {(['daily', 'weekly', 'weight'] as const).map(t => (
          <button 
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-4 text-xs font-black uppercase tracking-widest rounded-[1.5rem] transition-all ${tab === t ? 'bg-white shadow-sm text-brand-purple' : 'text-slate-300'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'daily' && (
          <motion.div 
            key="daily"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6"
          >
            <div className="bg-white p-8 rounded-[3rem] border border-slate-50 shadow-sm relative overflow-hidden">
               <div className="relative z-10 flex items-center justify-between">
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="80" cy="80" r="70" stroke="rgba(139, 124, 255, 0.05)" strokeWidth="12" fill="transparent" />
                      <motion.circle 
                        cx="80" cy="80" r="70" 
                        stroke="#8B7CFF" strokeWidth="12" fill="transparent" 
                        strokeDasharray="440" 
                        initial={{ strokeDashoffset: 440 }}
                        animate={{ strokeDashoffset: 440 * (1 - Math.min(1, dailyTotals.calories / (profile.targetCalories || 2000))) }}
                        strokeLinecap="round" 
                      />
                    </svg>
                    <div className="absolute text-center">
                        <p className="text-3xl font-black text-brand-dark leading-none">{dailyTotals.calories}</p>
                        <p className="text-[10px] font-black uppercase text-slate-300 tracking-widest mt-1">Kcal Today</p>
                    </div>
                  </div>
                  <div className="space-y-5">
                     <MiniRing label="Protein" current={dailyTotals.protein} target={profile.targetProtein || 150} color="#8B7CFF" />
                     <MiniRing label="Carbs" current={dailyTotals.carbs} target={profile.targetCarbs || 200} color="#D8FF63" />
                     <MiniRing label="Fats" current={dailyTotals.fats} target={profile.targetFats || 68} color="#1E1E1E" />
                  </div>
               </div>
            </div>

            <div className="bg-brand-dark rounded-[3rem] p-8 text-white relative overflow-hidden purple-glow">
               <div className="relative z-10">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="font-black text-lg tracking-tight">Consistency Score</h3>
                    <Award className="text-brand-lime" size={24} />
                 </div>
                 <div className="flex items-end gap-3 mb-4">
                    <span className="text-6xl font-black tracking-tighter">{healthScore}</span>
                    <span className="text-brand-lime font-bold mb-2">/ 100</span>
                 </div>
                 <p className="text-slate-400 text-sm leading-relaxed max-w-[220px] font-medium">
                    {healthScore > 80 ? "Exceeding daily targets! Elite level logging detected." : "Almost there. Log your next meal to boost your score above 90%."}
                 </p>
               </div>
               <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-brand-purple/10 rounded-full blur-3xl pointer-events-none" />
            </div>

            <div className="bg-brand-lime p-8 rounded-[3rem] flex items-center justify-between shadow-2xl shadow-brand-lime/10">
               <div className="flex items-center gap-5">
                  <div className="w-16 h-16 bg-brand-dark rounded-[1.5rem] flex items-center justify-center text-brand-lime shadow-lg shadow-brand-dark/20">
                    <Flame size={32} fill="currentColor" />
                  </div>
                  <div>
                    <h4 className="font-black text-brand-dark text-2xl tracking-tight">{profile.streak} Days</h4>
                    <p className="text-[10px] font-black text-brand-dark/50 uppercase tracking-widest mt-0.5">Logging Streak</p>
                  </div>
               </div>
               <div className="w-12 h-12 rounded-full bg-brand-dark/5 flex items-center justify-center text-brand-dark">
                  <ChevronRight size={24} strokeWidth={3} />
               </div>
            </div>
          </motion.div>
        )}

        {tab === 'weekly' && (
          <motion.div 
            key="weekly"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="space-y-6"
          >
            <div className="bg-white p-6 rounded-[3rem] border border-slate-50 shadow-sm overflow-hidden">
               <div className="flex justify-between items-center mb-8 px-2">
                  <h3 className="text-xl font-black text-brand-dark tracking-tight">Calories Trend</h3>
                  <div className="flex items-center gap-1 text-[10px] font-black text-brand-lime uppercase tracking-widest bg-brand-dark px-3 py-1.5 rounded-full">
                     <TrendingUp size={12} strokeWidth={3} /> +12%
                  </div>
               </div>
               <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorCal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B7CFF" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#8B7CFF" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#CBD5E1', fontWeight: 900 }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 900, backgroundColor: '#1E1E1E', color: 'white' }}
                        itemStyle={{ color: '#D8FF63' }}
                      />
                      <Area type="monotone" dataKey="calories" stroke="#8B7CFF" strokeWidth={5} fillOpacity={1} fill="url(#colorCal)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
               <WeeklyBarStat label="Protein" current={dailyTotals.protein} target={profile.targetProtein || 150} color="bg-brand-purple" />
               <WeeklyBarStat label="Carbs" current={dailyTotals.carbs} target={profile.targetCarbs || 200} color="bg-brand-lime" />
               <WeeklyBarStat label="Fats" current={dailyTotals.fats} target={profile.targetFats || 68} color="bg-brand-dark" />
            </div>

            <div className="bg-brand-purple/5 p-8 rounded-[3rem] border border-brand-purple/10 min-h-[160px] flex flex-col justify-center relative overflow-hidden">
               <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-brand-purple shadow-sm">
                    <TrendingUp size={24} />
                  </div>
                  <h3 className="font-black text-brand-purple text-lg tracking-tight">Performance trend</h3>
               </div>
               <p className="text-brand-purple text-sm leading-relaxed italic font-bold">
                 You're tracking consistently. Your caloric intake is aligning well with your {profile.goal} target. Keep the momentum high!
               </p>
               <div className="absolute bottom-0 right-0 -mr-6 -mb-6 w-24 h-24 bg-brand-purple/10 rounded-full blur-2xl" />
            </div>
          </motion.div>
        )}

        {tab === 'weight' && (
          <motion.div 
            key="weight"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            <div className="bg-brand-dark p-8 rounded-[3rem] text-white relative overflow-hidden shadow-2xl shadow-brand-dark/10">
               <div className="flex justify-between items-start mb-10 relative z-10">
                  <div>
                    <h3 className="text-4xl font-black tracking-tighter leading-none">{lastWeight}<span className="text-lg ml-1 text-slate-500">kg</span></h3>
                    <p className="text-slate-500 font-black text-[10px] uppercase tracking-widest mt-2">Latest Check-in</p>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${trend === 'losing' ? 'bg-brand-lime/10 text-brand-lime' : 'bg-red-500/10 text-red-400'}`}>
                    {trend === 'losing' ? <TrendingDown size={24} strokeWidth={3} /> : <TrendingUp size={24} strokeWidth={3} />}
                  </div>
               </div>

               <div className="flex gap-3 items-center relative z-10">
                  <input 
                    type="number"
                    placeholder="Enter weight"
                    value={weightInput}
                    onChange={e => setWeightInput(e.target.value)}
                    className="flex-1 bg-white/5 border-none rounded-2xl p-5 font-black text-brand-lime shadow-inner outline-none focus:ring-2 focus:ring-brand-purple/50 placeholder:text-slate-600"
                  />
                  <button 
                    onClick={handleLogWeight}
                    disabled={!weightInput || loggingWeight}
                    className="w-[68px] h-[68px] bg-brand-purple text-white rounded-2xl flex items-center justify-center font-black transition-all active:scale-95 disabled:opacity-50 shadow-xl shadow-brand-purple/20"
                  >
                    {loggingWeight ? <Loader2 className="animate-spin" size={24} /> : <Check size={28} strokeWidth={3} />}
                  </button>
               </div>
               <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-brand-purple/10 rounded-full blur-3xl pointer-events-none" />
            </div>

            <div className="bg-white p-6 rounded-[3rem] border border-slate-50 shadow-sm overflow-hidden">
               <h3 className="text-xl font-black text-brand-dark tracking-tight mb-8 px-2">Journey Visualized</h3>
               <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightHistory.length > 0 ? weightHistory.map(w => ({ weight: w.weight, name: w.timestamp?.toDate()?.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) })) : [{ weight: profile.weight || 70, name: 'Now' }]}>
                      <defs>
                        <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1E1E1E" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#1E1E1E" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#CBD5E1', fontWeight: 900 }} />
                      <YAxis domain={['auto', 'auto']} hide />
                      <Tooltip contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 900, backgroundColor: '#1E1E1E', color: 'white' }} />
                      <Area type="monotone" dataKey="weight" stroke="#1E1E1E" strokeWidth={5} fillOpacity={1} fill="url(#colorWeight)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            <div className="bg-brand-lime p-8 rounded-[3rem] border border-brand-lime/10 relative overflow-hidden group">
               <div className="flex items-center gap-4 mb-6 relative z-10">
                  <div className="w-12 h-12 bg-brand-dark rounded-2xl flex items-center justify-center text-brand-lime shadow-lg shadow-brand-dark/20">
                    <Target size={24} strokeWidth={3} />
                  </div>
                  <h3 className="font-black text-brand-dark text-lg tracking-tight">Predictive Goal</h3>
               </div>
               <p className="text-brand-dark text-sm leading-relaxed font-bold mb-8 relative z-10 italic">
                 {weeksToGoal === 0 
                   ? "Consistent logging required for high-accuracy velocity prediction." 
                   : `Current velocity indicates ${weeksToGoal} weeks to hit your target. Maintain 90%+ consistency for best results.`}
               </p>
               <div className="bg-brand-dark/5 p-5 rounded-3xl relative z-10 flex items-center justify-between">
                  <span className="text-[10px] font-black text-brand-dark/40 uppercase tracking-widest">Progress Density</span>
                  <span className="text-2xl font-black text-brand-dark">{progressPercent}%</span>
               </div>
               <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-white/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WeeklyBarStat({ label, current, target, color }: { label: string, current: number, target: number, color: string }) {
  const percent = Math.min(100, Math.round((current / target) * 100));
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-50 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-black text-brand-dark uppercase tracking-widest">{label}</span>
        <span className="text-[10px] font-black text-slate-300">{current} / {target}g</span>
      </div>
      <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          className={`h-full ${color} rounded-full`}
        />
      </div>
    </div>
  );
}

function Scan() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [image, setImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualData, setManualData] = useState({
    foodName: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: ''
  });

  const handleCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Basic image size validation
      if (file.size > 10 * 1024 * 1024) {
        setError("Image is too large. Please select an image under 10MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          // Simple client-side compression using canvas
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          setImage(compressed);
          setError(null);
          setResult(null);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const performScan = async () => {
    if (!image) return;
    setScanning(true);
    setError(null);
    try {
      // The scan function now calls our backend API
      const data = await analyzeFoodImage(image);
      if (data && data.foodName) {
        setResult(data);
      } else {
        throw new Error("AI analysis failed to categorize nutrients.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Visual identification failed. Our AI is learning! Try again or enter manually.");
    } finally {
      setScanning(false);
    }
  };

  const saveMeal = async (type: string, dataToSave?: any) => {
    if (!profile) return;
    const finalData = dataToSave || result;
    if (!finalData) return;

    setSaving(true);
    try {
      await addDoc(collection(db, 'mealLogs'), {
        userId: profile.uid,
        foodName: finalData.foodName,
        calories: Number(finalData.calories),
        protein: Number(finalData.protein),
        carbs: Number(finalData.carbs),
        fats: Number(finalData.fats),
        healthScore: finalData.healthScore || 5,
        mealType: type,
        timestamp: serverTimestamp()
      });
      navigate('/');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'mealLogs');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setScanning(false);
    setManualMode(false);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] flex flex-col">
      <header className="px-8 py-8 flex items-center justify-between sticky top-0 bg-[#FDFDFF]/80 backdrop-blur-xl z-50">
        <button onClick={() => navigate(-1)} className="w-12 h-12 bg-white border border-slate-50 rounded-2xl flex items-center justify-center text-brand-dark transition-all active:scale-90 shadow-sm">
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="text-xl font-black text-brand-dark tracking-tighter">NutriScan <span className="text-brand-purple">AI</span></h2>
        <div className="w-12 h-12" />
      </header>

      <div className="flex-1 px-8 pb-32 overflow-y-auto scrollbar-hide">
        <AnimatePresence mode="wait">
          {manualMode ? (
            <motion.div 
              key="manual"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="bg-white p-10 rounded-[3rem] border border-slate-50 shadow-sm space-y-8">
                <h3 className="text-3xl font-black text-brand-dark tracking-tight mb-2">Manual Entry</h3>
                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block group-focus-within:text-brand-purple transition-colors">Meal Instance</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Greek Salad Bowl"
                      value={manualData.foodName}
                      onChange={e => setManualData({...manualData, foodName: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-3xl p-6 text-lg font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none placeholder:text-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <ManualPill label="Calories" unit="kcal" value={manualData.calories} onChange={val => setManualData({...manualData, calories: val})} />
                    <ManualPill label="Protein" unit="g" value={manualData.protein} onChange={val => setManualData({...manualData, protein: val})} />
                    <ManualPill label="Carbs" unit="g" value={manualData.carbs} onChange={val => setManualData({...manualData, carbs: val})} />
                    <ManualPill label="Fats" unit="g" value={manualData.fats} onChange={val => setManualData({...manualData, fats: val})} />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest text-center mb-6">Select Classification</p>
                <div className="grid grid-cols-2 gap-4">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map(type => (
                    <button 
                      key={type}
                      onClick={() => saveMeal(type as any, manualData)}
                      disabled={!manualData.foodName || !manualData.calories}
                      className="py-6 bg-brand-dark text-white rounded-[2rem] font-black tracking-widest text-[10px] uppercase shadow-xl shadow-brand-dark/10 transition-all active:scale-95 disabled:opacity-30"
                    >
                      {type}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setManualMode(false)}
                  className="w-full py-6 text-slate-400 font-black text-[10px] uppercase tracking-widest mt-4"
                >Return to Scanning</button>
              </div>
            </motion.div>
          ) : !image ? (
            <motion.div 
              key="capture"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="h-full flex flex-col items-center justify-center pt-8"
            >
              <motion.div 
                 animate={{ y: [0, -10, 0] }} 
                 transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                 className="w-48 h-48 bg-brand-dark rounded-[3.5rem] flex items-center justify-center text-brand-lime mb-12 shadow-3xl shadow-brand-dark/20 relative"
              >
                <Camera size={72} strokeWidth={1} />
                <div className="absolute inset-0 bg-brand-purple/20 rounded-[3.5rem] blur-3xl -z-10" />
                <div className="absolute top-0 right-0 w-4 h-4 bg-brand-lime rounded-full m-8 animate-pulse shadow-[0_0_12px_rgba(216,255,99,0.5)]" />
              </motion.div>
              
              <h3 className="text-3xl font-black text-brand-dark mb-4 text-center tracking-tighter">AI Vision Engine</h3>
              <p className="text-slate-400 text-center mb-16 max-w-[260px] font-medium leading-relaxed">
                Snap a photo to instantly unlock precise macros and health scores.
              </p>
              
              <div className="w-full space-y-4">
                <label className="w-full py-6 bg-brand-purple text-white rounded-[2.5rem] font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 cursor-pointer transition-all active:scale-95 shadow-2xl shadow-brand-purple/20 border-b-4 border-brand-purple/30">
                  <Upload size={20} strokeWidth={3} /> Launch Camera Interface
                  <input type="file" accept="image/*" className="hidden" onChange={handleCapture} />
                </label>
                <button 
                  onClick={() => setManualMode(true)}
                  className="w-full py-6 bg-white border border-slate-50 text-slate-400 rounded-[2.5rem] font-black text-[10px] uppercase tracking-widest transition-all active:scale-95"
                >
                  Skip to manual log
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="process"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="relative rounded-[3.5rem] overflow-hidden aspect-square border-[10px] border-white shadow-3xl group">
                <img src={image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                {scanning && (
                  <div className="absolute inset-0 bg-brand-dark/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center">
                    <div className="relative">
                      <div className="w-24 h-24 border-t-4 border-brand-lime rounded-full animate-spin mb-10 shadow-[0_0_20px_rgba(216,255,99,0.3)]" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="text-brand-lime animate-pulse" size={32} />
                      </div>
                    </div>
                    <p className="font-black text-2xl tracking-tighter mb-2">Analyzing your meal...</p>
                    <p className="text-slate-400 text-xs font-black uppercase tracking-widest animate-pulse">Decoding macros & portions...</p>
                    
                    <div className="absolute bottom-10 left-10 right-10 flex gap-2">
                       {Array.from({ length: 4 }).map((_, i) => (
                         <motion.div 
                            key={i}
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                            className="flex-1 h-1 bg-brand-lime rounded-full"
                         />
                       ))}
                    </div>
                  </div>
                )}
                
                {error && !scanning && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-xl flex flex-col items-center justify-center p-10 text-center">
                    <div className="w-20 h-20 bg-red-50 text-red-500 rounded-[2rem] flex items-center justify-center mb-8 shadow-sm">
                      <AlertCircle size={40} strokeWidth={2.5} />
                    </div>
                    <h4 className="text-2xl font-black text-brand-dark mb-3 tracking-tighter">Processing Error</h4>
                    <p className="text-slate-400 text-sm mb-10 font-medium leading-relaxed">
                      {error}
                    </p>
                    <div className="w-full space-y-4">
                      <button 
                        onClick={reset}
                        className="w-full py-5 bg-brand-dark text-white rounded-3xl font-black text-[10px] uppercase tracking-widest"
                      >
                        Try New Perspective
                      </button>
                      <button 
                        onClick={() => { setManualMode(true); }}
                        className="w-full py-5 text-slate-400 font-black text-[10px] uppercase tracking-widest"
                      >
                        Enter Manually
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {!scanning && !result && !error && (
                <div className="space-y-4 pt-4">
                  <button 
                    onClick={performScan}
                    className="w-full py-6 bg-brand-lime text-brand-dark rounded-[2.5rem] font-black text-[10px] uppercase tracking-widest shadow-2xl shadow-brand-lime/20 flex items-center justify-center gap-3 active:scale-95 transition-all border-b-4 border-brand-dark/10"
                  >
                    <Check size={20} strokeWidth={3} /> Initiate Scan
                  </button>
                  <button 
                    onClick={reset}
                    className="w-full py-6 bg-white border border-slate-50 text-slate-400 rounded-[2.5rem] font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all"
                  >
                    Discard & Retake
                  </button>
                </div>
              )}

              {result && !scanning && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8 pb-12"
                >
                  <div className="bg-white p-10 rounded-[3.5rem] border border-slate-50 shadow-sm relative overflow-hidden">
                    <div className="flex justify-between items-start mb-8 relative z-10">
                      <div className="flex-1 mr-4">
                        <input 
                          type="text"
                          value={result.foodName}
                          onChange={e => setResult({...result, foodName: e.target.value})}
                          className="text-3xl font-black text-brand-dark tracking-tighter bg-transparent border-none outline-none w-full"
                        />
                        <div className="flex items-center gap-2 mt-2">
                           <div className="bg-brand-purple/10 text-brand-purple px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest">AI Accurate</div>
                           <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">Conf. {Math.round((result.confidence || 0.85) * 100)}%</span>
                        </div>
                      </div>
                      <div className="bg-brand-dark text-brand-lime px-5 py-3 rounded-2xl text-center shadow-xl shadow-brand-dark/10">
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-60 mb-0.5">Score</p>
                        <p className="text-2xl font-black leading-none">{result.healthScore}</p>
                      </div>
                    </div>
                    
                    <p className="text-sm text-slate-400 italic mb-10 leading-relaxed font-medium pl-6 border-l-4 border-brand-lime relative z-10">
                      "{result.description}"
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4 relative z-10">
                      <EditablePill label="Calories" value={result.calories} onChange={val => setResult({...result, calories: val})} unit="kcal" />
                      <EditablePill label="Protein" value={result.protein} onChange={val => setResult({...result, protein: val})} unit="g" />
                      <EditablePill label="Carbs" value={result.carbs} onChange={val => setResult({...result, carbs: val})} unit="g" />
                      <EditablePill label="Fats" value={result.fats} onChange={val => setResult({...result, fats: val})} unit="g" />
                    </div>
                    <div className="absolute bottom-0 right-0 -mr-8 -mb-8 w-32 h-32 bg-brand-purple/5 rounded-full blur-3xl pointer-events-none" />
                  </div>

                  <div className="space-y-4">
                     <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest text-center mb-6">Meal Phase Classification</p>
                     <div className="grid grid-cols-2 gap-4">
                        {['breakfast', 'lunch', 'dinner', 'snack'].map(type => (
                          <button 
                            key={type}
                            onClick={() => saveMeal(type as any)}
                            className="py-6 bg-brand-dark text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-xl shadow-brand-dark/10 border-b-4 border-brand-purple hover:border-brand-lime"
                          >
                            {type}
                          </button>
                        ))}
                     </div>
                     <button 
                       onClick={reset}
                       className="w-full py-6 text-slate-300 font-black text-[10px] uppercase tracking-widest mt-4"
                     >Discard Data Layer</button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {(saving) && (
        <div className="fixed inset-0 bg-brand-dark/95 backdrop-blur-2xl flex items-center justify-center z-[200]">
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 border-4 border-brand-lime border-t-transparent rounded-full animate-spin mb-8" />
            <p className="font-black text-xl text-white tracking-tighter">Encrypting & Logging...</p>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-2">Personal data vault update</p>
          </div>
        </div>
      )}
    </div>
  );
}

function EditablePill({ label, value, onChange, unit }: { label: string, value: number, onChange: (val: number) => void, unit: string }) {
  return (
    <div className="bg-slate-50 p-6 rounded-3xl border border-white transition-all focus-within:ring-2 focus-within:ring-brand-purple/20">
       <div className="flex justify-between items-center mb-2">
          <p className="text-[10px] uppercase font-black text-slate-300 tracking-widest">{label}</p>
          <p className="text-[9px] font-black text-brand-purple uppercase">{unit}</p>
       </div>
       <input 
          type="number"
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="text-xl font-black text-brand-dark bg-transparent border-none outline-none w-full"
       />
    </div>
  );
}

function ManualPill({ label, unit, value, onChange }: { label: string, unit: string, value: string, onChange: (val: string) => void }) {
  return (
    <div className="group">
      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block group-focus-within:text-brand-purple transition-colors">{label} ({unit})</label>
      <input 
        type="number" 
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="0"
        className="w-full bg-slate-50 border-none rounded-3xl p-6 text-lg font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none placeholder:text-slate-200"
      />
    </div>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  const { updateProfile, user } = useAuth();
  const [step, setStep] = useState(0); // 0 is Welcome
  const [loading, setLoading] = useState(false);
  const [isUsernameValid, setIsUsernameValid] = useState<boolean | null>(null);
  
  const [formData, setFormData] = useState({
    username: '',
    name: user?.displayName || '',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    gender: 'male' as 'male' | 'female',
    age: 25,
    weight: 70,
    height: 175,
    targetWeight: 65,
    goal: 'Weight Loss' as any,
    dietaryPreference: 'Non-Veg' as any,
    allergies: [] as string[],
    mealPreference: 'Balanced Diet' as any,
    activityLevel: 'Moderate' as any,
    language: 'English' as any,
    timelineWeeks: 12
  });

  // Steps: 0:Welcome, 1:Username, 2:Personal, 3:Goals, 4:Preferences, 5:Activity, 6:Language, 7:AI Sync

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const checkUsername = async (username: string) => {
    if (username.length < 3) {
      setIsUsernameValid(null);
      return;
    }
    // Simulate API check
    const isValid = !['admin', 'root', 'test'].includes(username.toLowerCase());
    setIsUsernameValid(isValid);
  };

  const handleAvatarChange = () => {
    const seeds = ['Felix', 'Aneka', 'Jack', 'Luna', 'Oliver', 'Maya'];
    const randomSeed = seeds[Math.floor(Math.random() * seeds.length)];
    setFormData({ ...formData, avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}` });
  };

  const calculateTargets = () => {
    const { weight, height, age, gender, activityLevel, goal } = formData;
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    const activityMultipliers: any = {
      Sedentary: 1.2,
      Light: 1.375,
      Moderate: 1.55,
      Active: 1.725,
      'Very Active': 1.9
    };

    const tdee = bmr * (activityMultipliers[activityLevel] || 1.55);
    let targetCalories = tdee;
    let proteinMultiplier = 1.5;

    if (goal === 'Weight Loss') {
      targetCalories -= 500;
      proteinMultiplier = 2.0;
    } else if (goal === 'Muscle Gain') {
      targetCalories += 300;
      proteinMultiplier = 2.0;
    } else if (goal === 'Lean Aesthetic') {
      targetCalories -= 200;
      proteinMultiplier = 2.2;
    } else if (goal === 'Athletic Performance') {
      targetCalories += 100;
      proteinMultiplier = 2.4;
    }

    const targetProtein = weight * proteinMultiplier;
    const targetFats = (targetCalories * 0.25) / 9;
    const targetCarbs = (targetCalories - (targetProtein * 4) - (targetFats * 9)) / 4;

    return {
      targetCalories: Math.round(targetCalories),
      targetProtein: Math.round(targetProtein),
      targetCarbs: Math.round(targetCarbs),
      targetFats: Math.round(targetFats)
    };
  };

  const handleComplete = async () => {
    setLoading(true);
    const targets = calculateTargets();
    await updateProfile({
      ...formData,
      ...targets,
      streak: 1,
      onboardingComplete: true,
      createdAt: serverTimestamp()
    });
    setLoading(false);
    navigate('/');
  };

  const progress = (step / 7) * 100;

  return (
    <div className="min-h-screen bg-[#FDFDFF] flex flex-col relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-brand-purple/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[10%] left-[-10%] w-80 h-80 bg-brand-lime/10 rounded-full blur-[100px]" />

      <header className="px-8 pt-10 pb-6 flex items-center justify-between relative z-10">
        {step > 0 && step < 7 ? (
          <button onClick={prevStep} className="w-12 h-12 flex items-center justify-center bg-white border border-slate-50 rounded-2xl text-brand-dark shadow-sm active:scale-90 transition-transform">
            <ChevronLeft size={24} strokeWidth={3} />
          </button>
        ) : <div className="w-12" />}

        {step > 0 && step < 7 && (
          <div className="flex-1 px-8">
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-brand-purple"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}
        
        {step > 0 && step < 7 ? (
          <button onClick={() => setStep(7)} className="text-[10px] font-black uppercase text-slate-300 tracking-widest hover:text-brand-purple transition-colors">Skip</button>
        ) : <div className="w-12" />}
      </header>

      <div className="flex-1 px-8 flex flex-col relative z-10 h-full overflow-y-auto scrollbar-hide">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div 
              key="step0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col items-center justify-center text-center py-12"
            >
              <div className="relative mb-12">
                <div className="w-32 h-32 bg-brand-purple rounded-[3rem] flex items-center justify-center text-white shadow-2xl shadow-brand-purple/40 relative z-10">
                  <Sparkles size={48} strokeWidth={2.5} fill="currentColor" className="text-brand-lime" />
                </div>
                <div className="absolute inset-0 bg-brand-purple/20 rounded-[3rem] blur-3xl -z-10 scale-150 animate-pulse" />
              </div>
              
              <h1 className="text-4xl font-black text-brand-dark tracking-tighter mb-6 leading-[1.1]">
                Join the Social<br/>
                <span className="text-brand-purple">Fitness Tribe ✨</span>
              </h1>
              <p className="text-slate-400 font-medium max-w-[280px] mb-16 leading-relaxed">
                Connect with warriors, join challenges, and achieve your goals through community power.
              </p>

              <button 
                onClick={nextStep}
                className="w-full py-7 bg-brand-dark text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 flex items-center justify-center gap-3 transition-all active:scale-95 group"
              >
                Get Started <ChevronRight size={20} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
              </button>
              
              <button 
                onClick={() => setStep(7)}
                className="mt-6 text-[10px] font-black uppercase text-slate-300 tracking-widest hover:text-slate-500 transition-colors"
              >
                Skip for now
              </button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Who are you<br/><span className="text-brand-purple">tracking for?</span></h2>
              <p className="text-slate-400 font-medium mb-10">Choose your identity in the ecosystem.</p>
              
              <div className="flex flex-col items-center mb-10">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-[2.5rem] bg-brand-purple/5 border-2 border-brand-purple/20 p-2 overflow-hidden flex items-center justify-center mb-4 transition-transform group-hover:scale-105 duration-500">
                    <img src={formData.avatar} className="w-full h-full object-cover rounded-[2rem]" />
                  </div>
                  <button 
                    onClick={handleAvatarChange}
                    className="absolute -bottom-2 -right-2 w-10 h-10 bg-brand-dark text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Tap to randomize</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Unique Handle</label>
                  <div className="relative">
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-brand-purple font-black text-lg">@</span>
                    <input 
                      type="text" 
                      placeholder="username"
                      value={formData.username}
                      onChange={e => {
                        const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                        setFormData({ ...formData, username: val });
                        checkUsername(val);
                      }}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 pl-12 text-lg font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none"
                    />
                    <div className="absolute right-6 top-1/2 -translate-y-1/2">
                      {isUsernameValid === true && <CheckCircle2 className="text-brand-lime" size={20} />}
                      {isUsernameValid === false && <AlertCircle className="text-red-400" size={20} />}
                    </div>
                  </div>
                  {isUsernameValid === null && formData.username.length > 0 && formData.username.length < 3 && (
                    <p className="text-[9px] font-bold text-red-400 mt-2 px-2">Too short (min 3 chars)</p>
                  )}
                  {isUsernameValid === true && (
                    <p className="text-[9px] font-bold text-brand-lime mt-2 px-2 uppercase tracking-widest">Username is available</p>
                  )}
                </div>

                <div>
                   <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Display Name</label>
                   <input 
                    type="text" 
                    placeholder="Full Name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-lg font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none"
                  />
                </div>
              </div>

              <button 
                onClick={nextStep}
                disabled={!formData.username || !formData.name || isUsernameValid !== true}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 mt-12 mb-8 disabled:opacity-30 disabled:grayscale transition-all active:scale-95"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Your Body<br/><span className="text-brand-purple">Specs.</span></h2>
              <p className="text-slate-400 font-medium mb-10">We prioritize precision metrics.</p>
              
              <div className="space-y-8 overflow-y-auto flex-1 pb-10 scrollbar-hide">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Gender</label>
                    <div className="flex bg-slate-50 rounded-[2rem] p-1.5 h-[76px]">
                      <button 
                        onClick={() => setFormData({ ...formData, gender: 'male' })}
                        className={`flex-1 font-black rounded-2xl transition-all ${formData.gender === 'male' ? 'bg-white shadow-sm text-brand-purple' : 'text-slate-300'}`}
                      >Male</button>
                      <button 
                        onClick={() => setFormData({ ...formData, gender: 'female' })}
                        className={`flex-1 font-black rounded-2xl transition-all ${formData.gender === 'female' ? 'bg-white shadow-sm text-brand-purple' : 'text-slate-300'}`}
                      >Female</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Age</label>
                    <input 
                      type="number" 
                      value={formData.age}
                      onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-xl font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none h-[76px]"
                    />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2.5rem] border border-slate-50 shadow-sm space-y-8">
                  <div>
                    <div className="flex justify-between items-end mb-4">
                      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Weight (kg)</label>
                      <span className="text-2xl font-black text-brand-dark">{formData.weight}</span>
                    </div>
                    <input 
                      type="range" min="30" max="150" step="0.5"
                      value={formData.weight}
                      onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-purple"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-end mb-4">
                      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Height (cm)</label>
                      <span className="text-2xl font-black text-brand-dark">{formData.height}</span>
                    </div>
                    <input 
                      type="range" min="100" max="220" 
                      value={formData.height}
                      onChange={e => setFormData({ ...formData, height: Number(e.target.value) })}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-purple"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-end mb-4">
                      <label className="text-[10px] font-black text-brand-purple uppercase tracking-widest">Goal Weight (kg)</label>
                      <span className="text-2xl font-black text-brand-lime">{formData.targetWeight}</span>
                    </div>
                    <input 
                      type="range" min="30" max="150" step="0.5"
                      value={formData.targetWeight}
                      onChange={e => setFormData({ ...formData, targetWeight: Number(e.target.value) })}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-lime"
                    />
                  </div>
                </div>
              </div>

              <button 
                onClick={nextStep}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 my-8 transition-all active:scale-95"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4 overflow-y-auto scrollbar-hide"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Fitness<br/><span className="text-brand-purple">Ambition.</span></h2>
              <p className="text-slate-400 font-medium mb-10">Select your primary objective.</p>
              
              <div className="grid grid-cols-1 gap-4 pb-10">
                {[
                  { id: 'Weight Loss', label: 'Fat Loss', icon: <Flame size={24} />, color: 'bg-orange-50 text-orange-500' },
                  { id: 'Muscle Gain', label: 'Muscle Gain', icon: <TrendingUp size={24} />, color: 'bg-emerald-50 text-emerald-500' },
                  { id: 'Maintain', label: 'Maintain Weight', icon: <Activity size={24} />, color: 'bg-blue-50 text-blue-500' },
                  { id: 'Lean Aesthetic', label: 'Lean & Aesthetic', icon: <Sparkles size={24} />, color: 'bg-brand-purple/10 text-brand-purple' },
                  { id: 'Athletic Performance', label: 'Athletic Performance', icon: <Zap size={24} />, color: 'bg-brand-lime/10 text-brand-dark' }
                ].map(goal => (
                  <button 
                    key={goal.id}
                    onClick={() => setFormData({ ...formData, goal: goal.id })}
                    className={`p-8 rounded-[2.5rem] border-2 text-left transition-all flex items-center gap-6 relative overflow-hidden ${formData.goal === goal.id ? 'border-brand-purple bg-brand-purple/5 shadow-lg' : 'border-slate-50 bg-slate-50'}`}
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${goal.color}`}>
                      {goal.icon}
                    </div>
                    <div>
                      <p className={`text-xl font-black ${formData.goal === goal.id ? 'text-brand-purple' : 'text-brand-dark'}`}>{goal.label}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Optimization protocol</p>
                    </div>
                    {formData.goal === goal.id && (
                      <div className="absolute top-0 right-0 p-4">
                        <CheckCircle2 className="text-brand-purple" size={20} />
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <button 
                onClick={nextStep}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 my-8 transition-all active:scale-95 flex-shrink-0"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div 
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4 overflow-y-auto scrollbar-hide"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Your Life<br/><span className="text-brand-purple">Preferences.</span></h2>
              <p className="text-slate-400 font-medium mb-10">We map logs to your lifestyle.</p>
              
              <div className="space-y-10 pb-10">
                <section>
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-4 block px-2">Dietary Orientation</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['Veg', 'Non-Veg', 'Vegan', 'Eggetarian', 'Jain'].map(pref => (
                      <button 
                        key={pref}
                        onClick={() => setFormData({ ...formData, dietaryPreference: pref })}
                        className={`py-3 px-4 rounded-2xl font-black text-xs transition-all border-2 ${formData.dietaryPreference === pref ? 'border-brand-purple bg-brand-purple/5 text-brand-purple' : 'border-slate-50 bg-slate-50 text-slate-400'}`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-4 block px-2">Food Sensitivities</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['Nuts', 'Dairy', 'Gluten', 'Soy', 'Seafood'].map(allergy => {
                      const isSelected = formData.allergies.includes(allergy);
                      return (
                        <button 
                          key={allergy}
                          onClick={() => {
                            const newAllergies = isSelected 
                              ? formData.allergies.filter(a => a !== allergy)
                              : [...formData.allergies, allergy];
                            setFormData({ ...formData, allergies: newAllergies });
                          }}
                          className={`py-3 px-4 rounded-2xl font-black text-xs transition-all border-2 ${isSelected ? 'border-brand-purple bg-brand-purple/5 text-brand-purple' : 'border-slate-50 bg-slate-50 text-slate-400'}`}
                        >
                          {allergy}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-4 block px-2">Meal Priority</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['High Protein', 'Low Carb', 'Keto', 'Balanced Diet'].map(pref => (
                      <button 
                        key={pref}
                        onClick={() => setFormData({ ...formData, mealPreference: pref })}
                        className={`py-3 px-4 rounded-2xl font-black text-xs transition-all border-2 ${formData.mealPreference === pref ? 'border-brand-purple bg-brand-purple/5 text-brand-purple' : 'border-slate-50 bg-slate-50 text-slate-400'}`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              <button 
                onClick={nextStep}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 my-8 transition-all active:scale-95 flex-shrink-0"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div 
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4 overflow-y-auto scrollbar-hide"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Daily<br/><span className="text-brand-purple">Output.</span></h2>
              <p className="text-slate-400 font-medium mb-10">Calibrate your metabolic engine.</p>
              
              <div className="space-y-4 pb-10">
                {[
                  { id: 'Sedentary', label: 'Sedentary', sub: 'Office job, slow paced', icon: <ImageIcon size={24} /> },
                  { id: 'Light', label: 'Lightly Active', sub: '1-3 sessions / week', icon: <Smile size={24} /> },
                  { id: 'Moderate', label: 'Moderately Active', sub: '3-5 sessions / week', icon: <Activity size={24} /> },
                  { id: 'Active', label: 'Very Active', sub: 'Elite athlete, high output', icon: <Flame size={24} /> }
                ].map(level => (
                  <button 
                    key={level.id}
                    onClick={() => setFormData({ ...formData, activityLevel: level.id })}
                    className={`p-6 rounded-[2.5rem] border-2 text-left transition-all flex items-center justify-between ${formData.activityLevel === level.id ? 'border-brand-purple bg-brand-purple/5' : 'border-slate-50 bg-slate-50'}`}
                  >
                    <div className="flex items-center gap-5">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${formData.activityLevel === level.id ? 'bg-brand-purple text-white shadow-lg shadow-brand-purple/20' : 'bg-white text-brand-purple border border-slate-100 shadow-sm'}`}>
                        {level.icon}
                      </div>
                      <div>
                        <p className={`font-black text-lg ${formData.activityLevel === level.id ? 'text-brand-purple' : 'text-brand-dark'}`}>{level.label}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{level.sub}</p>
                      </div>
                    </div>
                    {formData.activityLevel === level.id && <CheckCircle2 className="text-brand-purple" size={20} />}
                  </button>
                ))}
              </div>

              <button 
                onClick={nextStep}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 my-8 transition-all active:scale-95 flex-shrink-0"
              >
                Continue
              </button>
            </motion.div>
          )}

          {step === 6 && (
            <motion.div 
              key="step6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col pt-4"
            >
              <h2 className="text-3xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Language<br/><span className="text-brand-purple">Selection.</span></h2>
              <p className="text-slate-400 font-medium mb-10">How should we communicate?</p>
              
              <div className="space-y-5">
                {[
                  { id: 'English', label: 'English', sub: 'Standard Experience' },
                  { id: 'Hindi', label: 'Hindi', sub: 'हिंदी अनुभव' },
                  { id: 'Hinglish', label: 'Hinglish', sub: 'English + Hindi Mix' }
                ].map(lang => (
                  <button 
                    key={lang.id}
                    onClick={() => setFormData({ ...formData, language: lang.id })}
                    className={`w-full p-8 rounded-[2.5rem] border-2 text-left transition-all flex items-center justify-between relative overflow-hidden ${formData.language === lang.id ? 'border-brand-purple bg-brand-purple/5 shadow-lg' : 'border-slate-50 bg-slate-50'}`}
                  >
                    <div>
                      <p className={`text-2xl font-black ${formData.language === lang.id ? 'text-brand-purple' : 'text-brand-dark'}`}>{lang.label}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{lang.sub}</p>
                    </div>
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${formData.language === lang.id ? 'bg-brand-purple text-white shadow-lg' : 'bg-white text-slate-200'}`}>
                      <Globe size={24} />
                    </div>
                    {formData.language === lang.id && (
                      <div className="absolute bottom-0 right-0 -mr-6 -mb-6 w-24 h-24 bg-brand-purple/5 rounded-full blur-2xl" />
                    )}
                  </button>
                ))}
              </div>

              <button 
                onClick={nextStep}
                className="w-full py-6 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-dark/20 mt-16 mb-8 transition-all active:scale-95"
              >
                Launch AI Setup
              </button>
            </motion.div>
          )}

          {step === 7 && (
            <motion.div 
              key="step7"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col items-center justify-center text-center py-12"
            >
              <div className="relative mb-12">
                <motion.div 
                  animate={{ 
                    scale: [1, 1.2, 1],
                    rotate: [0, 180, 360]
                  }}
                  transition={{ 
                    duration: 4, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="w-40 h-40 bg-brand-dark rounded-[3.5rem] flex items-center justify-center text-brand-lime shadow-3xl shadow-brand-dark/40 relative z-10 overflow-hidden"
                >
                  <Sparkles size={64} strokeWidth={1} />
                  <motion.div 
                    animate={{ y: [-160, 160] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 bg-brand-purple/20 h-2 blur-xl"
                  />
                </motion.div>
                <div className="absolute inset-0 bg-brand-purple/30 rounded-full blur-[100px] -z-10 animate-pulse" />
              </div>
              
              <h2 className="text-4xl font-black text-brand-dark tracking-tighter mb-4 leading-none">Profile Core<br/><span className="text-brand-purple">Syncing...</span></h2>
              <p className="text-slate-400 font-medium mb-12 max-w-[260px]">
                Initializing your identity in the NutriSnap ecosystem with {formData.activityLevel.toLowerCase()} output and {formData.goal.toLowerCase()} goal.
              </p>

              <div className="w-full max-w-[280px] space-y-4">
                {[
                  { label: 'Identity Verification', delay: 0 },
                  { label: 'Macro Calibration', delay: 1 },
                  { label: 'Community Indexing', delay: 2 },
                  { label: 'Accountability Protocol', delay: 3 }
                ].map((item, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: item.delay }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-5 h-5 rounded-full bg-brand-lime flex items-center justify-center text-brand-dark">
                      <Check size={12} strokeWidth={4} />
                    </div>
                    <span className="text-[10px] font-black uppercase text-brand-dark tracking-widest">{item.label}</span>
                  </motion.div>
                ))}
              </div>

              <motion.button 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 4 }}
                onClick={handleComplete}
                disabled={loading}
                className="w-full py-7 bg-brand-purple text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-purple/30 mt-16 transition-all active:scale-95 flex items-center justify-center gap-3"
              >
                {loading ? <Loader2 className="animate-spin" /> : <>Enter Community <CheckCircle2 size={20} /></>}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Stats Component Helper ---
// --- Stats Component Helper ---
function MiniRing({ label, current, target, color }: { label: string, current: number, target: number, color: string }) {
  const percent = Math.min(100, (current / target) * 100);
  return (
    <div className="flex items-center gap-3">
       <div className="relative w-10 h-10">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="20" cy="20" r="16" stroke="rgba(0,0,0,0.05)" strokeWidth="4" fill="transparent" />
            <motion.circle 
              cx="20" cy="20" r="16" 
              stroke={color} strokeWidth="4" fill="transparent" 
              strokeDasharray="100.5" 
              initial={{ strokeDashoffset: 100.5 }}
              animate={{ strokeDashoffset: 100.5 * (1 - percent/100) }}
              strokeLinecap="round" 
            />
          </svg>
       </div>
       <div>
         <p className="text-[8px] font-black uppercase text-slate-300 tracking-widest leading-none mb-1">{label}</p>
         <p className="text-sm font-black text-brand-dark leading-none">{current}g</p>
       </div>
    </div>
  );
}

// --- Auth Provider ---

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'users', u.uid);
        try {
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${u.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  const logout = async () => {
    await auth.signOut();
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const docRef = doc(db, 'users', user.uid);
    try {
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        const updateData = { ...data };
        // Remove immutable fields if they accidentally sneaked in
        delete (updateData as any).uid;
        delete (updateData as any).email;
        delete (updateData as any).createdAt;
        
        await setDoc(docRef, { ...existing.data(), ...updateData }, { merge: true });
        setProfile({ ...existing.data(), ...updateData } as UserProfile);
      } else {
        const newData = { 
          ...data, 
          uid: user.uid, 
          email: user.email!,
          createdAt: serverTimestamp()
        };
        await setDoc(docRef, newData);
        // We'll let the onAuthStateChanged listener or a subsequent fetch update the profile with the real timestamp
        setProfile(newData as UserProfile);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const value = { user, profile, loading, logout, updateProfile };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}

function ProfileSettings() {
  const navigate = useNavigate();
  const { profile, updateProfile, logout } = useAuth();
  const [formData, setFormData] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        username: profile.username || '',
        name: profile.name || '',
        avatar: profile.avatar || '',
        age: profile.age || 25,
        weight: profile.weight || 70,
        height: profile.height || 175,
        targetWeight: profile.targetWeight || 65,
        goal: profile.goal || 'Weight Loss',
        activityLevel: profile.activityLevel || 'Moderate',
        dietaryPreference: profile.dietaryPreference || 'Non-Veg',
        allergies: profile.allergies || [],
        mealPreference: profile.mealPreference || 'Balanced Diet',
        language: profile.language || 'English'
      });
    }
  }, [profile]);

  if (!profile || !formData) return null;

  const handleAvatarChange = () => {
    const seeds = ['Felix', 'Aneka', 'Jack', 'Luna', 'Oliver', 'Maya', 'Toby', 'Zoe'];
    const randomSeed = seeds[Math.floor(Math.random() * seeds.length)];
    setFormData({ ...formData, avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}` });
  };

  const calculateTargets = () => {
    const { weight, height, age, goal, activityLevel } = formData;
    const gender = profile.gender || 'male';
    
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    const activityMultipliers: any = {
      Sedentary: 1.2,
      Light: 1.375,
      Moderate: 1.55,
      Active: 1.725,
      'Very Active': 1.9
    };

    const multiplier = activityMultipliers[activityLevel] || 1.55;
    const tdee = bmr * multiplier;
    let targetCalories = tdee;
    let proteinMultiplier = 1.5;

    if (goal === 'Weight Loss') {
      targetCalories -= 500;
      proteinMultiplier = 2.0;
    } else if (goal === 'Muscle Gain') {
      targetCalories += 300;
      proteinMultiplier = 2.0;
    } else if (goal === 'Lean Aesthetic') {
      targetCalories -= 200;
      proteinMultiplier = 2.2;
    } else if (goal === 'Athletic Performance') {
      targetCalories += 100;
      proteinMultiplier = 2.4;
    }

    const targetProtein = weight * proteinMultiplier;
    const targetFats = (targetCalories * 0.25) / 9;
    const targetCarbs = (targetCalories - (targetProtein * 4) - (targetFats * 9)) / 4;

    return {
      targetCalories: Math.round(targetCalories),
      targetProtein: Math.round(targetProtein),
      targetCarbs: Math.round(targetCarbs),
      targetFats: Math.round(targetFats)
    };
  };

  const handleSave = async () => {
    setSaving(true);
    const targets = calculateTargets();
    await updateProfile({
      ...formData,
      ...targets
    });
    setSaving(false);
    setIsEditing(false);
  };

  const progressPercent = profile.targetWeight 
    ? Math.min(100, Math.round((Math.abs(profile.weight || 70 - profile.targetWeight) / Math.abs((profile.weight || 70) - profile.targetWeight || 1)) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-[#FDFDFF] flex flex-col pb-32">
      <header className="px-8 pt-12 pb-8 flex items-center justify-between sticky top-0 bg-[#FDFDFF]/80 backdrop-blur-xl z-50">
        <button onClick={() => navigate(-1)} className="w-12 h-12 bg-white border border-slate-50 rounded-2xl flex items-center justify-center text-brand-dark shadow-sm active:scale-90 transition-transform">
          <ChevronLeft size={24} strokeWidth={3} />
        </button>
        <span className="text-[10px] font-black uppercase text-slate-300 tracking-[0.2em]">Profile Core</span>
        <button 
          onClick={logout}
          className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center transition-all active:scale-95 shadow-sm"
        >
          <LogOut size={20} strokeWidth={3} />
        </button>
      </header>

      <div className="px-8 space-y-10">
        {/* Profile Header Card */}
        <section className="bg-brand-dark rounded-[3.5rem] p-8 text-white relative overflow-hidden purple-glow">
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-[2.5rem] bg-brand-purple/20 border-2 border-white/20 p-1.5 overflow-hidden flex items-center justify-center">
                <img src={isEditing ? formData.avatar : profile.avatar} className="w-full h-full object-cover rounded-[2rem]" />
              </div>
              {isEditing && (
                <button 
                  onClick={handleAvatarChange}
                  className="absolute -bottom-2 -right-2 w-10 h-10 bg-brand-purple text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-transform border-4 border-brand-dark"
                >
                  <RotateCcw size={16} strokeWidth={3} />
                </button>
              )}
            </div>
            
            <h3 className="text-3xl font-black tracking-tighter">{profile.name}</h3>
            <p className="text-brand-lime font-black text-xs uppercase tracking-widest mt-1">@{profile.username}</p>
            
            <div className="flex gap-4 mt-8 w-full">
              <div className="flex-1 bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-4">
                <div className="flex justify-center items-center gap-2 mb-1">
                  <Flame size={14} className="text-brand-lime" fill="currentColor" />
                  <span className="text-xl font-black">{profile.streak}</span>
                </div>
                <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Day Streak</p>
              </div>
              <div className="flex-1 bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-4">
                <div className="flex justify-center items-center gap-2 mb-1">
                  <Target size={14} className="text-brand-purple" />
                  <span className="text-xl font-black">{progressPercent}%</span>
                </div>
                <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Goal Status</p>
              </div>
            </div>
          </div>
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-brand-purple/20 rounded-full blur-[80px]" />
        </section>

        {/* Action Toggle */}
        <div className="flex gap-2">
          <button 
            onClick={() => setIsEditing(!isEditing)}
            className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${!isEditing ? 'bg-brand-purple text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-400'}`}
          >
            Overview
          </button>
          <button 
            onClick={() => setIsEditing(!isEditing)}
            className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${isEditing ? 'bg-brand-purple text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-400'}`}
          >
            Edit Profile
          </button>
        </div>

        <AnimatePresence mode="wait">
          {!isEditing ? (
            <motion.div 
              key="view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-10 pb-10"
            >
              <section className="space-y-6">
                <div className="flex items-center gap-2 px-2">
                  <Activity size={16} className="text-brand-purple" />
                  <label className="text-[10px] font-black text-brand-dark uppercase tracking-widest">Core Metrics</label>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <DetailCard label="Age" value={`${profile.age} Yrs`} />
                  <DetailCard label="Gender" value={profile.gender || 'N/A'} />
                  <DetailCard label="Current Weight" value={`${profile.weight} kg`} />
                  <DetailCard label="Goal Weight" value={`${profile.targetWeight} kg`} highlight />
                  <DetailCard label="Height" value={`${profile.height} cm`} />
                  <DetailCard label="Main Goal" value={profile.goal || 'N/A'} />
                </div>
              </section>

              <section className="space-y-6">
                <div className="flex items-center gap-2 px-2">
                  <Layers size={16} className="text-brand-purple" />
                  <label className="text-[10px] font-black text-brand-dark uppercase tracking-widest">Preferences</label>
                </div>
                <div className="space-y-4">
                  <DetailRow label="Diet Style" value={profile.dietaryPreference || 'N/A'} />
                  <DetailRow label="Food Allergies" value={profile.allergies?.length ? profile.allergies.join(', ') : 'None'} />
                  <DetailRow label="Meal Focus" value={profile.mealPreference || 'N/A'} />
                  <DetailRow label="Display Language" value={profile.language || 'English'} />
                  <DetailRow label="Activity Level" value={profile.activityLevel || 'N/A'} />
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div 
              key="edit"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-10 pb-10"
            >
               <section className="space-y-6">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Identification</label>
                <div className="bg-white p-8 rounded-[3rem] border border-slate-50 shadow-sm space-y-8">
                  <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Display Name</label>
                    <input 
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-xl font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Age</label>
                      <input type="number" value={formData.age} onChange={e => setFormData({ ...formData, age: Number(e.target.value) })} className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-xl font-black focus:ring-2 focus:ring-brand-purple/20 outline-none" />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Language</label>
                      <select 
                        value={formData.language}
                        onChange={e => setFormData({ ...formData, language: e.target.value })}
                        className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-xs font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none appearance-none"
                      >
                        <option>English</option>
                        <option>Hindi</option>
                        <option>Hinglish</option>
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Physical Targets</label>
                <div className="bg-white p-8 rounded-[3rem] border border-slate-50 shadow-sm space-y-10">
                   <div>
                    <div className="flex justify-between items-end mb-4">
                      <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Weight (kg)</label>
                      <span className="text-2xl font-black text-brand-dark">{formData.weight}</span>
                    </div>
                    <input type="range" min="30" max="150" step="0.5" value={formData.weight} onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })} className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-purple" />
                   </div>
                   <div>
                    <div className="flex justify-between items-end mb-4">
                      <label className="text-[10px] font-black text-brand-purple uppercase tracking-widest px-2">Goal Weight (kg)</label>
                      <span className="text-2xl font-black text-brand-lime">{formData.targetWeight}</span>
                    </div>
                    <input type="range" min="30" max="150" step="0.5" value={formData.targetWeight} onChange={e => setFormData({ ...formData, targetWeight: Number(e.target.value) })} className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-lime" />
                   </div>
                </div>
              </section>

              <section className="space-y-6">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2">Lifestyle Config</label>
                <div className="bg-white p-8 rounded-[3rem] border border-slate-50 shadow-sm space-y-8">
                   <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Fitness Goal</label>
                    <select 
                      value={formData.goal}
                      onChange={e => setFormData({ ...formData, goal: e.target.value })}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none appearance-none"
                    >
                      <option value="Weight Loss">Fat Loss</option>
                      <option value="Muscle Gain">Muscle Gain</option>
                      <option value="Maintain">Maintain Weight</option>
                      <option value="Lean Aesthetic">Lean Aesthetic</option>
                      <option value="Athletic Performance">Athletic Performance</option>
                    </select>
                   </div>
                   <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Dietary Orientation</label>
                    <select 
                      value={formData.dietaryPreference}
                      onChange={e => setFormData({ ...formData, dietaryPreference: e.target.value })}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none appearance-none"
                    >
                      <option>Veg</option>
                      <option>Non-Veg</option>
                      <option>Vegan</option>
                      <option>Eggetarian</option>
                      <option>Jain</option>
                    </select>
                   </div>
                   <div>
                    <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3 block px-2">Meal Focus</label>
                    <select 
                      value={formData.mealPreference}
                      onChange={e => setFormData({ ...formData, mealPreference: e.target.value })}
                      className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-black text-brand-dark focus:ring-2 focus:ring-brand-purple/20 outline-none appearance-none"
                    >
                      <option>High Protein</option>
                      <option>Low Carb</option>
                      <option>Keto</option>
                      <option>Balanced Diet</option>
                    </select>
                   </div>
                </div>
              </section>

              <button 
                onClick={handleSave}
                disabled={saving}
                className="w-full py-7 bg-brand-purple text-white rounded-[2.5rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-brand-purple/30 flex items-center justify-center gap-3 transition-all active:scale-95"
              >
                {saving ? <Loader2 className="animate-spin" /> : <>Synchronize Profile <Check size={20} strokeWidth={3} /></>}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DetailCard({ label, value, highlight }: { label: string, value: string, highlight?: boolean }) {
  return (
    <div className="bg-white p-6 rounded-[2rem] border border-slate-50 shadow-sm">
      <p className="text-[8px] font-black uppercase text-slate-300 tracking-widest mb-2 px-1">{label}</p>
      <p className={`text-lg font-black tracking-tight ${highlight ? 'text-brand-purple' : 'text-brand-dark'}`}>{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between items-center py-5 px-6 bg-white rounded-[2rem] border border-slate-50 shadow-sm">
      <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">{label}</span>
      <span className="text-xs font-black text-brand-dark">{value}</span>
    </div>
  );
}

// --- Routes ---

function AppRoutes() {
  const { user, profile, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (!user) return <Landing />;
  if (!profile || !profile.onboardingComplete) return <Onboarding />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/community" element={<Community />} />
        <Route path="/community/create" element={<CreateGroup />} />
        <Route path="/community/group/:groupId" element={<GroupDetail />} />
        <Route path="/profile" element={<ProfileSettings />} />
        <Route path="/scan" element={<Scan />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
