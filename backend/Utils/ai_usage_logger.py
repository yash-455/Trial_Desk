from datetime import datetime, timezone

from DB.db_connect import ai_usage_collection


async def log_ai_usage(
    user_id: str,
    feature_type: str,
    *,
    doc_id: str | None = None,
    case_id: str | None = None,
    conversation_id: str | None = None,
):
    payload = {
        "user_id": str(user_id),
        "feature_type": feature_type,
        "created_at": datetime.now(timezone.utc),
    }

    if doc_id is not None:
        payload["doc_id"] = doc_id
    if case_id is not None:
        payload["case_id"] = case_id
    if conversation_id is not None:
        payload["conversation_id"] = conversation_id

    try:
        await ai_usage_collection.insert_one(payload)
    except Exception:
        return False

    return True