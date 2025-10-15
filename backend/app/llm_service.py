from groq import Groq
import json
import asyncio
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
import os
from backend.app.schemas import ProjectCreate, TaskCreate, LLMAnalysisCreate
from backend.app.models import TaskStatus, TaskPriority

class LLMService:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "openai/gpt-oss-20b"
    
    async def analyze_goal(self, goal: str, context: Optional[Dict] = None, 
                          constraints: Optional[Dict] = None, 
                          preferences: Optional[Dict] = None) -> Dict[str, Any]:
        """
        Analyze a user's goal and generate a comprehensive project plan
        """
        prompt = self._build_analysis_prompt(goal, context, constraints, preferences)
        
        try:
            start_time = datetime.now()
            response = await asyncio.to_thread(
                self.client.chat.completions.create,
                model=self.model,
                messages=[
                    {"role": "system", "content": self._get_system_prompt()},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=4000
            )
            
            processing_time = (datetime.now() - start_time).total_seconds()
            
            # Parse the response
            analysis_result = self._parse_llm_response(response.choices[0].message.content)
            
            # Create analysis record
            analysis_data = {
                "analysis_type": "initial_planning",
                "input_prompt": prompt,
                "llm_response": response.choices[0].message.content,
                "model_used": self.model,
                "tokens_used": response.usage.total_tokens,
                "processing_time_seconds": processing_time,
                "confidence_score": self._calculate_confidence_score(analysis_result)
            }
            
            return {
                "analysis": analysis_data,
                "project_data": analysis_result.get("project", {}),
                "tasks_data": analysis_result.get("tasks", []),
                "timeline_summary": analysis_result.get("timeline_summary", {}),
                "risk_assessment": analysis_result.get("risk_assessment", {}),
                "recommendations": analysis_result.get("recommendations", [])
            }
            
        except Exception as e:
            raise Exception(f"LLM analysis failed: {str(e)}")
    
    def _get_system_prompt(self) -> str:
        return """You are an expert project manager and strategic planner with deep expertise in:
- Project management methodologies (Agile, Waterfall, Scrum, Kanban)
- Risk assessment and mitigation strategies
- Resource allocation and timeline optimization
- Task dependency analysis and critical path method
- Industry best practices across various domains

Your task is to analyze user goals and create comprehensive, actionable project plans with:
1. Realistic timelines and dependencies
2. Risk assessment and mitigation strategies
3. Resource requirements and constraints
4. Milestone definitions and success criteria
5. Alternative approaches and contingency plans

Always respond with structured JSON data that can be parsed programmatically."""
    
    def _build_analysis_prompt(self, goal: str, context: Optional[Dict], 
                             constraints: Optional[Dict], preferences: Optional[Dict]) -> str:
        prompt = f"""
Analyze the following goal and create a comprehensive project plan:

GOAL: {goal}

CONTEXT: {json.dumps(context or {}, indent=2)}
CONSTRAINTS: {json.dumps(constraints or {}, indent=2)}
PREFERENCES: {json.dumps(preferences or {}, indent=2)}

Please provide a detailed analysis in the following JSON format:

{{
    "project": {{
        "title": "Project title",
        "description": "Detailed project description",
        "goal": "Restated goal",
        "priority": "high|medium|low",
        "estimated_duration_days": 30,
        "start_date": "YYYY-MM-DD",
        "end_date": "YYYY-MM-DD"
    }},
    "tasks": [
        {{
            "title": "Task title",
            "description": "Detailed task description",
            "priority": "critical|high|medium|low",
            "estimated_hours": 8.0,
            "start_date": "YYYY-MM-DD",
            "end_date": "YYYY-MM-DD",
            "dependencies": [task_id_1, task_id_2],
            "assignee_skills": ["skill1", "skill2"],
            "deliverables": ["deliverable1", "deliverable2"],
            "success_criteria": ["criteria1", "criteria2"]
        }}
    ],
    "timeline_summary": {{
        "total_duration_days": 30,
        "critical_path": ["task1", "task2", "task3"],
        "milestones": [
            {{
                "name": "Milestone name",
                "date": "YYYY-MM-DD",
                "deliverables": ["deliverable1"]
            }}
        ],
        "resource_requirements": {{
            "team_size": 5,
            "skill_requirements": ["skill1", "skill2"],
            "budget_estimate": "high|medium|low"
        }}
    }},
    "risk_assessment": {{
        "high_risks": [
            {{
                "risk": "Risk description",
                "probability": "high|medium|low",
                "impact": "high|medium|low",
                "mitigation": "Mitigation strategy"
            }}
        ],
        "medium_risks": [],
        "low_risks": []
    }},
    "recommendations": [
        "Recommendation 1",
        "Recommendation 2"
    ]
}}

Ensure that:
1. Tasks are logically ordered with proper dependencies
2. Timeline is realistic and accounts for dependencies
3. Risk assessment is thorough and actionable
4. Recommendations are specific and implementable
5. All dates are in YYYY-MM-DD format
6. All JSON is valid and properly formatted
"""
        return prompt
    
    def _parse_llm_response(self, response: str) -> Dict[str, Any]:
        """Parse the LLM response and extract structured data"""
        try:
            # Try to find JSON in the response
            start_idx = response.find('{')
            end_idx = response.rfind('}') + 1
            
            if start_idx == -1 or end_idx == 0:
                raise ValueError("No JSON found in response")
            
            json_str = response[start_idx:end_idx]
            return json.loads(json_str)
            
        except (json.JSONDecodeError, ValueError) as e:
            # Fallback parsing if JSON is malformed
            return self._fallback_parse(response)
    
    def _fallback_parse(self, response: str) -> Dict[str, Any]:
        """Fallback parsing for malformed JSON responses"""
        return {
            "project": {
                "title": "Generated Project",
                "description": "Project generated from goal analysis",
                "goal": "User's original goal",
                "priority": "medium",
                "estimated_duration_days": 30,
                "start_date": datetime.now().strftime("%Y-%m-%d"),
                "end_date": (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
            },
            "tasks": [
                {
                    "title": "Initial Planning",
                    "description": "Plan and organize the project",
                    "priority": "high",
                    "estimated_hours": 8.0,
                    "start_date": datetime.now().strftime("%Y-%m-%d"),
                    "end_date": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
                    "dependencies": [],
                    "assignee_skills": ["planning", "analysis"],
                    "deliverables": ["project plan"],
                    "success_criteria": ["plan approved"]
                }
            ],
            "timeline_summary": {
                "total_duration_days": 30,
                "critical_path": ["Initial Planning"],
                "milestones": [],
                "resource_requirements": {
                    "team_size": 1,
                    "skill_requirements": ["general"],
                    "budget_estimate": "low"
                }
            },
            "risk_assessment": {
                "high_risks": [],
                "medium_risks": [],
                "low_risks": []
            },
            "recommendations": ["Review and refine the plan based on actual requirements"]
        }
    
    def _calculate_confidence_score(self, analysis_result: Dict[str, Any]) -> float:
        """Calculate confidence score based on analysis quality"""
        score = 0.5  # Base score
        
        # Check for required fields
        if analysis_result.get("project", {}).get("title"):
            score += 0.1
        if analysis_result.get("tasks") and len(analysis_result["tasks"]) > 0:
            score += 0.2
        if analysis_result.get("timeline_summary", {}).get("total_duration_days"):
            score += 0.1
        if analysis_result.get("risk_assessment"):
            score += 0.1
        
        return min(score, 1.0)
    
    async def optimize_timeline(self, project_id: int, tasks: List[Dict]) -> Dict[str, Any]:
        """Optimize project timeline using LLM analysis"""
        prompt = f"""
Analyze the following project tasks and optimize the timeline:

TASKS: {json.dumps(tasks, indent=2)}

Provide optimization recommendations in JSON format:
{{
    "optimizations": [
        {{
            "task_id": 1,
            "optimization_type": "parallel_execution|resource_reallocation|scope_reduction",
            "description": "Optimization description",
            "time_saved_hours": 8.0,
            "impact": "high|medium|low"
        }}
    ],
    "critical_path_analysis": {{
        "critical_tasks": [1, 2, 3],
        "bottlenecks": ["bottleneck description"],
        "recommendations": ["recommendation 1", "recommendation 2"]
    }},
    "resource_optimization": {{
        "overallocation": ["resource 1", "resource 2"],
        "underutilization": ["resource 3"],
        "recommendations": ["recommendation 1"]
    }}
}}
"""
        
        try:
            response = await asyncio.to_thread(
                self.client.chat.completions.create,
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a project optimization expert."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=2000
            )
            
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            raise Exception(f"Timeline optimization failed: {str(e)}")
    
    async def assess_risks(self, project_data: Dict, tasks: List[Dict]) -> Dict[str, Any]:
        """Perform detailed risk assessment"""
        prompt = f"""
Perform a comprehensive risk assessment for this project:

PROJECT: {json.dumps(project_data, indent=2)}
TASKS: {json.dumps(tasks, indent=2)}

Provide detailed risk analysis:
{{
    "risk_categories": {{
        "technical_risks": [
            {{
                "risk": "Risk description",
                "probability": "high|medium|low",
                "impact": "high|medium|low",
                "mitigation": "Mitigation strategy",
                "contingency": "Contingency plan"
            }}
        ],
        "resource_risks": [],
        "timeline_risks": [],
        "external_risks": []
    }},
    "overall_risk_level": "high|medium|low",
    "key_mitigation_strategies": ["strategy 1", "strategy 2"],
    "monitoring_recommendations": ["recommendation 1", "recommendation 2"]
}}
"""
        
        try:
            response = await asyncio.to_thread(
                self.client.chat.completions.create,
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a risk assessment expert."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=2000
            )
            
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            raise Exception(f"Risk assessment failed: {str(e)}")



