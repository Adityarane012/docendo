import asyncio
import uuid
from sqlalchemy.future import select
from database import AsyncSessionLocal, Base, engine
import models
from main import ensure_default_fixtures, get_deterministic_uuid

async def test_auth():
    print("Testing DB Connection and Seeding...")
    db = AsyncSessionLocal()
    try:
        # Run ensure_default_fixtures for a custom test email and session
        test_session_id = "test-session-auth-5.1"
        test_email = "test_user_auth@docendo.edu"
        
        db_session_uuid = await ensure_default_fixtures(db, test_session_id, email=test_email)
        print(f"Session UUID: {db_session_uuid}")
        
        # Verify Session is created and linked to the User
        session_result = await db.execute(select(models.Session).filter_by(id=db_session_uuid))
        session = session_result.scalar_one_or_none()
        assert session is not None, "Session was not created"
        
        user_id = get_deterministic_uuid(test_email)
        assert session.user_id == user_id, f"Session user_id {session.user_id} does not match expected user_id {user_id}"
        
        # Verify User was created
        user_result = await db.execute(select(models.User).filter_by(id=user_id))
        user = user_result.scalar_one_or_none()
        assert user is not None, "User was not created"
        assert user.email == test_email, f"User email {user.email} does not match {test_email}"
        
        # Clean up test records
        await db.delete(session)
        await db.delete(user)
        await db.commit()
        
        print("DB verification for Authentication Seeding was SUCCESSFUL!")
    except Exception as e:
        print(f"Verification FAILED: {e}")
        import traceback
        traceback.print_exc()
    finally:
        await db.close()

if __name__ == "__main__":
    asyncio.run(test_auth())
