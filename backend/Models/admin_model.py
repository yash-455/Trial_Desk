from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class AdminUserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    firm_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None


class AdminUserItem(BaseModel):
    id: str
    name: Optional[str] = None
    email: Optional[str] = None
    firm_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class AdminDashboardSummary(BaseModel):
    total_users: int
    active_users: Optional[int] = None
    inactive_users: Optional[int] = None


class AdminDashboardChartResponse(BaseModel):
    labels: list[str]
    counts: list[int]


class AdminUserSummary(BaseModel):
    user_id: str
    clients_count: int = 0
    cases_count: int = 0
    documents_count: int = 0
    hearings_count: int = 0


class AIUsageCounts(BaseModel):
    doc_summary: int = 0
    case_summary: int = 0
    chatbot: int = 0
    total: int = 0


class AIUsageTimelinePoint(BaseModel):
    label: str
    doc_summary: int = 0
    case_summary: int = 0
    chatbot: int = 0
    total: int = 0


class AIUsageSummary(BaseModel):
    user_id: str
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    counts: AIUsageCounts
    timeline: list[AIUsageTimelinePoint] = []