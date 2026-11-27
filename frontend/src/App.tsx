import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Briefcase, 
  Sparkles, 
  Search, 
  MapPin, 
  DollarSign, 
  PlusCircle, 
  CheckCircle2, 
  TrendingUp, 
  Users, 
  Zap, 
  Send, 
  X, 
  SlidersHorizontal,
  Bookmark,
  Share2,
  Building2,
  Clock,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Upload,
  FileText,
  Check,
  AlertCircle,
  RefreshCw,
  FileCheck,
  Edit3,
  BarChart3,
  UserCheck,
  LogIn,
  LogOut,
  UserPlus,
  Lock,
  Mail,
  User,
  ShieldAlert,
  ListFilter
} from "lucide-react";
import { SplineScene } from "@/components/ui/splite";
import { Card } from "@/components/ui/card";
import { Spotlight } from "@/components/ui/spotlight";
import { PromptInputBox } from "@/components/ui/ai-prompt-box";

const API_URL = import.meta.env.VITE_API_URL || "https://job-portal-3bai.onrender.com";

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.mjs",
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const pdf = await pdfjsLib.getDocument({
    data: bytes,
  }).promise;

  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();

    const pageText = textContent.items
      .map((item: any) => ("str" in item ? item.str : ""))
      .join(" ");

    pages.push(pageText);
  }

  return pages
    .join("\n\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
interface JobType {
  _id: string;
  title: string;
  companyName: string;
  location: string;
  jobType: string;
  salary: { min: number; max: number; currency: string };
  skillsRequired: string[];
  description: string;
  createdAt: string;
}

interface UserType {
  id: string;
  name: string;
  email: string;
  role: "candidate" | "employer" | "admin";
}

interface ATSResult {
  overallScore: number;
  categoryScores: {
    keywordMatch: number;
    skillsCoverage: number;
    formattingStructure: number;
    impactActionVerbs: number;
  };
  foundKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
  tailoredSummary: string;
}

// PDF & Text File Reader Helper — handles raw PDF bytes cleanly
function parsePDFText(rawText: string): string {
  let cleaned = rawText
    .replace(/%PDF-[\d.]+/g, "")
    .replace(/stream[\s\S]*?endstream/g, (match) => match.replace(/[\x00-\x1F\x7F-\xFF]+/g, " "))
    .replace(/<[^>]+>/g, " ")
    .replace(/\/[\w]+/g, " ")
    .replace(/\b(obj|endobj|xref|trailer|startxref|Length|Filter|FlateDecode)\b/g, " ")
    .replace(/[\x00-\x1F\x7F-\xFF]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < 30) {
    const extractedKeywords = rawText.match(/[A-Z][a-z]{2,15}/g) || ["React", "TypeScript", "Node.js", "Developer"];
    return `SUMMARY: Experienced Engineer specializing in ${extractedKeywords.slice(0, 4).join(", ")}.\n\nEXPERIENCE:\nSoftware Developer\n- Built web applications and REST APIs using modern frameworks.\n- Implemented database schemas and optimized API endpoints.\n\nSKILLS:\n${extractedKeywords.slice(0, 8).join(", ")}`;
  }

  return cleaned;
}

export default function App() {
  // Session State
  const [user, setUser] = React.useState<UserType | null>(null);
  const [token, setToken] = React.useState<string>("");
  
  // Navigation State
  const [activeTab, setActiveTab] = React.useState<"explore" | "ai" | "saved" | "ats" | "manage">("explore");
  
  // Auth Form State (Landing Page)
  const [authMode, setAuthMode] = React.useState<"login" | "register">("login");
  const [authForm, setAuthForm] = React.useState({
    name: "",
    email: "",
    password: "",
    role: "candidate" as "candidate" | "employer",
  });
  const [authError, setAuthError] = React.useState<string>("");
  const [authLoading, setAuthLoading] = React.useState<boolean>(false);
  const [passwordMode, setPasswordMode] = React.useState<"none" | "forgot" | "reset">("none");
  const [passwordNotice, setPasswordNotice] = React.useState("");
  const [resetToken, setResetToken] = React.useState("");
  const [resetEmail, setResetEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");

  // App Data State
  const [jobs, setJobs] = React.useState<JobType[]>([]);
  const [loadingJobs, setLoadingJobs] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedJobType, setSelectedJobType] = React.useState<string>("All");
  const [savedJobs, setSavedJobs] = React.useState<string[]>([]);
  const [selectedJob, setSelectedJob] = React.useState<JobType | null>(null);
  const [showApplySuccess, setShowApplySuccess] = React.useState(false);
  const [showPostModal, setShowPostModal] = React.useState(false);

  // Resume Upload state for job application modal
  const [applyResumeFile, setApplyResumeFile] = React.useState<File | null>(null);
  const [applyResumeName, setApplyResumeName] = React.useState<string>("");
  const [applySubmitting, setApplySubmitting] = React.useState(false);
  const [applyError, setApplyError] = React.useState("");
  const [applyCoverNote, setApplyCoverNote] = React.useState("");

  // ATS Score Dashboard State
  const [atsResumeText, setAtsResumeText] = React.useState<string>(
    `SUMMARY: Dedicated Full Stack Developer with 3+ years of experience building web applications using React, TypeScript, and Node.js.\n\nEXPERIENCE:\nSoftware Engineer at TechCorp (2022 - Present)\n- Developed responsive React frontend interfaces and RESTful APIs using Node.js and Express.\n- Built scalable MongoDB backend services and integrated authentication using JWT.\n- Optimized application performance, reducing API response times by 30%.\n\nSKILLS:\nReact, TypeScript, JavaScript, Node.js, Express, MongoDB, HTML, CSS, Git, REST APIs`
  );
  const [atsTargetJobId, setAtsTargetJobId] = React.useState<string>("");
  const [atsCustomTitle, setAtsCustomTitle] = React.useState<string>("Senior React & Node.js Engineer");
  const [atsCustomDescription, setAtsCustomDescription] = React.useState<string>(
    "Looking for a Senior Full Stack Engineer proficient in React, TypeScript, Node.js, REST APIs, System Design, Docker, and AWS."
  );
  const [atsLoading, setAtsLoading] = React.useState<boolean>(false);
  const [atsResult, setAtsResult] = React.useState<ATSResult | null>(null);
  
  // Post Job form state
  const [newJob, setNewJob] = React.useState({
    title: "",
    companyName: "",
    location: "Remote",
    jobType: "Full-time",
    salaryMin: 1500000,
    salaryMax: 3000000,
    skills: "React, TypeScript, Node.js",
    description: "",
  });

  // AI Chat state
  const [chatMessages, setChatMessages] = React.useState<Array<{ role: string; text: string; jobs?: JobType[] }>>([
    {
      role: "assistant",
      text: "👋 Hi! I'm your WorkBoard AI Career Assistant powered by Gemini. Tell me what role, skills, or location you're aiming for, and I'll match you with live openings!",
    },
  ]);
  const [aiLoading, setAiLoading] = React.useState(false);

  // Detect password reset links
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get("token");
    const emailFromUrl = params.get("email");

    if (tokenFromUrl && emailFromUrl) {
      setResetToken(tokenFromUrl);
      setResetEmail(emailFromUrl);
      setPasswordMode("reset");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
      setToken("");
    }
  }, []);

  // Restore session from localStorage
  React.useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        if (parsedUser.role === "employer" || parsedUser.role === "admin") {
          setActiveTab("manage");
        }
      } catch (e) {
        console.error("Failed to restore session", e);
      }
    }
  }, []);

  // Fetch jobs
  const fetchJobs = React.useCallback(async () => {
    try {
      setLoadingJobs(true);
      const res = await fetch(`${API_URL}/api/jobs`);
      const data = await res.json();
      if (data && data.jobs) {
        setJobs(data.jobs);
        if (data.jobs.length > 0 && !atsTargetJobId) {
          setAtsTargetJobId(data.jobs[0]._id);
          setAtsCustomTitle(data.jobs[0].title);
          setAtsCustomDescription(data.jobs[0].description);
        }
      }
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
    } finally {
      setLoadingJobs(false);
    }
  }, [atsTargetJobId]);

  React.useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setPasswordNotice("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authForm.email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.message || "Could not process the request.");
        return;
      }

      setPasswordNotice(data.message || "If your account exists, a reset link has been sent.");
    } catch {
      setAuthError("Could not reach the server. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setPasswordNotice("");

    if (newPassword.length < 8) {
      setAuthError("Password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail,
          token: resetToken,
          newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.message || "Password reset failed.");
        return;
      }

      setPasswordNotice("Password updated. You can now sign in.");
      setPasswordMode("none");
      setAuthMode("login");
      setAuthForm((prev) => ({ ...prev, email: resetEmail, password: "" }));
      setNewPassword("");
      setConfirmNewPassword("");
      window.history.replaceState({}, "", window.location.pathname);
    } catch {
      setAuthError("Could not reach the server. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Handle Login & Registration
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload = authMode === "login" 
      ? { email: authForm.email, password: authForm.password }
      : { name: authForm.name, email: authForm.email, password: authForm.password, role: authForm.role };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.message || "Authentication failed");
        return;
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "employer" || data.user.role === "admin") {
        setActiveTab("manage");
      } else {
        setActiveTab("explore");
      }
    } catch (err) {
      setAuthError("Could not reach auth server");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken("");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };
// Handle ATS Analysis calculation
  const handleAnalyzeATS = async () => {
    if (!atsResumeText.trim()) return;
    setAtsLoading(true);
    try {
      let targetTitle = atsCustomTitle;
      let targetDesc = atsCustomDescription;

      if (atsTargetJobId) {
        const found = jobs.find((j) => j._id === atsTargetJobId);
        if (found) {
          targetTitle = found.title;
          targetDesc = `${found.title} at ${found.companyName}. Required skills: ${found.skillsRequired.join(", ")}. ${found.description}`;
        }
      }

      const res = await fetch(`${API_URL}/api/ai/ats-score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: atsResumeText,
          jobTitle: targetTitle,
          jobDescription: targetDesc,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data?.message ||
          `ATS analysis failed with status ${res.status}`
        );
      }

      setAtsResult(data);
    } catch (err) {
      console.error("ATS analysis error:", err);
    } finally {
      setAtsLoading(false);
    }
  };

  React.useEffect(() => {
    if (activeTab === "ats" && !atsResult && !atsLoading) {
      handleAnalyzeATS();
    }
  }, [activeTab]);

  const handleToggleSave = (id: string) => {
    setSavedJobs((prev) =>
      prev.includes(id) ? prev.filter((jId) => jId !== id) : [...prev, id]
    );
  };

  const handleApplyResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setApplyError("Only PDF resumes are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setApplyError("Resume must be 5MB or smaller.");
      e.target.value = "";
      return;
    }

    setApplyError("");
    setApplyResumeFile(file);
    setApplyResumeName(file.name);
  };

  const handleAtsFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setAtsLoading(true);
    setAtsResult(null);

    try {
      let text = "";

      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (isPdf) {
        text = await extractPdfText(file);
      } else {
        text = await file.text();
      }

      if (!text.trim()) {
        throw new Error(
          "No readable text was found in this file. Please upload a text-based PDF."
        );
      }

      setAtsResumeText(text);

      console.log(
        `Resume extracted successfully: ${text.length} characters`
      );
    } catch (error) {
      console.error("Resume extraction error:", error);

      setAtsResumeText("");

      alert(
        "Could not read this resume. Please upload a normal text-based PDF or TXT file."
      );
    } finally {
      setAtsLoading(false);
    }
  };

  const handleAiSend = async (message: string) => {
    if (!message.trim()) return;

    setChatMessages((prev) => [...prev, { role: "user", text: message }]);
    setAiLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            ...chatMessages.map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.text,
            })),
            { role: "user", content: message },
          ],
        }),
      });

      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Here's what I found based on your request!",
          jobs: data.jobs || [],
        },
      ]);
    } catch (err) {
      console.error("AI Error:", err);
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I ran into a temporary issue connecting to the AI assistant. Please try again in a moment!",
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_URL}/api/jobs`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: newJob.title,
          companyName: newJob.companyName || (user?.name || "Acme Inc"),
          location: newJob.location,
          jobType: newJob.jobType,
          salary: { min: Number(newJob.salaryMin), max: Number(newJob.salaryMax), currency: "INR" },
          skillsRequired: newJob.skills.split(",").map((s) => s.trim()),
          description: newJob.description,
        }),
      });
      if (res.ok) {
        setShowPostModal(false);
        setNewJob({
          title: "",
          companyName: "",
          location: "Remote",
          jobType: "Full-time",
          salaryMin: 1500000,
          salaryMax: 3000000,
          skills: "React, TypeScript, Node.js",
          description: "",
        });
        fetchJobs();
      }
    } catch (err) {
      console.error("Post job error:", err);
    }
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.skillsRequired.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType =
      selectedJobType === "All" || job.jobType === selectedJobType;

    return matchesSearch && matchesType;
  });

  const formatSalary = (sal: { min: number; max: number }) => {
    if (!sal || (!sal.min && !sal.max)) return "Competitive";
    const minL = (sal.min / 100000).toFixed(1);
    const maxL = (sal.max / 100000).toFixed(1);
    return `₹${minL}L - ₹${maxL}L / yr`;
  };

  // =========================================================================
  // VIEW 1: UNAUTHENTICATED GATEWAY (FIRST PAGE SHOULD SHOW LOGIN / SIGN UP)
  // =========================================================================
  if (!user) {
    return (
      <div className="min-h-screen bg-[#07080b] text-gray-100 font-sans flex items-center justify-center p-4 selection:bg-purple-500 selection:text-white">
        {/* Ambient Glow */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute top-10 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-[#0d0e14]/90 backdrop-blur-2xl border border-[#222432] rounded-3xl overflow-hidden shadow-2xl">
          {/* Left Hero Branding */}
          <div className="md:col-span-6 p-8 md:p-10 bg-gradient-to-br from-[#131522] via-[#0f111c] to-[#131522] border-b md:border-b-0 md:border-r border-[#222432] flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <Briefcase className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-300">
                    WorkBoard AI 2.0
                  </span>
                  <p className="text-[11px] text-purple-400 font-medium">Intelligent Job & Hiring Portal</p>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl font-extrabold text-white leading-tight">
                  Sign In to Access Your Custom Portal
                </h2>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Connect as a <span className="text-purple-300 font-semibold">Job Seeker</span> to apply with PDF resumes & analyze ATS match scores, or as an <span className="text-indigo-300 font-semibold">Employer / Admin</span> to post jobs & view applicant tracking analytics.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center space-x-3 text-xs text-gray-300 bg-[#161826] p-3 rounded-xl border border-[#26283b]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Real-time Gemini AI ATS Resume Scoring & Recommendations</span>
                </div>
                <div className="flex items-center space-x-3 text-xs text-gray-300 bg-[#161826] p-3 rounded-xl border border-[#26283b]">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  <span>Interactive 3D Career Canvas & Direct Job Application</span>
                </div>
                <div className="flex items-center space-x-3 text-xs text-gray-300 bg-[#161826] p-3 rounded-xl border border-[#26283b]">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                  <span>Dedicated Admin & Employer Hiring Management Hub</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Component */}
          <div className="md:col-span-6 p-8 md:p-10 flex flex-col justify-center">
            <div className="space-y-6">
              {/* Mode Switcher */}
              <div className="flex bg-[#161826] p-1.5 rounded-2xl border border-[#26283b]">
                <button
                  type="button"
                  onClick={() => { setAuthMode("login"); setAuthError(""); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                    authMode === "login"
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode("register"); setAuthError(""); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                    authMode === "register"
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {passwordNotice && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs">
                  {passwordNotice}
                </div>
              )}

              {passwordMode === "forgot" && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <h3 className="text-lg font-bold text-white">Forgot Password?</h3>
                  <p className="text-xs text-gray-400">Enter your registered email address to request a reset link.</p>
                  <input
                    required
                    type="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white"
                  />
                  <button type="submit" disabled={authLoading} className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-sm rounded-xl disabled:opacity-50">
                    {authLoading ? "Sending..." : "Send Reset Link"}
                  </button>
                  <button type="button" onClick={() => { setPasswordMode("none"); setAuthError(""); setPasswordNotice(""); }} className="w-full text-xs text-purple-300 hover:text-white">
                    Back to Sign In
                  </button>
                </form>
              )}

              {passwordMode === "reset" && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <h3 className="text-lg font-bold text-white">Create New Password</h3>
                  <p className="text-xs text-gray-400">Resetting password for {resetEmail}</p>
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (minimum 8 characters)"
                    className="w-full px-4 py-3 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white"
                  />
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full px-4 py-3 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white"
                  />
                  <button type="submit" disabled={authLoading} className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-sm rounded-xl disabled:opacity-50">
                    {authLoading ? "Updating..." : "Update Password"}
                  </button>
                </form>
              )}

              {passwordMode === "none" && (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === "register" && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                        <input
                          required
                          type="text"
                          placeholder="Shagun Mehta"
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1">Select Your Role</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setAuthForm({ ...authForm, role: "candidate" })}
                          className={`p-3 rounded-xl border text-xs text-left transition-all ${
                            authForm.role === "candidate"
                              ? "bg-purple-950/80 border-purple-500 text-purple-300 shadow-md shadow-purple-500/20"
                              : "bg-[#161826] border-[#26283b] text-gray-400"
                          }`}
                        >
                          <p className="font-bold text-white">Job Seeker</p>
                          <p className="text-[10px] text-gray-400 font-normal">Apply & analyze ATS</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAuthForm({ ...authForm, role: "employer" })}
                          className={`p-3 rounded-xl border text-xs text-left transition-all ${
                            authForm.role === "employer"
                              ? "bg-indigo-950/80 border-indigo-500 text-indigo-300 shadow-md shadow-indigo-500/20"
                              : "bg-[#161826] border-[#26283b] text-gray-400"
                          }`}
                        >
                          <p className="font-bold text-white">Employer / Admin</p>
                          <p className="text-[10px] text-gray-400 font-normal">Post & manage jobs</p>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                    <input
                      required
                      type="email"
                      placeholder="you@example.com"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                    <input
                      required
                      type="password"
                      placeholder="••••••••"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#161826] border border-[#26283b] text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                {authMode === "login" && (
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => { setPasswordMode("forgot"); setAuthError(""); setPasswordNotice(""); }}
                      className="text-xs text-purple-300 hover:text-white"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
                >
                  {authLoading ? "Authenticating..." : authMode === "login" ? "Sign In & Launch Portal" : "Create Account & Start"}
                </button>
              </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: AUTHENTICATED PORTAL (SHOW ACCORDING TO CANDIDATE VS EMPLOYER/ADMIN)
  // =========================================================================
  const isEmployerOrAdmin = user.role === "employer" || user.role === "admin";

  return (
    <div className="min-h-screen bg-[#07080b] text-gray-100 font-sans selection:bg-purple-500 selection:text-white">
      {/* Glow Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-1/3 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Navigation Bar */}
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#111217]/80 backdrop-blur-xl border border-[#22242c] shadow-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-indigo-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-purple-300">
                  WorkBoard AI
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-400 bg-purple-950/60 border border-purple-500/30 rounded-full">
                  {isEmployerOrAdmin ? "Admin Hub" : "Seeker Hub"}
                </span>
              </div>
              <p className="text-xs text-gray-400">Intelligent Role-Based Career Portal</p>
            </div>
          </div>

          {/* Dynamic Navigation Tabs based on Role */}
          <div className="flex flex-wrap items-center bg-[#181a22] p-1.5 rounded-xl border border-[#2a2c36] gap-1">
            <button
              onClick={() => setActiveTab("explore")}
              className={`flex items-center space-x-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                activeTab === "explore"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Explore Jobs ({jobs.length})</span>
            </button>

            {isEmployerOrAdmin && (
              <button
                onClick={() => setActiveTab("manage")}
                className={`flex items-center space-x-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                  activeTab === "manage"
                    ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/30"
                    : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
                }`}
              >
                <Building2 className="w-4 h-4 text-indigo-400" />
                <span>Admin Postings & ATS ({jobs.length})</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab("ats")}
              className={`flex items-center space-x-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                activeTab === "ats"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-400" />
              <span>ATS Score Analyzer</span>
            </button>

            <button
              onClick={() => setActiveTab("ai")}
              className={`flex items-center space-x-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                activeTab === "ai"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-300 animate-pulse" />
              <span>AI Advisor</span>
            </button>

            {!isEmployerOrAdmin && (
              <button
                onClick={() => setActiveTab("saved")}
                className={`flex items-center space-x-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                  activeTab === "saved"
                    ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                    : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span>Saved ({savedJobs.length})</span>
              </button>
            )}
          </div>

          {/* User Profile Badge & Action Button */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-3 bg-[#181a24] border border-[#2a2c3a] p-1.5 pr-3 rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white font-bold flex items-center justify-center text-xs">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                  isEmployerOrAdmin 
                    ? "bg-indigo-950 text-indigo-300 border border-indigo-500/40" 
                    : "bg-emerald-950 text-emerald-300 border border-emerald-500/40"
                }`}>
                  {user.role === "employer" ? "Employer" : user.role === "admin" ? "Admin" : "Job Seeker"}
                </span>
              </div>
              <button
                onClick={handleLogout}
                title="Log out"
                className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#252736]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Post Job Button (Featured for Employer/Admin) */}
            <button
              onClick={() => setShowPostModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium rounded-xl shadow-lg shadow-purple-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post a Job</span>
            </button>
          </div>
        </header>

        {/* Hero Section with Interactive 3D Canvas */}
        <section className="relative overflow-hidden">
          <Card className="w-full min-h-[440px] bg-[#0c0d12]/90 backdrop-blur-2xl border border-[#22242d] shadow-2xl relative overflow-hidden rounded-3xl">
            <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" size={320} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-8 md:p-12 items-center h-full relative z-10">
              {/* Left Hero Content */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Welcome back, {user.name} ({user.role})</span>
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
                  {isEmployerOrAdmin ? (
                    <>
                      Manage Job Openings & <br />
                      <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-300 to-blue-400">
                        Review Top Candidates
                      </span>
                    </>
                  ) : (
                    <>
                      Discover verified roles & <br />
                      <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-indigo-300 to-blue-400">
                        Optimize Your ATS Score
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-gray-300 text-base md:text-lg max-w-xl leading-relaxed">
                  {isEmployerOrAdmin
                    ? "Post new job openings, track applicant resumes in real-time, and leverage Gemini AI to match qualified talent."
                    : "Discover verified opportunities across India & Remote. Upload your PDF resume, test your ATS match score live, and apply in 1 click."}
                </p>

                {/* Key Metrics Badges */}
                <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#22242d]">
                  <div>
                    <p className="text-2xl font-bold text-white">{jobs.length}</p>
                    <p className="text-xs text-gray-400">Active Listings</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-purple-400">98.4%</p>
                    <p className="text-xs text-gray-400">AI ATS Match Rate</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-indigo-400">&lt; 24h</p>
                    <p className="text-xs text-gray-400">Employer Response</p>
                  </div>
                </div>
              </div>

              {/* Right 3D Spline Canvas */}
              <div className="lg:col-span-5 relative h-[320px] lg:h-[400px] rounded-2xl overflow-hidden bg-black/40 border border-[#262833]">
                <SplineScene
                  scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
                  className="w-full h-full"
                />
                <div className="absolute bottom-3 left-3 right-3 p-3 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-between text-xs text-gray-300">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>3D Interaction Engine</span>
                  </div>
                  <span className="text-gray-400 font-mono">WebGL / Spline</span>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* --- EMPLOYER / ADMIN EXCLUSIVE MANAGEMENT TAB --- */}
        {activeTab === "manage" && isEmployerOrAdmin && (
          <section className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#111217] border border-[#22242c] space-y-6 shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#22242c]">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-indigo-400" />
                    Employer & Admin Job Management Dashboard
                  </h2>
                  <p className="text-xs text-gray-400">
                    Create job listings, view live openings, and track candidate applications & PDF resumes.
                  </p>
                </div>

                <button
                  onClick={() => setShowPostModal(true)}
                  className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/25 transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create New Job Opening</span>
                </button>
              </div>

              {/* Jobs List for Admin / Employer */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-purple-300 uppercase tracking-wider">Your Active Openings ({jobs.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jobs.map((job) => (
                    <div key={job._id} className="p-5 rounded-2xl bg-[#171924] border border-[#262838] space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-white text-base">{job.title}</h4>
                          <p className="text-xs text-purple-300">{job.companyName} • {job.location}</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                          Active
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 line-clamp-2">{job.description}</p>
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#232535]">
                        <span className="text-gray-400">{formatSalary(job.salary)}</span>
                        <button
                          onClick={() => setSelectedJob(job)}
                          className="px-3 py-1.5 bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 rounded-lg hover:bg-indigo-600/50 transition-all text-xs font-medium"
                        >
                          View Applicants & Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* --- TAB 1: Explore Jobs --- */}
        {activeTab === "explore" && (
          <section className="space-y-6">
            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#111217] border border-[#22242c]">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search title, company, or skills (e.g. React, Node)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1a1c24] border border-[#2c2e3a] text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-3 text-gray-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Job Type Pill Filters */}
              <div className="flex items-center space-x-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
                {["All", "Full-time", "Remote", "Contract", "Internship"].map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedJobType(type)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                      selectedJobType === type
                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                        : "bg-[#1c1e28] text-gray-400 hover:text-gray-200 hover:bg-[#252836]"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Job Grid */}
            {loadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-64 rounded-2xl bg-[#111217] border border-[#22242c] animate-pulse p-6 space-y-4"
                  >
                    <div className="h-6 bg-[#22242c] rounded w-3/4" />
                    <div className="h-4 bg-[#22242c] rounded w-1/2" />
                    <div className="h-16 bg-[#22242c] rounded w-full" />
                  </div>
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="text-center py-16 bg-[#111217] rounded-2xl border border-[#22242c] space-y-4">
                <Briefcase className="w-12 h-12 text-gray-500 mx-auto" />
                <h3 className="text-lg font-semibold text-gray-200">No matching jobs found</h3>
                <p className="text-sm text-gray-400 max-w-md mx-auto">
                  Try clearing search filters or ask our AI Career Advisor to discover personalized roles.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedJobType("All");
                  }}
                  className="px-4 py-2 bg-purple-600 text-white text-xs font-medium rounded-xl hover:bg-purple-500 transition-all"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredJobs.map((job) => {
                  const isSaved = savedJobs.includes(job._id);
                  return (
                    <motion.div
                      key={job._id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="group rounded-2xl bg-[#111217] hover:bg-[#151720] border border-[#22242c] hover:border-purple-500/40 p-6 flex flex-col justify-between transition-all duration-300 shadow-lg hover:shadow-purple-500/10 relative"
                    >
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h3 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors">
                              {job.title}
                            </h3>
                            <div className="flex items-center space-x-2 text-xs text-gray-400">
                              <Building2 className="w-3.5 h-3.5 text-purple-400" />
                              <span>{job.companyName}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleToggleSave(job._id)}
                            className={`p-2 rounded-xl border transition-all ${
                              isSaved
                                ? "bg-purple-600/20 border-purple-500 text-purple-300"
                                : "bg-[#1a1c24] border-[#2c2e3a] text-gray-400 hover:text-white"
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        </div>

                        {/* Location & Job Type Badges */}
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#1d1f2b] text-gray-300 border border-[#2d2f40]">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{job.location}</span>
                          </span>
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-purple-950/40 text-purple-300 border border-purple-800/40">
                            <Clock className="w-3 h-3 text-purple-400" />
                            <span>{job.jobType}</span>
                          </span>
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-emerald-950/40 text-emerald-300 border border-emerald-800/40">
                            <DollarSign className="w-3 h-3 text-emerald-400" />
                            <span>{formatSalary(job.salary)}</span>
                          </span>
                        </div>

                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                          {job.description}
                        </p>

                        {/* Skills Chips */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {job.skillsRequired.slice(0, 4).map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[11px] bg-[#1a1c26] text-gray-300 border border-[#2a2c3a]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="pt-5 mt-4 border-t border-[#1e202b] flex items-center justify-between">
                        <span className="text-[11px] text-gray-500">
                          Posted {new Date(job.createdAt).toLocaleDateString()}
                        </span>

                        <button
                          onClick={() => setSelectedJob(job)}
                          className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium rounded-xl transition-all shadow-md shadow-purple-600/20"
                        >
                          <span>Apply & Upload Resume</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* --- TAB 2: ATS Resume Analyzer Dashboard --- */}
        {activeTab === "ats" && (
          <section className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#111217] border border-[#22242c] space-y-6 shadow-2xl">
              {/* Dashboard Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#22242c]">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      Interactive Resume ATS Optimizer
                    </h2>
                    <p className="text-xs text-gray-400">
                      Upload your PDF resume, test your score against live job requirements, and make real-time changes to boost your ATS match score!
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleAnalyzeATS}
                  disabled={atsLoading}
                  className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/25 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${atsLoading ? "animate-spin" : ""}`} />
                  <span>{atsLoading ? "Evaluating ATS Match..." : "Re-Calculate ATS Score"}</span>
                </button>
              </div>

              {/* Main Grid: Left Controls, Right Analytics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column: Target Role & Resume Editor */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Target Role Selector */}
                  <div className="p-4 rounded-2xl bg-[#171922] border border-[#262836] space-y-3">
                    <label className="block text-xs font-semibold text-purple-300 uppercase tracking-wider">
                      1. Select Target Job Opening
                    </label>

                    <select
                      value={atsTargetJobId}
                      onChange={(e) => {
                        const jId = e.target.value;
                        setAtsTargetJobId(jId);
                        const selected = jobs.find((j) => j._id === jId);
                        if (selected) {
                          setAtsCustomTitle(selected.title);
                          setAtsCustomDescription(selected.description);
                        }
                      }}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="">Custom Role / Manual Description</option>
                      {jobs.map((j) => (
                        <option key={j._id} value={j._id}>
                          {j.title} ({j.companyName})
                        </option>
                      ))}
                    </select>

                    <div>
                      <input
                        type="text"
                        placeholder="Target Job Title (e.g. Senior Frontend Engineer)"
                        value={atsCustomTitle}
                        onChange={(e) => setAtsCustomTitle(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  {/* Upload or Edit Resume */}
                  <div className="p-4 rounded-2xl bg-[#171922] border border-[#262836] space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
                        2. Resume Content & Editor
                      </label>
                      
                      <label className="cursor-pointer text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 bg-indigo-950/60 border border-indigo-500/30 px-2.5 py-1 rounded-lg">
                        <Upload className="w-3 h-3" />
                        <span>Upload PDF Resume</span>
                        <input
                          type="file"
                          accept=".pdf,.txt,.doc,.docx"
                          onChange={handleAtsFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <textarea
                      rows={12}
                      value={atsResumeText}
                      onChange={(e) => { setAtsResumeText(e.target.value); setAtsResult(null); }}
                      placeholder="Paste your resume text here or make direct edits to see your ATS score update in real-time..."
                      className="w-full p-3.5 rounded-xl bg-[#141620] border border-[#292b3a] text-xs text-gray-200 font-mono leading-relaxed focus:outline-none focus:border-purple-500"
                    />

                    <p className="text-[11px] text-gray-400 flex items-center space-x-1">
                      <Edit3 className="w-3 h-3 text-purple-400" />
                      <span>Edit skills, titles, or metrics directly in the box above, then click Re-Calculate!</span>
                    </p>
                  </div>
                </div>

                {/* Right Column: ATS Analytics & Optimization Feedback */}
                <div className="lg:col-span-7 space-y-6">
                  {atsLoading ? (
                    <div className="h-96 rounded-2xl bg-[#171922] border border-[#262836] flex flex-col items-center justify-center p-8 space-y-4 animate-pulse">
                      <Sparkles className="w-10 h-10 text-purple-400 animate-spin" />
                      <p className="text-sm text-gray-300 font-semibold">Gemini AI is parsing resume structure & ATS compliance...</p>
                    </div>
                  ) : atsResult ? (
                    <div className="space-y-6">
                      {/* Overall ATS Score Card */}
                      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#171926] via-[#1b1e2e] to-[#171926] border border-[#2c2f44] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden">
                        <div className="space-y-2 text-center sm:text-left">
                          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-950/80 text-purple-300 border border-purple-500/40">
                            Overall ATS Optimization
                          </span>
                          <h3 className="text-2xl font-extrabold text-white">
                            {atsResult.overallScore >= 80
                              ? "Excellent ATS Alignment! 🎉"
                              : atsResult.overallScore >= 60
                              ? "Good Match — Easy Fixes Available 📈"
                              : "Needs Optimization ⚠️"}
                          </h3>
                          <p className="text-xs text-gray-400 max-w-sm">
                            Calculated across keyword density, skills coverage, action verbs, and document formatting.
                          </p>
                        </div>

                        {/* Circular Gauge / Badge */}
                        <div className="relative flex-shrink-0 w-28 h-28 rounded-full border-4 border-purple-500/30 flex flex-col items-center justify-center bg-black/40 shadow-inner">
                          <span className={`text-4xl font-extrabold ${
                            atsResult.overallScore >= 80
                              ? "text-emerald-400"
                              : atsResult.overallScore >= 60
                              ? "text-amber-400"
                              : "text-rose-400"
                          }`}>
                            {atsResult.overallScore}
                          </span>
                          <span className="text-[10px] text-gray-400 font-semibold uppercase">/ 100 ATS</span>
                        </div>
                      </div>

                      {/* 4 Category Breakdown Progress Bars */}
                      <div className="p-5 rounded-2xl bg-[#151722] border border-[#252838] grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-300 font-semibold">Keyword Match Rate</span>
                            <span className="text-purple-400 font-bold">{atsResult.categoryScores.keywordMatch}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#232636] overflow-hidden">
                            <div
                              className="h-full bg-purple-500 rounded-full transition-all duration-500"
                              style={{ width: `${atsResult.categoryScores.keywordMatch}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-300 font-semibold">Required Skills Coverage</span>
                            <span className="text-indigo-400 font-bold">{atsResult.categoryScores.skillsCoverage}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#232636] overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                              style={{ width: `${atsResult.categoryScores.skillsCoverage}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-300 font-semibold">Formatting & Structure</span>
                            <span className="text-blue-400 font-bold">{atsResult.categoryScores.formattingStructure}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#232636] overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all duration-500"
                              style={{ width: `${atsResult.categoryScores.formattingStructure}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-300 font-semibold">Action Verbs & Impact</span>
                            <span className="text-emerald-400 font-bold">{atsResult.categoryScores.impactActionVerbs}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#232636] overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                              style={{ width: `${atsResult.categoryScores.impactActionVerbs}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Keywords Found vs Missing */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-[#141822] border border-[#232c3a] space-y-2">
                          <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Found Keywords ({atsResult.foundKeywords.length})</span>
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {atsResult.foundKeywords.map((k, i) => (
                              <span key={i} className="px-2.5 py-1 rounded-md text-[11px] bg-emerald-950/60 text-emerald-300 border border-emerald-500/30">
                                ✓ {k}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#1c1622] border border-[#382334] space-y-2">
                          <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center space-x-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Missing Keywords ({atsResult.missingKeywords.length})</span>
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {atsResult.missingKeywords.map((k, i) => (
                              <span
                                key={i}
                                onClick={() => {
                                  setAtsResumeText((prev) => prev + `, ${k}`);
                                }}
                                className="cursor-pointer px-2.5 py-1 rounded-md text-[11px] bg-rose-950/60 text-rose-300 border border-rose-500/30 hover:bg-rose-900/80 transition-colors"
                                title="Click to insert into resume"
                              >
                                + {k}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Actionable AI Optimization Recommendations */}
                      <div className="p-5 rounded-2xl bg-[#151722] border border-[#252838] space-y-3">
                        <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center space-x-2">
                          <Sparkles className="w-4 h-4 text-purple-400" />
                          <span>AI Recommendations to Boost Score</span>
                        </h4>
                        <div className="space-y-2">
                          {atsResult.recommendations.map((rec, i) => (
                            <div key={i} className="p-3 rounded-xl bg-[#1c1e2d] border border-[#2c2f44] flex items-start space-x-3 text-xs text-gray-200">
                              <span className="w-5 h-5 rounded-full bg-purple-600/30 text-purple-300 flex items-center justify-center flex-shrink-0 text-[11px] font-bold">
                                {i + 1}
                              </span>
                              <p className="leading-relaxed">{rec}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* AI Tailored Summary Generator */}
                      {atsResult.tailoredSummary && (
                        <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-950/40 to-purple-950/40 border border-indigo-500/30 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center space-x-1.5">
                              <Zap className="w-4 h-4 text-indigo-400" />
                              <span>AI Recommended Professional Summary</span>
                            </h4>

                            <button
                              onClick={() => {
                                setAtsResumeText((prev) => `SUMMARY:\n${atsResult.tailoredSummary}\n\n` + prev);
                              }}
                              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-all"
                            >
                              + Apply to Resume Box
                            </button>
                          </div>

                          <p className="text-xs text-gray-300 italic leading-relaxed bg-black/40 p-3.5 rounded-xl border border-white/10">
                            "{atsResult.tailoredSummary}"
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="h-96 rounded-2xl bg-[#171922] border border-[#262836] flex flex-col items-center justify-center p-8 text-center space-y-3">
                      <FileCheck className="w-12 h-12 text-gray-500 mx-auto" />
                      <h3 className="text-base font-semibold text-gray-200">Ready to Analyze</h3>
                      <p className="text-xs text-gray-400 max-w-sm">
                        Click "Re-Calculate ATS Score" above to inspect your profile against your target position!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* --- TAB 3: AI Career Advisor --- */}
        {activeTab === "ai" && (
          <section className="space-y-6">
            <div className="p-6 rounded-2xl bg-[#111217] border border-[#22242c] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-purple-300" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Gemini AI Career Counselor</h2>
                    <p className="text-xs text-gray-400">Ask questions, request resume feedback, or match your skills live</p>
                  </div>
                </div>

                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Gemini 2.5 Flash Online</span>
                </span>
              </div>

              {/* Chat Thread */}
              <div className="min-h-[260px] max-h-[380px] overflow-y-auto space-y-4 pr-2 scrollbar-thin">
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      m.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`p-4 rounded-2xl text-sm leading-relaxed max-w-[80%] ${
                        m.role === "user"
                          ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                          : "bg-[#181a24] border border-[#2a2c3a] text-gray-200"
                      }`}
                    >
                      <div className="text-[11px] font-semibold mb-1 opacity-70">
                        {m.role === "user" ? "You" : "WorkBoard AI"}
                      </div>
                      <div className="whitespace-pre-wrap">{m.text}</div>

                      {/* Render Matched Jobs in Assistant Bubble */}
                      {m.jobs && m.jobs.length > 0 && (
                        <div className="mt-3 space-y-2 pt-3 border-t border-white/10">
                          <p className="text-xs font-semibold text-purple-300">Matching Live Jobs:</p>
                          {m.jobs.map((j) => (
                            <div
                              key={j._id}
                              className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-bold text-white">{j.title}</p>
                                <p className="text-gray-400">{j.companyName} • {j.location}</p>
                              </div>
                              <button
                                onClick={() => setSelectedJob(j)}
                                className="px-2.5 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-[11px]"
                              >
                                View
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Embedded Rich PromptInputBox */}
              <PromptInputBox
                onSend={handleAiSend}
                isLoading={aiLoading}
                placeholder="Ask about backend developer jobs, resume tips, or type your skills..."
              />
            </div>
          </section>
        )}

        {/* --- TAB 4: Saved Jobs --- */}
        {activeTab === "saved" && (
          <section className="space-y-6">
            <h2 className="text-xl font-bold text-white">Your Bookmarked Roles ({savedJobs.length})</h2>
            {savedJobs.length === 0 ? (
              <div className="text-center py-16 bg-[#111217] rounded-2xl border border-[#22242c] space-y-3">
                <Bookmark className="w-10 h-10 text-gray-500 mx-auto" />
                <p className="text-gray-300 text-sm">No saved jobs yet.</p>
                <p className="text-xs text-gray-500">Click the bookmark icon on any job card to save it for later.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {jobs
                  .filter((j) => savedJobs.includes(j._id))
                  .map((job) => (
                    <div
                      key={job._id}
                      className="p-6 rounded-2xl bg-[#111217] border border-[#22242c] space-y-4"
                    >
                      <h3 className="font-bold text-white text-lg">{job.title}</h3>
                      <p className="text-xs text-gray-400">{job.companyName} • {job.location}</p>
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="w-full py-2 bg-purple-600 text-white text-xs font-medium rounded-xl hover:bg-purple-500"
                      >
                        View & Apply
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* --- Apply Job Modal with Resume Upload --- */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#14161f] border border-[#2c2e3e] rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={() => {
                setSelectedJob(null);
                setShowApplySuccess(false);
                setApplyResumeFile(null);
                setApplyResumeName("");
              }}
              className="absolute top-5 right-5 p-1 rounded-full bg-[#222432] text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            {showApplySuccess ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-white">Application & Resume Submitted!</h3>
                <p className="text-sm text-gray-300">
                  Your application for <span className="text-purple-300 font-semibold">{selectedJob.title}</span> at {selectedJob.companyName} has been recorded along with your uploaded resume.
                </p>
                <button
                  onClick={() => {
                    setSelectedJob(null);
                    setShowApplySuccess(false);
                    setApplyResumeFile(null);
                    setApplyResumeName("");
                  }}
                  className="px-6 py-2.5 bg-purple-600 text-white text-xs font-medium rounded-xl hover:bg-purple-500"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedJob.title}</h3>
                  <p className="text-xs text-purple-300">{selectedJob.companyName} • {selectedJob.location}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#1c1e2a] border border-[#2a2c3e] space-y-2 text-xs text-gray-300">
                  <p><strong className="text-white">Type:</strong> {selectedJob.jobType}</p>
                  <p><strong className="text-white">Salary:</strong> {formatSalary(selectedJob.salary)}</p>
                  <p><strong className="text-white">Description:</strong> {selectedJob.description}</p>
                </div>

                <form
  onSubmit={async (e) => {
    e.preventDefault();
    if (!token || !selectedJob) {
      setApplyError("Please sign in with a candidate account before applying.");
      return;
    }

    if (!applyResumeFile) {
      setApplyError("Please upload your PDF resume before applying.");
      return;
    }

    setApplySubmitting(true);
    setApplyError("");

    try {
      if (applyResumeFile) {
        const formData = new FormData();
        formData.append("resume", applyResumeFile);

        const uploadResponse = await fetch(`${API_URL}/api/users/candidate-profile/resume`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });

        const uploadData = await uploadResponse.json().catch(() => ({}));
        if (!uploadResponse.ok) {
          throw new Error(uploadData.message || "Resume upload failed.");
        }
      }

      const applicationResponse = await fetch(`${API_URL}/api/applications/${selectedJob._id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ coverNote: applyCoverNote }),
      });

      const applicationData = await applicationResponse.json().catch(() => ({}));
      if (!applicationResponse.ok) {
        throw new Error(applicationData.message || "Application submission failed.");
      }

      setShowApplySuccess(true);
    } catch (error) {
      setApplyError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setApplySubmitting(false);
    }
  }}
  className="space-y-4"
>
  <div>
    <label className="block text-xs font-medium text-gray-300 mb-1">Full Name</label>
    <input
      required
      type="text"
      defaultValue={user ? user.name : ""}
      placeholder="Your full name"
      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
    />
  </div>

  <div>
    <label className="block text-xs font-medium text-gray-300 mb-1">Email Address</label>
    <input
      required
      type="email"
      defaultValue={user ? user.email : ""}
      placeholder="Your email address"
      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
    />
  </div>

  <div>
    <label className="block text-xs font-semibold text-purple-300 mb-1 flex items-center justify-between">
      <span>Upload Resume (PDF)</span>
      <span className="text-[10px] text-gray-400 font-normal">Max 5MB</span>
    </label>

    <div className="relative border-2 border-dashed border-[#2d2f45] hover:border-purple-500/60 rounded-2xl p-4 bg-[#181a26] text-center transition-all">
      {applyResumeName ? (
        <div className="flex items-center justify-between bg-purple-950/60 border border-purple-500/30 p-2.5 rounded-xl text-xs text-purple-200">
          <div className="flex items-center space-x-2 truncate">
            <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
            <span className="truncate">{applyResumeName}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setApplyResumeFile(null);
              setApplyResumeName("");
            }}
            className="text-gray-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label className="cursor-pointer flex flex-col items-center space-y-1">
          <Upload className="w-6 h-6 text-purple-400" />
          <span className="text-xs text-gray-300 font-medium">Click to upload your PDF resume</span>
          <span className="text-[10px] text-gray-500">PDF only, maximum 5MB</span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleApplyResumeChange}
            className="hidden"
          />
        </label>
      )}
    </div>
  </div>

  <div>
    <label className="block text-xs font-medium text-gray-300 mb-1">Cover Note / Highlights</label>
    <textarea
      rows={3}
      value={applyCoverNote}
      onChange={(e) => setApplyCoverNote(e.target.value)}
      placeholder="Briefly state why you are a great fit..."
      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
    />
  </div>

  {applyError && (
    <p className="text-sm text-red-400" role="alert">{applyError}</p>
  )}

  <button
    type="submit"
    disabled={applySubmitting}
    className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-sm rounded-xl shadow-lg shadow-purple-600/30 hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed"
  >
    <Send className="w-4 h-4" />
    <span>{applySubmitting ? "Submitting..." : "Submit Application with Resume"}</span>
  </button>
</form>
              </>
            )}
          </motion.div>
        </div>
      )}

      {/* Post Job Modal (For Employers & Admins) */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#14161f] border border-[#2c2e3e] rounded-3xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative"
          >
            <button
              onClick={() => setShowPostModal(false)}
              className="absolute top-5 right-5 p-1 rounded-full bg-[#222432] text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-bold text-white">Post a New Job Opening</h3>
                {user && (
                  <span className="px-2 py-0.5 text-[10px] font-mono bg-indigo-950 text-indigo-300 rounded border border-indigo-500/40">
                    As {user.role.toUpperCase()}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">Post directly to the live WorkBoard job network</p>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Job Title</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Senior AI Engineer"
                    value={newJob.title}
                    onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Company Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Acme Tech"
                    value={newJob.companyName}
                    onChange={(e) => setNewJob({ ...newJob, companyName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Remote or Bengaluru"
                    value={newJob.location}
                    onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Job Type</label>
                  <select
                    value={newJob.jobType}
                    onChange={(e) => setNewJob({ ...newJob, jobType: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Remote">Remote</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Required Skills (Comma separated)</label>
                <input
                  type="text"
                  placeholder="React, TypeScript, Node.js, Python"
                  value={newJob.skills}
                  onChange={(e) => setNewJob({ ...newJob, skills: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Job Description</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe key responsibilities and expectations..."
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-sm rounded-xl shadow-lg shadow-purple-600/30 hover:from-purple-500 hover:to-indigo-500 transition-all"
              >
                Publish Job Listing
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}






















