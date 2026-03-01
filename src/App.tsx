import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Activity, 
  Users, 
  Zap, 
  ShieldCheck, 
  LayoutDashboard, 
  Settings, 
  Bell,
  ChevronRight,
  Maximize2,
  RefreshCw,
  Globe
} from 'lucide-react';
import { DetectionEngine } from './components/DetectionEngine';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { RecommendationEngine } from './components/RecommendationEngine';
import { Detection, ZoneData, HistoricalData } from './types';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { cn } from './utils';

export default function App() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [currentZone, setCurrentZone] = useState<ZoneData>({
    id: 'zone-1',
    name: 'Main Entrance Hall',
    count: 0,
    density: 'Low',
    riskScore: 0
  });
  const [isLive, setIsLive] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  // WebSocket Connection
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log('Connected to Real-Time Cloud');
      setIsLive(true);
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'INIT' || message.type === 'STATE_CHANGED') {
        setCurrentZone(prev => ({
          ...prev,
          ...message.state
        }));
      }
    };

    socket.onclose = () => {
      console.log('Disconnected from Real-Time Cloud');
      setIsLive(false);
    };

    return () => socket.close();
  }, []);

  const handleDetections = useCallback((newDetections: Detection[]) => {
    setDetections(newDetections);
    
    const count = newDetections.length;
    const density = count > 10 ? 'High' : count > 5 ? 'Medium' : 'Low';
    const riskScore = Math.min(100, Math.round((count / 15) * 100));

    const newState = { count, density, riskScore };

    // Update local state
    setCurrentZone(prev => ({
      ...prev,
      ...newState
    }));

    // Sync with server if we are the sensor
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'UPDATE_STATE',
        state: newState
      }));
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setHistoricalData(prev => {
        const newData = [
          ...prev,
          {
            timestamp: format(new Date(), 'HH:mm:ss'),
            count: currentZone.count,
            riskScore: currentZone.riskScore
          }
        ];
        return newData.slice(-30); // Keep last 30 data points
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [currentZone.count, currentZone.riskScore]);

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-accent/30">
      {/* Header */}
      <header className="h-14 border-b border-border bg-surface/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center border border-accent/20">
            <Activity className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight">CAMPUSFLOW AI</h1>
            <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Mobility Intelligence v1.0.4</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-4 text-[10px] font-mono text-zinc-500">
            <div className="flex items-center gap-1.5">
              <div className={cn("w-1.5 h-1.5 rounded-full", isLive ? "bg-accent animate-pulse" : "bg-zinc-700")} />
              {isLive ? "REAL-TIME SYNC ACTIVE" : "OFFLINE MODE"}
            </div>
            <div className="flex items-center gap-1.5">
              <Globe className="w-3 h-3" />
              EDGE NODE: 042-X
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-400">
              <Bell className="w-4 h-4" />
            </button>
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-400">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-12 gap-6 max-w-[1600px] mx-auto w-full">
        {/* Left Column: Vision & Analytics */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* Vision Feed */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4 text-accent" />
                <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-400">Neural Vision Stream</h2>
              </div>
              <div className="flex gap-2">
                <button className="p-1.5 bg-surface border border-border rounded hover:border-accent/50 transition-colors">
                  <Maximize2 className="w-3 h-3 text-zinc-500" />
                </button>
                <button className="p-1.5 bg-surface border border-border rounded hover:border-accent/50 transition-colors">
                  <RefreshCw className="w-3 h-3 text-zinc-500" />
                </button>
              </div>
            </div>
            <DetectionEngine onDetections={handleDetections} />
          </section>

          {/* Analytics Grid */}
          <section className="h-[300px]">
            <AnalyticsPanel data={historicalData} />
          </section>
        </div>

        {/* Right Column: KPIs & AI Insights */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4">
            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-surface border border-border rounded-xl p-4 relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                <Users className="w-12 h-12 text-accent" />
              </div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Live Count</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-white tracking-tighter">{currentZone.count}</span>
                <span className="text-[10px] font-mono text-accent">PEOPLE</span>
              </div>
            </motion.div>

            <motion.div 
              whileHover={{ y: -2 }}
              className="bg-surface border border-border rounded-xl p-4 relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                <Zap className="w-12 h-12 text-warning" />
              </div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Risk Level</p>
              <div className="flex items-baseline gap-2">
                <span className={cn(
                  "text-3xl font-bold tracking-tighter",
                  currentZone.riskScore > 70 ? "text-danger" : 
                  currentZone.riskScore > 40 ? "text-warning" : "text-accent"
                )}>
                  {currentZone.riskScore}%
                </span>
                <span className="text-[10px] font-mono text-zinc-500">INDEX</span>
              </div>
            </motion.div>
          </div>

          {/* Status Card */}
          <div className="bg-surface border border-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent" />
                <h3 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Zone Integrity</h3>
              </div>
              <span className={cn(
                "text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-tighter",
                currentZone.density === 'High' ? "bg-danger/10 text-danger" : 
                currentZone.density === 'Medium' ? "bg-warning/10 text-warning" : "bg-accent/10 text-accent"
              )}>
                {currentZone.density} Density
              </span>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] font-mono mb-1.5">
                  <span className="text-zinc-500">CAPACITY UTILIZATION</span>
                  <span className="text-white">{currentZone.riskScore}%</span>
                </div>
                <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${currentZone.riskScore}%` }}
                    className={cn(
                      "h-full rounded-full transition-colors duration-500",
                      currentZone.riskScore > 70 ? "bg-danger" : 
                      currentZone.riskScore > 40 ? "bg-warning" : "bg-accent"
                    )}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  <span className="text-[10px] font-mono text-zinc-400">ZONE: {currentZone.name}</span>
                </div>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
              </div>
            </div>
          </div>

          {/* AI Insights */}
          <div className="flex-1 min-h-[400px]">
            <RecommendationEngine currentData={currentZone} />
          </div>
        </div>
      </main>

      {/* Footer Status Bar */}
      <footer className="h-8 border-t border-border bg-surface flex items-center justify-between px-6 text-[9px] font-mono text-zinc-600 uppercase tracking-widest">
        <div className="flex gap-6">
          <span>LATENCY: 42ms</span>
          <span>FPS: 24.2</span>
          <span>MODEL: COCO-SSD-V2</span>
        </div>
        <div className="flex gap-6">
          <span>Uptime: 12:42:05</span>
          <span className="text-accent">● SECURE CONNECTION</span>
        </div>
      </footer>
    </div>
  );
}
