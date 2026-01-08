export interface Criterion {
  id: string;
  name: string;
  maxScore: number;
  description: string;
}

export interface Rubric {
  rawFile: File | null;
  parsedCriteria: Criterion[];
  isParsing: boolean;
}

export interface Assignment {
  title: string;
  description: string;
}

export interface CriterionResult {
  criterionName: string;
  score: number;
  maxScore: number;
  reasoning: string;
  improvementTip: string;
}

export interface GradingResult {
  studentName: string;
  fileName: string;
  totalScore: number;
  maxTotalScore: number;
  criterionResults: CriterionResult[];
  feedback: {
    strengths: string[];
    improvements: string[];
    actionableStep: string;
  };
}

export interface StudentSubmission {
  id: string;
  file: File;
  status: 'pending' | 'grading' | 'completed' | 'error';
  result?: GradingResult;
}

export enum AppStep {
  LANDING,
  SETUP,
  RUBRIC,
  STUDENTS,
  RESULTS
}