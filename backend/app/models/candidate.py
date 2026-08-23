import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, ForeignKey, DateTime, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import Base

class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=True, index=True)
    location = Column(String(200), nullable=True)
    total_experience_years = Column(Integer, default=0)
    resume_text = Column(Text, nullable=True)
    skills_json = Column(JSON, default=list)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="candidates")
    resumes = relationship("Resume", back_populates="candidate")
    skills = relationship("Skill", secondary="candidate_skills", back_populates="candidates")
    applications = relationship("Application", back_populates="candidate")
    screenings = relationship("Screening", back_populates="candidate")
