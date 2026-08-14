from bson import ObjectId
from fastapi import HTTPException, Request

from DB.db_connect import user_collection


async def require_admin(request: Request):
    user_id = getattr(request.state, "user_id", None)
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required.")

    try:
        user = await user_collection.find_one({"_id": ObjectId(user_id)})
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid user session.")

    if not user:
        raise HTTPException(status_code=401, detail="User not found.")

    # Check for admin role - normalize to lowercase for comparison
    role = str(user.get("role", "")).lower()
    
    if role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required.")

    return user