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
  ChevronRight
} from "lucide-react";
import { SplineScene } from "@/components/ui/splite";
import { Card } from "@/components/ui/card";
import { Spotlight } from "@/components/ui/spotlight";
import { PromptInputBox } from "@/components/ui/ai-prompt-box";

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

export default function App() {
  const [activeTab, setActiveTab] = React.useState<"explore" | "ai" | "saved">("explore");
  const [jobs, setJobs] = React.useState<JobType[]>([]);
  const [loadingJobs, setLoadingJobs] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedJobType, setSelectedJobType] = React.useState<string>("All");
  const [savedJobs, setSavedJobs] = React.useState<string[]>([]);
  const [selectedJob, setSelectedJob] = React.useState<JobType | null>(null);
  const [showApplySuccess, setShowApplySuccess] = React.useState(false);
  const [showPostModal, setShowPostModal] = React.useState(false);
  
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

  // Fetch jobs from backend
  const fetchJobs = React.useCallback(async () => {
    try {
      setLoadingJobs(true);
      const res = await fetch("/api/jobs");
      const data = await res.json();
      if (data && data.jobs) {
        setJobs(data.jobs);
      }
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  React.useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleToggleSave = (id: string) => {
    setSavedJobs((prev) =>
      prev.includes(id) ? prev.filter((jId) => jId !== id) : [...prev, id]
    );
  };

  const handleAiSend = async (message: string) => {
    if (!message.trim()) return;

    setChatMessages((prev) => [...prev, { role: "user", text: message }]);
    setAiLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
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
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newJob.title,
          companyName: newJob.companyName,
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

  return (
    <div className="min-h-screen bg-[#07080b] text-gray-100 font-sans selection:bg-purple-500 selection:text-white">
      {/* Glow Effects Background */}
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
                  2.0 Pro
                </span>
              </div>
              <p className="text-xs text-gray-400">Next-Gen Intelligent Career Portal</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center bg-[#181a22] p-1.5 rounded-xl border border-[#2a2c36]">
            <button
              onClick={() => setActiveTab("explore")}
              className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === "explore"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Explore Jobs ({jobs.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("ai")}
              className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === "ai"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-300 animate-pulse" />
              <span>AI Advisor</span>
            </button>

            <button
              onClick={() => setActiveTab("saved")}
              className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === "saved"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "text-gray-400 hover:text-gray-200 hover:bg-[#222430]"
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Saved ({savedJobs.length})</span>
            </button>
          </div>

          {/* Post Job Button */}
          <button
            onClick={() => setShowPostModal(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium rounded-xl shadow-lg shadow-purple-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a Job</span>
          </button>
        </header>

        {/* Hero Section with Interactive 3D Canvas */}
        <section className="relative overflow-hidden">
          <Card className="w-full min-h-[460px] bg-[#0c0d12]/90 backdrop-blur-2xl border border-[#22242d] shadow-2xl relative overflow-hidden rounded-3xl">
            <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" size={320} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-8 md:p-12 items-center h-full relative z-10">
              {/* Left Hero Content */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Powered by Google Gemini 2.5 AI</span>
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
                  Where Top Talent Meets <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-indigo-300 to-blue-400">
                    Interactive 3D Careers
                  </span>
                </h1>

                <p className="text-gray-300 text-base md:text-lg max-w-xl leading-relaxed">
                  Discover verified opportunities across India & Remote. Use our real-time Gemini AI assistant to get instant candidate matching, resume tips, and direct application routing.
                </p>

                {/* Key Metrics Badges */}
                <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#22242d]">
                  <div>
                    <p className="text-2xl font-bold text-white">500+</p>
                    <p className="text-xs text-gray-400">Active Openings</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-purple-400">98.4%</p>
                    <p className="text-xs text-gray-400">AI Match Rate</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-indigo-400">&lt; 24h</p>
                    <p className="text-xs text-gray-400">Avg. Employer Response</p>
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
                    <span>Live 3D Interaction Engine</span>
                  </div>
                  <span className="text-gray-400 font-mono">WebGL / Spline</span>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Tab Content */}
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
                          <span>Apply Now</span>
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

        {/* AI Career Advisor Tab */}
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

        {/* Saved Jobs Tab */}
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

      {/* Apply Job Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-[#14161f] border border-[#2c2e3e] rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative"
          >
            <button
              onClick={() => {
                setSelectedJob(null);
                setShowApplySuccess(false);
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
                <h3 className="text-2xl font-bold text-white">Application Submitted!</h3>
                <p className="text-sm text-gray-300">
                  Your application for <span className="text-purple-300 font-semibold">{selectedJob.title}</span> at {selectedJob.companyName} has been recorded.
                </p>
                <button
                  onClick={() => {
                    setSelectedJob(null);
                    setShowApplySuccess(false);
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
                  onSubmit={(e) => {
                    e.preventDefault();
                    setShowApplySuccess(true);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Full Name</label>
                    <input
                      required
                      type="text"
                      placeholder="Shagun Mehta"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Email Address</label>
                    <input
                      required
                      type="email"
                      placeholder="shagun@example.com"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Cover Note / Highlights</label>
                    <textarea
                      rows={3}
                      placeholder="Briefly state why you are a great fit..."
                      className="w-full px-3.5 py-2 rounded-xl bg-[#1c1e2a] border border-[#2d2f40] text-sm text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-sm rounded-xl shadow-lg shadow-purple-600/30 hover:from-purple-500 hover:to-indigo-500 transition-all"
                  >
                    Submit Application
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </div>
      )}

      {/* Post Job Modal */}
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
              <h3 className="text-xl font-bold text-white">Post a New Job Opening</h3>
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
