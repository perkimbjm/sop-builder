
export enum SOPType {
  GOVERNMENT = 'GOVERNMENT',
  CORPORATE = 'CORPORATE'
}

export interface SOPStep {
  id: string;
  stepNumber: number;
  activity: string;
  responsible: string; // The specific role performing this step
  duration: string;
  output: string;
  requirements: string; // Added for Mutu Baku
  description: string;
  isDecision?: boolean;
  decisionNoTarget?: number;
}

export interface SOPData {
  title: string;
  type: SOPType;
  objective: string;
  actors: string[]; // List of all roles involved in this SOP
  steps: SOPStep[];
}
