export interface User {
  id: number;
  email: string;
  username: string;
  full_name?: string;
  role: 'user' | 'admin' | 'manager';
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Project {
  id: number;
  title: string;
  description?: string;
  goal: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  start_date?: string;
  end_date?: string;
  estimated_duration_days?: number;
  actual_duration_days?: number;
  completion_percentage: number;
  owner_id: number;
  created_at: string;
  updated_at?: string;
  tasks?: Task[];
  owner?: User;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  start_date?: string;
  end_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  completion_percentage: number;
  project_id: number;
  parent_task_id?: number;
  created_at: string;
  updated_at?: string;
  assignments?: TaskAssignment[];
  dependencies?: TaskDependency[];
  subtasks?: Task[];
}

export interface TaskAssignment {
  id: number;
  task_id: number;
  user_id: number;
  assigned_at: string;
  is_primary: boolean;
}

export interface TaskDependency {
  id: number;
  task_id: number;
  depends_on_task_id: number;
  dependency_type: string;
  lag_days: number;
  created_at: string;
}

export interface LLMAnalysis {
  id: number;
  project_id: number;
  analysis_type: string;
  input_prompt: string;
  llm_response: string;
  model_used: string;
  tokens_used?: number;
  processing_time_seconds?: number;
  confidence_score?: number;
  created_at: string;
}

export interface GoalAnalysisRequest {
  goal: string;
  context?: Record<string, any>;
  constraints?: Record<string, any>;
  preferences?: Record<string, any>;
}

export interface GoalAnalysisResponse {
  project: Project;
  tasks: Task[];
  analysis: LLMAnalysis;
  timeline_summary: Record<string, any>;
  risk_assessment: Record<string, any>;
  recommendations: string[];
}

export interface ProjectAnalytics {
  project_id: number;
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  completion_percentage: number;
  total_estimated_hours: number;
  total_actual_hours: number;
  efficiency_ratio: number;
  timeline: {
    earliest_start?: string;
    latest_end?: string;
    duration_days?: number;
  };
}

export interface UserAnalytics {
  user_id: number;
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_tasks: number;
  completed_tasks: number;
  overall_completion_rate: number;
}

export interface TimelineData {
  project: {
    id: number;
    title: string;
    start_date?: string;
    end_date?: string;
    status: string;
  };
  tasks: Array<{
    id: number;
    title: string;
    status: string;
    priority: string;
    start_date?: string;
    end_date?: string;
    estimated_hours?: number;
    completion_percentage: number;
    dependencies: Array<{
      depends_on_task_id: number;
      dependency_type: string;
      lag_days: number;
    }>;
  }>;
}


