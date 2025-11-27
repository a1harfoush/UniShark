"use client";

import React, { useState, useEffect } from 'react';
import { 
  Terminal, Activity, ShieldAlert, Database, Zap, Clock, 
  ChevronRight, ChevronDown, User, AlertTriangle, CheckCircle2, 
  XCircle, Search, Wifi, FileText, GraduationCap, 
  Calendar as CalendarIcon, Lock, Eye, EyeOff, Webhook, Mail, 
  Save, RefreshCw, ShieldCheck, Bell, Speaker, BarChart3, 
  ArrowUpRight, Siren, ArrowLeft, Settings, TrendingUp, TrendingDown
} from 'lucide-react';

// Terminal Glow Design System Colors
const colors = {
  bg: { primary: '#1A1A1D', secondary: '#252528' },
  text: { primary: '#C3E88D', secondary: '#8F93A2', interactive: '#89DDFF', heading: '#FFFFFF' },
  accent: { primary: '#89DDFF', secondary: '#82AAFF' },
  state: { success: '#76FF03', warning: '#FF9100', error: '#F44336', disabled: '#4A4A4D' },
  glow: { primary: 'rgba(137, 221, 255, 0.4)', success: 'rgba(118, 255, 3, 0.4)', error: 'rgba(244, 67, 54, 0.4)' }
};

// ============ REUSABLE COMPONENTS ============

// HUD Card with corner brackets
const HUDCard = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div 
    className={`relative p-6 rounded border transition-all duration-300 ${className}`}
    style={{ 
      backgroundColor: 'rgba(37, 37, 40, 0.8)',
      borderColor: '#4A4A4D',
      backdropFilter: 'blur(2px)',
      boxShadow: 'inset 0 0 15px rgba(0,0,0,0.5)'
    }}
  >
    {/* Corner brackets */}
    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2" style={{ borderColor: colors.text.secondary }} />
    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2" style={{ borderColor: colors.text.secondary }} />
    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2" style={{ borderColor: colors.text.secondary }} />
    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2" style={{ borderColor: colors.text.secondary }} />
    {children}
  </div>
);

// Stat Card with trends
interface StatCardProps {
  title: string;
  value: string;
  subValue: string;
  subType: 'positive' | 'negative' | 'neutral';
  icon: React.ElementType;
  color: 'cyan' | 'rose' | 'blue' | 'emerald';
}

const StatCard = ({ title, value, subValue, subType, icon: Icon, color }: StatCardProps) => {
  const colorMap = {
    cyan: { bg: 'rgba(137, 221, 255, 0.1)', border: 'rgba(137, 221, 255, 0.3)', text: colors.accent.primary },
    rose: { bg: 'rgba(244, 67, 54, 0.1)', border: 'rgba(244, 67, 54, 0.3)', text: colors.state.error },
    blue: { bg: 'rgba(130, 170, 255, 0.1)', border: 'rgba(130, 170, 255, 0.3)', text: colors.accent.secondary },
    emerald: { bg: 'rgba(118, 255, 3, 0.1)', border: 'rgba(118, 255, 3, 0.3)', text: colors.state.success }
  };
  const subTypeColors = {
    positive: colors.state.success,
    negative: colors.state.error,
    neutral: colors.text.secondary
  };

  return (
    <HUDCard>
      <div className="flex items-start justify-between mb-3">
        <div 
          className="p-2 rounded border"
          style={{ backgroundColor: colorMap[color].bg, borderColor: colorMap[color].border }}
        >
          <Icon size={18} style={{ color: colorMap[color].text }} />
        </div>
        {subType === 'positive' && <TrendingUp size={14} style={{ color: colors.state.success }} />}
        {subType === 'negative' && <TrendingDown size={14} style={{ color: colors.state.error }} />}
      </div>
      <div className="text-2xl font-bold mb-1" style={{ color: colors.text.heading }}>{value}</div>
      <div className="text-xs uppercase tracking-wider mb-2" style={{ color: colors.text.secondary }}>{title}</div>
      <div className="text-xs" style={{ color: subTypeColors[subType] }}>{subValue}</div>
    </HUDCard>
  );
};

// Panel component
interface PanelProps {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

const Panel = ({ title, action, onAction, children }: PanelProps) => (
  <HUDCard>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>
        {'>'} {title}
      </h3>
      {action && (
        <button 
          onClick={onAction}
          className="text-xs uppercase tracking-wider flex items-center gap-1 transition-all hover:gap-2"
          style={{ color: colors.text.secondary }}
          onMouseEnter={(e) => { e.currentTarget.style.color = colors.accent.primary; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = colors.text.secondary; }}
        >
          {action} <ChevronRight size={12} />
        </button>
      )}
    </div>
    {children}
  </HUDCard>
);

// Feed Item
interface FeedItemProps {
  type: 'success' | 'warning' | 'info';
  title: string;
  course: string;
  time: string;
  detail: string;
}

const FeedItem = ({ type, title, course, time, detail }: FeedItemProps) => {
  const typeConfig = {
    success: { icon: CheckCircle2, color: colors.state.success },
    warning: { icon: AlertTriangle, color: colors.state.warning },
    info: { icon: Activity, color: colors.accent.primary }
  };
  const { icon: Icon, color } = typeConfig[type];

  return (
    <div 
      className="flex items-start gap-3 p-3 rounded border transition-all cursor-pointer"
      style={{ backgroundColor: 'rgba(26, 26, 29, 0.5)', borderColor: '#4A4A4D' }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = color; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#4A4A4D'; }}
    >
      <div className="p-1.5 rounded" style={{ backgroundColor: `${color}20` }}>
        <Icon size={14} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium truncate" style={{ color: colors.text.heading }}>{title}</span>
          <span className="text-[10px] shrink-0" style={{ color: colors.text.secondary }}>{time}</span>
        </div>
        <div className="text-xs truncate" style={{ color: colors.text.secondary }}>{course}</div>
        <div className="text-xs mt-1" style={{ color }}>{detail}</div>
      </div>
    </div>
  );
};

// Target Item
interface TargetItemProps {
  title: string;
  course: string;
  deadline: string;
  urgency: 'high' | 'medium' | 'low';
}

const TargetItem = ({ title, course, deadline, urgency }: TargetItemProps) => {
  const urgencyColors = {
    high: colors.state.error,
    medium: colors.state.warning,
    low: colors.state.success
  };

  return (
    <div 
      className="flex items-center gap-3 p-2 rounded border transition-all"
      style={{ backgroundColor: 'rgba(26, 26, 29, 0.3)', borderColor: '#4A4A4D' }}
    >
      <div className="w-1 h-8 rounded" style={{ backgroundColor: urgencyColors[urgency] }} />
      <div className="flex-1">
        <div className="text-sm" style={{ color: colors.text.heading }}>{title}</div>
        <div className="text-xs" style={{ color: colors.text.secondary }}>{course}</div>
      </div>
      <div className="text-xs px-2 py-1 rounded" style={{ backgroundColor: `${urgencyColors[urgency]}20`, color: urgencyColors[urgency] }}>
        {deadline}
      </div>
    </div>
  );
};

// Absence Row
interface AbsenceRowProps {
  subject: string;
  type: string;
  date: string;
  status: 'Critical' | 'Warning' | 'Safe';
}

const AbsenceRow = ({ subject, type, date, status }: AbsenceRowProps) => {
  const statusColors = {
    Critical: colors.state.error,
    Warning: colors.state.warning,
    Safe: colors.state.success
  };

  return (
    <div 
      className="flex items-center justify-between p-2 rounded border"
      style={{ backgroundColor: 'rgba(26, 26, 29, 0.3)', borderColor: '#4A4A4D' }}
    >
      <div className="flex-1">
        <div className="text-sm" style={{ color: colors.text.heading }}>{subject}</div>
        <div className="text-xs" style={{ color: colors.text.secondary }}>{type} • {date}</div>
      </div>
      <span 
        className="text-[10px] uppercase px-2 py-0.5 rounded"
        style={{ backgroundColor: `${statusColors[status]}20`, color: statusColors[status] }}
      >
        {status}
      </span>
    </div>
  );
};

// Input Field with terminal prefix
const TerminalInput = ({ label, type = 'text', placeholder, value, onChange }: {
  label: string;
  type?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) => (
  <div className="space-y-2">
    <label className="text-xs uppercase tracking-wider" style={{ color: colors.text.secondary }}>{label}</label>
    <div className="flex items-center gap-2">
      <span style={{ color: colors.accent.primary }}>{'>'}</span>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="flex-1 bg-transparent border-b-2 py-2 outline-none transition-all focus:border-[#89DDFF]"
        style={{ 
          borderColor: '#4A4A4D',
          color: colors.text.primary,
          fontFamily: "'Fira Code', monospace"
        }}
      />
    </div>
  </div>
);

// Toggle Switch
const ToggleSwitch = ({ enabled, onToggle, label }: { enabled: boolean; onToggle: () => void; label: string }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm" style={{ color: colors.text.primary }}>{label}</span>
    <button
      onClick={onToggle}
      className="relative w-12 h-6 rounded-full transition-all"
      style={{ 
        backgroundColor: enabled ? 'rgba(137, 221, 255, 0.3)' : colors.bg.secondary,
        border: `1px solid ${enabled ? colors.accent.primary : '#4A4A4D'}`
      }}
    >
      <div 
        className="absolute top-0.5 w-5 h-5 rounded-full transition-all"
        style={{ 
          left: enabled ? '24px' : '2px',
          backgroundColor: enabled ? colors.accent.primary : colors.text.secondary,
          boxShadow: enabled ? `0 0 10px ${colors.glow.primary}` : 'none'
        }}
      />
    </button>
  </div>
);

// Button Group
const ButtonGroup = ({ options, selected, onSelect }: { 
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) => (
  <div className="flex rounded border overflow-hidden" style={{ borderColor: '#4A4A4D' }}>
    {options.map((opt) => (
      <button
        key={opt.value}
        onClick={() => onSelect(opt.value)}
        className="flex-1 px-4 py-2 text-xs uppercase tracking-wider transition-all"
        style={{
          backgroundColor: selected === opt.value ? 'rgba(137, 221, 255, 0.15)' : 'transparent',
          color: selected === opt.value ? colors.accent.primary : colors.text.secondary,
          borderRight: '1px solid #4A4A4D'
        }}
      >
        {opt.label}
      </button>
    ))}
  </div>
);


// ============ MAIN DASHBOARD COMPONENT ============
const UniSharkDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div 
      className="min-h-screen font-mono selection:bg-[#89DDFF]/30 overflow-x-hidden relative"
      style={{ backgroundColor: colors.bg.primary, color: colors.text.primary }}
    >
      {/* Scanline Overlay */}
      <div 
        className="fixed inset-0 pointer-events-none z-50 opacity-[0.08]"
        style={{
          backgroundImage: 'linear-gradient(rgba(18, 18, 18, 0.75) 50%, rgba(0, 0, 0, 0.5) 50%)',
          backgroundSize: '100% 4px'
        }}
      />
      
      {/* Background Grid */}
      <div 
        className="fixed inset-0 pointer-events-none opacity-20" 
        style={{ 
          backgroundImage: `linear-gradient(rgba(74, 74, 77, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(74, 74, 77, 0.3) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />
      
      {/* Ambient Glow */}
      <div 
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] rounded-full pointer-events-none blur-[120px]"
        style={{ backgroundColor: 'rgba(137, 221, 255, 0.08)' }}
      />

      {/* Header */}
      <header 
        className="relative z-10 border-b sticky top-0"
        style={{ borderColor: '#4A4A4D', backgroundColor: 'rgba(37, 37, 40, 0.9)', backdropFilter: 'blur(12px)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setActiveTab('dashboard')}>
            <div 
              className="p-2 rounded border transition-all duration-300 group-hover:shadow-[0_0_15px_rgba(137,221,255,0.4)]"
              style={{ backgroundColor: 'rgba(137, 221, 255, 0.1)', borderColor: 'rgba(137, 221, 255, 0.3)' }}
            >
              <Terminal size={20} style={{ color: colors.accent.primary }} />
            </div>
            <span 
              className="text-xl font-bold tracking-wider"
              style={{ fontFamily: "'Press Start 2P', 'VT323', monospace", color: colors.text.heading, textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}
            >
              UNI<span style={{ color: colors.accent.primary }}>SHARK</span>
            </span>
          </div>

          <nav 
            className="hidden md:flex items-center gap-1 p-1 rounded-lg border"
            style={{ backgroundColor: 'rgba(37, 37, 40, 0.6)', borderColor: '#4A4A4D' }}
          >
            {['dashboard', 'analytics', 'settings'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="px-4 py-1.5 rounded text-sm font-medium transition-all duration-200 uppercase tracking-widest"
                style={{
                  fontFamily: "'Fira Code', monospace",
                  backgroundColor: activeTab === tab ? 'rgba(137, 221, 255, 0.15)' : 'transparent',
                  color: activeTab === tab ? colors.accent.primary : colors.text.secondary,
                  boxShadow: activeTab === tab ? '0 0 12px rgba(137, 221, 255, 0.3)' : 'none'
                }}
              >
                {tab}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <div 
              className="flex items-center gap-2 px-3 py-1 rounded-full border"
              style={{ backgroundColor: 'rgba(118, 255, 3, 0.1)', borderColor: 'rgba(118, 255, 3, 0.3)' }}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: colors.state.success }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: colors.state.success }} />
              </span>
              <span className="text-xs" style={{ fontFamily: "'Fira Code', monospace", color: colors.state.success }}>CORE_ACTIVE</span>
            </div>
            <div className="h-8 w-8 rounded flex items-center justify-center border" style={{ backgroundColor: colors.bg.secondary, borderColor: '#4A4A4D' }}>
              <User size={16} style={{ color: colors.text.secondary }} />
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <DashboardView setTab={setActiveTab} />}
        {activeTab === 'analytics' && <AnalyticsView setTab={setActiveTab} />}
        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'calendar' && <CalendarView setTab={setActiveTab} />}
        {activeTab === 'absences' && <AbsenceDetailView setTab={setActiveTab} />}
      </main>
    </div>
  );
};

// ============ DASHBOARD VIEW ============
const DashboardView = ({ setTab }: { setTab: (tab: string) => void }) => {
  const [isHunting, setIsHunting] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isHunting) {
      interval = setInterval(() => {
        setScanProgress((prev) => {
          if (prev >= 100) { setIsHunting(false); return 0; }
          return prev + 2;
        });
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isHunting]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Hunt Card */}
        <div className="lg:col-span-2 relative group">
          <div className="absolute inset-0 rounded-lg blur opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ backgroundColor: 'rgba(137, 221, 255, 0.1)' }} />
          <HUDCard className="h-full">
            <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: colors.accent.primary, boxShadow: `0 0 15px ${colors.glow.primary}` }} />
            <div className="space-y-2">
              <h2 className="text-xs tracking-[0.2em] uppercase mb-1" style={{ color: colors.accent.primary }}>{'>'} Manual Override Protocol</h2>
              <h1 
                className="text-2xl md:text-3xl font-bold tracking-tight"
                style={{ color: colors.text.heading, fontFamily: "'Press Start 2P', monospace", textShadow: '0 0 8px rgba(255, 255, 255, 0.3)', fontSize: 'clamp(1rem, 3vw, 1.5rem)' }}
              >
                Shark Command Center
              </h1>
              <p style={{ color: colors.text.secondary }} className="max-w-md text-sm">
                Initiate deep system scans to retrieve latest academic data. Target systems are online.
              </p>
            </div>

            <div className="mt-8">
              {isHunting ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-xs" style={{ color: colors.accent.primary }}>
                    <span>{'>'} SCANNING TARGET SYSTEMS...</span>
                    <span>{scanProgress}%</span>
                  </div>
                  <div className="h-3 w-full rounded overflow-hidden border" style={{ backgroundColor: colors.bg.secondary, borderColor: '#4A4A4D' }}>
                    <div 
                      className="h-full transition-all duration-75 ease-out"
                      style={{ width: `${scanProgress}%`, backgroundColor: colors.accent.primary, boxShadow: `0 0 15px ${colors.glow.primary}` }}
                    />
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => setIsHunting(true)} 
                  className="group/btn relative w-full sm:w-auto overflow-hidden rounded px-8 py-4 font-bold uppercase tracking-widest transition-all active:scale-95"
                  style={{ backgroundColor: colors.accent.primary, color: colors.bg.primary, fontFamily: "'Press Start 2P', monospace", fontSize: '0.75rem' }}
                  onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 30px ${colors.glow.primary}`; }}
                  onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
                >
                  <span className="relative z-10 flex items-center gap-3"><Zap size={20} />Initiate Hunt</span>
                </button>
              )}
            </div>
          </HUDCard>
        </div>

        {/* Automation Status Card */}
        <HUDCard>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs uppercase" style={{ color: colors.text.secondary }}>{'>'} Automation Status</h3>
            <div className="p-1.5 rounded" style={{ backgroundColor: 'rgba(118, 255, 3, 0.1)', color: colors.state.success }}><Wifi size={16} /></div>
          </div>
          <div className="space-y-6">
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold" style={{ color: colors.text.heading }}>Active</span>
              <span className="text-sm mb-1.5" style={{ color: colors.state.success }}>● ONLINE</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs" style={{ color: colors.text.secondary }}>
                <span>NEXT CYCLE</span><span style={{ color: colors.text.primary }}>03:45:12</span>
              </div>
              <div className="h-2 w-full rounded overflow-hidden" style={{ backgroundColor: colors.bg.secondary }}>
                <div className="h-full w-[65%] rounded" style={{ backgroundColor: colors.text.secondary }} />
              </div>
            </div>
            <div className="pt-4 border-t grid grid-cols-2 gap-4" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
              <div>
                <div className="text-xs mb-1" style={{ color: colors.text.secondary }}>SUCCESS RATE</div>
                <div className="text-lg font-bold" style={{ color: colors.accent.primary }}>98.2%</div>
              </div>
              <div>
                <div className="text-xs mb-1" style={{ color: colors.text.secondary }}>LATENCY</div>
                <div className="text-lg font-bold" style={{ color: colors.text.heading }}>42ms</div>
              </div>
            </div>
          </div>
        </HUDCard>
      </section>

      {/* Stats Section */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Targets Today" value="12" subValue="+2 new" subType="positive" icon={Search} color="cyan" />
        <StatCard title="Total Absences" value="10" subValue="Critical Level" subType="negative" icon={ShieldAlert} color="rose" />
        <StatCard title="Total Scrapes" value="1,208" subValue="+12% vs avg" subType="neutral" icon={Database} color="blue" />
        <StatCard title="Data Integrity" value="100%" subValue="Verified" subType="positive" icon={CheckCircle2} color="emerald" />
      </section>

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel title="Hunt Feed" action="View All">
          <div className="space-y-4">
            <FeedItem type="success" title="Genetic Algorithms" course="UI0414 - Bio Mathematics" time="2 mins ago" detail="New Assignment Detected" />
            <FeedItem type="warning" title="PCA KMI-AN" course="UI0414 - Bio Mathematics" time="15 mins ago" detail="Submission Pending" />
            <FeedItem type="info" title="Construction of Novel..." course="BT0411 - Genetic Engineering" time="1 hour ago" detail="Grade Updated" />
          </div>
          <div className="mt-4 pt-4 border-t flex justify-between items-center text-xs" style={{ borderColor: 'rgba(255,255,255,0.05)', color: colors.text.secondary }}>
            <span>MONITOR STATUS</span>
            <span className="animate-pulse" style={{ color: colors.state.success }}>● LISTENING</span>
          </div>
        </Panel>

        <Panel title="Targets & Schedule" action="Open Calendar" onAction={() => setTab('calendar')}>
          <div 
            className="rounded-lg p-3 border mb-4 flex items-center justify-between group cursor-pointer transition-all"
            style={{ backgroundColor: 'rgba(26, 26, 29, 0.5)', borderColor: '#4A4A4D' }}
            onClick={() => setTab('calendar')}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.accent.primary; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#4A4A4D'; }}
          >
            <div className="flex items-center gap-3">
              <div className="text-center rounded px-2 py-1 border" style={{ backgroundColor: 'rgba(137, 221, 255, 0.1)', borderColor: 'rgba(137, 221, 255, 0.2)' }}>
                <div className="text-[10px] uppercase font-bold" style={{ color: colors.accent.primary }}>NOV</div>
                <div className="text-lg font-bold" style={{ color: colors.text.heading }}>25</div>
              </div>
              <div>
                <div className="text-xs" style={{ color: colors.text.secondary }}>TODAY'S FOCUS</div>
                <div className="text-sm font-bold" style={{ color: colors.text.heading }}>2 Deadlines</div>
              </div>
            </div>
            <ArrowUpRight size={16} style={{ color: colors.text.secondary }} />
          </div>
          <div className="space-y-4">
            <TargetItem title="PCA KMI-AN Assignment" course="UI0414" deadline="In 21 hours" urgency="high" />
            <TargetItem title="Lab Report: Sequencing" course="BT0411" deadline="In 4 days" urgency="medium" />
          </div>
          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            <div className="w-full h-1 rounded overflow-hidden flex" style={{ backgroundColor: colors.bg.secondary }}>
              <div className="w-1/3" style={{ backgroundColor: colors.state.error }} />
              <div className="w-1/3" style={{ backgroundColor: colors.state.warning }} />
              <div className="w-1/3" style={{ backgroundColor: '#4A4A4D' }} />
            </div>
            <div className="flex justify-between text-[10px] mt-1 uppercase" style={{ color: colors.text.secondary }}>
              <span>Urgent</span><span>Upcoming</span><span>Later</span>
            </div>
          </div>
        </Panel>

        <Panel title="Absence Tracker" action="Deprivation Check" onAction={() => setTab('absences')}>
          <div className="space-y-4">
            <div className="flex items-center justify-center py-2 relative group cursor-pointer" onClick={() => setTab('absences')}>
              <div className="absolute inset-0 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: 'rgba(244, 67, 54, 0.1)' }} />
              <div className="relative h-24 w-24 flex items-center justify-center">
                <svg className="h-full w-full rotate-[-90deg]">
                  <circle cx="50%" cy="50%" r="40" fill="transparent" stroke={colors.bg.secondary} strokeWidth="8" />
                  <circle cx="50%" cy="50%" r="40" fill="transparent" stroke={colors.state.error} strokeWidth="8" strokeDasharray="251" strokeDashoffset="60" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${colors.glow.error})` }} />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-bold" style={{ color: colors.text.heading }}>10</span>
                  <span className="text-[10px] uppercase" style={{ color: colors.state.error }}>Total</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <AbsenceRow subject="Comp. Cognitive Science" type="Lecture" date="Nov 10" status="Critical" />
              <AbsenceRow subject="Bio Sequence Analysis" type="Practical" date="Nov 01" status="Warning" />
              <AbsenceRow subject="Genetic Engineering" type="Lecture" date="Nov 01" status="Safe" />
            </div>
          </div>
        </Panel>
      </section>
    </div>
  );
};


// ============ ANALYTICS VIEW ============
const AnalyticsView = ({ setTab }: { setTab: (tab: string) => void }) => {
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [expandedSection, setExpandedSection] = useState<string | null>('courses');

  // Mock data for the performance graph
  const weeklyData = [
    { week: 'W1', grades: 85, absences: 1 },
    { week: 'W2', grades: 78, absences: 2 },
    { week: 'W3', grades: 92, absences: 0 },
    { week: 'W4', grades: 88, absences: 1 },
    { week: 'W5', grades: 95, absences: 0 },
    { week: 'W6', grades: 82, absences: 3 },
  ];

  const maxGrade = 100;
  const maxAbsence = 4;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: colors.text.heading, fontFamily: "'Press Start 2P', monospace", textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}>
            {'>'} Analytics Terminal
          </h1>
          <p className="text-sm mt-2" style={{ color: colors.text.secondary }}>Performance metrics and historical data analysis</p>
        </div>
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="px-4 py-2 rounded border text-sm outline-none cursor-pointer"
          style={{ backgroundColor: colors.bg.secondary, borderColor: '#4A4A4D', color: colors.text.primary }}
        >
          <option value="all">All Courses</option>
          <option value="bio-math">Bio-Mathematics</option>
          <option value="genetic">Genetic Engineering</option>
          <option value="cognitive">Cognitive Science</option>
        </select>
      </div>

      {/* Performance Graph */}
      <HUDCard>
        <h3 className="text-xs uppercase tracking-wider mb-6" style={{ color: colors.accent.primary }}>{'>'} Performance Overview</h3>
        <div className="relative h-64">
          {/* Y-axis labels */}
          <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-[10px] pr-2" style={{ color: colors.text.secondary }}>
            <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
          </div>
          {/* Graph area */}
          <div className="ml-10 h-full relative">
            {/* Grid lines */}
            {[0, 25, 50, 75, 100].map((line) => (
              <div key={line} className="absolute w-full border-t" style={{ top: `${100 - line}%`, borderColor: 'rgba(74, 74, 77, 0.3)' }} />
            ))}
            {/* Bars and Line */}
            <div className="absolute inset-0 flex items-end justify-around px-4">
              {weeklyData.map((data, i) => (
                <div key={i} className="flex flex-col items-center gap-2 relative" style={{ width: '14%' }}>
                  {/* Absence bar */}
                  <div 
                    className="w-full rounded-t transition-all"
                    style={{ 
                      height: `${(data.absences / maxAbsence) * 100}%`,
                      backgroundColor: 'rgba(137, 221, 255, 0.4)',
                      border: `1px solid ${colors.accent.primary}`,
                      minHeight: data.absences > 0 ? '8px' : '0'
                    }}
                  />
                  {/* Grade point */}
                  <div 
                    className="absolute w-3 h-3 rounded-full"
                    style={{ 
                      bottom: `${(data.grades / maxGrade) * 100}%`,
                      backgroundColor: colors.state.success,
                      boxShadow: `0 0 10px ${colors.glow.success}`,
                      transform: 'translateY(50%)'
                    }}
                  />
                </div>
              ))}
            </div>
            {/* X-axis labels */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-around px-4 transform translate-y-6">
              {weeklyData.map((data, i) => (
                <span key={i} className="text-[10px]" style={{ color: colors.text.secondary }}>{data.week}</span>
              ))}
            </div>
          </div>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-6 mt-8 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colors.state.success }} />
            <span className="text-xs" style={{ color: colors.text.secondary }}>Grades</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'rgba(137, 221, 255, 0.4)', border: `1px solid ${colors.accent.primary}` }} />
            <span className="text-xs" style={{ color: colors.text.secondary }}>Absences</span>
          </div>
        </div>
      </HUDCard>

      {/* Quick Access Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div 
          className="p-4 rounded border cursor-pointer transition-all group"
          style={{ backgroundColor: 'rgba(37, 37, 40, 0.6)', borderColor: '#4A4A4D' }}
          onClick={() => setTab('calendar')}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.accent.primary; e.currentTarget.style.boxShadow = `0 0 15px ${colors.glow.primary}`; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#4A4A4D'; e.currentTarget.style.boxShadow = 'none'; }}
        >
          <div className="flex items-center gap-3">
            <CalendarIcon size={24} style={{ color: colors.accent.primary }} />
            <div>
              <div className="text-sm font-bold" style={{ color: colors.text.heading }}>Tactical Calendar</div>
              <div className="text-xs" style={{ color: colors.text.secondary }}>View deadlines and events</div>
            </div>
            <ArrowUpRight size={16} className="ml-auto" style={{ color: colors.text.secondary }} />
          </div>
        </div>
        <div 
          className="p-4 rounded border cursor-pointer transition-all group"
          style={{ backgroundColor: 'rgba(37, 37, 40, 0.6)', borderColor: '#4A4A4D' }}
          onClick={() => setTab('absences')}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.state.error; e.currentTarget.style.boxShadow = `0 0 15px ${colors.glow.error}`; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#4A4A4D'; e.currentTarget.style.boxShadow = 'none'; }}
        >
          <div className="flex items-center gap-3">
            <Siren size={24} style={{ color: colors.state.error }} />
            <div>
              <div className="text-sm font-bold" style={{ color: colors.text.heading }}>Absence Risk Monitor</div>
              <div className="text-xs" style={{ color: colors.text.secondary }}>Check deprivation status</div>
            </div>
            <ArrowUpRight size={16} className="ml-auto" style={{ color: colors.text.secondary }} />
          </div>
        </div>
      </div>

      {/* Collapsible Data Tables */}
      <HUDCard>
        <button 
          className="w-full flex items-center justify-between"
          onClick={() => setExpandedSection(expandedSection === 'courses' ? null : 'courses')}
        >
          <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Courses Detected</h3>
          {expandedSection === 'courses' ? <ChevronDown size={16} style={{ color: colors.text.secondary }} /> : <ChevronRight size={16} style={{ color: colors.text.secondary }} />}
        </button>
        {expandedSection === 'courses' && (
          <div className="mt-4 space-y-2">
            {[
              { name: 'Bio-Mathematics', code: 'UI0414', assignments: 5, status: 'Active' },
              { name: 'Genetic Engineering', code: 'BT0411', assignments: 3, status: 'Active' },
              { name: 'Cognitive Science', code: 'CS0312', assignments: 4, status: 'Active' },
            ].map((course, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded border" style={{ backgroundColor: 'rgba(26, 26, 29, 0.5)', borderColor: '#4A4A4D' }}>
                <div>
                  <div className="text-sm" style={{ color: colors.text.heading }}>{course.name}</div>
                  <div className="text-xs" style={{ color: colors.text.secondary }}>{course.code} • {course.assignments} assignments</div>
                </div>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded" style={{ backgroundColor: 'rgba(118, 255, 3, 0.1)', color: colors.state.success }}>{course.status}</span>
              </div>
            ))}
          </div>
        )}
      </HUDCard>

      {/* Assignment Status Table */}
      <HUDCard>
        <h3 className="text-xs uppercase tracking-wider mb-4" style={{ color: colors.accent.primary }}>{'>'} Recent Assignments</h3>
        <div className="space-y-2">
          {[
            { name: 'Genetic Algorithms Report', course: 'UI0414', due: 'Nov 26', status: 'Pending' },
            { name: 'Lab Report: DNA Sequencing', course: 'BT0411', due: 'Nov 22', status: 'Late' },
            { name: 'Neural Networks Quiz', course: 'CS0312', due: 'Nov 20', status: 'Graded', grade: '92%' },
          ].map((assignment, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded border" style={{ backgroundColor: 'rgba(26, 26, 29, 0.5)', borderColor: '#4A4A4D' }}>
              <div className="flex-1">
                <div className="text-sm" style={{ color: colors.text.heading }}>{assignment.name}</div>
                <div className="text-xs" style={{ color: colors.text.secondary }}>{assignment.course} • Due: {assignment.due}</div>
              </div>
              <div className="flex items-center gap-2">
                {assignment.grade && <span className="text-sm font-bold" style={{ color: colors.state.success }}>{assignment.grade}</span>}
                <span 
                  className="text-[10px] uppercase px-2 py-0.5 rounded"
                  style={{ 
                    backgroundColor: assignment.status === 'Graded' ? 'rgba(118, 255, 3, 0.1)' : assignment.status === 'Late' ? 'rgba(244, 67, 54, 0.1)' : 'rgba(255, 145, 0, 0.1)',
                    color: assignment.status === 'Graded' ? colors.state.success : assignment.status === 'Late' ? colors.state.error : colors.state.warning
                  }}
                >
                  {assignment.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </HUDCard>
    </div>
  );
};


// ============ CALENDAR VIEW ============
const CalendarView = ({ setTab }: { setTab: (tab: string) => void }) => {
  const [currentMonth] = useState(new Date(2025, 10)); // November 2025
  
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  
  // Mock events data
  const events: Record<number, { type: 'deadline' | 'lab' | 'exam'; label: string }[]> = {
    5: [{ type: 'lab', label: 'Bio Lab' }],
    12: [{ type: 'deadline', label: 'Math HW' }],
    18: [{ type: 'exam', label: 'Midterm' }],
    25: [{ type: 'deadline', label: 'Report Due' }, { type: 'lab', label: 'Gen Lab' }],
    28: [{ type: 'deadline', label: 'Quiz' }],
  };

  const eventColors = {
    deadline: colors.state.error,
    lab: colors.state.success,
    exam: colors.state.warning
  };

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="h-24" />);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dayEvents = events[day] || [];
    const isToday = day === 25;
    
    days.push(
      <div 
        key={day}
        className="h-24 p-2 border rounded transition-all cursor-pointer"
        style={{ 
          backgroundColor: isToday ? 'rgba(137, 221, 255, 0.1)' : 'rgba(26, 26, 29, 0.3)',
          borderColor: isToday ? colors.accent.primary : '#4A4A4D'
        }}
      >
        <div className="flex items-center justify-between mb-1">
          <span 
            className={`text-sm ${isToday ? 'font-bold' : ''}`}
            style={{ color: isToday ? colors.accent.primary : colors.text.heading }}
          >
            {day}
          </span>
          {isToday && <span className="text-[8px] uppercase px-1 rounded" style={{ backgroundColor: colors.accent.primary, color: colors.bg.primary }}>Today</span>}
        </div>
        <div className="space-y-1">
          {dayEvents.slice(0, 2).map((event, i) => (
            <div 
              key={i}
              className="text-[9px] px-1 py-0.5 rounded truncate"
              style={{ backgroundColor: `${eventColors[event.type]}20`, color: eventColors[event.type] }}
            >
              {event.label}
            </div>
          ))}
          {dayEvents.length > 2 && (
            <div className="text-[9px]" style={{ color: colors.text.secondary }}>+{dayEvents.length - 2} more</div>
          )}
        </div>
        {/* Deadline intensity line */}
        {dayEvents.length > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 flex">
            {dayEvents.map((event, i) => (
              <div 
                key={i}
                className="flex-1"
                style={{ backgroundColor: eventColors[event.type] }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={() => setTab('dashboard')}
          className="flex items-center gap-2 text-sm transition-all"
          style={{ color: colors.text.secondary }}
          onMouseEnter={(e) => { e.currentTarget.style.color = colors.accent.primary; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = colors.text.secondary; }}
        >
          <ArrowLeft size={16} />
          Return to Command
        </button>
        <h1 className="text-lg font-bold" style={{ color: colors.text.heading, fontFamily: "'Press Start 2P', monospace" }}>
          {'>'} Tactical Calendar
        </h1>
        <div className="text-sm" style={{ color: colors.accent.primary }}>November 2025</div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-1 rounded" style={{ backgroundColor: colors.state.error }} />
          <span className="text-xs" style={{ color: colors.text.secondary }}>Hard Deadline</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-1 rounded" style={{ backgroundColor: colors.state.success }} />
          <span className="text-xs" style={{ color: colors.text.secondary }}>Lab/Practical</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-1 rounded" style={{ backgroundColor: colors.state.warning }} />
          <span className="text-xs" style={{ color: colors.text.secondary }}>Exam</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <HUDCard>
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-xs uppercase py-2" style={{ color: colors.text.secondary }}>
              {day}
            </div>
          ))}
        </div>
        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {days}
        </div>
      </HUDCard>

      {/* Upcoming Events Summary */}
      <HUDCard>
        <h3 className="text-xs uppercase tracking-wider mb-4" style={{ color: colors.accent.primary }}>{'>'} Upcoming Events</h3>
        <div className="space-y-3">
          {[
            { date: 'Nov 25', event: 'Report Due', type: 'deadline' as const, course: 'UI0414' },
            { date: 'Nov 25', event: 'Gen Lab', type: 'lab' as const, course: 'BT0411' },
            { date: 'Nov 28', event: 'Quiz', type: 'deadline' as const, course: 'CS0312' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded border" style={{ backgroundColor: 'rgba(26, 26, 29, 0.3)', borderColor: '#4A4A4D' }}>
              <div className="w-1 h-8 rounded" style={{ backgroundColor: eventColors[item.type] }} />
              <div className="flex-1">
                <div className="text-sm" style={{ color: colors.text.heading }}>{item.event}</div>
                <div className="text-xs" style={{ color: colors.text.secondary }}>{item.course} • {item.date}</div>
              </div>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded" style={{ backgroundColor: `${eventColors[item.type]}20`, color: eventColors[item.type] }}>
                {item.type}
              </span>
            </div>
          ))}
        </div>
      </HUDCard>
    </div>
  );
};

// ============ ABSENCE DETAIL VIEW ============
const AbsenceDetailView = ({ setTab }: { setTab: (tab: string) => void }) => {
  const courses = [
    { name: 'Computational Cognitive Science', code: 'CS0312', absences: 5, limit: 6, type: 'Lecture' },
    { name: 'Bio Sequence Analysis', code: 'BT0412', absences: 4, limit: 6, type: 'Practical' },
    { name: 'Genetic Engineering', code: 'BT0411', absences: 2, limit: 6, type: 'Lecture' },
    { name: 'Bio-Mathematics', code: 'UI0414', absences: 1, limit: 6, type: 'Lecture' },
  ];

  const getStatusColor = (absences: number, limit: number) => {
    const ratio = absences / limit;
    if (ratio >= 1) return colors.state.error;
    if (ratio >= 0.66) return colors.state.error;
    if (ratio >= 0.5) return colors.state.warning;
    return colors.state.success;
  };

  const getStatusLabel = (absences: number, limit: number) => {
    if (absences >= limit) return 'DEPRIVED';
    if (absences >= limit - 1) return 'CRITICAL';
    if (absences >= limit / 2) return 'WARNING';
    return 'SAFE';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={() => setTab('dashboard')}
          className="flex items-center gap-2 text-sm transition-all"
          style={{ color: colors.text.secondary }}
          onMouseEnter={(e) => { e.currentTarget.style.color = colors.accent.primary; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = colors.text.secondary; }}
        >
          <ArrowLeft size={16} />
          Return to Command
        </button>
        <h1 className="text-lg font-bold" style={{ color: colors.text.heading, fontFamily: "'Press Start 2P', monospace" }}>
          {'>'} Deprivation Protocol
        </h1>
        <div />
      </div>

      {/* Warning Banner */}
      <div 
        className="p-4 rounded border flex items-center gap-4"
        style={{ backgroundColor: 'rgba(244, 67, 54, 0.1)', borderColor: colors.state.error }}
      >
        <Siren size={24} style={{ color: colors.state.error }} />
        <div>
          <div className="text-sm font-bold" style={{ color: colors.state.error }}>DEPRIVATION RISK DETECTED</div>
          <div className="text-xs" style={{ color: colors.text.secondary }}>University rule: 6 absences = automatic course deprivation</div>
        </div>
      </div>

      {/* Course Absence Cards */}
      <div className="space-y-4">
        {courses.map((course, i) => {
          const statusColor = getStatusColor(course.absences, course.limit);
          const statusLabel = getStatusLabel(course.absences, course.limit);
          const remaining = course.limit - course.absences;
          const percentage = (course.absences / course.limit) * 100;

          return (
            <HUDCard key={i}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-sm font-bold" style={{ color: colors.text.heading }}>{course.name}</div>
                  <div className="text-xs" style={{ color: colors.text.secondary }}>{course.code} • {course.type}</div>
                </div>
                <span 
                  className="text-[10px] uppercase px-2 py-1 rounded font-bold"
                  style={{ backgroundColor: `${statusColor}20`, color: statusColor }}
                >
                  {statusLabel}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span style={{ color: colors.text.secondary }}>Absences: {course.absences}/{course.limit}</span>
                  <span style={{ color: statusColor }}>Remaining Skips: {remaining > 0 ? remaining : 0}</span>
                </div>
                <div className="h-3 w-full rounded overflow-hidden border" style={{ backgroundColor: colors.bg.secondary, borderColor: '#4A4A4D' }}>
                  <div 
                    className="h-full transition-all duration-500"
                    style={{ 
                      width: `${Math.min(percentage, 100)}%`,
                      backgroundColor: statusColor,
                      boxShadow: `0 0 10px ${statusColor}40`
                    }}
                  />
                </div>
                {/* Threshold markers */}
                <div className="relative h-2">
                  <div className="absolute left-1/2 w-px h-2" style={{ backgroundColor: colors.state.warning }} />
                  <div className="absolute left-[66%] w-px h-2" style={{ backgroundColor: colors.state.error }} />
                  <div className="absolute right-0 w-px h-2" style={{ backgroundColor: colors.state.error }} />
                </div>
              </div>
            </HUDCard>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <HUDCard>
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: colors.state.error }}>12</div>
            <div className="text-xs uppercase" style={{ color: colors.text.secondary }}>Total Absences</div>
          </div>
        </HUDCard>
        <HUDCard>
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: colors.state.warning }}>1</div>
            <div className="text-xs uppercase" style={{ color: colors.text.secondary }}>Critical Courses</div>
          </div>
        </HUDCard>
        <HUDCard>
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: colors.state.success }}>12</div>
            <div className="text-xs uppercase" style={{ color: colors.text.secondary }}>Remaining Skips</div>
          </div>
        </HUDCard>
      </div>
    </div>
  );
};


// ============ SETTINGS VIEW ============
const SettingsView = () => {
  const [scanFrequency, setScanFrequency] = useState('medium');
  const [personality, setPersonality] = useState('default');
  const [notifications, setNotifications] = useState({
    email: true,
    discord: true,
    telegram: false,
    browser: true
  });
  const [showPassword, setShowPassword] = useState(false);

  const personalities = [
    { id: 'aggressive', label: 'Drill Sergeant', desc: 'Aggressive reminders, no mercy' },
    { id: 'lockin', label: 'Lock-In Mode', desc: 'Focused, minimal distractions' },
    { id: 'cute', label: 'Cute Shark', desc: 'Friendly and encouraging' },
    { id: 'default', label: 'UniShark Default', desc: 'Balanced notifications' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold" style={{ color: colors.text.heading, fontFamily: "'Press Start 2P', monospace", textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}>
          {'>'} System Configuration
        </h1>
        <p className="text-sm mt-2" style={{ color: colors.text.secondary }}>Configure automation, notifications, and security protocols</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shark Personality Protocol */}
        <HUDCard>
          <div className="flex items-center gap-2 mb-6">
            <Speaker size={18} style={{ color: colors.accent.primary }} />
            <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Shark Personality Protocol</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {personalities.map((p) => (
              <button
                key={p.id}
                onClick={() => setPersonality(p.id)}
                className="p-3 rounded border text-left transition-all"
                style={{
                  backgroundColor: personality === p.id ? 'rgba(137, 221, 255, 0.1)' : 'rgba(26, 26, 29, 0.5)',
                  borderColor: personality === p.id ? colors.accent.primary : '#4A4A4D',
                  boxShadow: personality === p.id ? `0 0 15px ${colors.glow.primary}` : 'none'
                }}
              >
                <div className="text-sm font-bold mb-1" style={{ color: personality === p.id ? colors.accent.primary : colors.text.heading }}>
                  {p.label}
                </div>
                <div className="text-[10px]" style={{ color: colors.text.secondary }}>{p.desc}</div>
              </button>
            ))}
          </div>
        </HUDCard>

        {/* Scan Frequency */}
        <HUDCard>
          <div className="flex items-center gap-2 mb-6">
            <RefreshCw size={18} style={{ color: colors.accent.primary }} />
            <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Automation Frequency</h3>
          </div>
          <ButtonGroup
            options={[
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
            selected={scanFrequency}
            onSelect={setScanFrequency}
          />
          <div className="mt-4 p-3 rounded border" style={{ backgroundColor: 'rgba(26, 26, 29, 0.5)', borderColor: '#4A4A4D' }}>
            <div className="text-xs" style={{ color: colors.text.secondary }}>
              {scanFrequency === 'high' && 'Scans every 15 minutes. Maximum coverage, higher resource usage.'}
              {scanFrequency === 'medium' && 'Scans every hour. Balanced coverage and efficiency.'}
              {scanFrequency === 'low' && 'Scans every 4 hours. Minimal resource usage.'}
            </div>
          </div>
        </HUDCard>

        {/* Notification Channels */}
        <HUDCard>
          <div className="flex items-center gap-2 mb-6">
            <Bell size={18} style={{ color: colors.accent.primary }} />
            <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Notification Channels</h3>
          </div>
          <div className="space-y-4">
            <ToggleSwitch 
              label="Email Notifications" 
              enabled={notifications.email} 
              onToggle={() => setNotifications(n => ({ ...n, email: !n.email }))} 
            />
            <ToggleSwitch 
              label="Discord Webhook" 
              enabled={notifications.discord} 
              onToggle={() => setNotifications(n => ({ ...n, discord: !n.discord }))} 
            />
            <ToggleSwitch 
              label="Telegram Bot" 
              enabled={notifications.telegram} 
              onToggle={() => setNotifications(n => ({ ...n, telegram: !n.telegram }))} 
            />
            <ToggleSwitch 
              label="Browser Push" 
              enabled={notifications.browser} 
              onToggle={() => setNotifications(n => ({ ...n, browser: !n.browser }))} 
            />
          </div>
        </HUDCard>

        {/* Security Vault */}
        <HUDCard>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Lock size={18} style={{ color: colors.accent.primary }} />
              <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Secure Vault</h3>
            </div>
            <span className="text-[10px] uppercase px-2 py-0.5 rounded flex items-center gap-1" style={{ backgroundColor: 'rgba(118, 255, 3, 0.1)', color: colors.state.success }}>
              <ShieldCheck size={12} /> Encrypted
            </span>
          </div>
          <div className="space-y-4">
            <TerminalInput label="DULMS Username" placeholder="Enter username" />
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider" style={{ color: colors.text.secondary }}>DULMS Password</label>
              <div className="flex items-center gap-2">
                <span style={{ color: colors.accent.primary }}>{'>'}</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="flex-1 bg-transparent border-b-2 py-2 outline-none transition-all focus:border-[#89DDFF]"
                  style={{ borderColor: '#4A4A4D', color: colors.text.primary, fontFamily: "'Fira Code', monospace" }}
                />
                <button onClick={() => setShowPassword(!showPassword)} className="p-1" style={{ color: colors.text.secondary }}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            <div className="text-[10px]" style={{ color: colors.text.secondary }}>
              <Lock size={10} className="inline mr-1" />
              Credentials are encrypted and stored securely. Never shared with third parties.
            </div>
          </div>
        </HUDCard>
      </div>

      {/* Webhook Configuration */}
      <HUDCard>
        <div className="flex items-center gap-2 mb-6">
          <Webhook size={18} style={{ color: colors.accent.primary }} />
          <h3 className="text-xs uppercase tracking-wider" style={{ color: colors.accent.primary }}>{'>'} Webhook Configuration</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TerminalInput label="Discord Webhook URL" placeholder="https://discord.com/api/webhooks/..." />
          <TerminalInput label="Telegram Bot Token" placeholder="Enter bot token" />
        </div>
      </HUDCard>

      {/* Save Button */}
      <div className="flex justify-end">
        <button 
          className="flex items-center gap-2 px-6 py-3 rounded font-bold uppercase tracking-widest transition-all active:scale-95"
          style={{ backgroundColor: colors.accent.primary, color: colors.bg.primary, fontFamily: "'Press Start 2P', monospace", fontSize: '0.7rem' }}
          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 25px ${colors.glow.primary}`; }}
          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
        >
          <Save size={16} />
          Save Configuration
        </button>
      </div>
    </div>
  );
};

export default UniSharkDashboard;
