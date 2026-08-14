from fastapi import APIRouter, Depends

from Controller.admin_controller import (
    get_ai_usage_by_user,
    get_dashboard_summary,
    get_user_chart,
    get_user_detail,
    get_user_summary,
    list_ai_usage,
    list_users,
    update_user,
    delete_user,
)
from Models.admin_model import AdminUserUpdate
from Utils.admin_guard import require_admin

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/dashboard/summary")
async def admin_dashboard_summary():
    return await get_dashboard_summary()


@router.get("/dashboard/user-chart")
async def admin_dashboard_user_chart():
    return await get_user_chart()


@router.get("/users")
async def admin_list_users():
    return await list_users()


@router.get("/users/{user_id}")
async def admin_get_user(user_id: str):
    return await get_user_detail(user_id)


@router.put("/users/{user_id}")
async def admin_update_user(user_id: str, body: AdminUserUpdate):
    return await update_user(user_id, body)


@router.get("/users/{user_id}/summary")
async def admin_user_summary(user_id: str):
    return await get_user_summary(user_id)


@router.get("/ai/usage")
async def admin_ai_usage_list():
    return await list_ai_usage()


@router.get("/ai/usage/{user_id}")
async def admin_ai_usage_detail(user_id: str):
    return await get_ai_usage_by_user(user_id)


@router.delete("/users/{user_id}")
async def admin_delete_user(user_id: str):
    return await delete_user(user_id)