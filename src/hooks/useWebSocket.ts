import { useEffect, useState, useCallback, useRef } from 'react';

export interface Team {
  id: string;
  name: string;
  cash: number;
  portfolio: Record<string, number>;
}

export interface Company {
  id: string;
  name: string;
  sector: string;
  price: number;
  history: number[];
}

export interface TradeLog {
  id: string;
  timestamp: number;
  teamId: string;
  teamName: string;
  companyId: string;
  companyName: string;
  quantity: number;
  price: number;
  side: 'buy' | 'sell';
  isAdmin: boolean;
}

export interface AppState {
  teams: Team[];
  companies: Company[];
  marketSentiment: number;
  logs: TradeLog[];
  appName: string;
  appLogo: string | null;
}

export function useWebSocket() {
  const [state, setState] = useState<AppState | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'INIT' || data.type === 'STATE_UPDATED') {
        setState(data.state);
      }
    };

    return () => {
      socket.close();
    };
  }, []);

  const sendAction = useCallback((action: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(action));
    }
  }, []);

  return { state, sendAction };
}
