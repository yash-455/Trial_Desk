from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from dotenv import load_dotenv
import os
import certifi

load_dotenv()
MONGO_URL = os.getenv("MONGO_URL")
MONGO_TLS_ALLOW_INVALID_CERTS = os.getenv("MONGO_TLS_ALLOW_INVALID_CERTS", "false").lower() in {"1", "true", "yes", "on"}

client_kwargs = {"tlsCAFile": certifi.where()}
if MONGO_TLS_ALLOW_INVALID_CERTS:
    client_kwargs["tlsAllowInvalidCertificates"] = True

client = AsyncIOMotorClient(MONGO_URL, **client_kwargs)
db = client["project"]


user_collection = db["users"]
case_collection = db["cases"]
client_collection = db["clients"]
hearing_collection = db["hearings"]
chat_collection = db["chat_sessions"]
conversation_collection = db["conversations"]
ai_usage_collection = db["ai_usage"]


sync_client = MongoClient(MONGO_URL, **client_kwargs)
sync_db = sync_client["project"]
doc_collection = sync_db["documents"]