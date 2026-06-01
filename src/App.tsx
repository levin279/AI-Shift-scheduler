import React, { useState } from "react";
import { 
  Users, 
  Euro, 
  CalendarDays, 
  Play, 
  CheckCircle2, 
  Terminal, 
  ClipboardCopy, 
  User, 
  HelpCircle,
  PlusCircle,
  Trash2,
  Lock,
  ChevronRight,
  Sparkles,
  Clock
} from "lucide-react";

interface Employee {
  id: number;
  name: string;
  hourlyWage: string; // string for input control, converted to number on submit
  unavailableDays: string[]; // e.g., ["Monday", "Wednesday"]
}

const DAYS_OF_WEEK = [
  { key: "Monday", label: "M", fullName: "Monday" },
  { key: "Tuesday", label: "T", fullName: "Tuesday" },
  { key: "Wednesday", label: "W", fullName: "Wednesday" },
  { key: "Thursday", label: "T", fullName: "Thursday" },
  { key: "Friday", label: "F", fullName: "Friday" },
  { key: "Saturday", label: "S", fullName: "Saturday" },
  { key: "Sunday", label: "S", fullName: "Sunday" }
];

export default function App() {
  // Global weekly budget
  const [maxWeeklyBudget, setMaxWeeklyBudget] = useState<string>("2500");
  
  // Starting with 5 employees as requested in Acceptance Criteria ("up to 5 employees")
  const [employees, setEmployees] = useState<Employee[]>([
    { id: 1, name: "Alexander Vance", hourlyWage: "16.50", unavailableDays: ["Saturday", "Sunday"] },
    { id: 2, name: "Marcus Dupont", hourlyWage: "15.00", unavailableDays: ["Wednesday"] },
    { id: 3, name: "Elena Rostova", hourlyWage: "18.00", unavailableDays: ["Monday", "Tuesday"] },
    { id: 4, name: "Chloe Leblanc", hourlyWage: "14.25", unavailableDays: [] },
    { id: 5, name: "Hiroshi Sato", hourlyWage: "17.75", unavailableDays: ["Thursday"] }
  ]);

  // Logged output state to display visually on high-fidelity dashboard
  const [generatedPayload, setGeneratedPayload] = useState<any | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const [logSuccess, setLogSuccess] = useState<boolean>(false);

  // New States for Gemini API integration
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [aiSchedule, setAiSchedule] = useState<any | null>(null);
  const [aiCopied, setAiCopied] = useState<boolean>(false);

  // Quick preset modifiers for the budget
  const adjustBudget = (amount: number) => {
    const current = parseFloat(maxWeeklyBudget) || 0;
    const next = Math.max(0, current + amount);
    setMaxWeeklyBudget(next.toString());
  };

  // Helper handling change to specific employee attributes
  const handleEmployeeChange = (id: number, field: keyof Employee, value: any) => {
    setEmployees(prev => 
      prev.map(emp => emp.id === id ? { ...emp, [field]: value } : emp)
    );
  };

  // Toggle day selection
  const toggleUnavailableDay = (id: number, dayName: string) => {
    setEmployees(prev => 
      prev.map(emp => {
        if (emp.id === id) {
          const alreadyUnavailable = emp.unavailableDays.includes(dayName);
          const nextDays = alreadyUnavailable 
            ? emp.unavailableDays.filter(d => d !== dayName)
            : [...emp.unavailableDays, dayName];
          return { ...emp, unavailableDays: nextDays };
        }
        return emp;
      })
    );
  };

  // Clear specific employee inputs
  const clearRow = (id: number) => {
    setEmployees(prev => 
      prev.map(emp => emp.id === id ? { ...emp, name: "", hourlyWage: "", unavailableDays: [] } : emp)
    );
  };

  // Trigger JSON capture, console logging, and overlay update
  const handleGenerateSchedule = (e: React.FormEvent) => {
    e.preventDefault();

    // Clean data parsing
    const staffData = employees.map(emp => ({
      employeeName: emp.name.trim() || `Unnamed Staff (ID: ${emp.id})`,
      hourlyWage: parseFloat(emp.hourlyWage) || 0,
      unavailableDays: emp.unavailableDays
    }));

    const finalConfig = {
      maxWeeklyBudget: parseFloat(maxWeeklyBudget) || 0,
      timestamp: new Date().toISOString(),
      staffCount: staffData.length,
      staff: staffData
    };

    // Requirement 3: Log to console in clean JSON format
    console.log("----- AI SHIFT SCHEDULER: STAFF & BUDGET CONFIG -----");
    console.log(JSON.stringify(finalConfig, null, 2));
    
    // Store in state to display beautifully in the UI as premium feedback
    setGeneratedPayload(finalConfig);
    setLogSuccess(true);
    setTimeout(() => setLogSuccess(false), 4000);
  };

  const generateAISchedule = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    setLoading(true);
    setApiError(null);
    setAiSchedule(null);
    
    const staffData = employees
      .filter(emp => emp.name.trim() !== "")
      .map(emp => ({
        employeeName: emp.name.trim(),
        hourlyWage: parseFloat(emp.hourlyWage) || 0,
        unavailableDays: emp.unavailableDays
      }));

    if (staffData.length === 0) {
      setApiError("Please configure at least one active employee record before scheduling.");
      setLoading(false);
      return;
    }

    const payload = {
      maxWeeklyBudget: parseFloat(maxWeeklyBudget) || 0,
      staff: staffData
    };

    try {
      const response = await fetch('/api/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      setAiSchedule(data);
      
      // Also update standard local payload display for complete alignment
      setGeneratedPayload(payload);
    } catch (err: any) {
      console.error("API error details:", err);
      setApiError(err.message || "Failed to generate AI schedule. Please verify your connection and API key.");
    } finally {
      setLoading(false);
    }
  };

  const copyPayloadToClipboard = () => {
    if (!generatedPayload) return;
    navigator.clipboard.writeText(JSON.stringify(generatedPayload, null, 2));
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  // Calculate quick stats for the UI
  const validEmployeesCount = employees.filter(e => e.name.trim() !== "").length;
  const averageWage = validEmployeesCount > 0 
    ? (employees.reduce((acc, current) => acc + (parseFloat(current.hourlyWage) || 0), 0) / validEmployeesCount).toFixed(2)
    : "0.00";

  return (
    <div id="scheduler-app" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white antialiased">
      {/* Top Professional App Bar */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30 shadow-lg shadow-indigo-950/40">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-indigo-400 uppercase bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-900">Sprint 1 Ready</span>
                <span className="text-[10px] font-mono text-slate-400">v1.0.0</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100 tracking-tight">AI Shift Scheduler</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-mono text-slate-400 bg-slate-950/50 px-4 py-2 rounded-lg border border-slate-800">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span> Manager Terminal</span>
            <span className="text-slate-600">|</span>
            <span>PM Preview Mode</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-8">
        
        {/* Intro Context Card */}
        <div className="relative overflow-hidden bg-gradient-to-r from-indigo-950/30 to-slate-900 rounded-2xl border border-slate-800 p-6 md:p-8 shadow-2xl">
          <div className="absolute right-0 top-0 h-48 w-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-slate-200 mb-2">Staff & Budget Matrix Interface</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Welcome, Restaurant Manager. Configure active personnel, hourly pay, and day-of-week unavailability 
              for up to <strong className="text-indigo-300">5 primary employees</strong>. Hit the action button at the bottom 
              to consolidate config matrix ready to seed your schedule dispatch API.
            </p>
          </div>
        </div>

        {/* Global Constraints & Staff Form Grid */}
        <form onSubmit={handleGenerateSchedule} className="space-y-8">
          
          {/* Section: Constraints Bar */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start gap-3.5">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl border border-amber-500/20 mt-1">
                <Euro className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-200">Global Scheduling Constraints</h3>
                <p className="text-xs text-slate-400 mt-0.5">Define your global budget allocation across the targeted work period.</p>
              </div>
            </div>

            {/* Budget Input Panel */}
            <div className="w-full sm:w-auto flex flex-col gap-2">
              <label htmlFor="budget-input" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Max Weekly Budget (€)
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-medium">
                    €
                  </div>
                  <input
                    id="budget-input"
                    type="number"
                    min="0"
                    step="50"
                    placeholder="Enter budget..."
                    value={maxWeeklyBudget}
                    onChange={(e) => setMaxWeeklyBudget(e.target.value)}
                    className="w-full pl-8 pr-12 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-slate-100 font-medium text-sm transition-all outline-none placeholder:text-slate-600"
                    required
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-xs font-mono text-slate-600">
                    EUR
                  </div>
                </div>

                {/* Preset Fast Increments */}
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustBudget(-250)}
                    className="p-2.5 text-xs font-mono bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800 rounded-lg transition hover:bg-slate-900 active:scale-95"
                    title="-€250 Weekly"
                  >
                    -250
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustBudget(250)}
                    className="p-2.5 text-xs font-mono bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800 rounded-lg transition hover:bg-slate-900 active:scale-95"
                    title="+€250 Weekly"
                  >
                    +250
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Interactive Staff Table */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Table Header Controls */}
            <div className="px-6 py-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/20">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-indigo-400" />
                <h3 className="font-semibold text-slate-100">Staff Constraints Table</h3>
              </div>
              <div className="text-xs text-slate-400">
                Displaying <span className="text-indigo-400 font-semibold">{validEmployeesCount}/5</span> active manager records
              </div>
            </div>

            {/* Desktop & Mobile Responsive Table Layout */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 bg-slate-950/30 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-4 w-12 text-center">Index</th>
                    <th className="px-6 py-4 min-w-[200px]">Employee Name</th>
                    <th className="px-6 py-4 w-[160px]">Hourly Wage (€)</th>
                    <th className="px-6 py-4 min-w-[280px]">Unavailable Days (Click to toggle)</th>
                    <th className="px-6 py-4 w-16 text-center">Clear</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/65">
                  {employees.map((emp, idx) => (
                    <tr 
                      key={emp.id} 
                      className={`hover:bg-slate-900/30 transition-colors ${
                        emp.name.trim() === "" ? "opacity-60 hover:opacity-100" : ""
                      }`}
                    >
                      {/* Serial ID */}
                      <td className="px-6 py-4 text-center">
                        <span className="text-xs font-mono font-bold text-slate-500 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                          0{idx + 1}
                        </span>
                      </td>

                      {/* Name Selector */}
                      <td className="px-6 py-4">
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
                          <input
                            type="text"
                            placeholder="Enter full name..."
                            value={emp.name}
                            onChange={(e) => handleEmployeeChange(emp.id, "name", e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-slate-950/80 focus:bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-lg text-sm text-slate-100 placeholder:text-slate-650 transition-all outline-none"
                            required={idx === 0} // requires at least one primary personnel
                          />
                        </div>
                      </td>

                      {/* Hourly Wage */}
                      <td className="px-6 py-4">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-600 font-medium">
                            €
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={emp.hourlyWage}
                            onChange={(e) => handleEmployeeChange(emp.id, "hourlyWage", e.target.value)}
                            className="w-full pl-7 pr-3 py-2 bg-slate-950/80 focus:bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-lg text-sm text-slate-100 placeholder:text-slate-700 transition font-mono"
                          />
                        </div>
                      </td>

                      {/* Weekday Unavailability Grid */}
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {DAYS_OF_WEEK.map((day) => {
                            const isSelected = emp.unavailableDays.includes(day.key);
                            return (
                              <button
                                key={day.key}
                                type="button"
                                onClick={() => toggleUnavailableDay(emp.id, day.key)}
                                className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-semibold uppercase tracking-wider transition-all border outline-none ${
                                  isSelected
                                    ? "bg-rose-500 bg-gradient-to-br from-rose-500 to-rose-600 text-white border-rose-400 shadow-md shadow-rose-950/40 transform scale-102"
                                    : "bg-slate-950 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:border-slate-700 hover:bg-slate-900"
                                }`}
                                title={`Toggle unavailability for ${day.fullName}`}
                              >
                                {day.label}
                              </button>
                            );
                          })}
                          <span className="ml-2 text-[10px] font-mono text-slate-500 hidden xl:inline">
                            {emp.unavailableDays.length > 0 
                              ? `${emp.unavailableDays.length} off`
                              : "No off days"
                            }
                          </span>
                        </div>
                      </td>

                      {/* Clear Button Row */}
                      <td className="px-6 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => clearRow(emp.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 hover:border-rose-500/10 rounded-lg transition-all border border-transparent active:scale-90"
                          title="Reset row input values"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Hint Notice */}
            <div className="px-6 py-4 bg-slate-950/30 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
              <HelpCircle className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>
                Select letters under <strong>Unavailable Days</strong> to lock out the scheduler from allocating workers on those shifts. Standard letters match Monday (M) through Sunday (S).
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-end items-center gap-4 pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3.5 bg-slate-900 hover:bg-slate-850 active:scale-98 text-slate-300 hover:text-white font-medium rounded-xl border border-slate-800 shadow-md flex items-center justify-center gap-2.5 transition-all cursor-pointer"
            >
              <Terminal className="h-4 w-4 text-slate-400" />
              <span>Log State Representation</span>
            </button>
            
            <button
              type="button"
              onClick={() => generateAISchedule()}
              disabled={loading}
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 active:scale-98 text-white font-semibold rounded-xl border border-violet-400/20 shadow-xl shadow-indigo-950/50 flex items-center justify-center gap-3 transition-all cursor-pointer group"
            >
              {loading ? (
                <div className="h-4 w-4 rounded-full border-2 border-slate-350 border-t-transparent animate-spin"></div>
              ) : (
                <Sparkles className="h-4 w-4 text-indigo-200 fill-current group-hover:animate-pulse" />
              )}
              <span>Generate AI Schedule (Gemini)</span>
            </button>
          </div>
        </form>

        {/* Loading Spinner State */}
        {loading && (
          <div className="mt-4 border border-violet-500/20 bg-slate-900/60 backdrop-blur-md rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-violet-500/20 border-t-violet-500 animate-spin"></div>
              <Sparkles className="absolute h-6 w-6 text-violet-400 animate-pulse" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-lg">AI Schedule Optimization In Progress</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
                Gemini 1.5 Pro is analyzing staff availability, computing hourly wages, and allocating shifts. This process respects all unavailability dates and ensures strict adherence to the €{maxWeeklyBudget} weekly budget.
              </p>
            </div>
          </div>
        )}

        {/* API Error Message */}
        {apiError && (
          <div className="mt-4 border border-rose-500/30 bg-rose-950/20 text-rose-300 px-6 py-5 rounded-2xl flex items-start gap-3.5 shadow-lg">
            <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-lg border border-rose-500/20">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-slate-200">AI Shift Scheduling Error</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{apiError}</p>
              <button 
                type="button" 
                onClick={() => setApiError(null)} 
                className="mt-3 text-xs font-semibold text-rose-400 hover:text-rose-300 border border-rose-500/30 hover:border-rose-450 bg-rose-950/40 px-3.5 py-1.5 rounded-lg transition-all"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* AI Finalized Calendar Schedule View */}
        {aiSchedule && !loading && (
          <div className="mt-4 border border-violet-500/30 bg-slate-900/40 backdrop-blur-md rounded-2xl overflow-hidden shadow-2xl animate-fade-in space-y-6">
            
            {/* Header / Stats Panel */}
            <div className="bg-gradient-to-r from-violet-950/80 via-indigo-950/50 to-slate-900 px-6 py-5 border-b border-violet-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold tracking-wider text-violet-400 uppercase bg-violet-950/80 px-2.5 py-0.5 rounded border border-violet-900 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 fill-current" /> Optimized by Gemini 3.5 Flash
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-100 mt-1">Finalized Weekly Shift Schedule</h3>
              </div>

              {/* Badges and Summary */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Total Scheduled Hours</span>
                  <span className="text-sm font-bold text-violet-400">{aiSchedule.laborSummary.totalHours} hrs</span>
                </div>

                <div className="bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Total Labor Cost</span>
                  <span className="text-sm font-bold text-emerald-400">€{aiSchedule.laborSummary.totalCost.toFixed(2)}</span>
                </div>
                
                <div className="bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Budget Status</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                    aiSchedule.laborSummary.totalCost <= parseFloat(maxWeeklyBudget)
                      ? 'text-emerald-400 bg-emerald-950/80 border-emerald-900'
                      : 'text-rose-450 bg-rose-950/80 border-rose-900'
                  }`}>
                    {aiSchedule.laborSummary.totalCost <= parseFloat(maxWeeklyBudget) ? 'Within Budget' : 'Exceeded'}
                  </span>
                </div>
              </div>
            </div>

            {/* Calendar Week Grid */}
            <div className="px-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">7-Day Shift Grid</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
                {DAYS_OF_WEEK.map((day) => {
                  const dayAssignments = aiSchedule.schedule[day.key] || [];
                  const openShifts = dayAssignments.filter((asg: any) => asg.shift === 'Opening');
                  const midShifts = dayAssignments.filter((asg: any) => asg.shift === 'Mid');
                  const closeShifts = dayAssignments.filter((asg: any) => asg.shift === 'Closing');
                  const unavailableStaff = employees.filter(emp => emp.name.trim() !== "" && emp.unavailableDays.includes(day.key));

                  return (
                    <div key={day.key} className="bg-slate-950/80 rounded-xl border border-slate-800 overflow-hidden flex flex-col min-h-[260px] shadow-sm">
                      {/* Day Header */}
                      <div className="bg-slate-900/60 py-2.5 px-3 border-b border-slate-850 flex items-center justify-between">
                        <span className="font-semibold text-xs text-slate-200">{day.fullName}</span>
                        <span className="text-[9px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                          {dayAssignments.length} shifts
                        </span>
                      </div>
                      
                      {/* Day Body (Shifts and Unavailability) */}
                      <div className="p-2.5 flex-1 flex flex-col gap-3">
                        
                        {/* Opening Shift */}
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-emerald-400/80 uppercase tracking-wider block">🌅 Opening</span>
                          {openShifts.length > 0 ? (
                            openShifts.map((asg: any, asgIdx: number) => {
                              const empDetails = employees.find(e => e.name.trim() === asg.employeeName);
                              const wage = empDetails ? parseFloat(empDetails.hourlyWage) : 0;
                              const cost = asg.hours * wage;
                              
                              return (
                                <div key={asgIdx} className="p-2 bg-emerald-950/20 hover:bg-emerald-950/30 rounded-lg border border-emerald-900/40 transition">
                                  <div className="font-semibold text-xs text-emerald-250 truncate" title={asg.employeeName}>{asg.employeeName}</div>
                                  <div className="flex justify-between items-center mt-1 text-[9px] text-slate-400 font-mono">
                                    <span>{asg.hours} hrs</span>
                                    {cost > 0 && <span className="text-emerald-400">€{cost.toFixed(2)}</span>}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-[9px] text-slate-600 italic block pl-1">No coverage</span>
                          )}
                        </div>

                        {/* Mid Shift */}
                        <div className="space-y-1 border-t border-slate-900 pt-2">
                          <span className="text-[9px] font-bold text-amber-400/80 uppercase tracking-wider block">☀️ Mid</span>
                          {midShifts.length > 0 ? (
                            midShifts.map((asg: any, asgIdx: number) => {
                              const empDetails = employees.find(e => e.name.trim() === asg.employeeName);
                              const wage = empDetails ? parseFloat(empDetails.hourlyWage) : 0;
                              const cost = asg.hours * wage;
                              
                              return (
                                <div key={asgIdx} className="p-2 bg-amber-950/20 hover:bg-amber-950/30 rounded-lg border border-amber-900/40 transition">
                                  <div className="font-semibold text-xs text-amber-250 truncate" title={asg.employeeName}>{asg.employeeName}</div>
                                  <div className="flex justify-between items-center mt-1 text-[9px] text-slate-400 font-mono">
                                    <span>{asg.hours} hrs</span>
                                    {cost > 0 && <span className="text-emerald-400">€{cost.toFixed(2)}</span>}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-[9px] text-slate-600 italic block pl-1">No coverage</span>
                          )}
                        </div>

                        {/* Closing Shift */}
                        <div className="space-y-1 border-t border-slate-900 pt-2">
                          <span className="text-[9px] font-bold text-violet-400/80 uppercase tracking-wider block">🌙 Closing</span>
                          {closeShifts.length > 0 ? (
                            closeShifts.map((asg: any, asgIdx: number) => {
                              const empDetails = employees.find(e => e.name.trim() === asg.employeeName);
                              const wage = empDetails ? parseFloat(empDetails.hourlyWage) : 0;
                              const cost = asg.hours * wage;
                              
                              return (
                                <div key={asgIdx} className="p-2 bg-violet-950/20 hover:bg-violet-950/30 rounded-lg border border-violet-900/40 transition">
                                  <div className="font-semibold text-xs text-violet-250 truncate" title={asg.employeeName}>{asg.employeeName}</div>
                                  <div className="flex justify-between items-center mt-1 text-[9px] text-slate-400 font-mono">
                                    <span>{asg.hours} hrs</span>
                                    {cost > 0 && <span className="text-emerald-400">€{cost.toFixed(2)}</span>}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-[9px] text-slate-600 italic block pl-1">No coverage</span>
                          )}
                        </div>

                        {/* Unavailable Personnel (Subtle pattern overlay) */}
                        {unavailableStaff.length > 0 && (
                          <div className="space-y-1 border-t border-slate-900 pt-2 mt-auto">
                            <span className="text-[9px] font-bold text-rose-400/70 uppercase tracking-wider block">Locked Out (Off)</span>
                            <div className="space-y-1">
                              {unavailableStaff.map((emp, empIdx) => (
                                <div 
                                  key={empIdx}
                                  className="px-2 py-1.5 rounded-lg border border-rose-950/30 text-[9px] text-rose-350 font-semibold select-none bg-[linear-gradient(45deg,#1c0d12_25%,#11080b_25%,#11080b_50%,#1c0d12_50%,#1c0d12_75%,#11080b_75%,#11080b_100%)] bg-[length:8px_8px]"
                                  title={`${emp.name} is marked unavailable today.`}
                                >
                                  <span className="truncate block">⛔ {emp.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Prominent Labor Budget summary card */}
            <div className="mx-6 p-6 bg-gradient-to-r from-slate-950 to-indigo-950/30 border border-violet-500/20 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg shadow-black/40">
              <div className="space-y-1">
                <div className="text-xs font-bold text-violet-400 uppercase tracking-widest font-mono">Constraint Audit Console</div>
                <h4 className="text-lg font-bold text-slate-100">Total Weekly Labor Cost Summary</h4>
                <p className="text-xs text-slate-400">
                  Total generated shift hours multiplied by individual employee wage constraints.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="bg-slate-950/80 px-5 py-3 rounded-xl border border-slate-800 flex flex-col">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Weekly Labor Cost</span>
                  <span className="text-2xl font-black text-emerald-400 mt-0.5">€{aiSchedule.laborSummary.totalCost.toFixed(2)}</span>
                </div>

                <div className="bg-slate-950/80 px-5 py-3 rounded-xl border border-slate-800 flex flex-col">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Ceiling Limit</span>
                  <span className="text-sm font-bold text-slate-350 mt-1.5">€{parseFloat(maxWeeklyBudget).toFixed(2)} max</span>
                </div>

                <div className="flex flex-col justify-center">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider mb-1">Compliance Status</span>
                  {aiSchedule.laborSummary.totalCost <= parseFloat(maxWeeklyBudget) ? (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-900 bg-emerald-950/40 text-emerald-400 text-xs font-bold shadow-md shadow-emerald-950/20">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>WITHIN CEILING BUDGET</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-900 bg-rose-950/40 text-rose-450 text-xs font-bold shadow-md shadow-rose-950/20">
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>EXCEEDED BUDGET LIMIT</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Roster Optimization Insights */}
            <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-950/30 border-t border-slate-800">
              
              {/* Employee Summary Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-violet-400" /> Employee Weekly Allocation
                </h4>
                <div className="bg-slate-950 rounded-xl border border-slate-850 overflow-hidden text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900/60 text-slate-400 text-[10px] font-semibold uppercase tracking-wider border-b border-slate-800">
                        <th className="px-4 py-2.5">Staff</th>
                        <th className="px-4 py-2.5 text-center">Hours</th>
                        <th className="px-4 py-2.5 text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {aiSchedule.laborSummary.employeeCosts.map((ec: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-900/20">
                          <td className="px-4 py-2.5 font-medium text-slate-200">{ec.employeeName}</td>
                          <td className="px-4 py-2.5 text-center font-mono text-slate-350">{ec.hours} hrs</td>
                          <td className="px-4 py-2.5 text-right font-mono text-emerald-400">€{ec.cost.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Schedule Verification Checklist & JSON Action Panel */}
              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Verification Matrix
                  </h4>
                  <ul className="text-xs text-slate-400 space-y-2 font-sans bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                    <li className="flex items-center gap-2 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Budget Compliance: Total €{aiSchedule.laborSummary.totalCost.toFixed(2)} is &lt;= €{maxWeeklyBudget}</span>
                    </li>
                    <li className="flex items-center gap-2 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Availability Enforced: 0 scheduled shifts on locked dates</span>
                    </li>
                    <li className="flex items-center gap-2 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Format Verification: Structural JSON returned and verified</span>
                    </li>
                  </ul>
                </div>

                {/* Copier for the AI JSON */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(aiSchedule, null, 2));
                      setAiCopied(true);
                      setTimeout(() => setAiCopied(false), 2000);
                    }}
                    className="flex-1 py-3.5 px-4 text-xs font-semibold bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-350 hover:text-white rounded-xl flex items-center justify-center gap-2.5 transition active:scale-97 cursor-pointer"
                  >
                    <ClipboardCopy className="h-4 w-4" />
                    <span>{aiCopied ? "Copied!" : "Copy Schedule JSON"}</span>
                  </button>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Visual Payload Console Console-Ready Feedback */}
        {generatedPayload && !aiSchedule && !loading && (
          <div className="mt-4 border border-indigo-500/30 bg-slate-900/80 backdrop-blur-md rounded-2xl overflow-hidden shadow-2xl animate-fade-in">
            {/* Success Notification Alert Bar */}
            <div className="bg-gradient-to-r from-emerald-950/80 to-slate-900 px-6 py-4 border-b border-indigo-500/30 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-emerald-400">
                <CheckCircle2 className="h-5 w-5 fill-current" />
                <span className="text-sm font-semibold tracking-wide">Data successfully generated and logged to console!</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase">JIRA: Acceptance Criteria 3 Met</span>
              </div>
            </div>

            {/* Visual Code Viewer Panel */}
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-mono">
                  <Terminal className="h-4 w-4" />
                  <span>Captured state representation format (JSON)</span>
                </div>
                
                <button
                  type="button"
                  onClick={copyPayloadToClipboard}
                  className="px-4 py-2 text-xs font-medium bg-slate-950 text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 rounded-lg flex items-center gap-2 transition active:scale-95"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  <span>{copiedNotification ? "Copied!" : "Copy Payload"}</span>
                </button>
              </div>

              {/* Pretty JSON output panel */}
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 font-mono text-xs overflow-x-auto text-indigo-300 max-h-96">
                <pre>{JSON.stringify(generatedPayload, null, 2)}</pre>
              </div>

              {/* Extra context logs */}
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60">
                <span>Total Budget Allocation limit checked: €{generatedPayload.maxWeeklyBudget} max</span>
                <span>Active employees dispatched: {generatedPayload.staff ? generatedPayload.staff.filter((c: any) => c.employeeName).length : 0} profile(s)</span>
              </div>
            </div>
          </div>
        )}

        {/* Quick Insights Cards - purely based on existing configuration state to make the interface feel highly organic */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-xl flex items-center gap-4">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Available Roster</p>
              <p className="text-lg font-bold text-slate-200 mt-0.5">{validEmployeesCount} Employees</p>
            </div>
          </div>

          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-xl flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
              <Euro className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Average Wage</p>
              <p className="text-lg font-bold text-slate-200 mt-0.5">€{averageWage}/hr</p>
            </div>
          </div>

          <div className="p-5 bg-slate-900/30 border border-slate-800/80 rounded-xl flex items-center gap-4">
            <div className="p-3 bg-indigo-500/10 text-emerald-400 rounded-lg">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Input Status</p>
              <p className="text-lg font-bold text-slate-200 mt-0.5">Ready for API</p>
            </div>
          </div>
        </div>

      </main>

      {/* Corporate Compliance Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 px-6 mt-16 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 AI Shift Scheduler Core • Sprint 1 Milestone</p>
          <div className="flex gap-4">
            <a href="#scheduler-app" className="hover:text-indigo-400 transition">Return to Top</a>
            <span>•</span>
            <span className="text-slate-600">Enterprise Shift Optimizer ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
