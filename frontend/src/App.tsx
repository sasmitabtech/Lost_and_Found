import React, { useState, useEffect } from "react";
import { 
  HashRouter as Router, 
  Routes, 
  Route, 
  Link, 
  Navigate, 
  useNavigate,
  useSearchParams
} from "react-router-dom";
import { 
  Search, Bell, PlusCircle, LogOut, CheckCircle, XCircle, Clock,
  Shield, Activity, FileText, Upload, MapPin,
  Layers, Home, ClipboardList, Award, ChevronRight, BarChart2
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

import { 
  authService, itemService, claimService, userService, metadataService, analyticsService, reportService 
} from "./services/api";

// --- Theme Utility ---
const applyTheme = (isDark: boolean) => {
  if (isDark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
};

// --- Toast System ---
interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

// --- App Root Component ---
export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" || "light";
    setTheme(savedTheme);
    applyTheme(savedTheme === "dark");

    // Fetch user if token exists
    const token = localStorage.getItem("access_token");
    if (token) {
      authService.getMe()
        .then((user) => setCurrentUser(user))
        .catch(() => {
          localStorage.removeItem("access_token");
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);
    applyTheme(nextTheme === "dark");
  };

  const handleLogin = async (email: string, pass: string) => {
    try {
      const data = await authService.login(email, pass);
      setCurrentUser(data.user);
      showToast(`Welcome back, ${data.user.full_name}!`);
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Login failed. Please verify credentials.", "error");
    }
  };

  const handleRegister = async (fullName: string, email: string, pass: string, role: string) => {
    try {
      await authService.register({ email, password: pass, full_name: fullName, role });
      showToast("Registration successful! You can now log in.");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Registration failed.", "error");
    }
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    showToast("Successfully logged out.");
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-slate-600 dark:text-slate-400 font-medium">Loading Christ Deemed to be University Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-[#F6F8FC] text-[#10243E] flex relative">
        
        {/* Toast Container */}
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div 
              key={t.id} 
              className={`p-4 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-3 animate-slide-in backdrop-blur-md ${
                t.type === "success" ? "bg-green-500/10 border-green-500/30 text-green-600 dark:text-green-400" :
                t.type === "error" ? "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400" :
                "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400"
              }`}
            >
              {t.type === "success" ? <CheckCircle size={18} /> : t.type === "error" ? <XCircle size={18} /> : <Clock size={18} />}
              {t.message}
            </div>
          ))}
        </div>

        {currentUser ? (
          <div className="flex w-full">
            {/* Sidebar */}
            <Sidebar user={currentUser} logout={handleLogout} theme={theme} toggleTheme={toggleTheme} />
            
            {/* Main Application Area */}
            <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
              <Header user={currentUser} />
              <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" />} />
                  <Route path="/dashboard" element={<Dashboard user={currentUser} showToast={showToast} />} />
                  <Route path="/browse" element={<BrowseItems user={currentUser} showToast={showToast} />} />
                  <Route path="/report" element={<ReportForm user={currentUser} showToast={showToast} />} />
                  <Route path="/my-reports" element={
                    ["student", "faculty"].includes(currentUser.role)
                      ? <MyReports showToast={showToast} />
                      : <Navigate to="/dashboard" />
                  } />
                  <Route path="/claims" element={
                    ["student", "faculty"].includes(currentUser.role)
                      ? <ClaimsList user={currentUser} showToast={showToast} />
                      : <Navigate to="/dashboard" />
                  } />
                  
                  {/* Coordinator & Admin Routes */}
                  <Route path="/verify-claims" element={
                    ["coordinator", "admin"].includes(currentUser.role)
                      ? <VerifyClaims user={currentUser} showToast={showToast} />
                      : <Navigate to="/dashboard" />
                  } />
                  
                  {/* Admin Only Routes */}
                  <Route path="/admin" element={
                    currentUser.role === "admin" ? <AdminPanel user={currentUser} showToast={showToast} /> : <Navigate to="/dashboard" />
                  } />
                </Routes>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col">
            <LandingNavbar toggleTheme={toggleTheme} theme={theme} />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage onLogin={handleLogin} onRegister={handleRegister} />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </div>
        )}
      </div>
    </Router>
  );
}

// --- Header Component ---
function Header({ user }: { user: any }) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const data = await userService.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await userService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <header className="sticky top-0 z-30 h-[72px] bg-white border-b border-[#E2E8F0] px-4 md:px-8 flex items-center justify-between">
      <div>
        <h1 className="text-lg md:text-xl font-bold tracking-tight text-[#10243E]">Campus Portal</h1>
        <p className="text-xs text-[#64748B] hidden sm:block">CHRIST (Deemed to be University)</p>
      </div>
      <Link to="/browse" className="hidden md:flex w-full max-w-md mx-8 h-10 bg-[#F6F8FC] border border-[#E2E8F0] rounded-[10px] px-3 items-center gap-2 text-[#64748B] hover:border-[#174A8B]">
          <Search size={16} />
          <span className="text-sm">Search reports and items</span>
      </Link>
      <div className="flex items-center gap-4 relative">
        <button 
          onClick={() => setShowNotifications(!showNotifications)}
          className="relative p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-indigo-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifications && (
          <div className="absolute right-0 top-12 w-80 max-h-96 overflow-y-auto glass-card border dark:border-slate-800 rounded-xl shadow-2xl z-50 p-4 flex flex-col gap-2">
            <h3 className="font-semibold border-b pb-2 dark:border-slate-800 flex justify-between items-center text-slate-900 dark:text-white">
              Notifications
              {unreadCount > 0 && <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{unreadCount} unread</span>}
            </h3>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  onClick={() => handleMarkAsRead(n.id)}
                  className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                    n.is_read 
                      ? "bg-slate-100/50 dark:bg-slate-800/50 border-transparent opacity-70" 
                      : "bg-indigo-50/70 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900"
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{n.message}</p>
                  <span className="text-[10px] text-slate-400 block mt-2">{new Date(n.created_at).toLocaleDateString()}</span>
                </div>
              ))
            )}
          </div>
        )}

        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-sm">
            {user.full_name.charAt(0)}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{user.full_name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

// --- Sidebar Navigation ---
function Sidebar({ user, logout, theme, toggleTheme }: { user: any; logout: () => void; theme: string; toggleTheme: () => void }) {
  const memberRoles = ["student", "faculty"];
  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: Home, roles: ["student", "faculty", "coordinator", "admin"] },
    { label: "Browse Items", path: "/browse", icon: Search, roles: ["student", "faculty", "coordinator", "admin"] },
    { label: "Report Lost Item", path: "/report", icon: PlusCircle, roles: ["student", "faculty", "coordinator", "admin"] },
    { label: "Report Found Item", path: "/report", icon: PlusCircle, roles: ["student", "faculty", "coordinator", "admin"] },
    { label: "My Reports", path: "/my-reports", icon: FileText, roles: memberRoles },
    { label: "My Claims", path: "/claims", icon: ClipboardList, roles: memberRoles },
    { label: "Verify Claims", path: "/verify-claims", icon: Shield, roles: ["coordinator", "admin"] },
    { label: "Admin Console", path: "/admin", icon: Layers, roles: ["admin"] }
  ];

  return (
    <>
    <aside className="hidden lg:flex w-[260px] shrink-0 min-h-screen bg-[#0B2343] flex-col justify-between p-5">
      <div>
        <Link to="/dashboard" className="flex items-center gap-3 px-2 pb-6 border-b border-white/10">
          <div className="w-10 h-10 rounded-full border border-[#C5A059] bg-white text-[#0B2343] flex items-center justify-center font-bold">C</div>
          <div className="text-white">
            <p className="text-sm font-bold">CHRIST Lost &amp; Found</p>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">{user.role} portal</p>
          </div>
        </Link>
        <nav className="mt-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Main</p>
          {navItems.filter(item => item.roles.includes(user.role)).map((item) => (
            <Link key={item.label} to={item.path} className="gold-accent flex items-center gap-3 px-3 py-3 rounded-[8px] text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors">
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <button onClick={logout} className="flex items-center gap-3 px-3 py-3 rounded-[8px] text-sm font-semibold text-red-200 hover:bg-red-500/10 transition-colors">
        <LogOut size={18} /> Logout
      </button>
    </aside>
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 h-16 bg-white border-t border-[#E2E8F0] flex items-center justify-around px-2">
      <Link to="/dashboard" className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#174A8B]"><Home size={19} />Dashboard</Link>
      <Link to="/browse" className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#64748B]"><Search size={19} />Browse</Link>
      <Link to="/report" className="w-12 h-12 -mt-5 rounded-full bg-[#174A8B] text-white flex items-center justify-center shadow-lg" aria-label="Report an item"><PlusCircle size={24} /></Link>
      {memberRoles.includes(user.role)
        ? <Link to="/claims" className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#64748B]"><ClipboardList size={19} />Claims</Link>
        : <Link to="/verify-claims" className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#64748B]"><Shield size={19} />Claims</Link>}
      <button onClick={logout} className="flex flex-col items-center gap-1 text-[10px] font-bold text-[#64748B]"><LogOut size={19} />Logout</button>
    </nav>
    </>
  );
}

// --- Landing Page Layout ---
function LandingNavbar({ toggleTheme, theme }: { toggleTheme: () => void; theme: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40">
      <div className="bg-[#0B2343] text-white px-4 md:px-10 py-2 text-[11px] md:text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <span className="font-semibold">CHRIST (Deemed to be University)</span>
          <div className="hidden md:flex items-center gap-5 text-slate-200">
            <button type="button" className="hover:text-white">Student Support</button>
            <button type="button" className="hover:text-white">Help Centre</button>
            <button type="button" className="hover:text-white">Contact</button>
            <button type="button" aria-label="Accessibility options" className="hover:text-white">Accessibility</button>
          </div>
        </div>
      </div>
      <nav className="bg-white border-b border-[#E2E8F0] px-4 md:px-10">
        <div className="max-w-7xl mx-auto h-[76px] flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full border-2 border-[#C5A059] bg-[#0B2343] text-white flex items-center justify-center font-bold text-sm">
              C
            </div>
            <div>
              <p className="font-bold text-[#10243E] leading-tight">CHRIST Lost &amp; Found</p>
              <p className="text-[11px] text-[#64748B] uppercase tracking-[0.16em] mt-0.5">Campus Services</p>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#475569]">
            <Link to="/" className="text-[#174A8B]">Home</Link>
            <a href="#how-it-works" className="hover:text-[#174A8B]">How It Works</a>
            <Link to="/login" className="hover:text-[#174A8B]">Browse Items</Link>
            <a href="#about" className="hover:text-[#174A8B]">About</a>
            <a href="#faq" className="hover:text-[#174A8B]">FAQ</a>
            <a href="#contact" className="hover:text-[#174A8B]">Contact</a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className="px-4 py-2.5 text-sm font-bold text-[#174A8B]">Login</Link>
            <Link to="/login" className="px-5 py-2.5 rounded-[10px] bg-[#174A8B] hover:bg-[#0B2343] text-white text-sm font-bold transition-colors">
              Register
            </Link>
          </div>

          <button type="button" onClick={() => setOpen(!open)} className="md:hidden p-2 border border-[#E2E8F0] rounded-[10px]" aria-expanded={open} aria-label="Toggle navigation">
            <Layers size={20} />
          </button>
        </div>
        {open && (
          <div className="md:hidden border-t border-[#E2E8F0] py-3 flex flex-col gap-1 text-sm font-semibold">
            <Link onClick={() => setOpen(false)} to="/" className="px-3 py-3">Home</Link>
            <a onClick={() => setOpen(false)} href="#how-it-works" className="px-3 py-3">How It Works</a>
            <Link onClick={() => setOpen(false)} to="/login" className="px-3 py-3">Browse Items</Link>
            <Link onClick={() => setOpen(false)} to="/login" className="px-3 py-3 text-[#174A8B]">Login / Register</Link>
          </div>
        )}
      </nav>
    </header>
  );
}

function LandingPage() {
  const [stats, setStats] = useState({ lost_items: 0, found_items: 0, recovered_items: 0, active_listings: 0 });
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    analyticsService.getPublicStats()
      .then(setStats)
      .catch(() => undefined);
  }, []);

  return (
    <main className="bg-[#F6F8FC]">
      <section className="navy-pattern min-h-[560px] flex items-center">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-16 grid lg:grid-cols-[1.15fr_.85fr] gap-10 items-center w-full">
          <div className="text-white max-w-3xl">
            <p className="text-[#DCC58F] text-sm font-bold tracking-[0.18em] uppercase mb-5">CHRIST (Deemed to be University)</p>
            <h1 className="institutional-heading text-5xl md:text-7xl leading-[1.05] mb-6">
              Lost Something?<br />Let's Find It Together.
            </h1>
            <p className="text-lg md:text-xl text-slate-200 max-w-2xl leading-8 mb-8">
              A secure campus platform to report, discover and recover lost belongings within the CHRIST University community.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/login" className="min-h-12 px-6 py-3.5 rounded-[10px] bg-[#C5A059] hover:bg-[#B18E47] text-[#0B2343] font-bold text-center transition-colors">
                Report Lost Item
              </Link>
              <Link to="/login" className="min-h-12 px-6 py-3.5 rounded-[10px] border border-white/60 hover:bg-white hover:text-[#0B2343] text-white font-bold text-center transition-colors">
                Report Found Item
              </Link>
            </div>
            <Link to="/login" className="inline-flex items-center gap-2 mt-5 text-sm font-semibold text-slate-200 hover:text-white">
              Browse Recently Reported Items <ChevronRight size={16} />
            </Link>
          </div>

          <div className="hidden lg:block">
            <div className="ml-auto w-[420px] rounded-[16px] border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
              <div className="flex items-center gap-3 border-b border-white/15 pb-5">
                <div className="w-12 h-12 rounded-full bg-[#C5A059] text-[#0B2343] flex items-center justify-center font-bold">C</div>
                <div>
                  <p className="text-white font-bold">CampusFind</p>
                  <p className="text-xs text-slate-300">Student Developed Prototype</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-5">
                {[
                  ["Verified", "University accounts"],
                  ["Reviewed", "Administrator claims"],
                  ["Private", "Confidential evidence"],
                  ["Secure", "Controlled handover"],
                ].map(([title, text]) => (
                  <div key={title} className="rounded-[12px] bg-white/10 border border-white/10 p-4">
                    <Shield size={18} className="text-[#DCC58F] mb-3" />
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="text-xs text-slate-300 mt-1">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative -mt-8 px-6 md:px-10">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {([
            { label: "Lost Items Reported", value: stats.lost_items, Icon: Search },
            { label: "Found Items Reported", value: stats.found_items, Icon: Award },
            { label: "Successfully Recovered", value: stats.recovered_items, Icon: CheckCircle },
            { label: "Active Reports", value: stats.active_listings, Icon: Activity },
          ] as const).map(({ label, value, Icon }) => (
            <div key={label} className="bg-white border border-[#E2E8F0] rounded-[14px] p-5 md:p-6 shadow-[0_10px_30px_rgba(11,35,67,.08)]">
              <Icon size={20} className="text-[#174A8B] mb-4" />
              <p className="text-2xl md:text-3xl font-extrabold text-[#10243E]">{value}</p>
              <p className="text-xs md:text-sm text-[#64748B] mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="max-w-7xl mx-auto px-6 md:px-10 py-20">
        <div className="text-center mb-12">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#174A8B] mb-3">A Clear Process</p>
          <h2 className="institutional-heading text-3xl md:text-4xl text-[#10243E]">How It Works</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {([
            { number: "01", title: "Report", text: "Submit information about a lost or found belonging.", Icon: PlusCircle },
            { number: "02", title: "Discover", text: "Browse listings and receive potential matches.", Icon: Search },
            { number: "03", title: "Verify", text: "Submit ownership evidence for administrator review.", Icon: Shield },
            { number: "04", title: "Recover", text: "Collect the verified item from the designated office.", Icon: CheckCircle },
          ] as const).map(({ number, title, text, Icon }) => (
            <div key={title} className="card border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="institutional-heading text-2xl text-[#C5A059]">{number}</span>
                <Icon size={22} className="text-[#174A8B]" />
              </div>
              <h3 className="font-bold text-lg text-[#10243E] mb-2">{title}</h3>
              <p className="text-sm text-[#64748B] leading-6">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="bg-white border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-16">
          <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-10 items-center">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#174A8B] mb-3">Browse Categories</p>
              <h2 className="institutional-heading text-3xl text-[#10243E]">Find Items Faster</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {["Electronics","ID Cards","Wallets","Books","Keys","Bags","Documents","Accessories","Clothing","Water Bottles","Jewellery","Others"].map((category) => (
                <Link key={category} to="/login" className="border border-[#E2E8F0] rounded-[12px] px-4 py-4 text-sm font-semibold text-[#475569] hover:border-[#174A8B] hover:text-[#174A8B] bg-[#F6F8FC] text-center">
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="max-w-4xl mx-auto px-6 md:px-10 py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#174A8B] mb-3">Frequently Asked Questions</p>
          <h2 className="institutional-heading text-3xl text-[#10243E]">Need Help?</h2>
        </div>
        <div className="space-y-3">
          {[
            ["Who can use CampusFind?", "Registered students and authorised university staff can use the portal."],
            ["How are ownership claims approved?", "Administrators review submitted evidence and supporting documents before approval."],
            ["Can I report an item before logging in?", "You must sign in using a registered university account before submitting reports or claims."],
          ].map(([question, answer], index) => (
            <div key={question} className="border border-[#E2E8F0] rounded-[12px] bg-white overflow-hidden">
              <button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="w-full min-h-14 px-5 flex items-center justify-between text-left font-bold text-sm text-[#10243E]" aria-expanded={openFaq === index}>
                {question}
                <ChevronRight size={18} className={`transition-transform ${openFaq === index ? "rotate-90" : ""}`} />
              </button>
              {openFaq === index && <p className="px-5 pb-5 text-sm text-[#64748B] leading-6">{answer}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer id="contact" className="bg-[#0B2343] text-white">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-12 grid md:grid-cols-4 gap-8">
          <div>
            <p className="font-bold text-lg">CHRIST Lost &amp; Found</p>
            <p className="text-sm text-slate-300 mt-3 leading-6">Reconnecting People with Their Belongings.</p>
            <p className="text-xs text-slate-400 mt-5">Student-developed prototype. Official university approval pending.</p>
          </div>
          <div>
            <p className="font-bold mb-3">Portal</p>
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <Link to="/login">Browse Items</Link><Link to="/login">Report an Item</Link><Link to="/login">Track a Claim</Link>
            </div>
          </div>
          <div>
            <p className="font-bold mb-3">Support</p>
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <a href="#faq">Help Centre</a><a href="#faq">Privacy</a><a href="#faq">Terms of Use</a>
            </div>
          </div>
          <div>
            <p className="font-bold mb-3">CHRIST University</p>
            <p className="text-sm text-slate-300">Lost &amp; Found student service portal.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

// --- Auth Page (Login / Register) ---
function AuthPage({ onLogin, onRegister }: { onLogin: (email: string, pass: string) => Promise<void>; onRegister: (fullName: string, email: string, pass: string, role: string) => Promise<void> }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      await onRegister(fullName, email, password, "student");
      setIsRegister(false);
    } else {
      await onLogin(email, password);
      navigate("/dashboard");
    }
  };

  return (
    <main className="flex-1 min-h-[calc(100vh-140px)] grid lg:grid-cols-2 bg-white">
      <section className="navy-pattern hidden lg:flex flex-col justify-between p-12 xl:p-16 text-white">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full border-2 border-[#C5A059] bg-white text-[#0B2343] flex items-center justify-center font-bold">C</div>
          <div>
            <p className="font-bold">CHRIST Lost &amp; Found</p>
            <p className="text-xs text-slate-300 mt-1">CHRIST (Deemed to be University)</p>
          </div>
        </Link>
        <div className="max-w-xl">
          <p className="text-[#DCC58F] text-xs uppercase tracking-[0.18em] font-bold mb-5">Campus Service Portal</p>
          <h1 className="institutional-heading text-5xl leading-tight">Reconnecting People with Their Belongings.</h1>
          <p className="text-slate-300 mt-6 leading-8">
            A secure, administrator-reviewed platform for reporting, discovering and recovering belongings across campus.
          </p>
        </div>
        <p className="text-xs text-slate-400">Student-developed prototype — official university approval pending.</p>
      </section>

      <section className="flex items-center justify-center px-5 sm:px-10 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#174A8B] mb-3">{isRegister ? "Create Account" : "Secure Account Access"}</p>
            <h2 className="institutional-heading text-4xl text-[#10243E]">{isRegister ? "Student Registration" : "Welcome Back"}</h2>
            <p className="text-sm text-[#64748B] mt-3">
              {isRegister ? "Create an account using your registered university email address." : "Sign in using your registered university email address."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label className="block text-sm font-bold text-[#10243E] mb-2">Full name</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Enter your full name"
                  className="w-full h-12 px-4 border border-[#CBD5E1] rounded-[10px] outline-none focus:border-[#174A8B] focus:ring-2 focus:ring-[#174A8B]/10" />
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-[#10243E] mb-2">College email address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@christuniversity.in"
                className="w-full h-12 px-4 border border-[#CBD5E1] rounded-[10px] outline-none focus:border-[#174A8B] focus:ring-2 focus:ring-[#174A8B]/10" />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#10243E] mb-2">Password</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter your password"
                  className="w-full h-12 px-4 pr-12 border border-[#CBD5E1] rounded-[10px] outline-none focus:border-[#174A8B] focus:ring-2 focus:ring-[#174A8B]/10" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#64748B]" aria-label="Show or hide password">
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
            {!isRegister && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <label className="flex items-center gap-2 text-[#475569]">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-[#174A8B]" />
                  Remember me
                </label>
                <button type="button" className="font-bold text-[#174A8B]">Forgot password?</button>
              </div>
            )}
            <button type="submit" className="w-full h-12 rounded-[10px] bg-[#174A8B] hover:bg-[#0B2343] text-white font-bold transition-colors">
              {isRegister ? "Create Account" : "Login"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#64748B]">
            {isRegister ? "Already have an account?" : "New to the portal?"}{" "}
            <button type="button" onClick={() => setIsRegister(!isRegister)} className="font-bold text-[#174A8B]">
              {isRegister ? "Login" : "Create account"}
            </button>
          </div>
          {!isRegister && (
            <div className="mt-5 border-t border-[#E2E8F0] pt-5 text-center">
              <button type="button" className="text-sm font-semibold text-[#475569]">Separate administrator login</button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

// --- Dashboard Component (Dynamically renders based on role) ---
function Dashboard({ user, showToast }: { user: any; showToast: any }) {
  const [stats, setStats] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [recentClaims, setRecentClaims] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const isMember = ["student", "faculty"].includes(user.role);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      if (isMember) {
        const [statsRes, reportsRes, claimsRes] = await Promise.all([
          analyticsService.getMyStats(),
          itemService.getMyItems(),
          claimService.getClaims(),
        ]);
        setStats(statsRes);
        setRecentReports(reportsRes.slice(0, 4));
        setRecentClaims(claimsRes.slice(0, 4));
        return;
      }

      const statsRes = await analyticsService.getStats();
      const chartRes = await analyticsService.getMonthlyChart();
      const categoryRes = await analyticsService.getCategoryChart();

      setStats(statsRes);
      setChartData(chartRes);
      setCategoryData(categoryRes);
    } catch (err) {
      console.error(err);
      showToast("Error loading analytics data.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    try {
      showToast("Generating PDF report...", "info");
      await reportService.downloadPdfReport();
      showToast("Report downloaded successfully!");
    } catch (err) {
      showToast("Could not download report.", "error");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 skeleton rounded-lg"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 skeleton rounded-2xl"></div>
          ))}
        </div>
        <div className="h-96 skeleton rounded-2xl"></div>
      </div>
    );
  }

  const COLORS = ['#174A8B', '#C5A059', '#15803D', '#D97706', '#64748B', '#DC2626'];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="institutional-heading text-3xl md:text-4xl text-[#10243E]">
            Welcome back, {user.full_name?.split(" ")[0] || "Student"}!
          </h2>
          <p className="text-sm text-[#64748B] mt-2">
            Manage your reports, track claims and discover matching items across campus.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/report" className="px-4 py-2.5 rounded-[10px] border border-[#CBD5E1] bg-white text-[#174A8B] text-sm font-bold">Report Lost</Link>
          <Link to="/report" className="px-4 py-2.5 rounded-[10px] bg-[#174A8B] text-white text-sm font-bold">Report Found</Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-2xl border dark:border-slate-800 shadow-md hover:-translate-y-1 transition-all duration-300">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{isMember ? "My Reports" : "Total Lost Items"}</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{isMember ? stats.my_reports : stats.lost_items}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl border dark:border-slate-800 shadow-md hover:-translate-y-1 transition-all duration-300">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{isMember ? "My Claims" : "Total Found Items"}</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{isMember ? stats.my_claims : stats.found_items}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl border dark:border-slate-800 shadow-md hover:-translate-y-1 transition-all duration-300">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{isMember ? "Claims In Progress" : "Total Claims"}</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{isMember ? stats.pending_claims : stats.claim_requests}</p>
        </div>
        <div className="glass-card p-6 rounded-2xl border dark:border-slate-800 shadow-md hover:-translate-y-1 transition-all duration-300">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{isMember ? "My Items Returned" : "Successfully Returned"}</p>
          <p className="text-3xl font-extrabold text-green-600 dark:text-green-400 mt-2">{stats.items_returned}</p>
        </div>
      </div>

      {/* Admin stats */}
      {!isMember && user.role === "admin" && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 bg-slate-100 dark:bg-slate-900/50 p-6 rounded-2xl border dark:border-slate-800">
          <div>
            <span className="text-xs text-slate-500 uppercase tracking-wider block">Total Users</span>
            <span className="text-2xl font-bold dark:text-white">{stats.total_users}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 uppercase tracking-wider block">Active Students</span>
            <span className="text-2xl font-bold dark:text-white">{stats.active_students}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 uppercase tracking-wider block">Coordinators</span>
            <span className="text-2xl font-bold dark:text-white">{stats.coordinators}</span>
          </div>
        </div>
      )}

      {isMember && (
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="glass-card p-6 rounded-3xl border dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-950 dark:text-white">Recent Reports</h3>
              <Link to="/my-reports" className="text-xs font-semibold text-indigo-600">View all</Link>
            </div>
            {recentReports.length === 0 ? (
              <p className="text-sm text-slate-500">You haven’t submitted a report yet.</p>
            ) : recentReports.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 border-t dark:border-slate-800 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.category.name} · {new Date(item.event_date).toLocaleDateString()}</p>
                </div>
                <span className="text-[10px] uppercase font-bold text-slate-500">{item.status.replace(/_/g, " ")}</span>
              </div>
            ))}
          </section>
          <section className="glass-card p-6 rounded-3xl border dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-950 dark:text-white">Recent Claims</h3>
              <Link to="/claims" className="text-xs font-semibold text-indigo-600">Track claims</Link>
            </div>
            {recentClaims.length === 0 ? (
              <p className="text-sm text-slate-500">You haven’t submitted a claim yet.</p>
            ) : recentClaims.map((claim) => (
              <div key={claim.id} className="flex items-center justify-between gap-3 border-t dark:border-slate-800 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate dark:text-white">{claim.item.title}</p>
                  <p className="text-xs text-slate-500">Submitted {new Date(claim.created_at).toLocaleDateString()}</p>
                </div>
                <span className="text-[10px] uppercase font-bold text-slate-500">{claim.status.replace(/_/g, " ")}</span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Visual Analytics */}
      {!isMember && <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6 rounded-3xl border dark:border-slate-800 min-h-[300px]">
          <h3 className="font-bold text-slate-950 dark:text-white mb-6 flex items-center gap-2">
            <BarChart2 size={18} className="text-indigo-600" /> Monthly Item Submissions
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(100,116,139,0.1)" />
                <XAxis dataKey="name" stroke="rgba(100,116,139,0.5)" fontSize={11} />
                <YAxis stroke="rgba(100,116,139,0.5)" fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Items" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl border dark:border-slate-800">
          <h3 className="font-bold text-slate-950 dark:text-white mb-6 flex items-center gap-2">
            <Layers size={18} className="text-indigo-600" /> Category Distribution
          </h3>
          <div className="h-64 flex justify-center items-center">
            {categoryData.length === 0 ? (
              <p className="text-xs text-slate-500">No category statistics available.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>}
    </div>
  );
}

function MyReports({ showToast }: { showToast: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = () => itemService.getMyItems()
    .then(setItems)
    .catch(() => showToast("Could not load your reports.", "error"))
    .finally(() => setLoading(false));

  useEffect(() => {
    loadItems();
  }, []);

  const handleWithdraw = async (itemId: number) => {
    if (!window.confirm("Withdraw this pending report?")) return;
    try {
      await itemService.deleteItem(itemId);
      showToast("Report withdrawn.", "success");
      setLoading(true);
      loadItems();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Could not withdraw the report.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">My Reports</h2>
          <p className="text-sm text-slate-500 mt-1">Track review and return status for items you reported.</p>
        </div>
        <Link to="/report" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white">Report an item</Link>
      </div>
      {loading ? <div className="h-64 skeleton rounded-2xl" /> : items.length === 0 ? (
        <div className="glass-card rounded-3xl border p-12 text-center dark:border-slate-800">
          <FileText size={36} className="mx-auto text-slate-400 mb-3" />
          <p className="font-semibold dark:text-white">No reports yet</p>
          <p className="text-sm text-slate-500 mt-1">Reports you submit will appear here, including items pending review.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="glass-card rounded-2xl border p-5 dark:border-slate-800">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.category.name} · {item.building.name} · {new Date(item.event_date).toLocaleDateString()}</p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.description}</p>
                </div>
                <div className="flex items-center gap-2 self-start">
                  <span className="rounded-full border px-3 py-1 text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                    {item.status.replace(/_/g, " ")}
                  </span>
                  {item.status === "pending_review" && (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(item.id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Browse / Search Items ---
function BrowseItems({ user, showToast }: { user: any; showToast: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [buildingFilter, setBuildingFilter] = useState("");
  
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [matches, setMatches] = useState<any[]>([]);
  
  // Claim fields
  const [claimDescription, setClaimDescription] = useState("");
  const [claimFeatures, setClaimFeatures] = useState("");
  const [claimInside, setClaimInside] = useState("");
  const [claimLostDate, setClaimLostDate] = useState("");
  const [claimLostLocation, setClaimLostLocation] = useState("");
  const [claimContact, setClaimContact] = useState("");
  const [claimEvidenceFiles, setClaimEvidenceFiles] = useState<File[]>([]);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    loadMetadata();
    loadItems();
  }, []);

  const loadMetadata = async () => {
    try {
      const cats = await metadataService.getCategories();
      const blds = await metadataService.getBuildings();
      setCategories(cats);
      setBuildings(blds);
    } catch (err) {
      showToast("Could not load browse filters.", "error");
    }
  };

  const loadItems = async () => {
    try {
      setLoading(true);
      const data = await itemService.getItems({
        q: search,
        status: statusFilter,
        category_id: categoryFilter ? Number(categoryFilter) : undefined,
        building_id: buildingFilter ? Number(buildingFilter) : undefined
      });
      setItems(data);
    } catch (err) {
      showToast("Error loading items.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadItems();
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setBuildingFilter("");
    setSelectedItem(null);
    setItems([]);
    setLoading(true);
    itemService.getItems({})
      .then(setItems)
      .catch(() => showToast("Error loading items.", "error"))
      .finally(() => setLoading(false));
  };

  const handleSelectItem = async (item: any) => {
    setSelectedItem(item);
    setMatches([]);
    // If lost/found, check matches dynamically!
    try {
      const matchRes = await itemService.getMatches(item.id);
      setMatches(matchRes);
    } catch (err) {
      showToast("Could not load possible item matches.", "error");
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    
    try {
      setSubmittingClaim(true);
      const claim = await claimService.createClaim(selectedItem.id, {
        description: claimDescription,
        unique_features: claimFeatures,
        what_was_inside: claimInside || null,
        lost_date: claimLostDate || null,
        lost_location: claimLostLocation || null,
        contact_number: claimContact || null,
      });
      const evidenceUploadErrors: string[] = [];
      for (const file of claimEvidenceFiles) {
        try {
          await claimService.uploadEvidence(claim.id, file);
        } catch (uploadError: any) {
          evidenceUploadErrors.push(`${file.name}: ${uploadError.response?.data?.detail || "upload failed"}`);
        }
      }
      showToast(
        evidenceUploadErrors.length > 0
          ? `Claim submitted. Evidence issue: ${evidenceUploadErrors.join("; ")}. Retry from My Claims.`
          : "Claim and ownership evidence submitted successfully!",
        evidenceUploadErrors.length > 0 ? "error" : "success",
      );
      setShowClaimModal(false);
      setSelectedItem(null);
      loadItems();
      
      // Reset claim form state variables
      setClaimDescription("");
      setClaimFeatures("");
      setClaimInside("");
      setClaimLostDate("");
      setClaimLostLocation("");
      setClaimContact("");
      setClaimEvidenceFiles([]);
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Could not submit claim.", "error");
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleClaimEvidenceSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 5) {
      showToast("Select up to five evidence files.", "error");
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      showToast("Each evidence file must be 5 MB or smaller.", "error");
      setClaimEvidenceFiles(files.filter((file) => file.size <= 5 * 1024 * 1024).slice(0, 5));
      e.target.value = "";
      return;
    }
    setClaimEvidenceFiles(files.slice(0, 5));
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Browse Catalog
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search and filter all lost, found, and available campus items
        </p>
      </div>

      {/* Advanced Filters */}
      <form onSubmit={handleSearchSubmit} className="glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-3.5 text-slate-400" size={18} />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by keywords, brand, color..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
            />
          </div>
          <button 
            type="submit"
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-all"
          >
            Apply Search
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Status</label>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
            >
              <option value="">All Statuses</option>
              <option value="lost">Lost</option>
              <option value="found">Found</option>
              <option value="available">Available (at front desk)</option>
              <option value="claim_submitted">Claim Submitted</option>
              <option value="approved">Claim Approved</option>
              <option value="returned">Returned</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Category</label>
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Building</label>
            <select 
              value={buildingFilter} 
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button 
              type="button"
              onClick={handleResetFilters}
              className="w-full py-2.5 border dark:border-slate-800 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-lg text-xs font-semibold transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </form>

      {/* Grid Layout & Detail panel */}
      {loading ? (
        <div className="grid md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 skeleton rounded-2xl"></div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Grid */}
          <div className="flex-1 grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {items.length === 0 ? (
              <div className="col-span-full py-20 text-center glass-card border dark:border-slate-800 rounded-3xl">
                <Search size={48} className="mx-auto text-slate-400 mb-4" />
                <h4 className="font-semibold text-slate-900 dark:text-white">No items found</h4>
                <p className="text-xs text-slate-500 mt-1">Try expanding your keyword search or resetting active filters.</p>
              </div>
            ) : (
              items.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => handleSelectItem(item)}
                  className={`glass-card rounded-2xl overflow-hidden border cursor-pointer hover:shadow-xl transition-all duration-300 ${
                    selectedItem?.id === item.id ? "ring-2 ring-indigo-600 border-transparent" : "dark:border-slate-800"
                  }`}
                >
                  <div className="h-40 bg-slate-200 dark:bg-slate-900 relative">
                    {item.photo_url ? (
                      <img src={`http://localhost:8000${item.photo_url}`} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 dark:text-slate-600 font-bold bg-gradient-to-tr from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-950">
                        {item.category.name} Photo
                      </div>
                    )}
                    <span className={`absolute top-3 right-3 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full border ${
                      item.status === "lost" ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400" :
                      item.status === "found" ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400" :
                      item.status === "available" ? "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400" :
                      item.status === "claim_submitted" ? "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400" :
                      item.status === "approved" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                      item.status === "returned" ? "bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400" :
                      "bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400"
                    }`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="p-5 space-y-3">
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">{item.category.name}</span>
                    <h4 className="font-bold text-slate-900 dark:text-white line-clamp-1">{item.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-2 font-medium">
                      <MapPin size={12} />
                      {item.building.name}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Details Sidebar panel */}
          {selectedItem && (
            <div className="w-full lg:w-96 glass-card p-6 rounded-3xl border dark:border-slate-800 shadow-xl space-y-6 self-start animate-fade-in">
              <div className="flex justify-between items-center border-b pb-4 dark:border-slate-800">
                <h3 className="font-extrabold text-slate-950 dark:text-white">Item Details</h3>
                <button 
                  onClick={() => setSelectedItem(null)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{selectedItem.title}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400">{selectedItem.description}</p>
                
                <div className="space-y-2 border-t pt-4 dark:border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Category</span>
                    <span className="font-semibold dark:text-white">{selectedItem.category.name}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Building</span>
                    <span className="font-semibold dark:text-white">{selectedItem.building.name}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Date</span>
                    <span className="font-semibold dark:text-white">{new Date(selectedItem.event_date).toLocaleDateString()}</span>
                  </div>
                  {selectedItem.color && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Color</span>
                      <span className="font-semibold dark:text-white">{selectedItem.color}</span>
                    </div>
                  )}
                  {selectedItem.brand && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Brand</span>
                      <span className="font-semibold dark:text-white">{selectedItem.brand}</span>
                    </div>
                  )}
                </div>

                {/* AI Matching recommendations */}
                {matches.length > 0 && (
                  <div className="border-t pt-4 dark:border-slate-800 space-y-3">
                    <h5 className="text-xs font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Activity size={12} /> Heuristic Matches Found
                    </h5>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {matches.map((m) => (
                        <div key={m.item.id} className="p-2 border dark:border-slate-800 rounded-lg bg-slate-100/50 dark:bg-slate-900/30 text-xs flex justify-between items-center">
                          <div>
                            <p className="font-semibold line-clamp-1 dark:text-white">{m.item.title}</p>
                            <p className="text-[10px] text-slate-400 line-clamp-1">{m.reasons.join(", ")}</p>
                          </div>
                          <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold rounded-full text-[10px]">{m.score}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Claim Button */}
                {(selectedItem.status === "available" || selectedItem.status === "found") && ["student", "faculty"].includes(user.role) && (
                  <button 
                    onClick={() => setShowClaimModal(true)}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all shadow-md mt-4"
                  >
                    Claim This Item
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Claim Form Modal */}
      {showClaimModal && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg glass-card border dark:border-slate-800 p-8 rounded-3xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-extrabold text-slate-950 dark:text-white mb-2">Claim Application</h3>
            <p className="text-xs text-slate-500 mb-6">Submit ownership details for <span className="font-semibold dark:text-slate-300">{selectedItem.title}</span>.</p>

            <form onSubmit={handleClaimSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Why do you believe this item belongs to you?</label>
                <textarea 
                  value={claimDescription} 
                  onChange={(e) => setClaimDescription(e.target.value)} 
                  required 
                  className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                  rows={3}
                  placeholder="Explain context..."
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Unique identifying features</label>
                <input 
                  type="text" 
                  value={claimFeatures} 
                  onChange={(e) => setClaimFeatures(e.target.value)} 
                  required 
                  className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                  placeholder="Engraving, custom sticker, etc."
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">What was inside? (if applicable)</label>
                <input 
                  type="text" 
                  value={claimInside} 
                  onChange={(e) => setClaimInside(e.target.value)} 
                  className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                  placeholder="Notebooks, currency details, etc."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Date you lost it</label>
                  <input 
                    type="date" 
                    value={claimLostDate} 
                    onChange={(e) => setClaimLostDate(e.target.value)} 
                    className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Location details</label>
                  <input 
                    type="text" 
                    value={claimLostLocation} 
                    onChange={(e) => setClaimLostLocation(e.target.value)} 
                    className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                    placeholder="Floor, desk name..."
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Proof of ownership (optional)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  multiple
                  onChange={handleClaimEvidenceSelect}
                  className="w-full rounded-xl border p-2 text-sm dark:border-slate-800"
                />
                <p className="mt-1 text-[11px] text-slate-500">Attach up to five JPEG, PNG, WebP or PDF files (5 MB each). These are private to you and authorized reviewers.</p>
                {claimEvidenceFiles.length > 0 && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{claimEvidenceFiles.map((file) => file.name).join(", ")}</p>}
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Contact Number</label>
                <input 
                  type="text" 
                  value={claimContact} 
                  onChange={(e) => setClaimContact(e.target.value)} 
                  className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                  placeholder="555-0199"
                />
              </div>

              <div className="flex gap-4 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowClaimModal(false)}
                  className="flex-1 py-3 border dark:border-slate-800 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submittingClaim}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all"
                >
                  {submittingClaim ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Report Lost or Found Item Form ---
function ReportForm({ user, showToast }: { user: any; showToast: any }) {
  const [categories, setCategories] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [buildingId, setBuildingId] = useState("");
  const [locationDetails, setLocationDetails] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [color, setColor] = useState("");
  const [brand, setBrand] = useState("");
  const [uniqueIdentifiers, setUniqueIdentifiers] = useState("");
  const [reward, setReward] = useState("");
  const [contactPreference, setContactPreference] = useState("email");
  const [photoUrl, setPhotoUrl] = useState("");
  const [status, setStatus] = useState("lost"); // student can report lost or found items
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    Promise.all([metadataService.getCategories(), metadataService.getBuildings()])
      .then(([cats, blds]) => {
        setCategories(cats);
        setBuildings(blds);
      })
      .catch(() => showToast("Could not load report categories and buildings.", "error"));
  }, []);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    try {
      setUploading(true);
      const res = await itemService.uploadPhoto(files[0]);
      setPhotoUrl(res.photo_url);
      showToast("Photo uploaded successfully!");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Error uploading file.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || !buildingId) {
      showToast("Please select category and building.", "error");
      return;
    }
    
    try {
      await itemService.createItem({
        title,
        description,
        category_id: Number(categoryId),
        building_id: Number(buildingId),
        location_details: locationDetails,
        event_date: eventDate,
        event_time: eventTime || null,
        color: color || null,
        brand: brand || null,
        unique_identifiers: uniqueIdentifiers || null,
        photo_url: photoUrl || null,
        reward: reward ? Number(reward) : null,
        contact_preference: contactPreference,
        status: status === "lost" ? "lost" : "found"
      });
      
      showToast("Report submitted for review. Track it in My Reports.");
      
      // Reset form variables
      setTitle("");
      setDescription("");
      setCategoryId("");
      setBuildingId("");
      setLocationDetails("");
      setEventDate("");
      setEventTime("");
      setColor("");
      setBrand("");
      setUniqueIdentifiers("");
      setReward("");
      setPhotoUrl("");
      setStatus("lost");
    } catch (err) {
      showToast((err as any).response?.data?.detail || "Failed to create report.", "error");
    }
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Report Item
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Submit details for lost or found items on campus
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-8 rounded-3xl border dark:border-slate-800 space-y-6 shadow-xl">
        {/* Lost vs Found Selector */}
        <div className="flex gap-4 border-b pb-4 dark:border-slate-800">
          <button 
            type="button" 
            onClick={() => setStatus("lost")}
            className={`flex-1 py-3 font-semibold text-sm rounded-xl transition-all ${
              status === "lost" 
                ? "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20" 
                : "border dark:border-slate-800 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
            }`}
          >
            I Lost Something
          </button>
          <button 
            type="button" 
            onClick={() => setStatus("found")}
            className={`flex-1 py-3 font-semibold text-sm rounded-xl transition-all ${
              status === "found" 
                ? "bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20" 
                : "border dark:border-slate-800 hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
            }`}
          >
            I Found Something
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Item Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              required 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              placeholder="e.g. Leather Wallet, Hydro Flask"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Description</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              required 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              rows={4}
              placeholder="Provide a detailed description of the item..."
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Category</label>
            <select 
              value={categoryId} 
              onChange={(e) => setCategoryId(e.target.value)} 
              required
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Building Location</label>
            <select 
              value={buildingId} 
              onChange={(e) => setBuildingId(e.target.value)} 
              required
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
            >
              <option value="">Select Building</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Exact Location Details</label>
            <input 
              type="text" 
              value={locationDetails} 
              onChange={(e) => setLocationDetails(e.target.value)} 
              required 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              placeholder="e.g. 3rd floor lounge, desk 4"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Date Lost / Found</label>
            <input 
              type="date" 
              value={eventDate} 
              onChange={(e) => setEventDate(e.target.value)} 
              required 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Color</label>
            <input 
              type="text" 
              value={color} 
              onChange={(e) => setColor(e.target.value)} 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              placeholder="e.g. Red, Matte Black"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Brand</label>
            <input 
              type="text" 
              value={brand} 
              onChange={(e) => setBrand(e.target.value)} 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              placeholder="e.g. Nike, Apple"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Unique Identifiers</label>
            <input 
              type="text" 
              value={uniqueIdentifiers} 
              onChange={(e) => setUniqueIdentifiers(e.target.value)} 
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
              placeholder="e.g. Sticker on back, custom keychain, engravings..."
            />
          </div>

          {status === "lost" && (
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Reward (Optional, $)</label>
              <input 
                type="number" 
                value={reward} 
                onChange={(e) => setReward(e.target.value)} 
                className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
                placeholder="20.00"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Contact Preference</label>
            <select 
              value={contactPreference} 
              onChange={(e) => setContactPreference(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white/50 dark:bg-slate-900/50 text-sm"
            >
              <option value="email">Email</option>
              <option value="phone">Phone Call</option>
              <option value="text">SMS Text Message</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="text-xs font-semibold text-slate-500 uppercase block mb-1.5">Image upload</label>
            <div className="border-2 border-dashed dark:border-slate-800 rounded-2xl p-6 text-center hover:bg-slate-100/50 dark:hover:bg-slate-900/30 transition-colors relative cursor-pointer">
              <input 
                type="file" 
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageFileChange} 
                className="absolute inset-0 opacity-0 cursor-pointer" 
              />
              <Upload className="mx-auto text-slate-400 mb-2" size={24} />
              <p className="text-xs text-slate-500">Drag & drop files or click to upload</p>
              {uploading && <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold block mt-2">Uploading file...</span>}
              {photoUrl && <span className="text-[10px] text-green-600 dark:text-green-400 font-semibold block mt-2">Image uploaded: {photoUrl}</span>}
            </div>
          </div>
        </div>

        <button 
          type="submit"
          disabled={uploading}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 mt-6"
        >
          {uploading ? "Wait for the photo upload to finish..." : "Submit Report"}
        </button>
      </form>
    </div>
  );
}

// --- My Claims List ---
function ClaimsList({ user, showToast }: { user: any; showToast: any }) {
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClaims();
  }, []);

  const loadClaims = async () => {
    try {
      setLoading(true);
      const data = await claimService.getClaims();
      setClaims(data);
    } catch (err) {
      showToast("Error fetching claims list.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEvidenceUpload = async (claimId: number, file?: File) => {
    if (!file) return;
    try {
      await claimService.uploadEvidence(claimId, file);
      showToast("Ownership evidence uploaded.");
      await loadClaims();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Could not upload ownership evidence.", "error");
    }
  };

  const handleEvidenceDownload = async (evidence: any) => {
    try {
      await claimService.downloadEvidence(evidence.id, evidence.original_name);
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Could not download ownership evidence.", "error");
    }
  };

  if (loading) {
    return <div className="h-64 skeleton rounded-2xl"></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          My Claims Track
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Monitor verification progress for items you claimed
        </p>
      </div>

      <div className="glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-4">
        {claims.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            You haven't claimed any items yet.
          </div>
        ) : (
          <div className="space-y-4">
            {claims.map((claim) => (
              <article key={claim.id} className="p-5 border dark:border-slate-800 rounded-2xl space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-base">{claim.item.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">Submitted on: {new Date(claim.created_at).toLocaleDateString()}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2"><span className="font-semibold">Reason:</span> {claim.description}</p>
                  {claim.rejection_reason && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-2 bg-red-500/10 p-2 rounded-lg border border-red-500/20">
                      <span className="font-bold">Rejection Reason:</span> {claim.rejection_reason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 self-start md:self-auto">
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full uppercase border ${
                    claim.item.status === "returned" ? "bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400" :
                    claim.status === "pending" ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400" :
                    claim.status === "approved" ? "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400" :
                    claim.status === "more_info" ? "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400" :
                    "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                  }`}>
                    {claim.item.status === "returned" ? "returned" : claim.status.replace(/_/g, " ")}
                  </span>
                </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                  {[
                    ["Submitted", true],
                    ["In review", ["under_review", "more_info", "approved", "rejected"].includes(claim.status)],
                    ["Decision", ["more_info", "approved", "rejected"].includes(claim.status)],
                    ["Collected", claim.item.status === "returned"],
                  ].map(([label, complete]) => (
                    <div key={String(label)} className={`rounded-lg px-3 py-2 ${complete ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-slate-100 text-slate-500 dark:bg-slate-900"}`}>
                      <span className="font-semibold">{String(label)}</span>
                      <span className="ml-1">{complete ? "✓" : "·"}</span>
                    </div>
                  ))}
                </div>
                {claim.status === "more_info" && (
                  <p className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 text-xs text-blue-700 dark:text-blue-300">
                    The reviewer requested more information. Upload additional proof below or review your claim details.
                  </p>
                )}
                {claim.status === "approved" && claim.item.status !== "returned" && (
                  <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-xs text-green-800 dark:text-green-300">
                    <p className="font-bold">Claim approved</p>
                    {claim.collection_location && <p className="mt-1">Collection location: {claim.collection_location}</p>}
                    {!claim.collection_location && <p className="mt-1">No collection location or appointment is recorded yet. Check with the campus lost-and-found office for pickup arrangements.</p>}
                  </div>
                )}
                {claim.evidence?.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-500">Your evidence</p>
                    <div className="flex flex-wrap gap-2">
                      {claim.evidence.map((evidence: any) => (
                        <button key={evidence.id} type="button" onClick={() => handleEvidenceDownload(evidence)} className="rounded-lg border px-3 py-2 text-xs font-semibold text-indigo-600 dark:border-slate-700">
                          {evidence.original_name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {["pending", "more_info"].includes(claim.status) && claim.evidence?.length < 5 && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold dark:border-slate-700">
                    <Upload size={14} /> Add ownership evidence
                    <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => handleEvidenceUpload(claim.id, e.target.files?.[0])} />
                  </label>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Coordinator View Claims (Verify Claims) ---
function VerifyClaims({ user, showToast }: { user: any; showToast: any }) {
  const [claims, setClaims] = useState<any[]>([]);
  const [selectedClaim, setSelectedClaim] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [searchParams] = useSearchParams();
  const itemIdParam = searchParams.get("item_id");

  useEffect(() => {
    loadClaims();
  }, [itemIdParam]);

  const loadClaims = async () => {
    try {
      setLoading(true);
      const data = await claimService.getClaimsForReview();
      setClaims(data);
      
      // Auto-select claim if item_id parameter is present
      if (itemIdParam && data.length > 0) {
        const matchingClaim = data.find(
          (c: any) => c.item_id === Number(itemIdParam) && c.status !== "rejected"
        );
        if (matchingClaim) {
          setSelectedClaim(matchingClaim);
        }
      }
    } catch (err) {
      showToast("Error fetching claim applications.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedClaim) return;
    
    try {
      const updatedClaim = await claimService.updateClaim(selectedClaim.id, { 
        status, 
        rejection_reason: status === "rejected" ? rejectReason : undefined 
      });
      showToast(`Claim successfully marked as ${status}!`);
      setSelectedClaim(updatedClaim);
      setShowRejectForm(false);
      setRejectReason("");
      loadClaims();
    } catch (err) {
      showToast("Failed to update claim status.", "error");
    }
  };

  const handleMarkAsReturned = async (claimId: number) => {
    try {
      await claimService.markReturned(claimId);
      showToast("Item successfully returned. Claim closed!");
      setSelectedClaim((prev: any) => 
        prev ? { ...prev, item: { ...prev.item, status: "returned" } } : null
      );
      loadClaims();
    } catch (err) {
      showToast("Failed to mark item returned.", "error");
    }
  };

  const handleEvidenceDownload = async (evidence: any) => {
    try {
      await claimService.downloadEvidence(evidence.id, evidence.original_name);
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Could not download ownership evidence.", "error");
    }
  };

  if (loading) {
    return <div className="h-64 skeleton rounded-2xl"></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Verify Proofs & Claims
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review student proof validation records and resolve open claims
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Side: Claims List */}
        <div className="lg:col-span-1 glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-4 max-h-[70vh] overflow-y-auto">
          <h3 className="font-bold text-slate-900 dark:text-white mb-2">Claim Submissions</h3>
          {claims.length === 0 ? (
            <p className="text-xs text-slate-500">No claim applications reported.</p>
          ) : (
            claims.map((claim) => (
              <div 
                key={claim.id} 
                onClick={() => { setSelectedClaim(claim); setShowRejectForm(false); }}
                className={`p-4 border rounded-xl cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-900/30 transition-all ${
                  selectedClaim?.id === claim.id ? "ring-2 ring-indigo-600 border-transparent" : "dark:border-slate-800"
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">{claim.item.category.name}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                    claim.item.status === "returned" ? "bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400" :
                    claim.status === "pending" ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400" :
                    claim.status === "approved" ? "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400" :
                    claim.status === "more_info" ? "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400" :
                    "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                  }`}>
                    {claim.item.status === "returned" ? "returned" : claim.status}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1 mt-1">{claim.item.title}</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">Claimant: {claim.claimer.full_name}</p>
              </div>
            ))
          )}
        </div>

        {/* Right Side: Claims Detail Verification Module */}
        <div className="lg:col-span-2">
          {selectedClaim ? (
            <div className="glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-6">
              <div className="flex justify-between items-center border-b pb-4 dark:border-slate-800">
                <div>
                  <h3 className="font-extrabold text-slate-950 dark:text-white text-lg">Verification Module</h3>
                  <p className="text-xs text-slate-500">Claim ID: #{selectedClaim.id} - Student: {selectedClaim.claimer.full_name} ({selectedClaim.claimer.email})</p>
                </div>
                
                {selectedClaim.status === "approved" && selectedClaim.item.status === "approved" && (
                  <button 
                    onClick={() => handleMarkAsReturned(selectedClaim.id)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
                  >
                    Confirm Collection & Return
                  </button>
                )}
              </div>

              {/* Side by side original report vs claimant answers */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-5 border dark:border-slate-800 rounded-2xl space-y-3 bg-slate-50 dark:bg-slate-900/30">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Original Item Record</h4>
                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white">{selectedClaim.item.title}</h5>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{selectedClaim.item.description}</p>
                  </div>
                  <div className="text-xs space-y-1.5 pt-3 border-t dark:border-slate-800">
                    <p><span className="text-slate-400">Color:</span> {selectedClaim.item.color || "N/A"}</p>
                    <p><span className="text-slate-400">Brand:</span> {selectedClaim.item.brand || "N/A"}</p>
                    <p><span className="text-slate-400">Location:</span> {selectedClaim.item.building.name} ({selectedClaim.item.location_details})</p>
                    <p><span className="text-slate-400">Date:</span> {new Date(selectedClaim.item.event_date).toLocaleDateString()}</p>
                    {selectedClaim.item.storage_location && <p><span className="text-slate-400">Storage Desk Locker:</span> {selectedClaim.item.storage_location}</p>}
                  </div>
                </div>

                <div className="p-5 border dark:border-slate-800 rounded-2xl space-y-3 bg-slate-50 dark:bg-slate-900/30">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Claimant Record</h4>
                  <div className="text-xs space-y-3">
                    <div>
                      <span className="text-slate-400 block font-semibold">Ownership Explanation:</span>
                      <p className="text-slate-900 dark:text-white mt-0.5">{selectedClaim.description}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-semibold">Identifying Features:</span>
                      <p className="text-slate-900 dark:text-white mt-0.5">{selectedClaim.unique_features}</p>
                    </div>
                    {selectedClaim.what_was_inside && (
                      <div>
                        <span className="text-slate-400 block font-semibold">Contents inside item:</span>
                        <p className="text-slate-900 dark:text-white mt-0.5">{selectedClaim.what_was_inside}</p>
                      </div>
                    )}
                    <p><span className="text-slate-400">Date lost reported:</span> {selectedClaim.lost_date ? new Date(selectedClaim.lost_date).toLocaleDateString() : "N/A"}</p>
                    <p><span className="text-slate-400">Location lost reported:</span> {selectedClaim.lost_location || "N/A"}</p>
                    <p><span className="text-slate-400">Contact Number:</span> {selectedClaim.contact_number || "N/A"}</p>
                  </div>
                </div>
              </div>

              {selectedClaim.evidence?.length > 0 && (
                <div className="border-t pt-4 dark:border-slate-800">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider mb-2">Private Ownership Evidence</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedClaim.evidence.map((evidence: any) => (
                      <button key={evidence.id} type="button" onClick={() => handleEvidenceDownload(evidence)} className="rounded-lg border px-3 py-2 text-xs font-semibold text-indigo-600 dark:border-slate-700">
                        Download {evidence.original_name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {selectedClaim.proof_url && (
                <div className="border-t pt-4 dark:border-slate-800">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider mb-2">Claimant Proof Reference</h4>
                  <div className="p-4 border dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-900/30 text-xs">
                    <p><span className="text-slate-400">Ownership Proof Link:</span>{" "}
                      <a href={selectedClaim.proof_url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">{selectedClaim.proof_url}</a>
                    </p>
                  </div>
                </div>
              )}

              {/* Action options */}
              {selectedClaim.status === "pending" && (
                <div className="border-t pt-6 dark:border-slate-800 space-y-4">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Claims Actions</h4>
                  
                  {showRejectForm ? (
                    <div className="space-y-4 bg-red-500/5 p-4 rounded-xl border border-red-500/20">
                      <label className="text-xs font-semibold text-slate-500 uppercase block">Rejection Reason</label>
                      <textarea 
                        value={rejectReason} 
                        onChange={(e) => setRejectReason(e.target.value)} 
                        required 
                        className="w-full px-3 py-2 rounded-xl border dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white/50 dark:bg-slate-900/50 text-sm"
                        rows={2}
                        placeholder="State reason why claim is rejected..."
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleUpdateStatus("rejected")}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
                        >
                          Confirm Reject
                        </button>
                        <button 
                          onClick={() => setShowRejectForm(false)}
                          className="px-4 py-2 border dark:border-slate-800 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-lg text-xs font-semibold text-slate-500"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-4">
                      {user.role === "admin" ? (
                        <button
                          onClick={() => handleUpdateStatus("approved")}
                          className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-sm transition-all"
                        >
                          Approve Claim
                        </button>
                      ) : (
                        <button
                          className="flex-1 py-3 bg-slate-400 text-white font-bold rounded-xl text-sm opacity-80 cursor-not-allowed"
                          disabled
                          title="Only administrators can approve claims"
                        >
                          Approve (Admin only)
                        </button>
                      )}
                      <button 
                        onClick={() => handleUpdateStatus("more_info")}
                        className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all"
                      >
                        Request More Info
                      </button>
                      <button 
                        onClick={() => setShowRejectForm(true)}
                        className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm transition-all"
                      >
                        Reject Claim
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="h-96 flex items-center justify-center border dark:border-slate-800 rounded-3xl text-slate-400 font-semibold glass-card">
              Select a claim application on the left sidebar to start proof verification.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Admin Panel Component ---
function AdminPanel({ user, showToast }: { user: any; showToast: any }) {
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New metadata fields
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [newBuildName, setNewBuildName] = useState("");
  const [newBuildCode, setNewBuildCode] = useState("");

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const userRes = await userService.getUsers();
      const auditRes = await userService.getAuditLogs();
      setUsers(userRes);
      setAuditLogs(auditRes);
    } catch (err) {
      showToast("Error loading administrator records.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (userId: number, currentStatus: string) => {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      await userService.updateUserStatus(userId, nextStatus);
      showToast(`User status successfully changed to ${nextStatus}!`);
      loadAdminData();
    } catch (err) {
      showToast("Error updating user status.", "error");
    }
  };

  const handleUserRoleChange = async (userId: number, currentStatus: string, role: string) => {
    try {
      await userService.updateUserStatus(userId, currentStatus, role);
      showToast(`User role updated to ${role}.`);
      loadAdminData();
    } catch (err) {
      showToast("Could not update user role.", "error");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await metadataService.createCategory({ name: newCatName, slug: newCatSlug });
      showToast("Category successfully added!");
      setNewCatName("");
      setNewCatSlug("");
    } catch (err) {
      showToast("Could not create category.", "error");
    }
  };

  const handleCreateBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await metadataService.createBuilding({ name: newBuildName, code: newBuildCode });
      showToast("Building code successfully added!");
      setNewBuildName("");
      setNewBuildCode("");
    } catch (err) {
      showToast("Could not create building code.", "error");
    }
  };

  if (loading) {
    return <div className="h-64 skeleton rounded-2xl"></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Admin Console
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage system parameters, user status controls, and inspect audit logs
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Side: Users Management */}
        <div className="glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">User Accounts</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {users.map((u) => (
              <div key={u.id} className="p-3 border dark:border-slate-800 rounded-xl flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold dark:text-white">{u.full_name}</p>
                  <p className="text-xs text-slate-500">{u.email} - <span className="capitalize">{u.role}</span></p>
                </div>
                {u.role !== "admin" && (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${u.full_name}`}
                      value={u.role}
                      onChange={(e) => handleUserRoleChange(u.id, u.status, e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                      <option value="coordinator">Coordinator</option>
                    </select>
                    <button
                      onClick={() => handleToggleStatus(u.id, u.status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        u.status === "active"
                          ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                          : "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400 hover:bg-green-500/20"
                      }`}
                    >
                      {u.status === "active" ? "Suspend Account" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Metadata forms */}
        <div className="space-y-6">
          {/* Categories creation */}
          <div className="glass-card p-6 rounded-3xl border dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Add Category</h3>
            <form onSubmit={handleCreateCategory} className="flex gap-4">
              <input 
                type="text" 
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category Name" 
                required 
                className="flex-1 px-3 py-2 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
              />
              <input 
                type="text" 
                value={newCatSlug}
                onChange={(e) => setNewCatSlug(e.target.value)}
                placeholder="Slug name" 
                required 
                className="flex-1 px-3 py-2 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
              />
              <button 
                type="submit" 
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs"
              >
                Add
              </button>
            </form>
          </div>

          {/* Buildings creation */}
          <div className="glass-card p-6 rounded-3xl border dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Add Building</h3>
            <form onSubmit={handleCreateBuilding} className="flex gap-4">
              <input 
                type="text" 
                value={newBuildName}
                onChange={(e) => setNewBuildName(e.target.value)}
                placeholder="Building Name" 
                required 
                className="flex-1 px-3 py-2 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
              />
              <input 
                type="text" 
                value={newBuildCode}
                onChange={(e) => setNewBuildCode(e.target.value)}
                placeholder="Code (e.g. ENG)" 
                required 
                className="flex-1 px-3 py-2 rounded-lg border dark:border-slate-800 text-xs bg-white/50 dark:bg-slate-900/50"
              />
              <button 
                type="submit" 
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs"
              >
                Add
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* System Audit logs table */}
      <div className="glass-card p-6 rounded-3xl border dark:border-slate-800 space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Activity size={18} className="text-indigo-600" /> Audit Log Trail
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b dark:border-slate-800 text-slate-500 font-semibold pb-3">
                <th className="py-2.5">User</th>
                <th className="py-2.5">Action Code</th>
                <th className="py-2.5">Table Target</th>
                <th className="py-2.5">Record ID</th>
                <th className="py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.slice(0, 30).map((log) => (
                <tr key={log.id} className="border-b dark:border-slate-800 text-slate-600 dark:text-slate-400">
                  <td className="py-2.5">{log.user ? `${log.user.full_name} (${log.user.email})` : "System Action"}</td>
                  <td className="py-2.5 font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{log.action}</td>
                  <td className="py-2.5 uppercase text-[10px] font-bold">{log.target_table}</td>
                  <td className="py-2.5 font-mono">{log.target_id || "N/A"}</td>
                  <td className="py-2.5">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
