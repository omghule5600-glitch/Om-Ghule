import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Workflow, 
  History as HistoryIcon, 
  Settings, 
  Mic, 
  Plus, 
  Search,
  Bell,
  User as UserIcon,
  LogOut,
  Command,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Copy,
  Check,
  Zap,
  Activity,
  MicOff,
  Globe,
  Filter,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUp,
  ArrowDown,
  Cpu,
  Menu,
  Shield,
  Lock,
  Terminal
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, storage, handleFirestoreError, OperationType } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User,
  updateProfile
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  setDoc,
  updateDoc,
  doc,
  getDoc,
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// Design Recipe overrides
const THEME = {
  bg: 'bg-[#0f1115]', // Slightly softer dark
  card: 'bg-white/[0.03] backdrop-blur-xl border border-white/10',
  accent: 'text-[#4f46e5]', // Modern indigo/violet accent
  border: 'border-white/10',
  text: 'text-[#e2e8f0]',
  muted: 'text-[#94a3b8]'
};

import Fuse from 'fuse.js';

const AGENTS = [
  { name: 'Talk Strategy Guide', icon: <Cpu size={16} />, capability: 'Communication, psychology, talk' },
  { name: 'Creative Designer', icon: <Zap size={16} />, capability: 'Design, content, ideas' },
  { name: 'Data Analyst', icon: <Activity size={16} />, capability: 'Data, analytics, trends' },
  { name: 'Research Expert', icon: <Globe size={16} />, capability: 'Research, translation, news' },
  { name: 'Security Guard', icon: <Shield size={16} />, capability: 'Safety, privacy, protection' },
  { name: 'System Builder', icon: <Terminal size={16} />, capability: 'Coding, development, logic' }
];

function ChatBubble({ item, user, onAction }: { item: any, user: any, onAction: () => void, key?: any }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(item.reply || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto w-full px-4 md:px-12 mb-12">
      {/* User Message - Refined Clean Style */}
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col items-end gap-2"
      >
         <div className="flex items-center gap-2 px-2">
           <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em]">User Context</span>
           <div className="w-5 h-5 rounded-full bg-white/5 border border-white/10 overflow-hidden">
              <img src={user.photoURL || ''} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
           </div>
         </div>
         <div className="max-w-[85%] bg-white/[0.04] border border-white/5 rounded-3xl rounded-tr-sm px-6 py-4 shadow-2xl">
           <p className="text-[17px] font-medium text-white leading-[1.6]">{item.command || item.title}</p>
         </div>
      </motion.div>

      {/* Assistant Response - Refined Clean Style */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col items-start gap-4"
      >
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap size={14} className="text-white" />
            </div>
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Synthra Response</span>
          </div>
          
          <button 
            onClick={handleCopy}
            className="p-1.5 hover:bg-white/5 rounded-lg text-white/20 hover:text-white transition-all group relative"
            title="Copy Response"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
        </div>
        
        <div className="w-full space-y-8">
          {item.status === 'completed' || item.status === 'error' ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className={`text-[18px] md:text-[20px] leading-[1.8] font-medium whitespace-pre-wrap pl-2 pr-4 md:pr-12 ${item.status === 'error' ? 'text-red-400' : 'text-slate-200'}`}>
                {item.reply || `I've analyzed your request for "${item.command || item.title}".`}
              </div>
              
              {item.status === 'completed' && item.structuredPrompt && item.action !== 'chat' && (
                <div className="p-6 bg-indigo-500/[0.03] rounded-3xl border border-indigo-500/10 space-y-4 max-w-2xl ml-2">
                   <div className="flex items-center gap-2 text-indigo-400/50">
                      <Terminal size={16} />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em]">Neural Strategy Breakdown</span>
                   </div>
                   <p className="text-[15px] text-slate-400 leading-relaxed font-medium italic">"{item.structuredPrompt.instruction}"</p>
                </div>
              )}

              {item.status === 'completed' && item.action !== 'chat' && (
                <div className="flex items-center gap-3 pt-2 pl-2">
                  <button 
                    onClick={onAction}
                    className="px-4 py-2 rounded-xl bg-white/5 text-white/50 text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all border border-white/5 flex items-center gap-2 group"
                  >
                    <Activity size={12} className="group-hover:text-indigo-400 transition-colors" />
                    Detailed Intelligence breakdown
                  </button>
                </div>
              )}

              {item.status === 'error' && (
                <div className="flex items-center gap-3 pt-2 pl-2">
                  <button 
                    onClick={() => onAction()}
                    className="px-4 py-2 rounded-xl bg-red-500/10 text-red-500 text-[10px] font-bold uppercase tracking-widest hover:bg-red-500/20 transition-all border border-red-500/20 flex items-center gap-2"
                  >
                    <Zap size={12} />
                    Retry Neural Link
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            null
          )}
        </div>
      </motion.div>
      
      {/* Separator */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-white/5 to-transparent my-8" />
    </div>
  );
}

function TaskDetailsPanel({ task, onClose }: { task: any, onClose: () => void }) {
  if (!task) return null;

  const sp = task.structuredPrompt || {};

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex justify-end">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Panel */}
        <motion.div 
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-xl h-full bg-[#0a0a0c] border-l border-white/10 shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Activity size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight uppercase">Neural Analysis</h2>
                <p className="text-[10px] font-black text-indigo-400/50 uppercase tracking-[0.2em]">Strategy Breakdown</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all group"
            >
              <Plus size={24} className="rotate-45 group-hover:scale-110 transition-transform" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-10 scrollbar-hide">
            {/* Status & Context */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                <span className="text-[10px] font-black text-white/20 uppercase tracking-widest block mb-1">Intelligence Status</span>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-tight flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Synthesis Finalized
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                <span className="text-[10px] font-black text-white/20 uppercase tracking-widest block mb-1">Agent Capability</span>
                <span className="text-xs font-bold text-white/60 uppercase tracking-tight">{task.agent || 'Neural Core'}</span>
              </div>
            </div>

            {/* Core Objective */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-4 w-1 bg-indigo-500 rounded-full" />
                <h3 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.2em]">Executive Summary</h3>
              </div>
              <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/5">
                <p className="text-[20px] font-bold text-white leading-snug tracking-tight">
                  {sp.task || task.title || 'Untitled Objective'}
                </p>
              </div>
            </section>

            {/* Logic Decomposition */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-4 w-1 bg-violet-500 rounded-full" />
                <h3 className="text-[11px] font-black text-violet-400 uppercase tracking-[0.2em]">Logical Decomposition</h3>
              </div>
              <div className="p-8 rounded-[32px] bg-indigo-500/[0.03] border border-indigo-500/10 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Terminal size={40} />
                </div>
                <p className="text-[17px] text-slate-300 leading-relaxed font-medium italic relative z-10">
                  "{sp.instruction || 'Primary logic applied for this specific neural response.'}"
                </p>
              </div>
            </section>

            {/* Timestamps */}
            <div className="pt-8 border-t border-white/5 flex items-center justify-between text-[10px] font-black text-white/10 uppercase tracking-[0.3em]">
              <span>Hash: {task.id?.substring(0, 8)}</span>
              <span>Process Time: {task.createdAt?.toDate ? task.createdAt.toDate().toLocaleTimeString() : 'Recent'}</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-8 border-t border-white/5 bg-white/[0.01]">
            <button 
              onClick={onClose}
              className="w-full py-4 rounded-2xl bg-white text-black font-bold text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
            >
              Close Analysis
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isRecording, setIsRecording] = useState(false);
  const [commandHistory, setCommandHistory] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [agentSearch, setAgentSearch] = useState('');
  
  const filteredAgents = useMemo(() => {
    if (!agentSearch) return AGENTS;
    
    const fuse = new Fuse(AGENTS, {
      keys: [
        { name: 'name', weight: 0.7 },
        { name: 'capability', weight: 0.3 }
      ],
      threshold: 0.4,
      distance: 100,
      includeMatches: true,
      minMatchCharLength: 1
    });
    
    return fuse.search(agentSearch).map(result => ({
      ...result.item,
      score: result.score,
      matchField: result.matches?.[0]?.key
    }));
  }, [agentSearch]);

  const [inputValue, setInputValue] = useState(() => localStorage.getItem('synthra_draft_input') || '');
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[0]);
  const [showAgentSelector, setShowAgentSelector] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem('synthra_draft_input', inputValue);
    }, 1000);
    return () => clearTimeout(timer);
  }, [inputValue]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    priority: 'all',
    time: 'all',
    sortBy: 'createdAt' as 'status' | 'priority' | 'createdAt' | 'command',
    sortOrder: 'asc' as 'asc' | 'desc'
  });
  const recognitionRef = useRef<any>(null);
  const searchRecognitionRef = useRef<any>(null);
  const agentSearchRecognitionRef = useRef<any>(null);
  const [isSearchRecording, setIsSearchRecording] = useState(false);
  const [isAgentSearchRecording, setIsAgentSearchRecording] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filteredHistory = useMemo(() => {
    const priorityMap: Record<string, number> = { high: 3, medium: 2, low: 1 };
    
    return commandHistory
      .filter(item => {
        const matchesSearch = !filters.search || 
          (item.command || item.title || '').toLowerCase().includes(filters.search.toLowerCase());
        const matchesStatus = filters.status === 'all' || item.status === filters.status;
        const matchesPriority = filters.priority === 'all' || item.priority === filters.priority;
        
        return matchesSearch && matchesStatus && matchesPriority;
      })
      .sort((a, b) => {
        let comparison = 0;
        
        if (filters.sortBy === 'createdAt') {
          const timeA = (a.createdAt as any)?.seconds || 0;
          const timeB = (b.createdAt as any)?.seconds || 0;
          comparison = timeA - timeB;
        } else if (filters.sortBy === 'command') {
          comparison = (a.command || '').localeCompare(b.command || '');
        } else if (filters.sortBy === 'priority') {
          const prioA = priorityMap[a.priority as string] || 0;
          const prioB = priorityMap[b.priority as string] || 0;
          comparison = prioA - prioB;
        }
        
        return filters.sortOrder === 'desc' ? -comparison : comparison;
      });
  }, [commandHistory, filters]);

  useEffect(() => {
    if (filters.sortOrder === 'asc' && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [commandHistory, filters.sortOrder]);

  const [profileData, setProfileData] = useState({
    displayName: '',
    theme: 'light',
    notifications: {
      enabled: true,
      taskUpdates: true,
      systemAlerts: true,
      aiResponses: true
    },
    preferredModel: 'gemini-2.0-flash',
    timezone: 'UTC',
    apiKeys: {
      openai: '',
      anthropic: '',
      perplexity: ''
    }
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        setProfileData(prev => ({ ...prev, displayName: user.displayName || '' }));
        // Load additional settings from private profile
        try {
          const privateRef = doc(db, 'users', user.uid, 'private', 'info');
          const snap = await getDoc(privateRef);
          if (snap.exists()) {
            const data = snap.data();
            const prefs = data.preferences || {};
            
            // Handle legacy boolean notifications or new object structure
            let notifications = {
              enabled: true,
              taskUpdates: true,
              systemAlerts: true,
              aiResponses: true
            };

            if (typeof prefs.notifications === 'boolean') {
              notifications.enabled = prefs.notifications;
            } else if (typeof prefs.notifications === 'object' && prefs.notifications !== null) {
              notifications = { ...notifications, ...prefs.notifications };
            }

            setProfileData(prev => ({
              ...prev,
              ...prefs,
              notifications,
              apiKeys: data.apiKeys || prev.apiKeys
            }));
          }
        } catch (e) {
          console.error("Error loading profile", e);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsUpdatingProfile(true);
    
    try {
      // Update Public Profile
      const publicRef = doc(db, 'users', user.uid, 'public', 'profile');
      await setDoc(publicRef, {
        displayName: profileData.displayName,
        photoURL: user.photoURL,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // Update Private Info
      const privateRef = doc(db, 'users', user.uid, 'private', 'info');
      await setDoc(privateRef, {
        email: user.email,
        preferences: {
          theme: profileData.theme,
          notifications: profileData.notifications,
          preferredModel: profileData.preferredModel,
          timezone: profileData.timezone
        },
        apiKeys: profileData.apiKeys,
        updatedAt: serverTimestamp()
      }, { merge: true });

      alert("Profile updated successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size should be less than 5MB.");
      return;
    }

    setIsUploadingImage(true);
    try {
      const storageRef = ref(storage, `users/${user.uid}/profile-pictures/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      // Update Auth Profile
      await updateProfile(user, { photoURL: downloadURL });

      // Update Firestore Profile
      const publicRef = doc(db, 'users', user.uid, 'public', 'profile');
      await setDoc(publicRef, { photoURL: downloadURL }, { merge: true });

      alert("Profile picture updated!");
    } catch (error) {
      console.error("Error uploading image:", error);
      alert("Failed to upload image. Please try again.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setCommandHistory([]);
      return;
    }

    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().createdAt?.toDate()?.toLocaleTimeString() || 'Just now'
      }));
      setCommandHistory(history);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleManualTrigger = async (command: string) => {
    if (!user || isGenerating) return;

    if (isOffline) {
      alert("Device is offline. Please check your network connection.");
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    setIsGenerating(true);
    
    let taskId: string | null = null;
    try {
      const docRef = await addDoc(collection(db, 'tasks'), {
        userId: user.uid,
        title: `Command: ${command}`,
        command: command,
        status: 'pending',
        priority: 'medium',
        action: 'chat',
        agent: selectedAgent.name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      taskId = docRef.id;
    } catch (error) {
      console.error("Initial message error:", error);
      setIsGenerating(false);
      return;
    }

    const executeWithRetry = async (attempt = 0): Promise<void> => {
      try {
        const controller = new AbortController();
        abortControllerRef.current = controller;

        const timeoutId = setTimeout(() => controller.abort(), 20000); // Increased to 20s for stream

        const chatContext = commandHistory.slice(0, 10).map(msg => ({
          role: msg.status === 'completed' ? 'assistant' : 'user',
          content: msg.reply || msg.command
        }));

        const resp = await fetch('/api/process-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            command, 
            agent: selectedAgent.name, 
            history: chatContext 
          }),
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);

        if (!resp.ok) throw new Error(`HTTP_${resp.status}`);
        
        if (!resp.body) throw new Error("No response body");

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let fullJson = "";
        let lastUpdateTime = 0;
        let updateCount = 0;

        const extractReply = (json: string) => {
          // Robust regex to extract reply content from partial JSON
          const match = json.match(/"reply":\s*"((?:[^"\\]|\\.)*)/);
          if (!match) return "";
          return match[1]
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, '\\');
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6);
              if (dataStr === '[DONE]') break;
              
              try {
                const { chunk: textChunk, error } = JSON.parse(dataStr);
                if (error) throw new Error(error);
                if (textChunk) {
                  fullJson += textChunk;
                  
                  // Update Firestore periodically for streaming effect
                  const now = Date.now();
                  if (taskId && (now - lastUpdateTime > 100 || updateCount % 5 === 0)) {
                    const partialReply = extractReply(fullJson);
                    const taskRef = doc(db, 'tasks', taskId);
                    await updateDoc(taskRef, {
                      reply: partialReply,
                      updatedAt: serverTimestamp()
                    });
                    lastUpdateTime = now;
                    updateCount++;
                  }
                }
              } catch (e) {
                // Ignore parse errors for partial chunks unless they are real errors
              }
            }
          }
        }

        // Final Update
        if (taskId) {
          let finalIntent = { action: 'chat', priority: 'medium', reply: '', structuredPrompt: null };
          try {
            finalIntent = { ...finalIntent, ...JSON.parse(fullJson) };
          } catch (e) {
            finalIntent.reply = extractReply(fullJson);
          }

          const taskRef = doc(db, 'tasks', taskId);
          await updateDoc(taskRef, {
            status: 'completed',
            title: finalIntent.structuredPrompt?.task || `Command: ${command}`,
            action: finalIntent.action || 'chat',
            priority: finalIntent.priority || 'medium',
            structuredPrompt: finalIntent.structuredPrompt || null,
            reply: finalIntent.reply || "Neural link acknowledged.",
            updatedAt: serverTimestamp()
          });
        }
      } catch (error: any) {
        console.error(`Attempt ${attempt + 1} failed:`, error);
        
        if (attempt === 0 && error.name !== 'AbortError' && !error.message.includes('Streaming')) {
          return executeWithRetry(1);
        }

        if (taskId) {
          const taskRef = doc(db, 'tasks', taskId);
          let errorMessage = "Synthra AI is temporarily busy. Please try again.";
          
          if (error.name === 'AbortError') {
            errorMessage = "Neural process timed out. Please check your prompt complexity.";
          }

          await updateDoc(taskRef, {
            status: 'error',
            reply: errorMessage,
            updatedAt: serverTimestamp()
          });
        }
      }
    };

    try {
      await executeWithRetry();
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const toggleRecording = () => {
    if (!user) {
      alert("Please sign in to use voice commands");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Please try Chrome.");
      return;
    }

    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        let finalTranscript = '';

        recognition.onstart = () => {
          setIsRecording(true);
        };

        recognition.onresult = (event: any) => {
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          
          const currentText = finalTranscript || interimTranscript;
          if (currentText) {
            setInputValue(prev => {
              // Extract the base text (everything before the last dictation part)
              // This is a bit tricky with continuous. Let's simplify:
              // For simplicity in this UI, we'll just append the newest final piece
              return finalTranscript + interimTranscript;
            });
          }
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsRecording(false);
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
        setIsRecording(false);
      }
    }
  };

  const toggleSearchVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (isSearchRecording) {
      if (searchRecognitionRef.current) {
        searchRecognitionRef.current.stop();
      }
      setIsSearchRecording(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
          setIsSearchRecording(true);
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setFilters(prev => ({ ...prev, search: transcript }));
          }
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsSearchRecording(false);
        };

        recognition.onend = () => {
          setIsSearchRecording(false);
        };

        searchRecognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.error("Failed to start search voice recognition:", err);
        setIsSearchRecording(false);
      }
    }
  };

  const toggleAgentSearchVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (isAgentSearchRecording) {
      if (agentSearchRecognitionRef.current) {
        agentSearchRecognitionRef.current.stop();
      }
      setIsAgentSearchRecording(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
          setIsAgentSearchRecording(true);
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setAgentSearch(transcript);
          }
        };

        recognition.onerror = () => setIsAgentSearchRecording(false);
        recognition.onend = () => setIsAgentSearchRecording(false);

        agentSearchRecognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.error(err);
        setIsAgentSearchRecording(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (searchRecognitionRef.current) searchRecognitionRef.current.stop();
      if (agentSearchRecognitionRef.current) agentSearchRecognitionRef.current.stop();
    };
  }, []);

  if (loading) {
    return (
      <div className={`h-screen w-full flex items-center justify-center ${THEME.bg}`}>
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`h-screen w-full flex flex-col items-center justify-center ${THEME.bg} mission-control-grid p-6`}>
        <div className={`max-w-md w-full ${THEME.card} p-10 rounded-2xl border ${THEME.border} text-center shadow-xl`}>
          <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center mx-auto mb-8 shadow-lg">
            <Command className="text-white w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold mb-1 tracking-tight text-slate-900">Synthra AI</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">By OM C GHULE</p>
          <p className={`${THEME.muted} mb-10 text-sm leading-relaxed`}>The intelligent command center for your digital expansion. Sign in to automate your future.</p>
          <button 
            onClick={handleLogin}
            className="w-full bg-black text-white font-medium py-3.5 px-6 rounded-lg flex items-center justify-center gap-3 hover:bg-slate-800 transition-all active:scale-95 text-sm"
          >
            <Globe size={18} />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-full ${THEME.bg} ${THEME.text} font-sans overflow-hidden`}>
      {/* Sidebar - Fully Collapsible */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <aside 
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-72 border-r border-[#1e293b]/50 bg-[#0f1115] transition-transform duration-300 transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col`}
      >
        {/* Logo Section */}
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 bg-gradient-to-br from-[#4f46e5] to-[#7c3aed] rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
              <Command size={18} className="text-white" />
            </div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-white">Synthra AI</span>
              <div className="flex flex-col">
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Neural Assistant</span>
                <span className="text-[9px] text-white/30 font-medium tracking-[0.1em]">by Om C Ghule</span>
              </div>
            </motion.div>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="p-1.5 hover:bg-white/5 rounded-lg text-slate-500 hover:text-white transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
        </div>

        <div className="px-4 py-2">
          <button 
            className={`w-full py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 ${!isSidebarOpen && 'aspect-square p-0'}`}
            onClick={() => {
              setActiveTab('dashboard');
              setInputValue('');
            }}
          >
            <Plus size={18} />
            {isSidebarOpen && <span>New Chat</span>}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-8 scrollbar-hide py-4">
          <div>
            {isSidebarOpen && <label className="text-[11px] font-medium text-slate-500 block mb-2 px-3">History</label>}
            <ul className="space-y-0.5">
               {commandHistory.length === 0 && isSidebarOpen && (
                 <p className="px-4 py-2 text-[11px] text-slate-600 italic">No recent chats</p>
               )}
               {commandHistory.map((hist) => (
                <SidebarItem 
                  key={hist.id}
                  icon={<HistoryIcon size={16} />} 
                  label={hist.command || hist.title} 
                  active={selectedTask?.id === hist.id} 
                  onClick={() => {
                    setActiveTab('dashboard');
                    setSelectedTask(hist);
                  }} 
                  collapsed={!isSidebarOpen}
                />
               ))}
            </ul>
          </div>
          
          <div>
            {isSidebarOpen && <label className="text-[11px] font-medium text-slate-500 block mb-2 px-3">Apps</label>}
            <ul className="space-y-0.5">
              <SidebarItem 
                icon={<LayoutDashboard size={18} />} 
                label="Dashboard" 
                active={activeTab === 'dashboard'} 
                onClick={() => setActiveTab('dashboard')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={<Workflow size={18} />} 
                label="Prompts" 
                active={activeTab === 'workflows'} 
                onClick={() => setActiveTab('workflows')} 
                collapsed={!isSidebarOpen}
              />
              <SidebarItem 
                icon={<Settings size={18} />} 
                label="Settings" 
                active={activeTab === 'profile'} 
                onClick={() => setActiveTab('profile')} 
                collapsed={!isSidebarOpen}
              />
            </ul>
          </div>
        </div>

        {isSidebarOpen && (
          <div className="px-4 pb-6 mt-4">
            <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 space-y-3 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                <Cpu size={40} className="text-indigo-400" />
              </div>
              <div className="flex items-center gap-2 relative z-10">
                <div className="w-5 h-5 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                  <Cpu size={12} className="text-indigo-400" />
                </div>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Strategy Mode</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed font-medium relative z-10">
                Use cognitive frameworks to refine your thought process and communication.
              </p>
              <button 
                onClick={() => {
                  const agent = AGENTS.find(a => a.name === 'Talk Strategy Guide');
                  if (agent) setSelectedAgent(agent);
                  handleManualTrigger("Hey Synthra, I'm ready to learn some advanced talk strategies. How should we start?");
                }}
                className="w-full py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all border border-indigo-500/20 relative z-10 active:scale-95"
              >
                Launch Guide
              </button>
            </div>
          </div>
        )}

        {/* Account Section */}
        <div className="p-4 border-t border-white/5 bg-[#0a0a0c]/40">
          <div className={`flex items-center gap-3 mb-2 ${!isSidebarOpen && 'justify-center'}`}>
            <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full bg-indigo-500/10 shrink-0 border border-white/10" referrerPolicy="no-referrer" />
            {isSidebarOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-w-0">
                <p className="text-[13px] font-medium text-white truncate">{user.displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </motion.div>
            )}
          </div>
        </div>
      </aside>

      <div className={`flex flex-1 flex-col overflow-hidden relative transition-all duration-300 ${isSidebarOpen ? 'lg:pl-72' : 'pl-0'}`}>
        {/* Subtle Top Header */}
        <header className="h-14 flex items-center justify-between px-8 border-b border-white/5 bg-[#0a0a0c]/80 backdrop-blur-xl sticky top-0 z-20">
           <div className="flex items-center gap-4">
              <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="p-2 hover:bg-white/5 rounded-lg text-white/60 hover:text-white transition-all active:scale-95"
              >
                <Menu size={18} />
              </button>
              <div className="h-4 w-px bg-white/5 mx-1" />
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-white tracking-tight">Synthra</span>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-0.5 bg-white/5 rounded-full border border-white/5">
                 <div className="w-1 h-1 rounded-full bg-[#ff4d20] shadow-[0_0_8px_#ff4d20]"></div>
                 <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">{activeTab === 'dashboard' ? 'Neural Link Active' : activeTab.toUpperCase()}</span>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-6 text-[9px] font-black text-white/20 uppercase tracking-[0.2em]">
                 <div className="flex items-center gap-2">
                    <Activity size={12} className="text-[#ff4d20]" />
                    <span>LTC: 14MS</span>
                 </div>
              </div>
              <button className="relative w-8 h-8 flex items-center justify-center text-white/40 hover:text-white transition-colors">
                 <Bell size={16} />
                 <span className="absolute top-2 right-2 w-1 h-1 bg-[#ff4d20] rounded-full"></span>
              </button>
           </div>
        </header>

        {/* Main Content Area */}
        <main ref={scrollRef} className="flex-1 overflow-y-auto relative scrollbar-hide flex flex-col items-center">
          {/* Background Effects - Vibrant Lovable Style */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
             <div className="absolute top-[20%] left-[10%] w-[60%] h-[40%] bg-indigo-600/20 blur-[140px] rounded-full rotate-12 animate-pulse"></div>
             <div className="absolute top-[30%] right-[10%] w-[50%] h-[50%] bg-pink-500/10 blur-[130px] rounded-full -rotate-12"></div>
             <div className="absolute bottom-[10%] left-[20%] w-[40%] h-[40%] bg-orange-400/10 blur-[120px] rounded-full"></div>
             <div className="absolute inset-0 bg-[#0a0a0c]/40 backdrop-blur-[2px]"></div>
          </div>
          
          <div className="w-full max-w-4xl px-4 pt-12 pb-64 relative z-10 flex-1 flex flex-col">
            {activeTab === 'dashboard' && (
              <div className="flex-1 flex flex-col">
                {commandHistory.length === 0 ? (
                  /* Hero / Welcome - Lovable Style */
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex-1 flex flex-col items-center justify-center text-center py-24"
                  >
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 }}
                      className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/10 rounded-full mb-12 hover:bg-white/[0.08] transition-colors cursor-pointer group"
                    >
                      <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">New</span>
                      <span className="text-white/70 text-[11px] font-medium flex items-center gap-1 group-hover:text-white transition-colors">
                        Better Strategy – Neural Link Activated <ChevronRight size={10} />
                      </span>
                    </motion.div>

                    <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tight mb-6 leading-[1.1]">
                      Intelligence <br />
                      <span className="text-white/40">Redefined</span>
                    </h1>
                    
                    <p className="text-lg md:text-xl text-white/50 font-medium max-w-lg mb-12">
                      Scale your digital consciousness with autonomous <br className="hidden md:block" />
                      agents and neural strategy frameworks.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                      {[
                        { title: 'Launch Strategy Guide', desc: 'Communication & Psychology', icon: <Cpu size={16} />, agent: 'Talk Strategy Guide' },
                        { title: 'Create Visual Content', desc: 'Design & Aesthetics', icon: <Zap size={16} />, agent: 'Creative Designer' },
                      ].map((act) => (
                        <button 
                          key={act.title}
                          onClick={() => {
                            const agent = AGENTS.find(a => a.name === act.agent);
                            if (agent) setSelectedAgent(agent);
                            handleManualTrigger(act.title);
                          }}
                          className="flex items-center gap-4 p-5 rounded-3xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-white/10 transition-all text-left"
                        >
                          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl">
                            {act.icon}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white">{act.title}</h3>
                            <p className="text-[11px] text-slate-500 font-medium">{act.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  /* Message History - Bubble Style */
                  <div className="space-y-12 py-12 w-full">
                    {/* Search and Filters Box - Simplified & Fitted */}
                    <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-3 mb-8 flex flex-col sm:flex-row items-center gap-3">
                       <div className="relative flex-1 group w-full flex items-center">
                          <Search size={14} className="absolute left-4 text-white/20 group-focus-within:text-indigo-400 transition-colors" />
                          <input 
                            type="text" 
                            placeholder="Search your neural history..."
                            value={filters.search}
                            onChange={(e) => setFilters({...filters, search: e.target.value})}
                            className="w-full bg-white/5 border border-white/5 rounded-2xl py-2.5 pl-11 pr-12 text-[13px] text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/20 transition-all placeholder:text-white/10"
                          />
                          <button
                            onClick={toggleSearchVoice}
                            className={`absolute right-2 p-1.5 rounded-xl transition-all ${
                              isSearchRecording 
                              ? 'bg-red-500/20 text-red-500 animate-pulse' 
                              : 'bg-white/5 text-white/20 hover:text-white hover:bg-white/10'
                            }`}
                            title={isSearchRecording ? "Recording... Click to stop" : "Voice Search"}
                          >
                            {isSearchRecording ? <Mic size={14} /> : <Mic size={14} />}
                          </button>
                       </div>
                       <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <select 
                            value={filters.status}
                            onChange={(e) => setFilters({...filters, status: e.target.value})}
                            className="flex-1 sm:flex-initial bg-white/5 border border-white/5 rounded-2xl px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white/30 focus:outline-none hover:text-white transition-colors appearance-none cursor-pointer"
                          >
                             <option value="all">All Status</option>
                             <option value="pending">Pending</option>
                             <option value="completed">Completed</option>
                             <option value="error">Error</option>
                          </select>
                          <select 
                            value={filters.priority}
                            onChange={(e) => setFilters({...filters, priority: e.target.value})}
                            className="flex-1 sm:flex-initial bg-white/5 border border-white/5 rounded-2xl px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white/30 focus:outline-none hover:text-white transition-colors appearance-none cursor-pointer"
                          >
                             <option value="all">All Prio</option>
                             <option value="high">High</option>
                             <option value="medium">Med</option>
                             <option value="low">Low</option>
                          </select>
                          <div className="h-4 w-[1px] bg-white/10 mx-1 hidden sm:block"></div>
                          <select 
                            value={filters.sortBy}
                            onChange={(e) => setFilters({...filters, sortBy: e.target.value as any})}
                            className="flex-1 sm:flex-initial bg-white/5 border border-white/5 rounded-2xl px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-white/30 focus:outline-none hover:text-white transition-colors appearance-none cursor-pointer"
                          >
                             <option value="createdAt">Recent</option>
                             <option value="command">Alpha</option>
                             <option value="priority">Priority</option>
                          </select>
                          <button 
                            onClick={() => setFilters({...filters, sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc'})}
                            className="p-2.5 bg-white/5 border border-white/5 rounded-2xl text-white/30 hover:text-white transition-colors"
                          >
                             {filters.sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                          </button>
                       </div>
                    </div>

                    {filteredHistory.sort((a, b) => {
                      const order = filters.sortOrder === 'asc' ? 1 : -1;
                      
                      if (filters.sortBy === 'createdAt') {
                        const dateA = a.createdAt?.toDate?.()?.getTime() || 0;
                        const dateB = b.createdAt?.toDate?.()?.getTime() || 0;
                        return (dateA - dateB) * order;
                      }
                      
                      if (filters.sortBy === 'status') {
                        return (a.status || '').localeCompare(b.status || '') * order;
                      }
                      
                      if (filters.sortBy === 'priority') {
                        const priorityMap: Record<string, number> = { high: 3, medium: 2, low: 1 };
                        return ((priorityMap[a.priority || 'low'] || 0) - (priorityMap[b.priority || 'low'] || 0)) * order;
                      }
                      
                      if (filters.sortBy === 'command') {
                        return ((a.command || a.title || '').localeCompare(b.command || b.title || '')) * order;
                      }
                      
                      return 0;
                    }).map((item) => (
        <ChatBubble 
          key={item.id} 
          item={item} 
          user={user} 
          onAction={() => item.status === 'error' ? handleManualTrigger(item.command || item.title) : setSelectedTask(item)} 
        />
                    ))}
                    <div className="h-20" /> {/* Spacer */}
                  </div>
                )}
                
                {/* Bottom Input Bar - Lovable Style */}
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 pointer-events-none z-50 flex justify-center">
                  <div className="w-full max-w-3xl pointer-events-auto relative">
                    <AnimatePresence>
                      {showAgentSelector && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute bottom-[calc(100%+8px)] left-0 w-80 bg-[#161617] border border-white/10 rounded-2xl shadow-2xl p-2 z-[60] backdrop-blur-xl"
                        >
                          <div className="flex flex-col h-full max-h-[420px] overflow-hidden">
                            <div className="p-3 pb-2 flex flex-col gap-3">
                              <div className="flex items-center justify-between px-1">
                                <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Select Neural Agent</div>
                                <div className="text-[9px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full uppercase">{filteredAgents.length} Active</div>
                              </div>
                              <div className="relative group">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-indigo-400 transition-colors" />
                                <input 
                                  type="text" 
                                  placeholder="Filter agents..."
                                  value={agentSearch}
                                  onChange={(e) => setAgentSearch(e.target.value)}
                                  className="w-full bg-white/5 border border-white/5 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all placeholder:text-white/10"
                                />
                                {agentSearch && (
                                  <button onClick={() => setAgentSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 hover:text-white">
                                    <Plus size={14} className="rotate-45" />
                                  </button>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-2 scrollbar-hide space-y-1">
                              {filteredAgents.length > 0 ? (
                                filteredAgents.map((agent) => (
                                  <button
                                    key={agent.name}
                                    onClick={() => {
                                      setSelectedAgent(agent);
                                      setShowAgentSelector(false);
                                      setAgentSearch('');
                                    }}
                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left group ${
                                      selectedAgent.name === agent.name ? 'bg-white/10 text-white shadow-lg' : 'hover:bg-white/5 text-slate-400'
                                    }`}
                                  >
                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                                      selectedAgent.name === agent.name ? 'text-white bg-indigo-500 shadow-lg shadow-indigo-500/20 scale-110' : 'text-slate-500 bg-white/5'
                                    }`}>
                                      {React.cloneElement(agent.icon as React.ReactElement, { size: 16 })}
                                    </div>
                                    <div className="flex-1 flex flex-col min-w-0">
                                      <span className="text-xs font-bold block truncate">{agent.name}</span>
                                      <span className="text-[9px] text-white/20 uppercase tracking-widest font-black truncate">{agent.capability}</span>
                                    </div>
                                    {selectedAgent.name === agent.name && (
                                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse mr-1" />
                                    )}
                                  </button>
                                ))
                              ) : (
                                <div className="py-8 flex flex-col items-center justify-center gap-2 opacity-30">
                                  <div className="w-12 h-12 rounded-full border border-dashed border-white/20 flex items-center justify-center">
                                    <Search size={20} />
                                  </div>
                                  <span className="text-[10px] font-black uppercase tracking-widest">No matching agents</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className={`relative bg-[#0f0f10] rounded-[32px] border transition-all duration-300 shadow-2xl ${isFocused ? 'border-white/20 ring-4 ring-white/5' : 'border-white/10'}`}>
                      <div className="flex flex-col p-3">
                        {/* Input Area */}
                        <div className="flex flex-col gap-2 px-3 py-2">
                          <textarea 
                            rows={1}
                            value={inputValue}
                            placeholder={`Ask Synthra to build or analyze...`}
                            className="flex-1 bg-transparent border-none py-2 px-1 text-[17px] text-white focus:outline-none placeholder:text-white/20 font-medium resize-none min-h-[44px] max-h-48 scrollbar-hide"
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                            onChange={(e) => {
                              setInputValue(e.target.value);
                              e.target.style.height = 'inherit';
                              e.target.style.height = `${e.target.scrollHeight}px`;
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey && inputValue) {
                                e.preventDefault();
                                handleManualTrigger(inputValue);
                                setInputValue('');
                                setIsFocused(false);
                                e.currentTarget.style.height = 'inherit';
                              }
                            }}
                          />
                          {isRecording && (
                            <div className="flex items-center gap-1 px-1 h-4">
                              <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-red-400 rounded-full" />
                              <motion.div animate={{ height: [8, 4, 8] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-0.5 bg-red-400 rounded-full" />
                              <motion.div animate={{ height: [4, 16, 4] }} transition={{ repeat: Infinity, duration: 0.4 }} className="w-0.5 bg-red-400 rounded-full" />
                              <motion.div animate={{ height: [6, 10, 6] }} transition={{ repeat: Infinity, duration: 0.7 }} className="w-0.5 bg-red-400 rounded-full" />
                              <motion.div animate={{ height: [4, 14, 4] }} transition={{ repeat: Infinity, duration: 0.55 }} className="w-0.5 bg-red-400 rounded-full" />
                              <span className="text-[10px] font-black text-red-400/50 uppercase tracking-widest ml-2">Listening...</span>
                            </div>
                          )}
                        </div>

                        {/* Actions Area */}
                        <div className="flex items-center justify-between p-2 pt-0">
                          <div className="flex items-center gap-1.5">
                            <button className="w-10 h-10 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-all bg-white/5">
                              <Plus size={20} />
                            </button>
                            
                            <div className="h-4 w-px bg-white/10 mx-1.5" />
                            
                            <button 
                              onClick={() => setShowAgentSelector(!showAgentSelector)}
                              className={`flex items-center gap-3 pl-3 pr-5 py-2.5 rounded-2xl transition-all border shadow-lg group relative ${
                                showAgentSelector 
                                ? 'bg-white/10 border-white/20 ring-4 ring-white/5' 
                                : 'bg-white/5 border-white/5 hover:bg-white/10'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                                showAgentSelector ? 'bg-indigo-500 text-white' : 'bg-white/5 text-indigo-400'
                              }`}>
                                {React.cloneElement(selectedAgent.icon as React.ReactElement, { size: 14 })}
                              </div>
                              <div className="flex flex-col items-start min-w-0">
                                <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] leading-none mb-0.5">Active Agent</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[13px] font-bold text-white truncate">{selectedAgent.name}</span>
                                  <ChevronDown size={14} className={`text-white/40 transition-transform duration-300 ${showAgentSelector ? 'rotate-180' : ''}`} />
                                </div>
                              </div>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button 
                              onClick={toggleRecording}
                              className={`w-10 h-10 flex items-center justify-center transition-all rounded-full ${isRecording ? 'text-red-500 animate-pulse bg-red-500/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                            >
                              <Mic size={20} />
                            </button>
                            
                            <button 
                              onClick={() => {
                                if (inputValue && !isGenerating) {
                                  handleManualTrigger(inputValue);
                                  setInputValue('');
                                }
                              }}
                              disabled={!inputValue || isGenerating}
                              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                                inputValue && !isGenerating ? 'bg-white text-black hover:scale-105 shadow-lg' : 'bg-white/5 text-white/20'
                              }`}
                            >
                              {isGenerating ? (
                                <div className="flex flex-col items-center gap-1">
                                  <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                </div>
                              ) : (
                                <ArrowUp size={24} strokeWidth={2.5} />
                              )}
                            </button>
                          </div>
                        </div>
                        {/* Quick Action Hints or Status */}
                      </div>
                    </div>
                    
                    <p className="text-center mt-4 text-[9px] font-black text-white/20 uppercase tracking-[0.4em] pointer-events-none">
                      Synthra AI • Created & Developed by Om C Ghule
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'workflows' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8 w-full max-w-4xl"
              >
                <div className="mb-8">
                  <h1 className="text-3xl font-bold text-white tracking-tight">Prompt Templates</h1>
                  <p className="text-slate-500 text-sm mt-1">Select a pre-configured intelligence module to start a specific task.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <WorkflowCard 
                    title="Code Reviewer" 
                    desc="Professional analysis of your code snippets for bugs and optimization."
                    tags={['Debug', 'Refactor']}
                  />
                  <WorkflowCard 
                    title="Content Creator" 
                    desc="Generate high-quality articles, social posts, and marketing copy."
                    tags={['Writing', 'Marketing']}
                  />
                  <WorkflowCard 
                    title="Data Summarizer" 
                    desc="Extract key insights from long documents and complex datasets."
                    tags={['Analysis', 'NLP']}
                  />
                  <WorkflowCard 
                    title="Strategic Planner" 
                    desc="Develop detailed business plans and goal-oriented roadmaps."
                    tags={['Business', 'Strategy']}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl pb-20"
              >
                <div className="mb-10">
                  <h1 className="text-3xl font-bold text-white tracking-tight">Your Account</h1>
                  <p className="text-slate-500 text-sm mt-1">Manage your profile and settings.</p>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-8">
                  {/* Identity Section */}
                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/5 bg-white/5">
                      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-indigo-400">Core Identity</h2>
                    </div>
                    <div className="p-8 space-y-8">
                      <div className="flex items-center gap-8 p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                        <div className="relative group/avatar">
                          <img 
                            src={user.photoURL || ''} 
                            alt="" 
                            className="w-20 h-20 rounded-full border-2 border-white/10 shadow-2xl object-cover" 
                            referrerPolicy="no-referrer" 
                          />
                          <button 
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingImage}
                            className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity disabled:opacity-100"
                          >
                            {isUploadingImage ? (
                              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <>
                                <Plus size={20} className="text-white mb-1" />
                                <span className="text-[8px] font-black uppercase text-white tracking-widest">Update</span>
                              </>
                            )}
                          </button>
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleImageUpload} 
                            className="hidden" 
                            accept="image/*"
                          />
                        </div>
                        <div>
                          <p className="text-xl font-bold text-white tracking-tight">{user.displayName}</p>
                          <p className="text-xs text-slate-500 font-medium">{user.email}</p>
                          <div className="mt-2 px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-semibold uppercase tracking-widest inline-block rounded-lg border border-indigo-500/20">Verified Account</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">Display Name</label>
                          <input 
                            type="text" 
                            value={profileData.displayName}
                            onChange={(e) => setProfileData({...profileData, displayName: e.target.value})}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">Standard Timezone</label>
                          <select 
                            value={profileData.timezone}
                            onChange={(e) => setProfileData({...profileData, timezone: e.target.value})}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none"
                          >
                            <option value="UTC">UTC (Universal)</option>
                            <option value="America/New_York">EST (New York)</option>
                            <option value="Europe/London">GMT (London)</option>
                            <option value="Asia/Tokyo">JST (Tokyo)</option>
                            <option value="Asia/Kolkata">IST (India)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* AI Intelligence Section */}
                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/5 bg-white/5">
                      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-indigo-400">Assistant Preferences</h2>
                    </div>
                    <div className="p-8 space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">Primary Model</label>
                          <select 
                            value={profileData.preferredModel}
                            onChange={(e) => setProfileData({...profileData, preferredModel: e.target.value})}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none"
                          >
                            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                            <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                            <option value="gpt-4o">GPT-4o</option>
                            <option value="claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">Interface Theme</label>
                          <select 
                            value={profileData.theme}
                            onChange={(e) => setProfileData({...profileData, theme: e.target.value})}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none"
                          >
                            <option value="light">Modern Light</option>
                            <option value="dark">Pro Dark</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <label className="flex items-center gap-4 cursor-pointer p-4 hover:bg-white/5 rounded-xl transition-all group">
                          <div className="relative">
                            <input 
                              type="checkbox" 
                              checked={profileData.notifications.enabled}
                              onChange={(e) => setProfileData({
                                ...profileData, 
                                notifications: { ...profileData.notifications, enabled: e.target.checked }
                              })}
                              className="w-5 h-5 rounded border-white/10 bg-white/5 text-indigo-500 focus:ring-indigo-500/30 transition-all"
                            />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-white group-hover:text-indigo-400">Push Notifications</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">Stay updated with assistant responses and tasks</p>
                          </div>
                        </label>

                        {profileData.notifications.enabled && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-white/5 rounded-xl p-5 space-y-3 border border-white/5"
                          >
                            <label className="flex items-center justify-between cursor-pointer group/opt">
                              <span className="text-[11px] text-slate-400 group-hover/opt:text-white transition-colors">Task Updates</span>
                              <input 
                                type="checkbox" 
                                checked={profileData.notifications.taskUpdates}
                                onChange={(e) => setProfileData({
                                  ...profileData, 
                                  notifications: { ...profileData.notifications, taskUpdates: e.target.checked }
                                })}
                                className="w-4 h-4 rounded border-white/10 bg-white/5 text-indigo-500 focus:ring-indigo-500/30"
                              />
                            </label>
                            <label className="flex items-center justify-between cursor-pointer group/opt">
                              <span className="text-[11px] text-slate-400 group-hover/opt:text-white transition-colors">System Announcements</span>
                              <input 
                                type="checkbox" 
                                checked={profileData.notifications.systemAlerts}
                                onChange={(e) => setProfileData({
                                  ...profileData, 
                                  notifications: { ...profileData.notifications, systemAlerts: e.target.checked }
                                })}
                                className="w-4 h-4 rounded border-white/10 bg-white/5 text-indigo-500 focus:ring-indigo-500/30"
                              />
                            </label>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Connectivity & APIs */}
                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/5 bg-white/5">
                      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-indigo-400">API Credentials</h2>
                    </div>
                    <div className="p-8 space-y-6">
                      <div className="space-y-6">
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">OpenAI Key</label>
                          <input 
                            type="password" 
                            placeholder="sk-••••••••••••••••"
                            value={profileData.apiKeys.openai}
                            onChange={(e) => setProfileData({
                              ...profileData, 
                              apiKeys: { ...profileData.apiKeys, openai: e.target.value } 
                            })}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 block mb-3 px-1">Anthropic Key</label>
                          <input 
                            type="password" 
                            placeholder="sk-ant-••••••••••••••••"
                            value={profileData.apiKeys.anthropic}
                            onChange={(e) => setProfileData({
                              ...profileData, 
                              apiKeys: { ...profileData.apiKeys, anthropic: e.target.value } 
                            })}
                            className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button 
                      type="submit"
                      disabled={isUpdatingProfile}
                      className="bg-indigo-500 hover:bg-indigo-600 px-8 py-3 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-xl shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      {isUpdatingProfile ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Settings size={18} />}
                      Save Preferences
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            <TaskDetailsPanel task={selectedTask} onClose={() => setSelectedTask(null)} />

          </div>
        </main>
      </div>
    </div>
  );
}



function InsightItem({ icon, label, value, bg }: { icon: React.ReactNode, label: string, value: string, bg: string }) {
  return (
    <div className="flex items-center justify-between group/item">
      <div className="flex items-center gap-4 text-white/40 group-hover/item:text-white transition-colors">
        <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0 border border-white/5`}>
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <span className="text-xs font-mono font-black text-white px-2 py-1 bg-white/5 rounded-lg border border-white/5">{value}</span>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick, collapsed }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void, collapsed?: boolean, key?: any }) {
  return (
    <li>
      <button 
        onClick={onClick}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group relative ${
          active 
            ? 'bg-indigo-500/10 text-indigo-400' 
            : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
        } ${collapsed ? 'justify-center px-0' : ''}`}
      >
        <span className={`${active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-white'} shrink-0 transition-colors`}>{icon}</span>
        {!collapsed && <span className="truncate">{label}</span>}
        {active && !collapsed && (
          <motion.div 
            layoutId="active-nav-indicator"
            className="absolute left-0 w-0.5 h-4 bg-indigo-500 rounded-r-full"
          />
        )}
      </button>
    </li>
  );
}

function WorkflowCard({ title, desc, tags }: { title: string, desc: string, tags: string[] }) {
  return (
    <div className="bg-white/[0.03] border border-white/5 p-6 rounded-2xl hover:border-indigo-500/30 transition-all group cursor-pointer relative overflow-hidden active:scale-[0.98] backdrop-blur-xl">
      <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-5 transition-opacity">
        <Zap size={40} className="text-indigo-400" />
      </div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-white text-base tracking-tight group-hover:text-indigo-400 transition-colors">{title}</h3>
        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-all shadow-xl">
          <Plus size={16} className="transition-transform group-hover:rotate-90" />
        </div>
      </div>
      <p className="text-slate-400 text-sm mb-6 leading-relaxed">{desc}</p>
      <div className="flex flex-wrap gap-2">
        {tags.map(tag => (
          <span key={tag} className="px-2.5 py-1 bg-white/5 rounded-lg text-[10px] font-medium text-slate-500 border border-white/5 whitespace-nowrap">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value, trend }: { label: string, value: string, trend: string }) {
  const isPositive = trend.startsWith('+');
  return (
    <div className="bg-white/[0.03] border border-white/5 p-6 rounded-2xl group relative overflow-hidden transition-all hover:border-indigo-500/30">
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-500/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div className="flex items-center justify-between mb-4 relative z-10">
        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</label>
        <div className={`text-[9px] font-black px-2 py-1 rounded-lg border flex items-center gap-1 ${
          isPositive ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-white/5 text-white/20 border-white/5'
        }`}>
          {isPositive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
          {trend}
        </div>
      </div>
      <div className="text-3xl font-black text-white tracking-tighter relative z-10">{value}</div>
    </div>
  );
}
