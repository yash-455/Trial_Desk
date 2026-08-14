#!/usr/bin/env python3
"""
Admin Promotion Script

This script promotes a user to admin role. It should be run with the user's email as an argument.

Usage:
    python promote_admin.py <email>
    python promote_admin.py demo@example.com

This will set the specified user's role to "admin" and status to "active".
Only one user should be promoted to admin - promote other users carefully.
"""

import sys
import asyncio
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from dotenv import load_dotenv
import os
import certifi

# Load environment variables
load_dotenv()
MONGO_URL = os.getenv("MONGO_URL")

if not MONGO_URL:
    print("Error: MONGO_URL environment variable not set")
    sys.exit(1)


async def promote_user_to_admin(email: str):
    """Promote a user to admin by email address"""
    
    client = AsyncIOMotorClient(MONGO_URL, tlsCAFile=certifi.where())
    db = client["project"]
    user_collection = db["users"]
    
    try:
        # Find the user by email
        user = await user_collection.find_one({"email": email})
        
        if not user:
            print(f"Error: User with email '{email}' not found")
            return False
        
        # Check if already admin
        if user.get("role") == "admin":
            print(f"User '{email}' is already an admin")
            return True
        
        # Update user to admin
        result = await user_collection.update_one(
            {"email": email},
            {
                "$set": {
                    "role": "admin",
                    "status": "active"
                }
            }
        )
        
        if result.modified_count == 1:
            print(f"✓ Successfully promoted '{email}' to admin")
            return True
        else:
            print(f"Error: Failed to update user '{email}'")
            return False
    
    except Exception as e:
        print(f"Error: {str(e)}")
        return False
    
    finally:
        client.close()


def main():
    if len(sys.argv) < 2:
        print("Usage: python promote_admin.py <email>")
        print("Example: python promote_admin.py admin@example.com")
        sys.exit(1)
    
    email = sys.argv[1]
    
    print(f"Promoting user '{email}' to admin...")
    
    success = asyncio.run(promote_user_to_admin(email))
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
