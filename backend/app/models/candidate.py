import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, String, Integer, ForeignKey, DateTime, Text, JSON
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
    role = Column(String(120), nullable=True)
    summary = Column(Text, nullable=True)
    source = Column(String(255), nullable=True)
    status = Column(String(40), nullable=False, default="New")
    interview_stage = Column(String(80), nullable=False, default="Screening")
    recruiter_notes = Column(Text, nullable=True)
    is_saved = Column(Boolean, nullable=False, default=True)
    # Latest fit score against a pasted job description (see POST /candidates/{id}/score).
    fit_json = Column(JSON, nullable=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    organization = relationship("Organization", back_populates="candidates")
    resumes = relationship("Resume", back_populates="candidate")
    skills = relationship("Skill", secondary="candidate_skills", back_populates="candidates")
    applications = relationship("Application", back_populates="candidate")
    screenings = relationship("Screening", back_populates="candidate")
