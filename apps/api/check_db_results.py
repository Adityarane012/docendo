import asyncio
from sqlalchemy.future import select
from database import AsyncSessionLocal
import models

async def check():
    db = AsyncSessionLocal()
    try:
        users_res = await db.execute(select(models.User))
        users = users_res.scalars().all()
        print("Users in DB:")
        for u in users:
            print(f"- Email: {u.email}, ID: {u.id}")
            
        sessions_res = await db.execute(select(models.Session))
        sessions = sessions_res.scalars().all()
        print("Sessions in DB:")
        for s in sessions:
            print(f"- Session ID: {s.id}, User ID: {s.user_id}, Classroom ID: {s.classroom_id}, Status: {s.status}")
            
        events_res = await db.execute(select(models.ConversationEvent).order_by(models.ConversationEvent.created_at.desc()).limit(10))
        events = events_res.scalars().all()
        print("Recent Conversation Events:")
        for e in events:
            print(f"- [{e.event_type}] Speaker: {e.speaker_id}, Content: {e.content[:60]}...")
    finally:
        await db.close()

if __name__ == "__main__":
    asyncio.run(check())
