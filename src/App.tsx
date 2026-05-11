import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useNavigate,
  useLocation,
  Link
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
  MessageSquare,
  Award,
  ChevronRight,
  TrendingUp,
  Droplets,
  ArrowLeft,
  Loader2,
  Upload,
  RotateCcw,
  Check,
  AlertCircle,
  TrendingDown,
  Trophy,
  Target,
  Sparkles,
  Zap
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
import { analyzeFoodImage, getCoachAdvice } from './lib/gemini';

// --- Types ---
interface UserProfile {
  uid: string;
  name: string;
  email: string;
  gender?: 'male' | 'female';
  age?: number;
  weight?: number;
  height?: number;
  targetWeight?: number;
  timelineWeeks?: number;
  goal?: 'Maintain' | 'Weight Loss' | 'Muscle Gain' | 'Lean Aesthetic';
  dietaryPreference?: 'Veg' | 'Non-Veg' | 'Vegan';
  activityLevel?: 'Sedentary' | 'Light' | 'Moderate' | 'Active' | 'Very Active';
  targetCalories?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFats?: number;
  streak: number;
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

// --- Components ---

function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const getActiveTab = () => {
    if (location.pathname === '/') return 'home';
    if (location.pathname === '/stats') return 'stats';
    if (location.pathname === '/coach') return 'coach';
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
          className={`flex flex-col items-center transition-colors ${activeTab === 'home' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Home size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Home</span>
        </button>
        
        <button 
          onClick={() => navigate('/stats')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'stats' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <BarChart2 size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Stats</span>
        </button>

        <button 
          onClick={() => navigate('/scan')}
          className="w-16 h-16 scan-btn rounded-full -mt-12 border-4 border-white flex items-center justify-center text-white shadow-xl transform active:scale-95 transition-transform"
        >
          <Plus size={32} strokeWidth={3} />
        </button>

        <button 
          onClick={() => navigate('/coach')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'coach' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <MessageSquare size={22} className="mb-1" />
          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Coach</span>
        </button>

        <button 
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'profile' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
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
    <div className="flex flex-col items-center justify-center min-h-screen bg-white p-8 text-center">
      <div className="w-24 h-24 bg-emerald-500 rounded-[2rem] flex items-center justify-center text-white text-4xl font-bold mb-8 shadow-xl shadow-emerald-200">
        NS
      </div>
      <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4">NutriSnap</h1>
      <p className="text-slate-500 mb-12 max-w-xs leading-relaxed">
        Your AI-powered nutrition companion. Scan food, hit goals, and live healthier.
      </p>
      
      <button 
        onClick={signInWithGoogle}
        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-transform active:scale-95 hover:bg-slate-800"
      >
        <img src="https://www.google.com/favicon.ico" className="w-5 h-5 rounded-full" alt="Google" />
        Continue with Google
      </button>
    </div>
  );
}

function AICoachDashboardCard({ meals, profile }: { meals: Meal[], profile: any }) {
  const [advice, setAdvice] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile && meals.length > 0) {
      const today = new Date();
      today.setHours(0,0,0,0);
      const todayMeals = meals.filter(m => m.timestamp?.toDate() >= today);
      const todayTotals = {
        calories: todayMeals.reduce((acc, m) => acc + m.calories, 0),
        protein: todayMeals.reduce((acc, m) => acc + m.protein, 0),
        carbs: todayMeals.reduce((acc, m) => acc + m.carbs, 0),
        fats: todayMeals.reduce((acc, m) => acc + m.fats, 0),
      };
      getCoachAdvice(meals, profile, todayTotals).then(res => {
        setAdvice(res);
        setLoading(false);
      });
    } else if (profile) {
      setLoading(false);
    }
  }, [profile, meals]);

  if (!profile) return null;

  return (
    <div className="px-6 mb-8">
      <motion.div 
        whileHover={{ scale: 1.02 }}
        className="bg-indigo-600 rounded-[2.5rem] p-6 text-white relative overflow-hidden shadow-xl shadow-indigo-100"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest opacity-80">Coach Insight</span>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 opacity-60">
              <Loader2 className="animate-spin" size={14} />
              <p className="text-xs font-bold italic">Cooking up some advice...</p>
            </div>
          ) : (
            <p className="text-sm font-bold leading-relaxed mb-4">
              "{advice?.insight || "Log your first meal to get personalized tips!"}"
            </p>
          )}
          <Link to="/coach" className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1 text-indigo-200">
            View Full Report <ChevronRight size={10} />
          </Link>
        </div>
        <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
      </motion.div>
    </div>
  );
}

function Dashboard() {
  const { profile } = useAuth();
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
      <header className="flex justify-between items-center mb-8">
        <div>
          <span className="text-xs font-bold text-slate-400 tracking-widest uppercase">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Hey, {profile.name}!</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
            <span className="text-orange-500 text-sm font-bold flex items-center gap-1">
              <Flame size={14} fill="currentColor" /> {profile.streak} Day Streak
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 border-2 border-white shadow-sm flex items-center justify-center text-white font-bold text-lg">
            {profile.name.charAt(0)}
          </div>
        </div>
      </header>

      {/* Main Stats Card */}
      <div className="grid grid-cols-1 gap-6 mb-8">
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col items-center relative overflow-hidden">
          <div className="relative flex items-center justify-center w-52 h-52">
            <svg className="w-full h-full transform -rotate-90">
              <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
              <circle cx="104" cy="104" r="92" stroke="#F1F5F9" strokeWidth="14" fill="transparent" />
              <circle 
                cx="104" cy="104" r="92" 
                stroke="url(#grad1)" strokeWidth="14" fill="transparent" 
                strokeDasharray="578" strokeDashoffset={578 * (1 - Math.min(1, totalConsumed / targetCalories))}
                strokeLinecap="round" 
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-5xl font-black text-slate-900">{Math.max(0, caloriesLeft)}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">kcal left</span>
            </div>
          </div>
          
          <div className="mt-8 grid grid-cols-2 w-full gap-4">
            <div className="text-center bg-slate-50 p-4 rounded-3xl">
              <p className="text-[10px] uppercase font-black text-slate-400 mb-1 tracking-widest">Consumed</p>
              <p className="text-xl font-bold text-slate-800">{totalConsumed}</p>
            </div>
            <div className="text-center bg-slate-50 p-4 rounded-3xl">
              <p className="text-[10px] uppercase font-black text-slate-400 mb-1 tracking-widest">Target</p>
              <p className="text-xl font-bold text-slate-800">{profile.targetCalories}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Macros Grid */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <MacroCard title="Protein" current={totalProtein} target={profile.targetProtein || 150} color="emerald" />
        <MacroCard title="Carbs" current={totalCarbs} target={profile.targetCarbs || 200} color="blue" />
        <MacroCard title="Fats" current={totalFats} target={profile.targetFats || 68} color="amber" />
      </div>

      {/* AI Smart Coach */}
      <AICoachDashboardCard meals={meals} profile={profile} />

      {/* Recent Meals Section */}
      <section className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-900">Today's Meals</h3>
          <button className="text-emerald-500 text-sm font-bold flex items-center gap-1">
            View All <ChevronRight size={16} />
          </button>
        </div>
        
        <div className="space-y-4">
          {loading ? (
             <div className="flex justify-center p-8"><Loader2 className="animate-spin text-slate-300" /></div>
          ) : meals.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-slate-200 rounded-[2.5rem]">
              <p className="text-slate-400 text-sm italic">No meals logged yet today.</p>
              <p className="text-slate-400 text-[10px] mt-1 font-bold uppercase tracking-widest">Scan some food to start</p>
            </div>
          ) : (
            meals.map(meal => (
              <MealItem 
                key={meal.id}
                emoji="🥗" 
                name={meal.foodName} 
                time={`${meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)} • Logged`} 
                kcal={meal.calories} 
                tags={['emerald', 'blue']}
              />
            ))
          )}
        </div>
      </section>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 gap-4 mb-12">
        <div className="bg-blue-50 p-6 rounded-[2rem] border border-blue-100">
          <Droplets className="text-blue-500 mb-3" size={24} />
          <h4 className="font-bold text-blue-900">Water</h4>
          <p className="text-xs text-blue-700 mt-1">1.2L / 3L</p>
          <div className="mt-4 flex gap-1">
             {[1,2,3,4,5,6].map(i => (
               <div key={i} className={`w-2 h-2 rounded-full ${i <= 3 ? 'bg-blue-500' : 'bg-blue-200'}`} />
             ))}
          </div>
        </div>
        <div className="bg-slate-100 p-6 rounded-[2rem] flex flex-col justify-center items-center text-slate-400 border border-slate-200 border-dashed">
          <Plus size={24} className="mb-2" />
          <p className="text-xs font-bold uppercase tracking-widest">Add Track</p>
        </div>
      </div>
    </div>
  );
}

function MacroCard({ title, current, target, color }: { title: string, current: number, target: number, color: 'emerald' | 'blue' | 'amber' }) {
  const percent = Math.min(100, (current / target) * 100);
  const colorMap = {
    emerald: 'bg-emerald-500 text-emerald-500',
    blue: 'bg-blue-500 text-blue-500',
    amber: 'bg-amber-500 text-amber-500'
  };

  return (
    <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm transition-transform active:scale-95">
      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</span>
        <span className={`text-[10px] font-bold ${colorMap[color].split(' ')[1]}`}>{Math.round(percent)}%</span>
      </div>
      <div className="w-full bg-slate-100 h-2 rounded-full mb-3 overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          className={`${colorMap[color].split(' ')[0]} h-full rounded-full`} 
        />
      </div>
      <p className="text-base font-bold text-slate-800">
        {current}g<span className="text-slate-300 text-xs font-medium tracking-tight ml-0.5">/{target}g</span>
      </p>
    </div>
  );
}

function MealItem({ emoji, name, time, kcal, tags = [] }: { emoji: string, name: string, time: string, kcal: number, tags?: string[] }) {
  return (
    <div className="flex items-center p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-3xl">
        {emoji}
      </div>
      <div className="ml-4 flex-1">
        <h4 className="font-bold text-slate-800 leading-tight">{name}</h4>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{time}</p>
      </div>
      <div className="text-right">
        <p className="font-bold text-slate-900">{kcal} <span className="text-[10px] text-slate-400 uppercase">kcal</span></p>
        <div className="flex gap-1.5 justify-end mt-1.5">
          {tags.map(tag => (
            <div key={tag} className={`w-2 h-2 rounded-full bg-${tag}-500`} />
          ))}
        </div>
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
  const [coachAdvice, setCoachAdvice] = useState<any>(null);

  useEffect(() => {
    if (profile && meals.length > 0) {
      const t = new Date();
      t.setHours(0,0,0,0);
      const totalT = {
        calories: meals.filter(m => m.timestamp?.toDate() >= t).reduce((acc, m) => acc + m.calories, 0),
        protein: meals.filter(m => m.timestamp?.toDate() >= t).reduce((acc, m) => acc + m.protein, 0),
        carbs: meals.filter(m => m.timestamp?.toDate() >= t).reduce((acc, m) => acc + m.carbs, 0),
        fats: meals.filter(m => m.timestamp?.toDate() >= t).reduce((acc, m) => acc + m.fats, 0),
      };
      getCoachAdvice(meals, profile, totalT).then(setCoachAdvice);
    }
  }, [profile, meals]);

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
      <Loader2 className="animate-spin text-emerald-500" size={32} />
    </div>
  );

  // --- Calculations ---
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

  // Group by day for charts
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0,0,0,0);
    const dayMeals = meals.filter(m => {
      const md = m.timestamp?.toDate();
      return md && md.toDateString() === d.toDateString();
    });
    return {
      name: d.toLocaleDateString('en-US', { weekday: 'short' }),
      calories: dayMeals.reduce((acc, m) => acc + m.calories, 0),
      protein: dayMeals.reduce((acc, m) => acc + m.protein, 0),
      carbs: dayMeals.reduce((acc, m) => acc + m.carbs, 0),
      fats: dayMeals.reduce((acc, m) => acc + m.fats, 0),
    };
  });

  // Consistency Score (Dynamic Health Score)
  const loggedDaysCount = new Set(meals.map(m => m.timestamp?.toDate()?.toDateString())).size;
  const daysMetCals = chartData.filter(d => d.calories > 0 && d.calories >= (profile.targetCalories || 2000) * 0.9 && d.calories <= (profile.targetCalories || 2000) * 1.1).length;
  const averageProtein = chartData.reduce((acc, d) => acc + d.protein, 0) / (loggedDaysCount || 1);
  const proteinScore = Math.min(100, (averageProtein / (profile.targetProtein || 150)) * 100);
  
  const healthScore = Math.min(100, Math.round(
    (loggedDaysCount / 7) * 30 + 
    (daysMetCals / 7) * 40 + 
    (proteinScore / 100) * 30
  ));

  // Weight goal prediction
  const lastWeight = weightHistory[weightHistory.length - 1]?.weight || profile.weight || 70;
  const firstWeight = weightHistory[0]?.weight || profile.weight || 70;
  const targetWeight = profile.targetWeight || 65;
  const weightDiff = lastWeight - firstWeight;
  const weeklyRate = weightHistory.length > 1 ? (weightDiff / weightHistory.length) : (profile.goal === 'Weight Loss' ? -0.5 : 0.5);
  
  const remainingWeight = Math.abs(lastWeight - targetWeight);
  const weeksToGoal = weeklyRate !== 0 ? Math.ceil(remainingWeight / Math.abs(weeklyRate)) : Infinity;
  const progressPercent = Math.min(100, Math.round((Math.abs(firstWeight - lastWeight) / Math.abs(firstWeight - targetWeight)) * 100));

  const trend = weeklyRate < 0 ? 'losing' : weeklyRate > 0 ? 'gaining' : 'stable';

  return (
    <div className="px-6 py-8 pb-32">
      <header className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Statistics</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Consistency & Progress</p>
        </div>
        <div className="bg-emerald-500 p-3 rounded-2xl text-white shadow-lg shadow-emerald-100">
          <Trophy size={20} />
        </div>
      </header>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-2xl mb-8">
        {(['daily', 'weekly', 'weight'] as const).map(t => (
          <button 
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-xs font-black uppercase tracking-tighter rounded-xl transition-all ${tab === t ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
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
            {/* Daily Macro Rings */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
               <div className="grid grid-cols-2 gap-8 items-center">
                  <div className="relative w-36 h-36 flex items-center justify-center mx-auto">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="72" cy="72" r="64" stroke="#F1F5F9" strokeWidth="12" fill="transparent" />
                      <motion.circle 
                        cx="72" cy="72" r="64" 
                        stroke="#10B981" strokeWidth="12" fill="transparent" 
                        strokeDasharray="402" 
                        initial={{ strokeDashoffset: 402 }}
                        animate={{ strokeDashoffset: 402 * (1 - Math.min(1, dailyTotals.calories / (profile.targetCalories || 2000))) }}
                        strokeLinecap="round" 
                      />
                    </svg>
                    <div className="absolute text-center">
                        <p className="text-2xl font-black text-slate-900 leading-none">{dailyTotals.calories}</p>
                        <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest mt-1">Kcal</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                     <MiniRing label="Protein" current={dailyTotals.protein} target={profile.targetProtein || 150} color="#3B82F6" />
                     <MiniRing label="Carbs" current={dailyTotals.carbs} target={profile.targetCarbs || 200} color="#F59E0B" />
                     <MiniRing label="Fats" current={dailyTotals.fats} target={profile.targetFats || 68} color="#EF4444" />
                  </div>
               </div>
            </div>

            {/* Consistency Card */}
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden">
               <div className="relative z-10">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold">Health & Consistency</h3>
                    <Award className="text-emerald-400" size={24} />
                 </div>
                 <div className="flex items-end gap-3 mb-4">
                    <span className="text-5xl font-black">{healthScore}</span>
                    <span className="text-emerald-400 font-bold mb-1">/ 100</span>
                 </div>
                 <p className="text-slate-400 text-sm leading-relaxed max-w-[200px]">
                    {healthScore > 80 ? "Legendary status! You're hitting your goals consistently." : "Solid effort! Keep logging every meal to improve your score."}
                 </p>
               </div>
               <div className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl" />
            </div>

            {/* Daily Streak Fire */}
            <div className="bg-orange-50 p-6 rounded-[2rem] border border-orange-100 flex items-center justify-between">
               <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-orange-100">
                    <Flame size={32} fill="currentColor" />
                  </div>
                  <div>
                    <h4 className="font-black text-orange-900 text-xl">{profile.streak} Days</h4>
                    <p className="text-xs font-bold text-orange-700 uppercase tracking-widest mt-0.5">Consecutive Logging</p>
                  </div>
               </div>
               <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-orange-500 border border-orange-100">
                  <ChevronRight size={20} />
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
            {/* Calories Graph */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
               <div className="flex justify-between items-center mb-8 px-2">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">Calories Trend</h3>
                  <div className="flex items-center gap-1 text-[10px] font-black text-emerald-500 uppercase tracking-tighter">
                     <TrendingUp size={12} /> +12%
                  </div>
               </div>
               <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorCal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 700 }}
                      />
                      <Area type="monotone" dataKey="calories" stroke="#10B981" strokeWidth={4} fillOpacity={1} fill="url(#colorCal)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Nutrients Breakdown */}
            <div className="grid grid-cols-1 gap-4">
               <WeeklyBarStat label="Protein" current={dailyTotals.protein} target={profile.targetProtein || 150} color="bg-blue-500" />
               <WeeklyBarStat label="Carbs" current={dailyTotals.carbs} target={profile.targetCarbs || 200} color="bg-orange-500" />
               <WeeklyBarStat label="Fats" current={dailyTotals.fats} target={profile.targetFats || 68} color="bg-red-500" />
            </div>

            {/* AI Insights Card */}
            <div className="bg-indigo-50 p-8 rounded-[2.5rem] border border-indigo-100 min-h-[160px] flex flex-col justify-center">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-indigo-500 rounded-2xl flex items-center justify-center text-white">
                    <Sparkles size={20} />
                  </div>
                  <h3 className="font-black text-indigo-900 text-lg">AI Smart Insights</h3>
               </div>
               {coachAdvice ? (
                 <p className="text-indigo-800 text-sm leading-relaxed italic font-medium">
                   "{coachAdvice.insight}"
                 </p>
               ) : (
                 <div className="flex items-center gap-3 text-indigo-400">
                    <Loader2 className="animate-spin" size={16} />
                    <p className="text-sm font-medium italic">Analyzing your nutrition patterns...</p>
                 </div>
               )}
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
            {/* Current Weight Card */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
               <div className="flex justify-between items-start mb-8 relative z-10">
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 leading-tight">{lastWeight}kg</h3>
                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Current Weight</p>
                  </div>
                  <div className={`p-3 rounded-2xl ${trend === 'losing' ? 'bg-emerald-50 text-emerald-500 border border-emerald-100' : 'bg-red-50 text-red-500 border border-red-100'}`}>
                    {trend === 'losing' ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
                  </div>
               </div>

               <div className="flex gap-2 items-center relative z-10">
                  <input 
                    type="number"
                    placeholder="Enter today's weight"
                    value={weightInput}
                    onChange={e => setWeightInput(e.target.value)}
                    className="flex-1 bg-slate-50 border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button 
                    onClick={handleLogWeight}
                    disabled={!weightInput || loggingWeight}
                    className="p-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-200 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loggingWeight ? <Loader2 className="animate-spin" size={24} /> : <Check size={24} />}
                  </button>
               </div>
               <div className="absolute bottom-0 right-0 -mb-4 -mr-4 w-32 h-32 bg-emerald-50 rounded-full blur-3xl opacity-50 pointer-events-none" />
            </div>

            {/* Weight Chart */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
               <h3 className="text-xl font-black text-slate-900 tracking-tight mb-8 px-2">Weight History</h3>
               <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightHistory.length > 0 ? weightHistory.map(w => ({ weight: w.weight, name: w.timestamp?.toDate()?.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) })) : [{ weight: profile.weight || 70, name: 'Now' }]}>
                      <defs>
                        <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }} />
                      <YAxis domain={['auto', 'auto']} hide />
                      <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 700 }} />
                      <Area type="monotone" dataKey="weight" stroke="#3B82F6" strokeWidth={4} fillOpacity={1} fill="url(#colorWeight)" />
                    </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Prediction Card */}
            <div className="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-white">
                    <Target size={20} />
                  </div>
                  <h3 className="font-black text-emerald-900 text-lg">Goal Prediction</h3>
               </div>
               <p className="text-emerald-800 text-sm leading-relaxed italic font-medium mb-6">
                 {weeksToGoal === Infinity 
                   ? "Maintain your consistency to start seeing progress trends!" 
                   : `Based on your current trend, you are likely to reach your target weight in approximately ${weeksToGoal} weeks.`}
               </p>
               <div className="flex items-center justify-between bg-white/50 p-4 rounded-2xl">
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest">Progress to Goal</span>
                  <span className="text-lg font-black text-emerald-900">{progressPercent}%</span>
               </div>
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
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-black text-slate-800 uppercase tracking-widest">{label}</span>
        <span className="text-xs font-black text-slate-400">{current} / {target}g</span>
      </div>
      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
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
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setError(null);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const performScan = async () => {
    if (!image) return;
    setScanning(true);
    setError(null);
    try {
      const data = await analyzeFoodImage(image);
      if (data) {
        setResult(data);
      } else {
        throw new Error("AI couldn't identify the food.");
      }
    } catch (err) {
      console.error(err);
      setError("We couldn't analyze this photo. Try again or enter details manually.");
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
    <div className="min-h-screen bg-white flex flex-col">
      <header className="px-6 py-6 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-3 bg-slate-50 rounded-2xl transition-colors hover:bg-slate-100">
          <ArrowLeft size={24} />
        </button>
        <h2 className="text-xl font-bold">NutriScan AI</h2>
        <div className="w-12 h-12" />
      </header>

      <div className="flex-1 px-6 pb-24 overflow-y-auto">
        <AnimatePresence mode="wait">
          {manualMode ? (
            <motion.div 
              key="manual"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-slate-50 p-8 rounded-[2.5rem] space-y-6">
                <h3 className="text-2xl font-black text-slate-900 mb-2">Manual Entry</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Food Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Avocado Toast"
                      value={manualData.foodName}
                      onChange={e => setManualData({...manualData, foodName: e.target.value})}
                      className="w-full bg-white border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Calories</label>
                      <input 
                        type="number" 
                        value={manualData.calories}
                        onChange={e => setManualData({...manualData, calories: e.target.value})}
                        className="w-full bg-white border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Protein (g)</label>
                      <input 
                        type="number" 
                        value={manualData.protein}
                        onChange={e => setManualData({...manualData, protein: e.target.value})}
                        className="w-full bg-white border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Carbs (g)</label>
                      <input 
                        type="number" 
                        value={manualData.carbs}
                        onChange={e => setManualData({...manualData, carbs: e.target.value})}
                        className="w-full bg-white border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Fats (g)</label>
                      <input 
                        type="number" 
                        value={manualData.fats}
                        onChange={e => setManualData({...manualData, fats: e.target.value})}
                        className="w-full bg-white border-none rounded-2xl p-4 font-bold shadow-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Which meal is this?</p>
                <div className="grid grid-cols-2 gap-3">
                  {['breakfast', 'lunch', 'dinner', 'snack'].map(type => (
                    <button 
                      key={type}
                      onClick={() => saveMeal(type as any, manualData)}
                      disabled={!manualData.foodName || !manualData.calories}
                      className="py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg transition-transform active:scale-95 capitalize disabled:opacity-50 disabled:grayscale"
                    >
                      {type}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setManualMode(false)}
                  className="w-full py-4 text-slate-400 font-bold"
                >Cancel</button>
              </div>
            </motion.div>
          ) : !image ? (
            <motion.div 
              key="capture"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="h-full flex flex-col items-center justify-center pt-12"
            >
              <motion.div 
                 animate={{ scale: [1, 1.05, 1] }} 
                 transition={{ repeat: Infinity, duration: 2 }}
                 className="w-40 h-40 bg-emerald-500 rounded-full flex items-center justify-center text-white mb-10 shadow-2xl shadow-emerald-200"
              >
                <Camera size={64} />
              </motion.div>
              <h3 className="text-3xl font-black text-slate-900 mb-4 text-center">Snap your meal</h3>
              <p className="text-slate-500 text-center mb-12 max-w-[280px] leading-relaxed">
                Unlock nutritional insights instantly with our AI food scanner.
              </p>
              
              <div className="w-full space-y-4">
                <label className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-bold flex items-center justify-center gap-3 cursor-pointer transition-transform active:scale-95 shadow-xl shadow-slate-200">
                  <Upload size={20} /> Open Camera or Gallery
                  <input type="file" accept="image/*" className="hidden" onChange={handleCapture} />
                </label>
                <button 
                  onClick={() => setManualMode(true)}
                  className="w-full py-5 bg-white border-2 border-slate-100 text-slate-600 rounded-[2rem] font-bold flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  Enter manually
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="process"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="relative rounded-[3rem] overflow-hidden aspect-square border-8 border-white shadow-2xl">
                <img src={image} className="w-full h-full object-cover" />
                {scanning && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center">
                    <div className="relative">
                      <Loader2 className="animate-spin mb-6" size={64} />
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 bg-emerald-400 rounded-full blur-2xl -z-10"
                      />
                    </div>
                    <p className="font-black text-xl tracking-tight">Analyzing nutrients...</p>
                    <p className="text-emerald-300 text-sm mt-1 font-medium">Gemini AI is scanning your plate</p>
                  </div>
                )}
                
                {error && !scanning && (
                  <div className="absolute inset-0 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-6">
                      <AlertCircle size={32} />
                    </div>
                    <h4 className="text-xl font-black text-slate-900 mb-2">Scan Failed</h4>
                    <p className="text-slate-500 text-sm mb-8 leading-relaxed">
                      {error}
                    </p>
                    <div className="w-full space-y-3">
                      <button 
                        onClick={reset}
                        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2"
                      >
                        <RotateCcw size={18} /> Try Another Photo
                      </button>
                      <button 
                        onClick={() => { setManualMode(true); }}
                        className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold"
                      >
                        Add Details Manually
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {!scanning && !result && !error && (
                <div className="space-y-4">
                  <button 
                    onClick={performScan}
                    className="w-full py-5 bg-emerald-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 transition-transform active:scale-95"
                  >
                    <Check size={20} /> Analyze Food
                  </button>
                  <button 
                    onClick={reset}
                    className="w-full py-5 bg-white border border-slate-200 text-slate-400 rounded-2xl font-bold flex items-center justify-center gap-2 transition-transform active:scale-95"
                  >
                    <RotateCcw size={18} /> Retake Photo
                  </button>
                </div>
              )}

              {result && !scanning && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 pb-12"
                >
                  <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1 mr-4">
                        <input 
                          type="text"
                          value={result.foodName}
                          onChange={e => setResult({...result, foodName: e.target.value})}
                          className="text-2xl font-black text-slate-900 tracking-tight bg-transparent border-none outline-none w-full"
                        />
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">AI Confidence: {Math.round((result.confidence || 0.85) * 100)}%</span>
                          <div className={`w-2 h-2 rounded-full ${result.healthScore > 7 ? 'bg-emerald-500' : result.healthScore > 4 ? 'bg-orange-500' : 'bg-red-500'}`} />
                        </div>
                      </div>
                      <div className="bg-emerald-500 text-white px-4 py-2 rounded-2xl text-center shadow-lg shadow-emerald-100">
                        <p className="text-[8px] font-black uppercase tracking-tighter opacity-80">Health</p>
                        <p className="text-lg font-black leading-none">{result.healthScore}</p>
                      </div>
                    </div>
                    
                    <p className="text-sm text-slate-500 italic mb-8 leading-relaxed border-l-4 border-emerald-200 pl-4">
                      {result.description}
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <EditablePill label="Calories" value={result.calories} onChange={val => setResult({...result, calories: val})} unit="kcal" />
                      <EditablePill label="Protein" value={result.protein} onChange={val => setResult({...result, protein: val})} unit="g" />
                      <EditablePill label="Carbs" value={result.carbs} onChange={val => setResult({...result, carbs: val})} unit="g" />
                      <EditablePill label="Fats" value={result.fats} onChange={val => setResult({...result, fats: val})} unit="g" />
                    </div>
                  </div>

                  <div className="space-y-4">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Select Meal Type</p>
                     <div className="grid grid-cols-2 gap-3">
                        {['breakfast', 'lunch', 'dinner', 'snack'].map(type => (
                          <button 
                            key={type}
                            onClick={() => saveMeal(type as any)}
                            className="py-5 bg-white border-2 border-slate-50 rounded-3xl font-black text-slate-800 shadow-sm transition-all active:scale-95 capitalize hover:border-emerald-500 hover:bg-emerald-50/30"
                          >
                            {type}
                          </button>
                        ))}
                     </div>
                     <button 
                       onClick={reset}
                       className="w-full py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors"
                     >Discard Result</button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {(saving) && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-md flex items-center justify-center z-[200]">
          <div className="flex flex-col items-center">
            <Loader2 className="animate-spin text-emerald-500 mb-4" size={48} />
            <p className="font-bold text-slate-900">Saving to log...</p>
          </div>
        </div>
      )}
    </div>
  );
}

function EditablePill({ label, value, onChange, unit }: { label: string, value: number, onChange: (val: number) => void, unit: string }) {
  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
       <div className="flex justify-between items-center mb-1">
          <p className="text-[9px] uppercase font-black text-slate-400 tracking-widest">{label}</p>
          <p className="text-[9px] font-bold text-slate-300 uppercase">{unit}</p>
       </div>
       <input 
          type="number"
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="text-lg font-black text-slate-800 bg-transparent border-none outline-none w-full"
       />
    </div>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  const { updateProfile, user } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    gender: 'male' as 'male' | 'female',
    age: 25,
    weight: 70,
    height: 175,
    targetWeight: 65,
    timelineWeeks: 12,
    goal: 'Weight Loss' as 'Weight Loss' | 'Muscle Gain' | 'Maintain' | 'Lean Aesthetic',
    dietaryPreference: 'Non-Veg' as 'Veg' | 'Non-Veg' | 'Vegan',
    activityLevel: 'Moderate' as 'Sedentary' | 'Light' | 'Moderate' | 'Active' | 'Very Active'
  });

  const nextStep = () => {
    if (step < 5) setStep(step + 1);
    else handleComplete();
  };

  const calculateTargets = () => {
    const { weight, height, age, gender, activityLevel, goal } = formData;
    
    // Mifflin-St Jeor Equation
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    const activityMultipliers = {
      Sedentary: 1.2,
      Light: 1.375,
      Moderate: 1.55,
      Active: 1.725,
      'Very Active': 1.9
    };

    const tdee = bmr * activityMultipliers[activityLevel];
    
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
    } else {
      proteinMultiplier = 1.6;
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
    const targets = calculateTargets();
    await updateProfile({
      ...formData,
      ...targets,
      streak: 1,
      createdAt: serverTimestamp()
    });
    navigate('/');
  };

  return (
    <div className="flex flex-col min-h-screen bg-white p-8">
      <div className="flex justify-between items-center mb-12">
        <div className="flex gap-2">
          {[1,2,3,4,5].map(i => (
            <div key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-8 bg-emerald-500' : 'w-4 bg-slate-100'}`} />
          ))}
        </div>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Step {step} of 5</span>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">The Basics.</h2>
            <p className="text-slate-500 mb-12 leading-relaxed italic">Tell us a bit about yourself.</p>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Your Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-50 border-none rounded-2xl p-5 text-lg font-bold focus:ring-2 focus:ring-emerald-500 transition-shadow outline-none"
                  placeholder="Enter name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Age</label>
                  <input 
                    type="number" 
                    value={formData.age}
                    onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                    className="w-full bg-slate-50 border-none rounded-2xl p-5 text-lg font-bold focus:ring-2 focus:ring-emerald-500 transition-shadow outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Gender</label>
                  <div className="flex bg-slate-50 rounded-2xl p-1">
                    <button 
                      onClick={() => setFormData({ ...formData, gender: 'male' })}
                      className={`flex-1 py-4 text-sm font-bold rounded-xl transition-all ${formData.gender === 'male' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400'}`}
                    >Male</button>
                    <button 
                      onClick={() => setFormData({ ...formData, gender: 'female' })}
                      className={`flex-1 py-4 text-sm font-bold rounded-xl transition-all ${formData.gender === 'female' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400'}`}
                    >Female</button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">Body Metrics</h2>
            <p className="text-slate-500 mb-8 leading-relaxed italic">Accurate metrics lead to accurate results.</p>
            
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-end mb-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Weight (kg)</label>
                  <span className="text-2xl font-black text-emerald-500">{formData.weight}</span>
                </div>
                <input 
                  type="range" min="30" max="150" step="0.5"
                  value={formData.weight}
                  onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between items-end mb-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Height (cm)</label>
                  <span className="text-2xl font-black text-emerald-500">{formData.height}</span>
                </div>
                <input 
                  type="range" min="100" max="220" 
                  value={formData.height}
                  onChange={e => setFormData({ ...formData, height: Number(e.target.value) })}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between items-end mb-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Weight (kg)</label>
                  <span className="text-2xl font-black text-blue-500">{formData.targetWeight}</span>
                </div>
                <input 
                  type="range" min="30" max="150" step="0.5"
                  value={formData.targetWeight}
                  onChange={e => setFormData({ ...formData, targetWeight: Number(e.target.value) })}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">Lifestyle</h2>
            <p className="text-slate-500 mb-8 leading-relaxed italic">Daily activity dictates your metabolic capacity.</p>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Activity Level</label>
                <div className="grid grid-cols-1 gap-2">
                  {(['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active'] as const).map(level => (
                    <button 
                      key={level}
                      onClick={() => setFormData({ ...formData, activityLevel: level })}
                      className={`p-4 rounded-xl text-left border-2 transition-all ${formData.activityLevel === level ? 'border-emerald-500 bg-emerald-50' : 'border-slate-50 bg-slate-50'}`}
                    >
                      <span className={`font-bold ${formData.activityLevel === level ? 'text-emerald-900' : 'text-slate-600'}`}>{level}</span>
                      <span className="ml-2 text-[10px] text-slate-400 font-medium">
                        {level === 'Sedentary' && '(Office job, little exercise)'}
                        {level === 'Light' && '(1-3 days exercise)'}
                        {level === 'Moderate' && '(3-5 days exercise)'}
                        {level === 'Active' && '(6-7 days exercise)'}
                        {level === 'Very Active' && '(Physical job + heavy exercise)'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div 
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">Preferences</h2>
            <p className="text-slate-500 mb-8 leading-relaxed italic">We tailor food suggestions based on your choice.</p>
            
            <div className="grid grid-cols-1 gap-4">
              {(['Veg', 'Non-Veg', 'Vegan'] as const).map(pref => (
                <button 
                  key={pref}
                  onClick={() => setFormData({ ...formData, dietaryPreference: pref })}
                  className={`p-6 rounded-3xl border-2 text-left transition-all ${formData.dietaryPreference === pref ? 'border-emerald-500 bg-emerald-50' : 'border-slate-50 bg-slate-50'}`}
                >
                  <p className={`font-bold ${formData.dietaryPreference === pref ? 'text-emerald-900' : 'text-slate-700'}`}>{pref}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {step === 5 && (
          <motion.div 
            key="step5"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-4">The Goal.</h2>
            <p className="text-slate-500 mb-8 leading-relaxed italic">What are we aiming for?</p>
            
            <div className="grid grid-cols-1 gap-4">
              {(['Weight Loss', 'Muscle Gain', 'Maintain', 'Lean Aesthetic'] as const).map(goal => (
                <button 
                  key={goal}
                  onClick={() => setFormData({ ...formData, goal })}
                  className={`p-6 rounded-3xl border-2 text-left transition-all ${formData.goal === goal ? 'border-emerald-500 bg-emerald-50' : 'border-slate-50 bg-slate-50'}`}
                >
                  <p className={`font-bold ${formData.goal === goal ? 'text-emerald-900' : 'text-slate-700'}`}>{goal}</p>
                </button>
              ))}
            </div>
            
            <div className="mt-8">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block text-center">Goal Timeline: {formData.timelineWeeks} Weeks</label>
              <input 
                type="range" min="4" max="24" step="1"
                value={formData.timelineWeeks}
                onChange={e => setFormData({ ...formData, timelineWeeks: Number(e.target.value) })}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-900"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={nextStep}
        className="w-full py-5 bg-slate-900 text-white rounded-3xl font-bold mt-12 shadow-xl shadow-slate-200 flex items-center justify-center gap-2 transition-transform active:scale-95"
      >
        {step === 5 ? 'Start Journey' : 'Next Step'} <ChevronRight size={20} />
      </button>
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
            <circle cx="20" cy="20" r="16" stroke="#F1F5F9" strokeWidth="4" fill="transparent" />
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
         <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1">{label}</p>
         <p className="text-sm font-black text-slate-800 leading-none">{current}g</p>
       </div>
    </div>
  );
}

function CoachStatCard({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
      <div className="text-slate-400 mb-4">{icon}</div>
      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">{label}</p>
      <p className="text-xl font-black text-slate-900">{value}</p>
    </div>
  );
}

function Coach() {
  const { profile } = useAuth();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [advice, setAdvice] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      fetchData();
    }
  }, [profile]);

  const fetchData = async () => {
    if (!profile) return;
    try {
      const q = query(
        collection(db, 'mealLogs'),
        where('userId', '==', profile.uid),
        orderBy('timestamp', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const fetched: Meal[] = [];
      snap.forEach(doc => fetched.push({ id: doc.id, ...doc.data() } as Meal));
      setMeals(fetched);

      const today = new Date();
      today.setHours(0,0,0,0);
      const todayMeals = fetched.filter(m => m.timestamp?.toDate() >= today);
      const todayTotals = {
        calories: todayMeals.reduce((acc, m) => acc + m.calories, 0),
        protein: todayMeals.reduce((acc, m) => acc + m.protein, 0),
        carbs: todayMeals.reduce((acc, m) => acc + m.carbs, 0),
        fats: todayMeals.reduce((acc, m) => acc + m.fats, 0),
      };

      const aiAdvice = await getCoachAdvice(fetched, profile, todayTotals);
      setAdvice(aiAdvice);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !profile) return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="animate-spin text-emerald-500" size={32} />
    </div>
  );

  // Calculate progress for coach
  const lastWeight = meals.length > 0 ? (profile.weight || 70) : (profile.weight || 70); // simplistic
  const targetWeight = profile.targetWeight || 65;
  const initialWeight = profile.weight || 70;
  const progressPercent = Math.min(100, Math.round((Math.abs(initialWeight - lastWeight) / Math.abs(initialWeight - targetWeight)) * 100)) || 0;

  return (
    <div className="px-6 py-8 pb-32">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">AI Coach</h1>
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Smart Nutrition Guide</p>
      </header>

      <div className="space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 rounded-[3rem] p-8 text-white relative overflow-hidden"
        >
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-emerald-500 rounded-[1.5rem] flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Sparkles size={32} />
              </div>
              <div>
                <h3 className="text-xl font-black">SnapCoach Pro</h3>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Online & Analyzing</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white/10 backdrop-blur-md rounded-[2rem] p-6 border border-white/10">
                <p className="text-lg font-bold leading-relaxed italic">
                  "{advice?.insight || "Keep logging to unlock deeper insights into your nutrition habits!"}"
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                    <TrendingUp size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Recommendation</h4>
                    <p className="text-sm font-medium">{advice?.recommendation || "Maintain your current logging streak for 3 more days."}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 mt-1">
                    <Zap size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Motivation</h4>
                    <p className="text-sm font-medium">{advice?.motivation || "You're doing great! Keep pushin'."}</p>
                  </div>
                </div>

                {advice?.warning && (
                  <div className="flex items-start gap-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                    <AlertCircle className="text-red-400 flex-shrink-0" size={20} />
                    <p className="text-xs font-bold text-red-400 italic">"{advice.warning}"</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-emerald-500/20 rounded-full blur-[100px] pointer-events-none" />
        </motion.div>

        <div className="grid grid-cols-2 gap-4">
          <CoachStatCard label="Goal Progress" value={`${progressPercent}%`} icon={<Target size={20} />} />
          <CoachStatCard label="Meals Logged" value={`${meals.length}`} icon={<Flame size={20} />} />
        </div>
        
        <button 
          onClick={fetchData}
          className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
        >
          <RotateCcw size={16} /> Refresh Analysis
        </button>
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
  const { profile, updateProfile, logout, user } = useAuth();
  const [newWeight, setNewWeight] = useState(0);

  if (!profile) return null;

  const recalculateTargets = (newWeight: number, newGoal: string) => {
    // Mifflin-St Jeor Equation
    let bmr = (10 * newWeight) + (6.25 * (profile.height || 175)) - (5 * (profile.age || 25));
    bmr = profile.gender === 'male' ? bmr + 5 : bmr - 161;

    const activityMultipliers = {
      Sedentary: 1.2,
      Light: 1.375,
      Moderate: 1.55,
      Active: 1.725,
      'Very Active': 1.9
    };

    const multiplier = activityMultipliers[profile.activityLevel || 'Moderate'] || 1.55;
    const tdee = bmr * multiplier;
    
    let targetCalories = tdee;
    let proteinMultiplier = 1.5;

    if (newGoal === 'Weight Loss') {
      targetCalories -= 500;
      proteinMultiplier = 2.0;
    } else if (newGoal === 'Muscle Gain') {
      targetCalories += 300;
      proteinMultiplier = 2.0;
    } else if (newGoal === 'Lean Aesthetic') {
      targetCalories -= 200;
      proteinMultiplier = 2.2;
    } else {
      proteinMultiplier = 1.6;
    }

    const targetProtein = newWeight * proteinMultiplier;
    const targetFats = (targetCalories * 0.25) / 9;
    const targetCarbs = (targetCalories - (targetProtein * 4) - (targetFats * 9)) / 4;

    return {
      targetCalories: Math.round(targetCalories),
      targetProtein: Math.round(targetProtein),
      targetCarbs: Math.round(targetCarbs),
      targetFats: Math.round(targetFats)
    };
  };

  const handleUpdateWeight = async () => {
    if (!newWeight) return;
    const targets = recalculateTargets(newWeight, profile.goal || 'Maintain');
    await updateProfile({ weight: newWeight, ...targets });
    await addDoc(collection(db, `users/${user?.uid}/weightHistory`), {
      weight: newWeight,
      timestamp: serverTimestamp()
    });
    setNewWeight(0);
  };

  const handleUpdateGoal = async (goal: string) => {
    const targets = recalculateTargets(profile.weight || 70, goal);
    await updateProfile({ goal: goal as any, ...targets });
  };

  return (
    <div className="p-8 pb-32">
      <h2 className="text-3xl font-black mb-8 tracking-tight text-slate-900">Profile Settings</h2>
      
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <p className="text-[10px] text-slate-400 mb-4 uppercase font-black tracking-widest">Dietary Preference</p>
          <div className="flex gap-2">
            {(['Veg', 'Non-Veg', 'Vegan'] as const).map(pref => (
              <button
                key={pref}
                onClick={() => updateProfile({ dietaryPreference: pref })}
                className={`flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${profile.dietaryPreference === pref ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
              >
                {pref}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <p className="text-[10px] text-slate-400 mb-4 uppercase font-black tracking-widest">Fitness Goal</p>
          <div className="grid grid-cols-2 gap-2">
            {(['Weight Loss', 'Muscle Gain', 'Maintain', 'Lean Aesthetic'] as const).map(goal => (
              <button
                key={goal}
                onClick={() => handleUpdateGoal(goal)}
                className={`py-3 px-4 rounded-2xl font-bold text-xs transition-all ${profile.goal === goal ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
              >
                {goal}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <p className="text-[10px] text-slate-400 mb-4 uppercase font-black tracking-widest">Update Weight</p>
          <div className="flex gap-3">
            <input 
              type="number"
              placeholder={`${profile.weight} kg`}
              onChange={(e) => setNewWeight(Number(e.target.value))}
              className="flex-1 bg-slate-50 border-none rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-slate-900 transition-all"
            />
            <button 
              onClick={handleUpdateWeight}
              className="px-6 bg-slate-900 text-white rounded-2xl font-bold text-sm"
            >Update</button>
          </div>
        </div>

        <div className="bg-slate-50 p-6 rounded-[2.5rem] flex items-center justify-between">
           <div>
              <p className="text-xs font-bold text-slate-900">{profile.name}</p>
              <p className="text-[10px] text-slate-400 font-medium">{profile.email}</p>
           </div>
           <button 
             onClick={logout}
             className="px-6 py-3 bg-red-50 text-red-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-colors"
           >Logout</button>
        </div>
      </div>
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
  if (!profile) return <Onboarding />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/coach" element={<Coach />} />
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
