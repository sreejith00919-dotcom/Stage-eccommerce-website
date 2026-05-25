import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ListFilter, Trash2, BarChart3, Layers, Circle, Copy, Check, ChevronDown, ChevronUp, RefreshCw, Key, HelpCircle } from 'lucide-react';
import { MixpanelEvent } from '../types';
import { tracker } from '../mixpanelService';

export const EventDebugger: React.FC = () => {
  const [events, setEvents] = useState<MixpanelEvent[]>([]);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isTokenEditing, setIsTokenEditing] = useState(false);
  const [tempTokenInput, setTempTokenInput] = useState('');
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<'events' | 'funnels' | 'code'>('events');

  // Trigger re-render when events are captured
  useEffect(() => {
    // Initial fetch
    setEvents(tracker.getEventsLog());

    // Subscribe to updates in the singleton service
    const unsubscribe = tracker.subscribe(() => {
      const freshLogs = tracker.getEventsLog();
      setEvents(freshLogs);
      // Auto-expand the newest event to make debug feedback instant
      if (freshLogs.length > 0) {
        setExpandedEventId(freshLogs[0].id);
      }
    });

    return unsubscribe;
  }, []);

  const handleCopyJson = (evt: MixpanelEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(JSON.stringify(evt.properties, null, 2));
    setCopiedId(evt.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearLogs = () => {
    tracker.clearLogs();
    setExpandedEventId(null);
  };

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    tracker.setTempToken(tempTokenInput);
    setIsTokenEditing(false);
  };

  // Funnel computations
  const totalViews = events.filter(e => e.name === 'Viewed Product Details' || e.name === 'Clicked Product Card').length;
  const totalAdds = events.filter(e => e.name === 'Added to Cart').length;
  const totalPurchases = events.filter(e => e.name === 'Completed Transaction').length;

  const getPercentageGrid = (itemVal: number, baseVal: number) => {
    if (baseVal === 0) return '0%';
    return `${Math.round((itemVal / baseVal) * 100)}%`;
  };

  const isRealActive = tracker.isRealActive();
  const currentToken = tracker.getToken();

  const getBadgeStyle = (name: string) => {
    if (name === 'Completed Transaction') return 'bg-emerald-55 text-emerald-700 border-emerald-200';
    if (name.includes('Cart')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (name.includes('Product')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (name.includes('$')) return 'bg-violet-50 text-violet-700 border-violet-200';
    return 'bg-gray-100 text-gray-700 border-gray-250';
  };

  return (
    <div className="bg-gray-900 text-gray-200 h-full border-l border-gray-800 flex flex-col shadow-2xl overflow-hidden font-sans">
      {/* Upper header controls status */}
      <div className="p-4 bg-gray-950 border-b border-gray-800 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <h3 className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5 font-mono">
              Mixpanel Analytics Hub
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {isRealActive ? (
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-900 animate-pulse">
                <Circle className="w-2.5 h-2.5 fill-emerald-400 animate-ping" />
                <span>Live Active Tracking</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-400 font-medium bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-900/60">
                <Circle className="w-2 h-2 fill-amber-400" />
                <span>Simulation Debug Mode</span>
              </span>
            )}
          </div>
        </div>

        {/* Token Management Drawer box */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-xs flex flex-col gap-2">
          <div className="flex justify-between items-center text-gray-400">
            <span className="flex items-center gap-1">
              <Key className="w-3.5 h-3.5 text-gray-500" />
              <span>Mixpanel Project Token:</span>
            </span>
            <button
              id="toggle-token-edit-btn"
              onClick={() => {
                setTempTokenInput(currentToken);
                setIsTokenEditing(!isTokenEditing);
              }}
              className="text-blue-400 hover:text-white transition-colors"
            >
              {isTokenEditing ? 'Cancel' : currentToken ? 'Edit Token' : 'Add Token'}
            </button>
          </div>

          {isTokenEditing ? (
            <form onSubmit={handleTokenSubmit} className="flex gap-2">
              <input
                type="text"
                id="mixpanel-token-editor"
                placeholder="Paste Mixpanel Token (from Project Settings)"
                value={tempTokenInput}
                onChange={(e) => setTempTokenInput(e.target.value)}
                className="w-full text-[11px] px-2.5 py-1.5 bg-gray-950 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                id="save-token-btn"
                className="px-3 bg-blue-600 font-bold hover:bg-blue-500 rounded-lg text-[11px] text-white whitespace-nowrap"
              >
                Save & Reload
              </button>
            </form>
          ) : (
            <p className="font-mono text-[11px] text-gray-300 break-all bg-gray-950 p-2 rounded border border-gray-850">
              {currentToken ? currentToken : 'No token provided. Running logs visually below.'}
            </p>
          )}
        </div>

        {/* Tab selection */}
        <div className="grid grid-cols-3 gap-1 bg-gray-900/60 p-1 rounded-lg border border-gray-850">
          {[
            { id: 'events', label: 'Event Log', icon: ListFilter },
            { id: 'funnels', label: 'Funnels', icon: BarChart3 },
            { id: 'code', label: 'Guide', icon: HelpCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-1.5 px-1 rounded-md text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-blue-600 text-white font-bold shadow-sm'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tab Panel Display */}
      <div className="flex-grow overflow-y-auto p-4">
        {activeTab === 'events' && (
          <div className="space-y-3 h-full flex flex-col justify-between">
            {/* Event list */}
            <div className="space-y-2 flex-grow overflow-y-auto">
              {events.length === 0 ? (
                <div className="text-center py-16 px-4 text-gray-500 max-w-xs mx-auto">
                  <RefreshCw className="w-8 h-8 text-gray-700 animate-spin mx-auto mb-3" />
                  <h4 className="font-semibold text-gray-400 font-mono text-xs">Awaiting Analytics Triggers</h4>
                  <p className="text-[10px] text-gray-600 mt-1 leading-relaxed">
                    Click items, adjust checkout paths, or claim promotion coupons in the shop to see telemetry logs append in real-time.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-gray-400 pb-2 border-b border-gray-800">
                    <span>Captured Stream ({events.length} logs)</span>
                    <button
                      id="clear-logs-btn"
                      onClick={handleClearLogs}
                      className="text-red-400 hover:text-red-300 font-medium flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Clear History
                    </button>
                  </div>

                  {events.map((evt) => {
                    const isExpanded = expandedEventId === evt.id;
                    const eventTime = new Date(evt.timestamp).toLocaleTimeString();
                    return (
                      <div
                        key={evt.id}
                        id={`debug-event-${evt.id}`}
                        className={`border rounded-xl transition-all overflow-hidden ${
                          isExpanded
                            ? 'bg-gray-950 border-gray-700/80'
                            : 'bg-gray-900 border-gray-800 hover:border-gray-700 hover:bg-gray-850/60'
                        }`}
                      >
                        {/* Header collapse toggle */}
                        <div
                          onClick={() => setExpandedEventId(isExpanded ? null : evt.id)}
                          className="p-3 flex items-center justify-between gap-2.5 cursor-pointer select-none"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[10px] font-semibold font-mono text-gray-500 whitespace-nowrap">
                              {eventTime}
                            </span>
                            <span className={`text-[10.5px] px-2 py-0.5 rounded-full font-mono border truncate shrink-1 font-bold ${getBadgeStyle(evt.name)}`}>
                              {evt.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                            )}
                          </div>
                        </div>

                        {/* JSON Properties details disclosure */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              className="overflow-hidden border-t border-gray-850/80"
                            >
                              <div className="p-3 bg-gray-950 text-[10.5px] font-mono leading-relaxed text-gray-300 mt-0.5 space-y-2">
                                <div className="flex justify-between items-center text-[10px] text-gray-500 bg-gray-900 p-1.5 px-2.5 rounded border border-gray-850">
                                  <span>Event: {evt.name}</span>
                                  <button
                                    id={`copy-json-btn-${evt.id}`}
                                    onClick={(e) => handleCopyJson(evt, e)}
                                    className="text-blue-400 hover:text-white flex items-center gap-1 select-none font-sans"
                                  >
                                    {copiedId === evt.id ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-500" />
                                        <span className="text-emerald-500 text-[10px]">Copied!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy JSON</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <pre className="p-3 max-h-56 overflow-y-auto bg-gray-900/40 rounded border border-gray-850/50 whitespace-pre-wrap text-emerald-400">
                                  {JSON.stringify(evt.properties, null, 2)}
                                </pre>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'funnels' && (
          <div className="space-y-6">
            <div>
              <h4 className="font-bold text-xs uppercase tracking-widest text-white mb-1 font-mono">
                Store Funnel Analysis
              </h4>
              <p className="text-[10px] text-gray-400 leading-relaxed">
                Tracks standard conversion dropoff metrics from viewed item listings down to successful completion of checkout.
              </p>
            </div>

            {/* Funnel chart mapping */}
            <div className="space-y-4 bg-gray-950 p-4 rounded-xl border border-gray-800">
              {/* Step 1 */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-300 font-bold">1. Viewed Product / Clicks</span>
                  <span className="text-white font-bold">{totalViews} events</span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-3 border border-gray-850 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full transition-all duration-500"
                    style={{ width: totalViews > 0 ? '100%' : '0%' }}
                  />
                </div>
              </div>

              {/* Step 2 */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-300 font-bold">2. Added to Cart (Add rate)</span>
                  <span className="text-white font-bold">
                    {totalAdds} ({getPercentageGrid(totalAdds, totalViews)})
                  </span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-3 border border-gray-850 overflow-hidden">
                  <div
                    className="bg-blue-500 h-full transition-all duration-500"
                    style={{ width: totalViews > 0 ? getPercentageGrid(totalAdds, totalViews) : '0%' }}
                  />
                </div>
              </div>

              {/* Step 3 */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-300 font-bold">3. Purchase Completed (Cr)</span>
                  <span className="text-white font-bold">
                    {totalPurchases} ({getPercentageGrid(totalPurchases, totalViews)})
                  </span>
                </div>
                <div className="w-full bg-gray-900 rounded-full h-3 border border-gray-850 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full transition-all duration-500"
                    style={{ width: totalViews > 0 ? getPercentageGrid(totalPurchases, totalViews) : '0%' }}
                  />
                </div>
              </div>
            </div>

            {/* Cohorts Explainer info */}
            <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2.5 text-xs">
              <span className="font-bold text-gray-300 block">Typical Product Analytics Use Cases:</span>
              <ul className="space-y-2 text-gray-400 text-[11px] list-disc pl-4 leading-relaxed">
                <li>
                  <strong className="text-blue-400 font-medium">Funnel Drop-Off</strong>: Analyze where users leave the checkout path (Shipping vs Payment stage friction).
                </li>
                <li>
                  <strong className="text-blue-400 font-medium">Promo Campaign ROI</strong>: Segment sales using custom coupons to see which discount drives absolute revenues.
                </li>
                <li>
                  <strong className="text-blue-400 font-medium">A/B Testing Variants</strong>: Track which product variants (shades, options) get highest click-to-purchase ratios.
                </li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-4 text-xs leading-relaxed">
            <div>
              <h4 className="font-bold text-xs uppercase tracking-widest text-white mb-1 font-mono">
                Integration Setup Guide
              </h4>
              <p className="text-[10px] text-gray-400">
                To test actual events inside your Mixpanel project dashboard, follow these simple integration steps.
              </p>
            </div>

            <div className="bg-gray-950 rounded-xl border border-gray-850 p-3.5 space-y-3 font-mono text-[10.5px]">
              <div>
                <p className="text-blue-400 font-sans font-bold">1. Install Library:</p>
                <pre className="bg-gray-900/80 p-2 border border-gray-850 rounded mt-1 overflow-x-auto text-yellow-300 text-[10px]">
                  npm install mixpanel-browser
                </pre>
              </div>

              <div>
                <p className="text-blue-400 font-sans font-bold">2. Initialize in project:</p>
                <pre className="bg-gray-900/80 p-2 border border-gray-850 rounded mt-1 overflow-x-auto text-emerald-400 text-[10px]">
{`import mixpanel from 'mixpanel-browser';

mixpanel.init('YOUR_PROJECT_TOKEN', {
  debug: true,
  track_pageview: true,
  persistence: 'localStorage'
});`}
                </pre>
              </div>

              <div>
                <p className="text-blue-400 font-sans font-bold">3. Fire Events:</p>
                <pre className="bg-gray-900/80 p-2 border border-gray-850 rounded mt-1 overflow-x-auto text-emerald-400 text-[10px]">
{`mixpanel.track('Completed Transaction', {
  revenue: 299.99,
  items_count: 3,
  payment_gateway: 'Stripe'
});`}
                </pre>
              </div>
            </div>

            <div className="bg-blue-950/20 border border-blue-900/50 p-3 rounded-lg text-[10.5px] text-blue-300">
              <span className="font-bold block mb-1">💡 Real-time Analytics Note:</span>
              If you supplied a real project token above, your events logs are dispatching to Mixpanel in real-time. Head over to <strong>Mixpanel → Live View</strong> to instantly analyze your custom sandboxed sessions.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
