import mixpanel from 'mixpanel-browser';
import { MixpanelEvent } from './types';

class MixpanelService {
  private isInitialized = false;
  private eventsLog: MixpanelEvent[] = [];
  private changeListeners: (() => void)[] = [];
  private currentToken = '';

  constructor() {
    // Attempt to load token from Vite env variables
    const envToken = (import.meta as any).env.VITE_MIXPANEL_TOKEN as string;
    if (envToken && envToken.trim() !== '') {
      this.initMixpanel(envToken.trim());h
    } else {
      // Check localStorage for a temporary override token
      const storedToken = localStorage.getItem('mixpanel_temp_token');
      if (storedToken) {
        this.initMixpanel(storedToken);
      } else {
        console.log('[Mixpanel Simulation] Running in simulated visualization mode (no project token provided).');
        this.loadPreexistingSimulatedEvents();
      }
    }
  }

  private initMixpanel(token: string) {
    try {
      mixpanel.init(token, {
        debug: true,
        track_pageview: false, // We will track pageviews manually/programmatically to be explicit
        persistence: 'localStorage',
                api_host: 'https://api-eu.mixpanel.com',
      });
      this.isInitialized = true;
      this.currentToken = token;
      console.log(`[Mixpanel Success] Initialized with token: ${token.substring(0, 6)}...`);
    } catch (e) {
      console.error('[Mixpanel Error] Failed to initialize official SDK:', e);
      this.isInitialized = false;
    }
  }

  private loadPreexistingSimulatedEvents() {
    try {
      const stored = localStorage.getItem('mixpanel_simulated_events');
      if (stored) {
        this.eventsLog = JSON.parse(stored);
      }
    } catch {
      this.eventsLog = [];
    }
  }

  private saveSimulatedEvents() {
    try {
      localStorage.setItem('mixpanel_simulated_events', JSON.stringify(this.eventsLog.slice(0, 100)));
    } catch (err) {
      console.warn('Could not cache simulated events to localStorage', err);
    }
  }

  /**
   * Returns whether the real Mixpanel client is active
   */
  public isRealActive(): boolean {
    return this.isInitialized && !!this.currentToken;
  }

  /**
   * Returns the current token being used
   */
  public getToken(): string {
    return this.currentToken;
  }

  /**
   * Lets the user temporarily set a token in the browser for testing
   */
  public setTempToken(token: string) {
    if (token.trim() === '') {
      localStorage.removeItem('mixpanel_temp_token');
      this.isInitialized = false;
      this.currentToken = '';
      window.location.reload();
    } else {
      localStorage.setItem('mixpanel_temp_token', token.trim());
      window.location.reload();
    }
  }

  /**
   * Helper to fetch standard user-agent metadata
   */
  private getStandardMetadata(): Record<string, any> {
    const ua = navigator.userAgent;
    let browser = 'Unknown';
    if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Edge')) browser = 'Edge';

    let os = 'Unknown OS';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Macintosh')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    return {
      $browser: browser,
      $os: os,
      $screen_height: window.screen.height,
      $screen_width: window.screen.width,
      $current_url: window.location.href,
      $lib: 'web',
      $lib_version: '3.50.0', // Standard mixpanel version
    };
  }

  /**
   * Crucial API tracking endpoint
   * Tracks an event name mixed with properties, saving to Mixpanel SDK and telemetry log
   */
  public track(eventName: string, properties: Record<string, any> = {}) {
    const timestamp = new Date().toISOString();
    const systemProps = this.getStandardMetadata();
    
    const enrichedProperties = {
      ...systemProps,
      ...properties,
      time: Math.floor(Date.now() / 1000),
    };

    // 1. Send to real Mixpanel client
    if (this.isInitialized) {
      try {
        mixpanel.track(eventName, enrichedProperties);
        console.log(`[Mixpanel Live] Tracked: ${eventName}`, enrichedProperties);
      } catch (err) {
        console.error(`[Mixpanel Send Error] Failed for event: ${eventName}`, err);
      }
    } else {
      console.log(`[Mixpanel Simulation Track] ${eventName}:`, enrichedProperties);
    }

    // 2. Save in our internal list for on-screen debug display
    const newEvent: MixpanelEvent = {
      id: `evt_${Math.random().toString(36).substring(2, 11)}`,
      name: eventName,
      properties: enrichedProperties,
      timestamp,
      isSimulated: !this.isInitialized
    };

    this.eventsLog = [newEvent, ...this.eventsLog].slice(0, 100); // Limit log size to 100
    this.saveSimulatedEvents();
    
    // Notify React listeners
    this.notifyListeners();
  }

  /**
   * Identifies a user with a unique user ID
   */
  public identify(userId: string) {
    if (this.isInitialized) {
      try {
        mixpanel.identify(userId);
        console.log(`[Mixpanel Live] Identified user: ${userId}`);
      } catch (err) {
        console.error('[Mixpanel Error] Identify command failed', err);
      }
    }
    this.track('$identify', {
      distinct_id: userId,
      message: 'Associated anonymous sessions with designated ID'
    });
  }

  /**
   * Set user profile attributes
   */
  public peopleSet(properties: Record<string, any>) {
    if (this.isInitialized) {
      try {
        mixpanel.people.set(properties);
        console.log('[Mixpanel Live] People Set:', properties);
      } catch (err) {
        console.error('[Mixpanel Error] People set failed', err);
      }
    }
    this.track('$people_set', {
      $set: properties
    });
  }

  /**
   * Reset session
   */
  public reset() {
    if (this.isInitialized) {
      try {
        mixpanel.reset();
        console.log('[Mixpanel Live] Session Reset');
      } catch (err) {
        console.error('[Mixpanel Error] Reset failed', err);
      }
    }
    this.track('$reset_session', {
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Fetch events log
   */
  public getEventsLog(): MixpanelEvent[] {
    return this.eventsLog;
  }

  /**
   * Clean historical simulated event logs
   */
  public clearLogs() {
    this.eventsLog = [];
    localStorage.removeItem('mixpanel_simulated_events');
    this.notifyListeners();
  }

  /**
   * Register state updater callback
   */
  public subscribe(callback: () => void): () => void {
    this.changeListeners.push(callback);
    return () => {
      this.changeListeners = this.changeListeners.filter(c => c !== callback);
    };
  }

  private notifyListeners() {
    this.changeListeners.forEach(c => c());
  }
}

export const tracker = new MixpanelService();
