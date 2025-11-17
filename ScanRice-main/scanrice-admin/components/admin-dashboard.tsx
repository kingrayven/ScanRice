"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Biohazard, 
  Lightbulb,
  Sprout,
  Megaphone,
  MessageSquare,
  Users,
  BarChart3,
  LogOut,
  Edit,
  Trash2,
  AlertCircle,
  RefreshCw,
  Menu,
  X,
  Eye,
  EyeOff,
  Calendar,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
} from "lucide-react";
import Image from "next/image";
import { DiseasesSection } from "@/components/sections/diseases-section";
import { SolutionsSection } from "@/components/sections/solutions-section";
import { PlantingInfoSection } from "@/components/sections/planting-info-section";
import { AnnouncementsSection } from "@/components/sections/announcements-section";
import { FeedbackSection } from "@/components/sections/feedback-section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/components/contexts/notification-context";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, subMonths, isSameMonth, isSameYear } from "date-fns";
import { auth, db, functions } from "@/lib/firebase";
import { 
  collection, 
  getDoc, 
  doc, 
  getDocs,
  query,
  limit,
  serverTimestamp,
  onSnapshot,
  orderBy,
  Timestamp
} from "firebase/firestore";
import { onAuthStateChanged, User, signOut } from "firebase/auth";
import { httpsCallable } from "firebase/functions";

interface Admin {
  uid: string;
  email: string;
  role?: "admin" | "head";
  createdAt?: any;
  createdBy?: string;
  createdByEmail?: string | null;
}

interface ActivityItem {
  id: string;
  action: string;
  collection: string;
  timestamp: Timestamp | null;
}

export function AdminDashboard() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark" | null;
    if (saved) {
      setTheme(saved);
    } else {
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setTheme(systemDark ? "dark" : "light");
    }
  }, []);
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);
  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState<"head" | "admin" | null>(null);
  const [currentUserUid, setCurrentUserUid] = useState<string | null>(null);
  const [adminFetchError, setAdminFetchError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<Date | null>(null);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editUid, setEditUid] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [updating, setUpdating] = useState(false);
  const router = useRouter();
  const { feedbackCount, refreshCounts } = useNotifications();

  const formatDateTime = (ts: any) => {
    if (!ts) return "-";
    try {
      const d = ts?.toDate ? ts.toDate() : new Date(ts);
      return d.toLocaleString();
    } catch {
      return "-";
    }
  };

  const [stats, setStats] = useState({
    diseases: 0,
    solutions: 0,
    planting: 0,
    activeUsers: 0,
  });
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  useEffect(() => {
    if (activeTab !== "overview") return;
    const loadStaticStats = async () => {
      try {
        const results = await Promise.allSettled([
          getDocs(collection(db, "diseases")),
          getDocs(collection(db, "solutions")),
          getDocs(collection(db, "plantingInfo")),
        ]);
        const diseasesCount = results[0].status === "fulfilled" ? results[0].value.size : 0;
        const solutionsCount = results[1].status === "fulfilled" ? results[1].value.size : 0;
        const plantingCount = results[2].status === "fulfilled" ? results[2].value.size : 0;
        setStats(prev => ({
          ...prev,
          diseases: diseasesCount,
          solutions: solutionsCount,
          planting: plantingCount,
        }));
      } catch (err) {
        console.error("Failed to load static stats:", err);
      }
    };

    const statsRef = doc(db, "stats", "activeUsers");
    const unsubscribe = onSnapshot(statsRef, (doc) => {
      const count = doc.exists() ? (doc.data()?.count || 0) : 0;
      setStats(prev => ({ ...prev, activeUsers: count }));
    }, (error) => {
      console.error("Error listening to activeUsers count:", error);
      setStats(prev => ({ ...prev, activeUsers: 0 }));
    });

    loadStaticStats();
    return () => unsubscribe();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "overview") return;
    const collections = ["diseases", "solutions", "plantingInfo", "announcements", "feedback"];
    const unsubs: (() => void)[] = [];
    const activityMap = new Map<string, ActivityItem>();

    collections.forEach(colName => {
      const q = query(collection(db, colName), orderBy("updatedAt", "desc"), limit(50));
      const unsub = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach(change => {
          const doc = change.doc;
          const data = doc.data();
          const id = `${colName}_${doc.id}`;
          const timestamp = data.updatedAt || data.createdAt || null;
          if (change.type === "added" || change.type === "modified") {
            activityMap.set(id, {
              id,
              action: change.type === "added" ? "Created" : "Updated",
              collection: colName,
              timestamp,
            });
          } else if (change.type === "removed") {
            activityMap.delete(id);
          }
        });
        const sorted = Array.from(activityMap.values())
          .sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
        setRecentActivity(sorted);
      }, (error) => {
        console.error(`Error listening to ${colName}:`, error);
      });
      unsubs.push(unsub);
    });

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [activeTab]);

  useEffect(() => {
    if (myRole !== "head") return;
    const adminsQuery = query(collection(db, "admins"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(adminsQuery, 
      (querySnapshot) => {
        const allAdmins: Admin[] = [];
        querySnapshot.forEach((doc) => {
          allAdmins.push({
            uid: doc.id,
            email: doc.data().email || "",
            role: doc.data().role || "admin",
            createdAt: doc.data().createdAt,
            createdBy: doc.data().createdBy,
            createdByEmail: doc.data().createdByEmail ?? null,
          });
        });
        setAdmins(allAdmins);
        setAdminFetchError(null);
      },
      (error) => {
        console.error("Error in real-time admin listener:", error);
        if (error.code === 'permission-denied') {
          setAdminFetchError("You don't have permission to view all admins. Make sure you're a head admin.");
        } else {
          setAdminFetchError(error.message || "Failed to load admin list");
        }
      }
    );
    return () => unsubscribe();
  }, [myRole]);

  useEffect(() => {
    let isMounted = true;
    const unsubscribeAuth = onAuthStateChanged(auth, async (user: User | null) => {
      if (isCreatingAdmin) return;
      if (!user) {
        router.push("/login");
        return;
      }
      try {
        if (isMounted) setLoading(true);
        if (isMounted) setCurrentUserUid(user.uid);
        const adminDocRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminDocRef);
        if (!adminSnap.exists()) {
          alert("Access denied: You are not an admin.");
          await signOut(auth);
          router.push("/login");
          return;
        }
        const adminData = adminSnap.data();
        const userRole = adminData?.role || "admin";
        if (isMounted) setMyRole(userRole as "head" | "admin");
        if (userRole !== "head") {
          if (isMounted) setAdmins([{
            uid: user.uid,
            email: adminData?.email || user.email || "",
            role: userRole
          }]);
        }
        if (isMounted) setLoading(false);
      } catch (err: any) {
        console.error("Failed to load admin data:", err);
        if (isMounted) setLoading(false);
        if (err.code === 'permission-denied') {
          if (isMounted) setAdminFetchError("Permission denied. Please check your admin privileges.");
        } else {
          if (isMounted) setAdminFetchError(err.message || "Unknown error");
        }
      }
    });
    return () => {
      isMounted = false;
      unsubscribeAuth();
    };
  }, [router, isCreatingAdmin]);

  const refreshAdmins = async () => {
    if (myRole !== "head") return;
    setRefreshing(true);
    try {
      const adminsQuery = query(collection(db, "admins"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(adminsQuery);
      const allAdmins: Admin[] = [];
      querySnapshot.forEach((doc) => {
        allAdmins.push({
          uid: doc.id,
          email: doc.data().email || "",
          role: doc.data().role || "admin",
          createdAt: doc.data().createdAt,
          createdBy: doc.data().createdBy,
          createdByEmail: doc.data().createdByEmail ?? null,
        });
      });
      setAdmins(allAdmins);
      setAdminFetchError(null);
    } catch (error: any) {
      console.error("Error loading admins:", error);
      if (error.code === 'permission-denied') {
        setAdminFetchError("You don't have permission to view all admins. Make sure you're a head admin.");
      } else {
        setAdminFetchError(error.message || "Failed to load admin list");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const startEdit = (admin: Admin) => {
    setEditUid(admin.uid);
    setEditEmail(admin.email);
    setEditPassword("");
    setShowPassword(false);
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!editUid || !editEmail) return;
    if (myRole !== "head" && editUid !== currentUserUid) {
      alert("You can only edit your own information");
      return;
    }
    setUpdating(true);
    try {
      let emailUpdated = false;
      let passwordUpdated = false;
      const originalAdmin = admins.find(a => a.uid === editUid);
      if (originalAdmin && originalAdmin.email !== editEmail) {
        const updateEmailCallable = httpsCallable(functions, 'updateAdminEmail');
        const emailResult = await updateEmailCallable({ uid: editUid, newEmail: editEmail });
        if ((emailResult.data as any)?.success) {
          emailUpdated = true;
        } else {
          throw new Error('Email update failed');
        }
      } else {
        emailUpdated = true;
      }
      if (editPassword.trim()) {
        if (editPassword.length < 6) {
          alert("Password must be at least 6 characters long");
          setUpdating(false);
          return;
        }
        const updatePasswordCallable = httpsCallable(functions, 'updateAdminPassword');
        const passwordResult = await updatePasswordCallable({ uid: editUid, newPassword: editPassword });
        if ((passwordResult.data as any)?.success) {
          passwordUpdated = true;
        } else {
          throw new Error('Password update failed');
        }
      } else {
        passwordUpdated = true;
      }
      if (emailUpdated && passwordUpdated) {
        if (editPassword.trim()) {
          alert("Admin email and password updated successfully!");
        } else if (originalAdmin && originalAdmin.email !== editEmail) {
          alert("Admin email updated successfully!");
        } else {
          alert("No changes were made.");
        }
      }
      setEditing(false);
      setEditPassword("");
      if (myRole === "head") await refreshAdmins();
    } catch (err: any) {
      console.error("Failed to update admin:", err);
      let errorMessage = "Update failed";
      if (err.code === 'permission-denied') {
        errorMessage = "Permission denied.";
      } else if (err.code === 'not-found') {
        errorMessage = "Admin not found.";
      } else if (err.code === 'already-exists') {
        errorMessage = "Email already in use.";
      } else if (err.message) {
        errorMessage = err.message;
      }
      alert("Update failed: " + errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  const removeAdmin = async (uid: string) => {
    if (!confirm("Are you sure you want to remove this admin? This action cannot be undone.")) return;
    if (uid === currentUserUid) {
      alert("You cannot delete yourself.");
      return;
    }
    if (myRole !== "head") {
      alert("Only head admins can remove other admins");
      return;
    }
    try {
      const callable = httpsCallable(functions, 'deleteAdminUser');
      const result = await callable({ uid });
      if ((result.data as any)?.success) {
        alert("Admin removed successfully!");
        await refreshAdmins();
      } else {
        throw new Error('Delete failed');
      }
    } catch (err: any) {
      console.error("Failed to delete admin:", err);
      alert("Delete failed: " + (err.message || "Unknown error"));
    }
  };

  const createAdmin = async () => {
    if (!newAdminEmail || !newAdminPassword) {
      setCreateError("Email and password are required");
      return;
    }
    if (myRole !== "head") {
      alert("Only head admins can create new admins.");
      return;
    }
    if (!currentUserUid) {
      setCreateError("Authentication error. Please refresh.");
      return;
    }
    setCreating(true);
    setCreateError("");
    setIsCreatingAdmin(true);
    try {
      const callable = httpsCallable(functions, 'createAdminUser');
      const result = await callable({ 
        email: newAdminEmail, 
        password: newAdminPassword, 
        createdBy: currentUserUid 
      });
      if ((result.data as any)?.success) {
        setNewAdminEmail("");
        setNewAdminPassword("");
        alert("Admin created successfully!");
        if (myRole === "head") await refreshAdmins();
      } else {
        throw new Error('Create admin failed');
      }
    } catch (err: any) {
      console.error("[createAdmin] FAILED:", err);
      if (err.code === 'unauthenticated') {
        setCreateError("Session expired. Please log out and log back in.");
      } else if (err.code === 'already-exists') {
        setCreateError("This email is already registered");
      } else if (err.code === 'permission-denied') {
        setCreateError("❌ Permission denied. Only head admins can create admins.");
      } else if (err.code === 'invalid-argument') {
        setCreateError("Invalid input: Check email and password format");
      } else {
        setCreateError("Failed to create admin: " + (err.message || "Unknown error"));
      }
    } finally {
      setCreating(false);
      setIsCreatingAdmin(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const statItems = [
    { label: "Total Diseases", value: stats.diseases.toString(), icon: Biohazard, color: "text-red-600 dark:text-red-400" },
    { label: "Solutions Available", value: stats.solutions.toString(), icon: Lightbulb, color: "text-yellow-600 dark:text-yellow-400" },
    { label: "Planting Guides", value: stats.planting.toString(), icon: Sprout, color: "text-green-600 dark:text-green-400" },
    { label: "Active Users", value: stats.activeUsers.toString(), icon: Users, color: "text-blue-600 dark:text-blue-400" },
  ];

  const formatCollectionName = (name: string) => {
    const map: Record<string, string> = {
      diseases: "Disease",
      solutions: "Solution",
      plantingInfo: "Planting Guide",
      announcements: "Announcement",
      feedback: "Feedback",
    };
    return map[name] || name;
  };

  const filteredActivity = useMemo(() => {
    if (!selectedMonth) {
      return recentActivity.slice(0, showAllActivity ? recentActivity.length : 5);
    }
    return recentActivity
      .filter(item => {
        if (!item.timestamp) return false;
        const date = item.timestamp.toDate();
        return isSameMonth(date, selectedMonth) && isSameYear(date, selectedMonth);
      })
      .slice(0, showAllActivity ? recentActivity.length : 5);
  }, [recentActivity, selectedMonth, showAllActivity]);

  const monthOptions = useMemo(() => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const date = subMonths(now, i);
      options.push(date);
    }
    return options;
  }, []);

  const formatMonth = (date: Date) => {
    return format(date, 'MMMM yyyy');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card shadow-sm sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 md:gap-4">
            <button
              className="md:hidden p-2 rounded-md hover:bg-muted"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2 md:gap-3">
              <div className="w-8 h-8 md:w-10 md:h-10 relative flex-shrink-0">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/bg1.jpg-4qSOwHMpbmONutxftMSmsplpVZkVPQ.jpeg"
                  alt="Department of Agriculture Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div>
                <h1 className="text-lg md:text-xl font-bold text-foreground leading-tight">
                  ScanRice Admin Portal
                </h1>
                <p className="text-xs text-muted-foreground hidden xs:block">
                  Rice Disease Management System
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="gap-2 text-xs md:text-sm h-9"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`w-64 border-r bg-card min-h-[calc(100vh-4rem)] fixed md:static inset-y-0 z-30 transform ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } md:translate-x-0 transition-transform duration-200 ease-in-out mt-16 md:mt-0`}
        >
          <nav className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-4rem)]">
            <Button
              variant={activeTab === "overview" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm"
              onClick={() => handleTabChange("overview")}
            >
              <BarChart3 className="h-4 w-4" />
              Overview
            </Button>
            <Button
              variant={activeTab === "diseases" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm"
              onClick={() => handleTabChange("diseases")}
            >
              <Biohazard className="h-4 w-4" />
              Diseases
            </Button>
            <Button
              variant={activeTab === "solutions" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm"
              onClick={() => handleTabChange("solutions")}
            >
              <Lightbulb className="h-4 w-4" />
              Solutions
            </Button>
            <Button
              variant={activeTab === "planting" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm"
              onClick={() => handleTabChange("planting")}
            >
              <Sprout className="h-4 w-4" />
              Planting Informations
            </Button>
            <Button
              variant={activeTab === "announcements" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm"
              onClick={() => handleTabChange("announcements")}
            >
              <Megaphone className="h-4 w-4" />
              Announcements
            </Button>
            <Button
              variant={activeTab === "feedback" ? "default" : "ghost"}
              className="w-full justify-start gap-3 text-sm relative"
              onClick={() => handleTabChange("feedback")}
            >
              <MessageSquare className="h-4 w-4" />
              Feedback
              {feedbackCount > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {feedbackCount}
                </span>
              )}
            </Button>
            {myRole === "head" && (
              <Button
                variant={activeTab === "admins" ? "default" : "ghost"}
                className="w-full justify-start gap-3 text-sm"
                onClick={() => handleTabChange("admins")}
              >
                <Users className="h-4 w-4" />
                Admins
              </Button>
            )}
          </nav>
        </aside>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 md:ml-0 min-w-0">
          {activeTab === "overview" && (
            <div className="space-y-4 md:space-y-6">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-foreground">
                  Dashboard Overview
                </h2>
                <p className="text-sm text-muted-foreground">
                  Monitor and manage your rice disease management system
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                {statItems.map((stat, index) => (
                  <Card key={index} className="overflow-hidden">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="text-xs md:text-sm font-medium text-muted-foreground truncate">
                            {stat.label}
                          </p>
                          <p className="text-xl md:text-2xl font-bold text-foreground truncate">
                            {loading ? "..." : stat.value}
                          </p>
                        </div>
                        <stat.icon className={`h-6 w-6 md:h-8 md:w-8 flex-shrink-0 ml-2 ${stat.color}`} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Recent Activity */}
              <Card>
                <CardHeader className="p-4 md:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-lg md:text-xl">Recent Activity</CardTitle>
                      <CardDescription className="text-sm">
                        Latest updates and changes in the system
                      </CardDescription>
                    </div>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="w-full sm:w-auto justify-between min-w-[140px]"
                        >
                          <Calendar className="h-4 w-4 mr-2" />
                          <span className="truncate">
                            {selectedMonth ? formatMonth(selectedMonth) : "All Time"}
                          </span>
                          {selectedMonth ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-56 p-0" align="end">
                        <div className="p-1">
                          <Button
                            variant={selectedMonth ? "ghost" : "secondary"}
                            className="w-full justify-start px-3 py-2"
                            onClick={() => {
                              setSelectedMonth(null);
                              setShowAllActivity(false);
                            }}
                          >
                            All Time
                          </Button>
                          {monthOptions.map((month) => (
                            <Button
                              key={month.toISOString()}
                              variant={selectedMonth && isSameMonth(selectedMonth, month) ? "secondary" : "ghost"}
                              className="w-full justify-start px-3 py-2"
                              onClick={() => {
                                setSelectedMonth(month);
                                setShowAllActivity(false);
                              }}
                            >
                              {formatMonth(month)}
                            </Button>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </CardHeader>
                <CardContent className="p-4 md:p-6">
                  {loading ? (
                    <div className="text-center py-6">Loading activity...</div>
                  ) : filteredActivity.length === 0 ? (
                    <div className="text-center py-6">
                      <BarChart3 className="h-8 w-8 md:h-12 md:w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">
                        {selectedMonth 
                          ? `No activity found for ${formatMonth(selectedMonth)}` 
                          : "No recent activity to display"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Activity will appear here as you manage your system
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredActivity.map((item) => (
                        <div key={item.id} className="flex items-start gap-3 p-3 border rounded-md">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground break-words">
                              {item.action} {formatCollectionName(item.collection)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1 break-words">
                              {formatDateTime(item.timestamp)}
                            </p>
                          </div>
                        </div>
                      ))}
                      {recentActivity.length > 5 && (
                        <div className="pt-2 flex justify-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAllActivity(!showAllActivity)}
                            className="text-xs"
                          >
                            {showAllActivity ? "Show Less" : "Show All Activity"}
                            {showAllActivity ? (
                              <ChevronUp className="ml-2 h-3 w-3" />
                            ) : (
                              <ChevronDown className="ml-2 h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "admins" && (
            <div className="space-y-4 md:space-y-6">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-foreground">Admins</h2>
                <p className="text-sm text-muted-foreground">
                  Manage admin accounts: create, edit email and password, remove
                </p>
                {myRole === "head" && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    Your role: <span className="font-semibold text-red-600">Head Admin</span>
                  </div>
                )}
              </div>

              {/* Create Admin Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Create Admin</CardTitle>
                  <CardDescription>
                    Only head admins can create new admin accounts.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {myRole === "head" ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="new-email" className="text-sm">Email</Label>
                          <Input
                            id="new-email"
                            value={newAdminEmail}
                            onChange={(e) => setNewAdminEmail(e.target.value)}
                            placeholder="admin@scanrice.com"
                            className="text-base"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-pass" className="text-sm">Temporary Password</Label>
                          <Input
                            id="new-pass"
                            type="password"
                            value={newAdminPassword}
                            onChange={(e) => setNewAdminPassword(e.target.value)}
                            placeholder="Set temporary password"
                            className="text-base"
                          />
                        </div>
                      </div>
                      {createError && (
                        <div className="text-red-600 text-sm p-2 bg-red-50 rounded">
                          {createError}
                        </div>
                      )}
                      <div className="pt-2">
                        <Button
                          onClick={createAdmin}
                          disabled={creating || !newAdminEmail || !newAdminPassword}
                          className="text-sm"
                        >
                          {creating ? "Creating..." : "Create Admin"}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        The new admin will have "admin" role. Only head admins can create new admins.
                      </p>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      Only head admins can create new admin accounts.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Admin List Card - FIXED FOR MOBILE */}
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-lg">Admin List</CardTitle>
                    <CardDescription>
                      {myRole === "head" ? "All registered admins" : "Only head admins can view this list"}
                    </CardDescription>
                  </div>
                  {myRole === "head" && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={refreshAdmins}
                      disabled={refreshing}
                      className="text-xs shrink-0"
                    >
                      <RefreshCw className={`h-3 w-3 mr-1 ${refreshing ? "animate-spin" : ""}`} />
                      Refresh
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {myRole !== "head" ? (
                    <div className="text-center py-8 border rounded bg-muted/20">
                      <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h4 className="font-semibold text-foreground">Admin Access Required</h4>
                      <p className="text-muted-foreground mt-2 text-sm">
                        Only Head Admins can view and manage the admin list.
                      </p>
                    </div>
                  ) : (
                    <div className="w-full overflow-x-auto">
                      {adminFetchError && (
                        <div className="mb-4 p-3 border rounded bg-yellow-50 text-yellow-700 text-sm">
                          <strong>Note:</strong> {adminFetchError}
                        </div>
                      )}
                      {admins.length === 0 ? (
                        <div className="text-center py-8 border rounded bg-muted/20">
                          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h4 className="font-semibold text-foreground">No Admins Found</h4>
                          <p className="text-muted-foreground mt-2 text-sm">
                            There are no registered admins yet. Create the first admin using the form above.
                          </p>
                        </div>
                      ) : (
                        <div className="w-full">
                          {/* Hidden header for screen readers / semantics */}
                          <div className="sr-only grid grid-cols-4 gap-4 p-4 font-medium">
                            <div>Email</div>
                            <div>Role</div>
                            <div>Created By</div>
                            <div>Actions</div>
                          </div>
                          <div className="space-y-3">
                            {admins.map((a) => (
                              <div 
                                key={a.uid} 
                                className="border rounded-lg p-4 bg-card"
                              >
                                <div className="flex justify-between items-start gap-3">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs text-muted-foreground">Email</p>
                                    <p className="font-medium truncate">{a.email}</p>
                                  </div>
                                  <div className="flex flex-col items-end gap-2">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => startEdit(a)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    {(a.uid !== currentUserUid) && (
                                      ((a.role !== "head") || myRole === "head") && (
                                        <Button
                                          size="sm"
                                          variant="destructive"
                                          onClick={() => removeAdmin(a.uid)}
                                          className="h-8 w-8 p-0"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      )
                                    )}
                                  </div>
                                </div>
                                <div className="mt-3 pt-3 border-t border-border">
                                  <p className="text-xs text-muted-foreground">Role</p>
                                  <span
                                    className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${
                                      a.role === "head"
                                        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200"
                                        : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200"
                                    }`}
                                  >
                                    {a.role}
                                  </span>
                                </div>
                                <div className="mt-3">
                                  <p className="text-xs text-muted-foreground">Created By</p>
                                  <p className="text-sm truncate">
                                    {a.createdByEmail || a.createdBy || "-"}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Edit Admin Modal */}
              {editing && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/40 p-4 z-50">
                  <div className="bg-background p-6 rounded-lg shadow-lg max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
                    <h4 className="font-semibold mb-4 text-lg">Edit Admin</h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="text-base"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>New Password (Optional)</Label>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="Leave blank to keep current password"
                            className="text-base pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Password must be at least 6 characters long
                        </p>
                      </div>
                    </div>
                    <div className="mt-6 flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setEditing(false)}
                        disabled={updating}
                      >
                        Cancel
                      </Button>
                      <Button onClick={saveEdit} disabled={updating}>
                        {updating ? "Updating..." : "Save Changes"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Other Sections */}
          {activeTab === "diseases" && (
            <div className="w-full max-w-7xl mx-auto px-2 sm:px-0">
              <DiseasesSection theme={theme} />
            </div>
          )}
          {activeTab === "solutions" && (
            <div className="w-full max-w-7xl mx-auto px-2 sm:px-0">
              <SolutionsSection theme={theme} />
            </div>
          )}
          {activeTab === "planting" && (
            <div className="w-full max-w-7xl mx-auto px-2 sm:px-0">
              <PlantingInfoSection theme={theme} />
            </div>
          )}
          {activeTab === "announcements" && (
            <div className="w-full max-w-7xl mx-auto px-2 sm:px-0">
              <AnnouncementsSection theme={theme} />
            </div>
          )}
          {activeTab === "feedback" && (
            <div className="w-full max-w-7xl mx-auto px-2 sm:px-0">
              <FeedbackSection theme={theme} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}