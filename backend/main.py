from fastapi import FastAPI, HTTPException, Request
from datetime import datetime, timezone
from Routers.auth_router import router as auth_router
from Routers.case_router import router as case_router
from Routers.user_router import router as user_router  
from Routers.client_router import router as client_router
from Routers.hearing_router import router as hearing_router
from Routers.doc_router import router as doc_router 
from Routers.query_router import router as query_router
from Routers.chat_router import router as chat_router
from Routers.conversation_router import router as conversation_router
from Routers.dashboard_router import router as dashboard_router
from Routers.admin_router import router as admin_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from DB.db_connect import user_collection
from Utils.jwt_handler import verify_access_token
from Utils.password import hash_password

app = FastAPI(title="LexCase API", version="1.0.0")

DEFAULT_ADMIN_EMAIL = "admin123@gmail.com"
DEFAULT_ADMIN_PASSWORD = "Admin@123"


async def ensure_default_admin() -> None:
    admin_password = hash_password(DEFAULT_ADMIN_PASSWORD)
    admin_payload = {
        "name": "Admin",
        "email": DEFAULT_ADMIN_EMAIL,
        "password": admin_password,
        "firm_name": None,
        "role": "admin",
        "status": "active",
        "created_at": datetime.now(timezone.utc),
    }

    existing_admin = await user_collection.find_one({"email": DEFAULT_ADMIN_EMAIL})
    if existing_admin:
        await user_collection.update_one(
            {"email": DEFAULT_ADMIN_EMAIL},
            {
                "$set": {
                    "password": admin_password,
                    "role": "admin",
                    "status": "active",
                    "updated_at": datetime.now(timezone.utc),
                }
            },
        )
        return

    await user_collection.insert_one(admin_payload)

app.include_router(auth_router)
app.include_router(case_router)
app.include_router(user_router)
app.include_router(client_router)
app.include_router(hearing_router)
app.include_router(doc_router)
app.include_router(query_router)
app.include_router(chat_router)
app.include_router(conversation_router)
app.include_router(dashboard_router)
app.include_router(admin_router)


@app.on_event("startup")
async def startup_event():
    await ensure_default_admin()

@app.middleware("http")
async def auth_middleware(request, call_next):

    # these routes don't need a token
    open_routes = {
        "/auth/login",
        "/auth/register",
        "/auth/forgot_password/request_otp",
        "/auth/forgot_password/verify_otp",
        "/auth/forgot_password/reset",
    }

    normalized_path = request.url.path.rstrip("/") or "/"

    if normalized_path in open_routes or request.method == "OPTIONS":
        response = await call_next(request)
        return response

    # all other routes need a valid JWT token
    auth_header = request.headers.get("authorization")

    if auth_header is None:
        return JSONResponse(
            status_code=401,
            content={"success": False, "message": "Missing authorization token."},
        )

    try:
        scheme, token = auth_header.split(" ", 1)
        if scheme.lower() != "bearer":
            raise ValueError("Invalid auth scheme")
    except ValueError:
        return JSONResponse(
            status_code=401,
            content={
                "success": False,
                "message": "Invalid authorization header format. Use: Bearer <token>.",
            },
        )

    decode = verify_access_token(token)

    if decode is None:
        return JSONResponse(
            status_code=401,
            content={"success": False, "message": "Invalid or expired token."},
        )

    request.state.user_id = decode.get("id")
    request.state.email = decode.get("email")

    response = await call_next(request)
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    message = exc.detail if isinstance(exc.detail, str) else "Request failed."
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": message,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "message": "Validation error.",
            "details": exc.errors(),
        },
    )