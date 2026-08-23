# Datasets

This directory contains schema definitions and documentation for the synthetic resume screening datasets used by the platform.

## Purpose

The datasets support resume parsing, candidate modeling, job matching, and screening analytics.

## Schema Files

- `schemas/candidate_schema.json` - Candidate profile structure
- `schemas/job_schema.json` - Job description structure
- `schemas/screening_schema.json` - Screening result structure

## Notes

- All sample data is synthetic and anonymized.
- Candidate data includes skills, experience, education, and resume text for extraction.
- Job data includes required and preferred skills, experience thresholds, and education requirements.
- Screening data captures AI-generated match scores and explanation metadata.

## Responsible AI

Data collection and ranking are designed to avoid protected attributes and focus on skills, experience, and role fit.
