export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'mentor' | 'admin';
  isActive?: boolean;
  createdAt: string;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  totalChallenges: number;
  completedChallenges: number;
  nextChallengeId?: string;
  nextChallengeTitle?: string;
  sandboxProviders: string[];
}

export interface ChallengeListItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  topicTags: string[];
  maxScore: number;
  bestScore: number;
  attempts: number;
  isCompleted: boolean;
  orderIndex: number;
}

export interface ModuleDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  companionSandbox?: string | null;
  orderIndex: number;
  challenges: ChallengeListItem[];
}

export interface CourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  sandboxProviders: string[];
  modules: ModuleDetail[];
}

export interface SchemaTable {
  name: string;
  columns: string[];
}

export interface PreviewMockRoute {
  method: string;
  path: string;
  status: number;
  validateFields?: string[];
  body: unknown;
}

export interface ChallengeDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  topicTags: string[];
  instructionMd: string;
  workspaceType: 'sql-ide' | 'http-client' | 'multi-file-ide' | 'sandpack-react';
  evaluatorType: string;
  executionPlane: string;
  requiresSandbox?: string | null;
  companionSandbox?: string | null;
  editableFiles: string[];
  starterFiles: Record<string, string>;
  referenceFiles: Record<string, string>;
  draftFiles?: Record<string, string>;
  editorHints?: {
    schema?: SchemaTable[];
    previewMocks?: {
      routes?: PreviewMockRoute[];
    };
  };
  publicConfig?: {
    httpPreset?: {
      defaultMethod: string;
      defaultPath: string;
      defaultBody: string;
      suggestedEndpoints: string[];
    };
  };
  maxScore: number;
  module: {
    id: string;
    slug: string;
    title: string;
  };
  course: {
    slug: string;
    title: string;
  };
  prevChallengeId?: string;
  nextChallengeId?: string;
}

export interface RubricResult {
  criteriaId: string;
  title: string;
  topicTag?: string;
  passed: boolean;
  score: number;
  maxScore: number;
  feedback: string;
}

export interface RuntimeOutput {
  stdout?: string;
  stderr?: string;
  columns?: string[];
  rows?: unknown[][];
  affectedRows?: number;
  traceCount?: number;
}

export interface EvaluationResult {
  submissionId: string;
  status: 'queued' | 'running' | 'passed' | 'partial' | 'failed' | 'error' | 'timeout';
  score: number;
  maxScore: number;
  executionTimeMs: number;
  rubricResults: RubricResult[];
  runtimeOutput: RuntimeOutput;
}

export interface SubmissionRecord {
  id: string;
  status: EvaluationResult['status'];
  score: number;
  maxScore: number;
  rubricResults: RubricResult[];
  runtimeOutput?: RuntimeOutput;
  executionTimeMs: number;
  createdAt: string;
}

export interface SandboxInstance {
  id: string;
  providerType: string;
  databaseName: string;
  status: string;
  sizeBytes: number;
  quotaBytes: number;
  tableCount: number;
  createdAt: string;
  lastAccessedAt: string;
}

export interface AnalyticsResponse {
  summary: {
    totalChallenges: number;
    completedChallenges: number;
    attemptedChallenges: number;
    averageBestScore: number;
    totalAttempts: number;
    activeDays: number;
  };
  modules: Array<{
    moduleId: string;
    title: string;
    total: number;
    completed: number;
    avgScore: number;
  }>;
  topics: Array<{
    topic: string;
    total: number;
    mastered: number;
    avgScore: number;
  }>;
  weakPatterns: Array<{
    criteriaId: string;
    title: string;
    topicTag?: string;
    challengeId: string;
    challengeTitle: string;
    failCount: number;
    lastFeedback: string;
  }>;
  scoreTimeline: Array<{
    id: string;
    challengeId: string;
    challengeTitle: string;
    status: string;
    score: number;
    maxScore: number;
    createdAt: string;
  }>;
  recentAttempts: Array<{
    id: string;
    challengeId: string;
    challengeTitle: string;
    status: string;
    score: number;
    maxScore: number;
    createdAt: string;
  }>;
}

export interface StudentDetailResponse {
  student: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    activeSessions: number;
    lastSubmissionAt: string | null;
    inviteCode: {
      id: string;
      code: string;
      label: string;
      isActive: boolean;
    } | null;
  };
  sandbox: {
    databaseName: string;
    dbUsername: string;
    sizeBytes: number;
    createdAt: string;
    lastAccessedAt: string;
  } | null;
  analytics: AnalyticsResponse;
}
