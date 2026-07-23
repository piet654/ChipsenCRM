import { DEMO_USER_ID, DEMO_TEAM_NAME } from "../config";

export interface DemoAgent {
  id: string;
  name: string;
  role: string;
  department: string;
  status: "online" | "offline";
  phone: string;
}

// The signed-in demo persona — a generic fictional agent, not tied to any
// real person.
export const DEMO_AGENT: DemoAgent = {
  id: DEMO_USER_ID,
  name: "Alex Morgan",
  role: "admin",
  department: "Sales",
  status: "online",
  phone: "+353 87 555 0148",
};

export const DEMO_TEAMMATES: DemoAgent[] = [
  { id: "demo-agent-002", name: "Priya Nair", role: "agent", department: "Sales", status: "online", phone: "+353 86 555 0193" },
  { id: "demo-agent-003", name: "Tom Hendricks", role: "agent", department: "Sales", status: "offline", phone: "+353 85 555 0122" },
  { id: "demo-agent-004", name: "Sofia Almeida", role: "agent", department: "Lettings", status: "online", phone: "+353 83 555 0177" },
  { id: "demo-agent-005", name: "Liam O'Connor", role: "manager", department: "Sales", status: "offline", phone: "+353 87 555 0165" },
];

export const DEMO_AGENTS: DemoAgent[] = [DEMO_AGENT, ...DEMO_TEAMMATES];

export { DEMO_TEAM_NAME };
