import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import Redis from "ioredis";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const getRedisUrl = () => {
  const rawUrl = process.env.REDIS_URL;
  if (!rawUrl) return null;

  const extract = (str: string) => {
    const rIndex = str.indexOf('redis://');
    const rsIndex = str.indexOf('rediss://');
    if (rIndex !== -1 || rsIndex !== -1) {
      const start = (rsIndex !== -1 && (rIndex === -1 || rsIndex < rIndex)) ? rsIndex : rIndex;
      let url = str.substring(start);
      // Remove trailing quotes, whitespace, or URL-encoded quotes
      url = url.replace(/["'\s%22]+$/g, '');
      return url;
    }
    return null;
  };

  // Try raw first
  let result = extract(rawUrl);
  if (result) return result;

  // Try decoding
  try {
    const decoded = decodeURIComponent(rawUrl);
    result = extract(decoded);
    if (result) return result;
  } catch (e) {}

  // Try double decoding just in case
  try {
    const doubleDecoded = decodeURIComponent(decodeURIComponent(rawUrl));
    result = extract(doubleDecoded);
    if (result) return result;
  } catch (e) {}

  return rawUrl.trim();
};

const redisUrl = getRedisUrl();
if (redisUrl) {
  const maskedUrl = redisUrl.replace(/:[^:@]+@/, ':****@');
  console.log(`Connecting to Redis: ${maskedUrl}`);
}
const redis = redisUrl ? new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  connectTimeout: 10000,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
}) : null;

if (redis) {
  redis.on("error", (err) => {
    console.error("Redis Client Error:", err);
  });
}

const STATE_KEY = "bradathon_state";

interface Team {
  id: string;
  name: string;
  cash: number;
  portfolio: Record<string, number>; // companyId -> shares
}

interface Company {
  id: string;
  name: string;
  sector: string;
  price: number;
  history: number[];
}

interface TradeLog {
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

interface AppState {
  teams: Team[];
  companies: Company[];
  marketSentiment: number; // -1 to 1
  logs: TradeLog[];
  appName: string;
  appLogo: string | null;
}

const INITIAL_STATE: AppState = {
  teams: [
    { id: "team-1", name: "Alpha Traders", cash: 1000000, portfolio: {} },
    { id: "team-2", name: "Beta Bulls", cash: 1000000, portfolio: {} },
    { id: "team-3", name: "Gamma Giants", cash: 1000000, portfolio: {} },
    { id: "team-4", name: "Delta Dealers", cash: 1000000, portfolio: {} },
    { id: "team-5", name: "Epsilon Edge", cash: 1000000, portfolio: {} },
  ],
  companies: [
    { id: "comp-1", name: "RELIANCE IND.", sector: "ENERGY", price: 2454.9, history: [2454.9] },
    { id: "comp-2", name: "TCS", sector: "IT", price: 3200, history: [3200] },
    { id: "comp-3", name: "HDFC BANK", sector: "FINANCE", price: 1650.5, history: [1650.5] },
    { id: "comp-4", name: "ADANI ENT.", sector: "CONGLOMERATE", price: 2800, history: [2800] },
  ],
  marketSentiment: 0,
  logs: [],
  appName: "Bradathon",
  appLogo: null,
};

let state: AppState = JSON.parse(JSON.stringify(INITIAL_STATE));

async function saveState() {
  if (redis) {
    try {
      await redis.set(STATE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save state to Redis", e);
    }
  }
}

async function loadState() {
  if (redis) {
    try {
      const saved = await redis.get(STATE_KEY);
      if (saved) {
        state = JSON.parse(saved);
        console.log("State loaded from Redis");
      }
    } catch (e) {
      console.error("Failed to load state from Redis", e);
    }
  }
}

async function startServer() {
  await loadState();
  const app = express();
  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vercel AI SDK Example Route
  app.post("/api/ai/analyze", async (req, res) => {
    try {
      const { prompt } = req.body;
      const { text } = await generateText({
        model: google("gemini-1.5-flash"),
        prompt: prompt || "Analyze the current market situation for Bradathon.",
      });
      res.json({ analysis: text });
    } catch (e) {
      console.error("AI Analysis failed", e);
      res.status(500).json({ error: "AI Analysis failed" });
    }
  });
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  const broadcast = (data: any) => {
    const message = JSON.stringify(data);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };

  wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "INIT", state }));

    ws.on("message", (message) => {
      try {
        const action = JSON.parse(message.toString());
        handleAction(action);
      } catch (e) {
        console.error("Failed to parse message", e);
      }
    });
  });

  function handleAction(action: any) {
    switch (action.type) {
      case "UPDATE_CASH": {
        const team = state.teams.find((t) => t.id === action.teamId);
        if (team) {
          team.cash = action.cash;
          broadcast({ type: "STATE_UPDATED", state });
          saveState();
        }
        break;
      }
      case "UPDATE_TEAM_NAME": {
        const team = state.teams.find((t) => t.id === action.teamId);
        if (team && action.name) {
          team.name = action.name;
          broadcast({ type: "STATE_UPDATED", state });
          saveState();
        }
        break;
      }
      case "RESET_TEAM_SHARES": {
        const team = state.teams.find((t) => t.id === action.teamId);
        if (team) {
          if (action.companyId) {
            delete team.portfolio[action.companyId];
          } else {
            team.portfolio = {};
          }
          broadcast({ type: "STATE_UPDATED", state });
          saveState();
        }
        break;
      }
      case "ADD_TEAM": {
        const newTeam: Team = {
          id: `team-${Date.now()}`,
          name: action.name || "NEW TEAM",
          cash: action.cash || 1000000,
          portfolio: {}
        };
        state.teams.push(newTeam);
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "DELETE_TEAM": {
        state.teams = state.teams.filter(t => t.id !== action.teamId);
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "TRADE": {
        const { teamId, companyId, amount, side, isAdmin = false } = action;
        const team = state.teams.find((t) => t.id === teamId);
        const company = state.companies.find((c) => c.id === companyId);

        if (team && company && amount > 0) {
          const totalCost = company.price * amount;
          let success = false;

          if (side === "buy") {
            if (isAdmin || team.cash >= totalCost) {
              team.cash -= totalCost;
              team.portfolio[companyId] = (team.portfolio[companyId] || 0) + amount;
              // Price impact
              company.price += (amount * 0.05) * (1 + state.marketSentiment);
              success = true;
            }
          } else if (side === "sell") {
            const currentShares = team.portfolio[companyId] || 0;
            if (isAdmin || currentShares >= amount) {
              team.cash += totalCost;
              team.portfolio[companyId] = currentShares - amount;
              // Price impact
              company.price -= (amount * 0.05) * (1 - state.marketSentiment);
              success = true;
            }
          }

          if (success) {
            company.price = Math.max(1, company.price);
            company.history.push(company.price);
            if (company.history.length > 50) company.history.shift();

            // Log trade
            state.logs.unshift({
              id: Math.random().toString(36).substr(2, 9),
              timestamp: Date.now(),
              teamId: team.id,
              teamName: team.name,
              companyId: company.id,
              companyName: company.name,
              quantity: amount,
              price: company.price,
              side,
              isAdmin
            });
            if (state.logs.length > 1000) state.logs.pop();

            broadcast({ type: "STATE_UPDATED", state });
            saveState();
          }
        }
        break;
      }
      case "MARKET_SHOCK": {
        const { magnitude } = action; // -0.5 to 0.5
        state.companies.forEach(c => {
          c.price *= (1 + magnitude);
          c.price = Math.max(1, c.price);
          c.history.push(c.price);
          if (c.history.length > 50) c.history.shift();
        });
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "UPDATE_SENTIMENT": {
        state.marketSentiment = action.sentiment;
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "ADD_COMPANY": {
        const newComp: Company = {
          id: `comp-${Date.now()}`,
          name: action.name || "NEW STOCK",
          sector: action.sector || "GENERAL",
          price: action.price || 100,
          history: [action.price || 100]
        };
        state.companies.push(newComp);
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "DELETE_COMPANY": {
        state.companies = state.companies.filter(c => c.id !== action.companyId);
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "UPDATE_COMPANY": {
        const comp = state.companies.find(c => c.id === action.companyId);
        if (comp) {
          if (action.name) comp.name = action.name;
          if (action.sector) comp.sector = action.sector;
          if (action.price) {
            comp.price = action.price;
            comp.history.push(comp.price);
          }
          broadcast({ type: "STATE_UPDATED", state });
          saveState();
        }
        break;
      }
      case "UPDATE_APP_CONFIG": {
        if (action.appName !== undefined) state.appName = action.appName;
        if (action.appLogo !== undefined) state.appLogo = action.appLogo;
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
      case "RESET": {
        state = JSON.parse(JSON.stringify(INITIAL_STATE));
        broadcast({ type: "STATE_UPDATED", state });
        saveState();
        break;
      }
    }
  }

  // Price drift
  setInterval(() => {
    state.companies.forEach((c) => {
      const drift = (Math.random() - 0.5 + state.marketSentiment * 0.2) * 2;
      c.price = Math.max(1, c.price + drift);
      c.history.push(c.price);
      if (c.history.length > 50) c.history.shift();
    });
    broadcast({ type: "STATE_UPDATED", state });
    saveState();
  }, 5000);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  const PORT = 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
