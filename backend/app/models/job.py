import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, Integer, DateTime, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.models.base import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=False)
    title = Column(String(255), nullable=False)
    department = Column(String(120), nullable=True)
    location = Column(String(120), nullable=True)
    employment_type = Column(String(80), nullable=True)
    description = Column(Text, nullable=True)
    required_skills = Column(JSON, default=list)
    preferred_skills = Column(JSON, default=list)
    minimum_experience_years = Column(Integer, default=0)
    education_requirements = Column(Text, nullable=True)
    responsibilities = Column(Text, nullable=True)
    salary_range = Column(String(80), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    organization = relationship("Organization", back_populates="jobs")
    applications = relationship("Application", back_populates="job")
    screenings = relationship("Screening", back_populates="job")
    skills = relationship("Skill", secondary="job_skills", back_populates="jobs")
