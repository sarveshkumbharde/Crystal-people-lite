export type Person = {
  id: string;
  displayName: string;
  role: "MANAGER" | "EMPLOYEE";
};
export type Session = Person & { current: string };
export type Review = {
  id: string;
  quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  month: string;
  average: number;
};
export type Employee = {
  id: string;
  displayName: string;
  review: Review | null;
};
export type Roster = {
  employees: Employee[];
  completed: number;
  total: number;
  pending: number;
};
export type Metric = {
  month: string;
  average: number;
  previous?: string;
  change: number | null;
  missing: number;
};
export type Observation = { month: string; text: string };
export type Advice = {
  strengths: Observation[];
  improvement: Observation;
  actions: string[];
};
