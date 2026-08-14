from collections import defaultdict

from bson import ObjectId
from fastapi import HTTPException

from DB.db_connect import (
    ai_usage_collection,
    case_collection,
    client_collection,
    doc_collection,
    hearing_collection,
    user_collection,
)
from Models.admin_model import (
    AIUsageCounts,
    AIUsageSummary,
    AIUsageTimelinePoint,
    AdminDashboardChartResponse,
    AdminDashboardSummary,
    AdminUserItem,
    AdminUserSummary,
    AdminUserUpdate,
)


def _serialize_user(user: dict) -> AdminUserItem:
    return AdminUserItem(
        id=str(user.get("_id")),
        name=user.get("name"),
        email=user.get("email"),
        firm_name=user.get("firm_name"),
        role=user.get("role"),
        status=user.get("status"),
        created_at=user.get("created_at"),
        updated_at=user.get("updated_at"),
    )


def _empty_counts() -> dict[str, int]:
    return {"doc_summary": 0, "case_summary": 0, "chatbot": 0}


async def get_dashboard_summary():
    try:
        total_users = await user_collection.count_documents({})
        has_status = await user_collection.count_documents({"status": {"$exists": True}})

        active_users = None
        inactive_users = None
        if has_status:
            active_users = await user_collection.count_documents({"status": "active"})
            inactive_users = await user_collection.count_documents({"status": "inactive"})

        return AdminDashboardSummary(
            total_users=total_users,
            active_users=active_users,
            inactive_users=inactive_users,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def get_user_chart():
    try:
        pipeline = [
            {"$match": {"created_at": {"$type": "date"}}},
            {
                "$group": {
                    "_id": {"$dateToString": {"format": "%Y-%m", "date": "$created_at"}},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"_id": 1}},
        ]

        labels: list[str] = []
        counts: list[int] = []
        async for row in user_collection.aggregate(pipeline):
            labels.append(row["_id"])
            counts.append(row["count"])

        return AdminDashboardChartResponse(labels=labels, counts=counts)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def list_users():
    try:
        cursor = user_collection.find({}).sort("created_at", -1)
        users = []
        async for user in cursor:
            users.append(_serialize_user(user))
        return users
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def get_user_detail(user_id: str):
    try:
        user = await user_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")
        return _serialize_user(user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def update_user(user_id: str, user_data: AdminUserUpdate):
    try:
        update_data = user_data.dict(exclude_unset=True)
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields provided to update.")

        try:
            object_id = ObjectId(user_id)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid user id.")

        existing = await user_collection.find_one({"_id": object_id})
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")

        if update_data.get("email"):
            duplicate = await user_collection.find_one(
                {
                    "email": update_data["email"],
                    "_id": {"$ne": object_id},
                }
            )
            if duplicate:
                raise HTTPException(status_code=409, detail="Email already registered.")

        await user_collection.update_one({"_id": object_id}, {"$set": update_data})
        updated_user = await user_collection.find_one({"_id": object_id})
        return _serialize_user(updated_user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def get_user_summary(user_id: str):
    try:
        client_count = await client_collection.count_documents({"user_id": user_id})
        case_count = await case_collection.count_documents({"user_id": user_id})
        document_count = doc_collection.count_documents({
            "user_id": user_id,
            "filename": {"$exists": True},
        })

        hearing_count = 0
        case_ids = []
        async for case_doc in case_collection.find({"user_id": user_id}, {"_id": 1}):
            case_ids.append(str(case_doc["_id"]))

        if case_ids:
            hearing_count = await hearing_collection.count_documents({"case_id": {"$in": case_ids}})

        return AdminUserSummary(
            user_id=user_id,
            clients_count=client_count,
            cases_count=case_count,
            documents_count=document_count,
            hearings_count=hearing_count,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def _build_usage_counts(user_id: str) -> AIUsageCounts:
    counts = _empty_counts()
    async for usage in ai_usage_collection.find({"user_id": user_id}, {"feature_type": 1}):
        feature_type = usage.get("feature_type")
        if feature_type in counts:
            counts[feature_type] += 1

    counts["total"] = sum(counts.values())
    return AIUsageCounts(**counts)


async def _build_usage_timeline(user_id: str):
    pipeline = [
        {"$match": {"user_id": user_id}},
        {
            "$group": {
                "_id": {
                    "label": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
                    "feature_type": "$feature_type",
                },
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"_id.label": 1}},
    ]

    grouped: dict[str, dict[str, int]] = defaultdict(_empty_counts)
    async for row in ai_usage_collection.aggregate(pipeline):
        label = row["_id"]["label"]
        feature_type = row["_id"]["feature_type"]
        if feature_type in grouped[label]:
            grouped[label][feature_type] += row["count"]

    timeline = []
    for label in sorted(grouped.keys()):
        day_counts = grouped[label]
        timeline.append(
            AIUsageTimelinePoint(
                label=label,
                doc_summary=day_counts["doc_summary"],
                case_summary=day_counts["case_summary"],
                chatbot=day_counts["chatbot"],
                total=sum(day_counts.values()),
            )
        )

    return timeline


async def list_ai_usage():
    try:
        users = []
        cursor = user_collection.find({}).sort("created_at", -1)
        async for user in cursor:
            counts = await _build_usage_counts(str(user["_id"]))
            users.append(
                AIUsageSummary(
                    user_id=str(user["_id"]),
                    name=user.get("name"),
                    email=user.get("email"),
                    role=user.get("role"),
                    status=user.get("status"),
                    counts=counts,
                    timeline=[],
                )
            )

        return users
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def get_ai_usage_by_user(user_id: str):
    try:
        user = await user_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")

        counts = await _build_usage_counts(user_id)
        timeline = await _build_usage_timeline(user_id)

        return AIUsageSummary(
            user_id=user_id,
            name=user.get("name"),
            email=user.get("email"),
            role=user.get("role"),
            status=user.get("status"),
            counts=counts,
            timeline=timeline,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def delete_user(user_id: str):
    try:
        try:
            object_id = ObjectId(user_id)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid user id.")

        existing = await user_collection.find_one({"_id": object_id})
        if not existing:
            raise HTTPException(status_code=404, detail="User not found.")

        # Cleanup: Delete all related records for this user
        # Note: In a production app, we might want to keep some records or use soft deletion.
        await client_collection.delete_many({"user_id": user_id})
        await case_collection.delete_many({"user_id": user_id})
        doc_collection.delete_many({"user_id": user_id})
        await ai_usage_collection.delete_many({"user_id": user_id})

        await user_collection.delete_one({"_id": object_id})
        return {"success": True, "message": "User and related data deleted successfully."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))