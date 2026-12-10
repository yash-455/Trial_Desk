#!/usr/bin/env python3
"""
Demo Data Seed Script for TrialDesk.

Seeds realistic Indian legal demo data (clients, cases, hearings, generated PDF
documents with vector chunks, a sample AI conversation, and AI usage logs) for
a target user account (default: Alex123@gmail.com).

Usage:
    cd backend
    ../.venv/bin/python seed_demo_data.py --email Alex123@gmail.com
    ../.venv/bin/python seed_demo_data.py --email Alex123@gmail.com --reset
"""

from __future__ import annotations

import argparse
import asyncio
import os
import re
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_mongodb import MongoDBAtlasVectorSearch
from langchain_text_splitters import CharacterTextSplitter

from DB.db_connect import (
    ai_usage_collection,
    case_collection,
    client,
    client_collection,
    conversation_collection,
    doc_collection,
    hearing_collection,
    sync_client,
    user_collection,
)
from Models.case_model import CaseStage, CaseStatus, CaseType
from Utils.gemini_client import GeminiEmbeddings

load_dotenv(BACKEND_DIR / ".env")

UPLOAD_DIR = BACKEND_DIR / "uploads"
DEMO_TAG = "seed_demo_v1"
VECTOR_INDEX_NAME = "rag_data_index"


def _escape_pdf_text(text: str) -> str:
    """Escape special characters for PDF literal text strings."""
    sanitized = text.encode("latin-1", "replace").decode("latin-1")
    return (
        sanitized.replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
    )


def _wrap_line(text: str, width: int = 86) -> list[str]:
    """Word-wrap a paragraph to fit cleanly on an A4/Letter PDF page."""
    words = text.split()
    if not words:
        return [""]
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        if len(current) + 1 + len(word) <= width:
            current = f"{current} {word}"
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def build_pdf_bytes(title: str, subtitle: str, sections: list[tuple[str, str]]) -> bytes:
    """Build a valid single-page PDF 1.4 document using only Python stdlib."""
    commands: list[str] = [
        "BT",
        "/F1 15 Tf",
        "50 755 Td",
        f"({_escape_pdf_text(title)}) Tj",
        "/F1 10 Tf",
        "0 -18 Td",
        f"({_escape_pdf_text(subtitle)}) Tj",
        "0 -22 Td",
    ]

    for heading, body in sections:
        commands.append("/F1 11 Tf")
        commands.append(f"({_escape_pdf_text(heading)}) Tj")
        commands.append("0 -15 Td")
        commands.append("/F1 10 Tf")
        for line in _wrap_line(body, width=88):
            commands.append(f"({_escape_pdf_text(line)}) Tj")
            commands.append("0 -13 Td")
        commands.append("0 -8 Td")

    commands.append("ET")
    stream_bytes = "\n".join(commands).encode("latin-1")

    objects: list[bytes] = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n"
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\n"
            b"endobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        (
            f"5 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        ),
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets: list[int] = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))

    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n"
        ).encode("latin-1")
    )
    return bytes(pdf)


def _demo_clients_spec(now: datetime) -> list[dict[str, Any]]:
    """Return Indian demo client definitions."""
    return [
        {
            "key": "mehta",
            "name": "Aarav Mehta",
            "email": "aarav.mehta@example.in",
            "phone": "+91 98204 51120",
            "address": "14B Sea Breeze Apartments, Worli Sea Face, Mumbai, Maharashtra 400018",
            "created_at": now - timedelta(days=95),
        },
        {
            "key": "horizon",
            "name": "Horizon Infra Pvt. Ltd.",
            "email": "legal@horizoninfra.co.in",
            "phone": "+91 22 4098 3300",
            "address": "Unit 702, Maker Maxity, Bandra Kurla Complex, Mumbai, Maharashtra 400051",
            "created_at": now - timedelta(days=82),
        },
        {
            "key": "deshmukh",
            "name": "Priya Deshmukh",
            "email": "priya.deshmukh@example.in",
            "phone": "+91 98112 74409",
            "address": "C-42 Vasant Vihar, New Delhi 110057",
            "created_at": now - timedelta(days=64),
        },
        {
            "key": "rao",
            "name": "Vikramaditya Rao",
            "email": "vikram.rao@example.in",
            "phone": "+91 98791 20815",
            "address": "28 Gulmohar Enclave, Satellite Road, Ahmedabad, Gujarat 380015",
            "created_at": now - timedelta(days=40),
        },
        {
            "key": "novatech",
            "name": "NovaTech Solutions LLP",
            "email": "compliance@novatechllp.in",
            "phone": "+91 80 4122 9910",
            "address": "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038",
            "created_at": now - timedelta(days=120),
        },
    ]


def _demo_cases_spec(now: datetime) -> list[dict[str, Any]]:
    """Return Indian demo case definitions aligned with CaseCreate enums."""
    return [
        {
            "case_number": "2026-CV-104",
            "case_name": "Mehta vs. Skyline Developers Pvt. Ltd.",
            "case_type": CaseType.CIVIL.value,
            "status": CaseStatus.OPEN.value,
            "current_stage": CaseStage.PRE_TRIAL.value,
            "client_key": "mehta",
            "court": "Bombay High Court (Original Side)",
            "filing_date": now - timedelta(days=90),
            "created_at": now - timedelta(days=90),
            "updated_at": now - timedelta(days=3),
            "notes": (
                "Suit for specific performance and delay-possession compensation of INR 1.45 Cr "
                "under RERA and Maharashtra Ownership Flats Act regarding Flat 1802, Worli."
            ),
        },
        {
            "case_number": "2026-CO-218",
            "case_name": "Horizon Infra Pvt. Ltd. vs. National Highways Authority",
            "case_type": CaseType.CORPORATE.value,
            "status": CaseStatus.OPEN.value,
            "current_stage": CaseStage.TRIAL.value,
            "client_key": "horizon",
            "court": "NCLT Mumbai Bench / Commercial Division",
            "filing_date": now - timedelta(days=78),
            "created_at": now - timedelta(days=78),
            "updated_at": now - timedelta(days=2),
            "notes": (
                "Section 34 Arbitration & Conciliation Act petition and milestone escalation claim "
                "for EPC Highway Package MH-04 worth INR 18.2 Cr."
            ),
        },
        {
            "case_number": "2026-IP-089",
            "case_name": "Deshmukh Brands vs. CraftHaus Retail Pvt. Ltd.",
            "case_type": CaseType.INTELLECTUAL_PROPERTY.value,
            "status": CaseStatus.PENDING.value,
            "current_stage": CaseStage.DISCOVERY.value,
            "client_key": "deshmukh",
            "court": "High Court of Delhi (IP Division)",
            "filing_date": now - timedelta(days=58),
            "created_at": now - timedelta(days=58),
            "updated_at": now - timedelta(days=5),
            "notes": (
                "Trademark infringement and passing-off suit for registered Class 25 mark "
                "'KALA-VASTRA'; ad-interim injunction compliance affidavit awaited."
            ),
        },
        {
            "case_number": "2026-CR-312",
            "case_name": "State of Gujarat vs. Vikramaditya Rao",
            "case_type": CaseType.CRIMINAL.value,
            "status": CaseStatus.OPEN.value,
            "current_stage": CaseStage.FILING.value,
            "client_key": "rao",
            "court": "Ahmedabad City Civil & Sessions Court",
            "filing_date": now - timedelta(days=34),
            "created_at": now - timedelta(days=34),
            "updated_at": now - timedelta(days=1),
            "notes": (
                "Anticipatory bail and quashing-support brief arising out of commercial cheque "
                "dishonour and Section 420 IPC cross-complaint."
            ),
        },
        {
            "case_number": "2025-LB-407",
            "case_name": "NovaTech Solutions LLP vs. Raghavendra Nair",
            "case_type": CaseType.LABOR.value,
            "status": CaseStatus.CLOSED.value,
            "current_stage": CaseStage.CLOSED.value,
            "client_key": "novatech",
            "court": "Principal Labour Court, Bengaluru",
            "filing_date": now - timedelta(days=115),
            "created_at": now - timedelta(days=115),
            "updated_at": now - timedelta(days=18),
            "notes": (
                "Non-compete and severance reconciliation dispute resolved via mediated consent "
                "terms filed before Lok Adalat."
            ),
        },
        {
            "case_number": "2026-CV-155",
            "case_name": "Horizon Infra vs. Western Steel Supply Co.",
            "case_type": CaseType.CIVIL.value,
            "status": CaseStatus.PENDING.value,
            "current_stage": CaseStage.VERDICT.value,
            "client_key": "horizon",
            "court": "Bombay High Court (Commercial Summary Suit)",
            "filing_date": now - timedelta(days=70),
            "created_at": now - timedelta(days=70),
            "updated_at": now - timedelta(days=6),
            "notes": (
                "Order XXXVII summary suit for recovery of INR 62.4 Lakh towards defective TMT "
                "reinforcement consignments; reserved for final orders."
            ),
        },
    ]


def _demo_hearings_spec(now: datetime) -> list[dict[str, Any]]:
    """Return upcoming and past hearings using outcome values supported by Hearings UI."""
    base_day = now.replace(minute=30, second=0, microsecond=0)
    return [
        # Upcoming hearings (next_date in future)
        {
            "demo_key": "hr-up-1",
            "case_number": "2026-CV-104",
            "date": base_day - timedelta(days=12),
            "next_date": (base_day + timedelta(days=2)).replace(hour=10, minute=30),
            "judge": "Hon'ble Justice R. I. Chagla",
            "outcome": "Adjourned",
            "notes": "Framing of issues and inspection of original allotment agreement.",
            "created_at": now - timedelta(days=12),
        },
        {
            "demo_key": "hr-up-2",
            "case_number": "2026-CO-218",
            "date": base_day - timedelta(days=9),
            "next_date": (base_day + timedelta(days=5)).replace(hour=14, minute=0),
            "judge": "Hon'ble Member K. Biswal",
            "outcome": "Arguments heard",
            "notes": "Part-heard oral submissions on price-escalation formula; reply brief due.",
            "created_at": now - timedelta(days=9),
        },
        {
            "demo_key": "hr-up-3",
            "case_number": "2026-IP-089",
            "date": base_day - timedelta(days=6),
            "next_date": (base_day + timedelta(days=11)).replace(hour=11, minute=0),
            "judge": "Hon'ble Justice Pratibha M. Singh",
            "outcome": "Pending",
            "notes": "Local Commissioner inventory report and sales ledger discovery review.",
            "created_at": now - timedelta(days=6),
        },
        {
            "demo_key": "hr-up-4",
            "case_number": "2026-CR-312",
            "date": base_day - timedelta(days=3),
            "next_date": (base_day + timedelta(days=21)).replace(hour=11, minute=30),
            "judge": "Hon'ble Sessions Judge V. K. Solanki",
            "outcome": "Pending",
            "notes": "Investigating Officer status report and forensic bank-trail verification.",
            "created_at": now - timedelta(days=3),
        },
        # Past hearings (date and next_date in past)
        {
            "demo_key": "hr-past-1",
            "case_number": "2026-CV-155",
            "date": (base_day - timedelta(days=14)).replace(hour=15, minute=0),
            "next_date": (base_day - timedelta(days=7)).replace(hour=15, minute=0),
            "judge": "Hon'ble Justice B. P. Colabawalla",
            "outcome": "Arguments heard",
            "notes": "Final arguments on unconditional leave to defend concluded; order reserved.",
            "created_at": now - timedelta(days=14),
        },
        {
            "demo_key": "hr-past-2",
            "case_number": "2025-LB-407",
            "date": (base_day - timedelta(days=30)).replace(hour=11, minute=0),
            "next_date": (base_day - timedelta(days=18)).replace(hour=11, minute=0),
            "judge": "Presiding Officer M. S. Kulkarni",
            "outcome": "Settled",
            "notes": "Consent terms signed; full and final settlement cheque handed over in court.",
            "created_at": now - timedelta(days=30),
        },
        {
            "demo_key": "hr-past-3",
            "case_number": "2026-CO-218",
            "date": (base_day - timedelta(days=48)).replace(hour=14, minute=30),
            "next_date": (base_day - timedelta(days=35)).replace(hour=14, minute=30),
            "judge": "Hon'ble Member K. Biswal",
            "outcome": "Adjourned",
            "notes": "Respondent granted 2 weeks to place engineer's measurement book on record.",
            "created_at": now - timedelta(days=48),
        },
        {
            "demo_key": "hr-past-4",
            "case_number": "2025-LB-407",
            "date": (base_day - timedelta(days=75)).replace(hour=10, minute=30),
            "next_date": (base_day - timedelta(days=62)).replace(hour=10, minute=30),
            "judge": "Presiding Officer M. S. Kulkarni",
            "outcome": "Decided — Plaintiff",
            "notes": "Preliminary issue on territorial jurisdiction decided in favour of NovaTech LLP.",
            "created_at": now - timedelta(days=75),
        },
    ]


def _demo_documents_spec(now: datetime) -> list[dict[str, Any]]:
    """Return legal document definitions with rich PDF text for RAG & AI summary."""
    return [
        {
            "doc_id": "DEMO-DOC-101",
            "filename": "Plaint_Mehta_vs_Skyline_2026.pdf",
            "case_number": "2026-CV-104",
            "client_key": "mehta",
            "description": "Verified Plaint seeking specific performance and RERA delay compensation.",
            "uploaded_at": now - timedelta(days=25),
            "pdf_title": "IN THE HIGH COURT OF JUDICATURE AT BOMBAY",
            "pdf_subtitle": "Commercial Suit No. 2026-CV-104 | Aarav Mehta vs. Skyline Developers Pvt. Ltd.",
            "pdf_sections": [
                (
                    "1. Background and Allotment Agreement",
                    "The Plaintiff, Aarav Mehta, executed a registered Agreement for Sale dated "
                    "14 March 2022 for Flat No. 1802 on the 18th floor of Skyline Horizon, Worli, "
                    "Mumbai for total consideration of INR 6.20 Crore, of which INR 5.58 Crore "
                    "(90 percent) has already been remitted via RTGS tranches.",
                ),
                (
                    "2. Delay and Statutory Claim",
                    "Under Clause 9.2 of the Agreement and Section 18 of the Real Estate "
                    "(Regulation and Development) Act, 2016, possession was promised on or before "
                    "31 December 2024. Despite Occupancy Certificate delays exceeding 15 months, "
                    "the Defendant issued an arbitrary cancellation notice on 10 January 2026.",
                ),
                (
                    "3. Reliefs Sought",
                    "The Plaintiff prays for a decree of specific performance, quashing of the "
                    "purported termination letter, and statutory interest compensation of INR 1.45 "
                    "Crore calculated at SBI MCLR plus 2 percent per annum until handover.",
                ),
            ],
        },
        {
            "doc_id": "DEMO-DOC-102",
            "filename": "Arbitration_Statement_Horizon_NHAI.pdf",
            "case_number": "2026-CO-218",
            "client_key": "horizon",
            "description": "Statement of Claim for EPC Highway Package MH-04 escalation dispute.",
            "uploaded_at": now - timedelta(days=19),
            "pdf_title": "STATEMENT OF CLAIM - EPC PACKAGE MH-04",
            "pdf_subtitle": "Case 2026-CO-218 | Horizon Infra Pvt. Ltd. vs. National Highways Authority",
            "pdf_sections": [
                (
                    "1. Contract Scope and Site Handover Delay",
                    "Horizon Infra Pvt. Ltd. was awarded the four-laning and strengthening contract "
                    "for Package MH-04 (Km 112.00 to Km 168.50). Right-of-way clearances for 14.2 km "
                    "were delayed by 248 days due to pending forest and utility shifting approvals.",
                ),
                (
                    "2. Quantified Escalation and Idling Claims",
                    "Pursuant to Clause 13.8 and the Independent Engineer's interim certification, "
                    "the Claimant suffered plant idling, bitumen price escalation, and extended "
                    "bank-guarantee charges aggregating to INR 18.20 Crore.",
                ),
                (
                    "3. Interim Prayer",
                    "The Claimant seeks release of 75 percent of the undisputed certified amount "
                    "against bank guarantee in terms of the NITI Aayog circular and expedited "
                    "evidence recording before the Mumbai Bench.",
                ),
            ],
        },
        {
            "doc_id": "DEMO-DOC-103",
            "filename": "Trademark_Cease_Desist_Deshmukh.pdf",
            "case_number": "2026-IP-089",
            "client_key": "deshmukh",
            "description": "Cease-and-desist notice & injunction brief for Class 25 mark KALA-VASTRA.",
            "uploaded_at": now - timedelta(days=11),
            "pdf_title": "LEGAL NOTICE - TRADEMARK INFRINGEMENT (TRADE MARKS ACT, 1999)",
            "pdf_subtitle": "Case 2026-IP-089 | Deshmukh Brands vs. CraftHaus Retail Pvt. Ltd.",
            "pdf_sections": [
                (
                    "1. Proprietary Rights in KALA-VASTRA",
                    "Priya Deshmukh is the prior user (since 2017) and registered proprietor of the "
                    "word and device mark KALA-VASTRA under Registration No. 4192883 in Class 25 for "
                    "handloom apparel, with annual audited turnover exceeding INR 14.8 Crore.",
                ),
                (
                    "2. Infringing Conduct",
                    "CraftHaus Retail Pvt. Ltd. recently launched an e-commerce capsule using the "
                    "deceptively similar mark KALAVASTRA STUDIO across identical retail channels, "
                    "causing documented consumer confusion and marketplace listing dilution.",
                ),
                (
                    "3. Compliance Demands",
                    "The notice demands immediate takedown of infringing SKUs, destruction of "
                    "packaging inventory, disclosure of gross sales ledgers during discovery, and "
                    "damages of INR 50 Lakh.",
                ),
            ],
        },
        {
            "doc_id": "DEMO-DOC-104",
            "filename": "Settlement_Order_NovaTech_2025.pdf",
            "case_number": "2025-LB-407",
            "client_key": "novatech",
            "description": "Mediated consent terms and final closure order in Bengaluru Labour Court.",
            "uploaded_at": now - timedelta(days=18),
            "pdf_title": "CONSENT TERMS & FINAL SETTLEMENT ORDER",
            "pdf_subtitle": "Case 2025-LB-407 | NovaTech Solutions LLP vs. Raghavendra Nair",
            "pdf_sections": [
                (
                    "1. Terms of Compromise",
                    "Both parties appeared before the Principal Labour Court, Bengaluru and mutually "
                    "agreed to resolve all claims relating to notice-period buyout, ESOP vesting, "
                    "and post-employment confidentiality obligations.",
                ),
                (
                    "2. Payment and Release",
                    "NovaTech Solutions LLP tendered Demand Draft No. 774210 for INR 6,75,000 as "
                    "full and final settlement, and the Respondent returned all proprietary source "
                    "repositories and executed a fresh IP assignment confirmation.",
                ),
                (
                    "3. Final Disposal",
                    "In view of the joint memo dated 16 November 2026, the proceeding stands "
                    "disposed of as settled with no order as to costs.",
                ),
            ],
        },
    ]


async def _find_user_by_email(email: str) -> dict[str, Any] | None:
    """Find user by exact email (case-insensitive fallback)."""
    user = await user_collection.find_one({"email": email})
    if user:
        return user
    escaped = re.escape(email)
    return await user_collection.find_one(
        {"email": {"$regex": f"^{escaped}$", "$options": "i"}}
    )


async def _reset_demo_data(user_id: str) -> None:
    """Remove user's seeded domain records while preserving non-demo conversations."""
    user_cases = await case_collection.find({"user_id": user_id}, {"_id": 1}).to_list(length=None)
    case_ids = [str(c["_id"]) for c in user_cases]

    if case_ids:
        await hearing_collection.delete_many({"case_id": {"$in": case_ids}})

    for doc in doc_collection.find({"user_id": user_id, "filename": {"$exists": True}}):
        stored = doc.get("stored_filename")
        if stored:
            file_path = UPLOAD_DIR / stored
            if file_path.exists():
                file_path.unlink()

    doc_collection.delete_many({"user_id": user_id})
    await case_collection.delete_many({"user_id": user_id})
    await client_collection.delete_many({"user_id": user_id})
    await ai_usage_collection.delete_many({"user_id": user_id, "demo_tag": DEMO_TAG})
    await conversation_collection.delete_many({"user_id": user_id, "demo_tag": DEMO_TAG})
    print(f"Reset existing demo records for user_id={user_id}")


async def _seed_clients(user_id: str, now: datetime) -> dict[str, str]:
    """Insert demo clients idempotently and return mapping of client_key -> client_id."""
    client_ids: dict[str, str] = {}
    inserted = 0
    reused = 0

    for spec in _demo_clients_spec(now):
        existing = await client_collection.find_one(
            {"user_id": user_id, "email": spec["email"]}
        )
        if existing:
            client_ids[spec["key"]] = str(existing["_id"])
            reused += 1
            continue

        payload = {
            "name": spec["name"],
            "email": spec["email"],
            "phone": spec["phone"],
            "address": spec["address"],
            "user_id": user_id,
            "created_at": spec["created_at"],
        }
        result = await client_collection.insert_one(payload)
        client_ids[spec["key"]] = str(result.inserted_id)
        inserted += 1

    print(f"Clients: {inserted} inserted, {reused} reused")
    return client_ids


async def _seed_cases(
    user_id: str, client_ids: dict[str, str], now: datetime
) -> dict[str, str]:
    """Insert demo cases idempotently and return mapping of case_number -> case_id."""
    case_ids: dict[str, str] = {}
    inserted = 0
    reused = 0

    for spec in _demo_cases_spec(now):
        existing = await case_collection.find_one({"case_number": spec["case_number"]})
        if existing:
            if existing.get("user_id") != user_id:
                raise RuntimeError(
                    f"Case number {spec['case_number']} already belongs to another user."
                )
            case_ids[spec["case_number"]] = str(existing["_id"])
            reused += 1
            continue

        case_id = str(uuid.uuid4())
        payload = {
            "_id": case_id,
            "case_number": spec["case_number"],
            "case_name": spec["case_name"],
            "case_type": spec["case_type"],
            "status": spec["status"],
            "current_stage": spec["current_stage"],
            "client_id": client_ids[spec["client_key"]],
            "court": spec["court"],
            "filing_date": spec["filing_date"],
            "notes": spec["notes"],
            "user_id": user_id,
            "ai_summary": None,
            "created_at": spec["created_at"],
            "updated_at": spec["updated_at"],
        }
        await case_collection.insert_one(payload)
        case_ids[spec["case_number"]] = case_id
        inserted += 1

    print(f"Cases: {inserted} inserted, {reused} reused")
    return case_ids


async def _seed_hearings(case_ids: dict[str, str], now: datetime) -> None:
    """Insert demo hearings idempotently."""
    inserted = 0
    reused = 0

    for spec in _demo_hearings_spec(now):
        case_id = case_ids[spec["case_number"]]
        existing = await hearing_collection.find_one(
            {
                "case_id": case_id,
                "$or": [
                    {"demo_key": spec["demo_key"]},
                    {"judge": spec["judge"], "notes": spec["notes"]},
                ],
            }
        )
        if existing:
            reused += 1
            continue

        payload = {
            "case_id": case_id,
            "date": spec["date"],
            "judge": spec["judge"],
            "outcome": spec["outcome"],
            "next_date": spec["next_date"],
            "notes": spec["notes"],
            "created_at": spec["created_at"],
            "demo_key": spec["demo_key"],
        }
        await hearing_collection.insert_one(payload)
        inserted += 1

    print(f"Hearings: {inserted} inserted, {reused} reused")


def _seed_documents(
    user_id: str,
    client_ids: dict[str, str],
    case_ids: dict[str, str],
    now: datetime,
) -> dict[str, str]:
    """Generate legal PDFs, store metadata, and index chunks into MongoDB."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    splitter = CharacterTextSplitter(chunk_size=2000, chunk_overlap=200)

    embeddings = None
    try:
        embeddings = GeminiEmbeddings()
    except Exception as exc:
        print(f"Warning: GeminiEmbeddings unavailable ({exc}); seeding PDFs without vectors.")

    seeded_doc_ids: dict[str, str] = {}
    inserted = 0
    reused = 0

    for spec in _demo_documents_spec(now):
        doc_id = spec["doc_id"]
        existing = doc_collection.find_one(
            {"doc_id": doc_id, "filename": {"$exists": True}}
        )
        if existing:
            seeded_doc_ids[doc_id] = doc_id
            reused += 1
            continue

        stored_filename = f"{doc_id}_{uuid.uuid4().hex}.pdf"
        filepath = UPLOAD_DIR / stored_filename
        pdf_bytes = build_pdf_bytes(
            spec["pdf_title"], spec["pdf_subtitle"], spec["pdf_sections"]
        )
        filepath.write_bytes(pdf_bytes)

        case_id = case_ids[spec["case_number"]]
        client_id = client_ids[spec["client_key"]]

        if embeddings is not None:
            try:
                loader = PyPDFLoader(str(filepath))
                pages = loader.load()
                chunks = splitter.split_documents(pages)
                for chunk in chunks:
                    chunk.metadata["doc_id"] = doc_id
                    chunk.metadata["user_id"] = user_id
                    chunk.metadata["case_id"] = case_id
                    chunk.metadata["client_id"] = client_id

                MongoDBAtlasVectorSearch.from_documents(
                    documents=chunks,
                    embedding=embeddings,
                    collection=doc_collection,
                    index_name=VECTOR_INDEX_NAME,
                )
            except Exception as exc:
                print(
                    f"Warning: Failed vector embedding for {doc_id} ({exc}); "
                    "metadata and PDF file still seeded."
                )

        record = {
            "_id": str(uuid.uuid4()),
            "doc_id": doc_id,
            "filename": spec["filename"],
            "stored_filename": stored_filename,
            "case_id": case_id,
            "client_id": client_id,
            "description": spec["description"],
            "user_id": user_id,
            "uploaded_at": spec["uploaded_at"],
        }
        doc_collection.insert_one(record)
        seeded_doc_ids[doc_id] = doc_id
        inserted += 1

    print(f"Documents: {inserted} inserted, {reused} reused")
    return seeded_doc_ids


async def _seed_conversation(user_id: str, case_ids: dict[str, str], now: datetime) -> str:
    """Insert one realistic AI Assistant conversation while respecting the 3-active limit."""
    convo_id = f"demo-convo-{user_id}"
    existing = await conversation_collection.find_one({"_id": convo_id, "user_id": user_id})
    if existing:
        print("Conversations: 0 inserted, 1 demo conversation reused")
        return convo_id

    t1 = now - timedelta(days=2, hours=3)
    t2 = now - timedelta(days=2, hours=2, minutes=50)
    t3 = now - timedelta(days=1, hours=4)
    t4 = now - timedelta(days=1, hours=3, minutes=55)

    messages = [
        {
            "role": "user",
            "content": "Summarize all my active cases and highlight immediate hearings.",
            "timestamp": t1,
        },
        {
            "role": "assistant",
            "content": (
                "ACTIVE CASES OVERVIEW: 5\n\n"
                "1. Mehta vs. Skyline Developers Pvt. Ltd. (2026-CV-104)\n"
                f"   Case ID: {case_ids['2026-CV-104']}\n"
                "   Type: Civil\n"
                "   Status: Open | Stage: Pre Trial\n"
                "   Court: Bombay High Court (Original Side)\n"
                "   Next Hearing: In 2 days before Hon'ble Justice R. I. Chagla\n\n"
                "2. Horizon Infra Pvt. Ltd. vs. National Highways Authority (2026-CO-218)\n"
                f"   Case ID: {case_ids['2026-CO-218']}\n"
                "   Type: Corporate\n"
                "   Status: Open | Stage: Trial\n"
                "   Court: NCLT Mumbai Bench / Commercial Division\n"
                "   Next Hearing: In 5 days before Hon'ble Member K. Biswal\n\n"
                "SUMMARY:\n"
                "You have 5 active matters (3 open, 2 pending) and 1 closed labour settlement. "
                "Immediate priority is Mehta vs. Skyline Developers in 2 days followed by "
                "Horizon Infra vs. NHAI in 5 days."
            ),
            "brief": (
                "5 active matters (3 open, 2 pending). Priority hearings: 2026-CV-104 in 2 days "
                "and 2026-CO-218 in 5 days."
            ),
            "timestamp": t2,
        },
        {
            "role": "user",
            "content": "What is the status of Horizon Infra's summary suit?",
            "timestamp": t3,
        },
        {
            "role": "assistant",
            "content": (
                "CASE STATUS: 2026-CV-155\n\n"
                "1. Horizon Infra vs. Western Steel Supply Co.\n"
                f"   Case ID: {case_ids['2026-CV-155']}\n"
                "   Status: Pending | Stage: Verdict\n"
                "   Court: Bombay High Court (Commercial Summary Suit)\n"
                "   Last Hearing: Arguments heard by Hon'ble Justice B. P. Colabawalla; "
                "order reserved.\n\n"
                "SUMMARY:\n"
                "Final arguments on unconditional leave to defend concluded 7 days ago and "
                "the matter is currently reserved for final verdict."
            ),
            "brief": "2026-CV-155 is in Verdict stage before Bombay HC; order reserved.",
            "timestamp": t4,
        },
    ]

    convo_doc = {
        "_id": convo_id,
        "user_id": user_id,
        "title": "Active Cases & Hearings Overview",
        "messages": messages,
        "memory": (
            "User asked for active cases and priority hearings (2026-CV-104 in 2 days, "
            "2026-CO-218 in 5 days) and checked status of 2026-CV-155 (Verdict stage, "
            "order reserved)."
        ),
        "memory_updated_at": t4,
        "created_at": t1,
        "updated_at": t4,
        "demo_tag": DEMO_TAG,
    }
    await conversation_collection.insert_one(convo_doc)
    print("Conversations: 1 demo conversation inserted")
    return convo_id


async def _seed_ai_usage(
    user_id: str,
    case_ids: dict[str, str],
    doc_ids: dict[str, str],
    convo_id: str,
    now: datetime,
) -> None:
    """Insert sample AI usage analytics logs idempotently."""
    existing_count = await ai_usage_collection.count_documents(
        {"user_id": user_id, "demo_tag": DEMO_TAG}
    )
    if existing_count >= 6:
        print(f"AI Usage: 0 inserted, {existing_count} existing demo logs reused")
        return

    entries = [
        {
            "demo_key": "usage-1",
            "feature_type": "doc_summary",
            "doc_id": doc_ids["DEMO-DOC-101"],
            "case_id": case_ids["2026-CV-104"],
            "created_at": now - timedelta(days=5),
        },
        {
            "demo_key": "usage-2",
            "feature_type": "case_summary",
            "case_id": case_ids["2026-CV-104"],
            "created_at": now - timedelta(days=4),
        },
        {
            "demo_key": "usage-3",
            "feature_type": "doc_summary",
            "doc_id": doc_ids["DEMO-DOC-102"],
            "case_id": case_ids["2026-CO-218"],
            "created_at": now - timedelta(days=3),
        },
        {
            "demo_key": "usage-4",
            "feature_type": "chatbot",
            "conversation_id": convo_id,
            "created_at": now - timedelta(days=2),
        },
        {
            "demo_key": "usage-5",
            "feature_type": "case_summary",
            "case_id": case_ids["2026-CO-218"],
            "created_at": now - timedelta(days=1),
        },
        {
            "demo_key": "usage-6",
            "feature_type": "chatbot",
            "conversation_id": convo_id,
            "created_at": now - timedelta(days=1),
        },
    ]

    inserted = 0
    for item in entries:
        exists = await ai_usage_collection.find_one(
            {"user_id": user_id, "demo_tag": DEMO_TAG, "demo_key": item["demo_key"]}
        )
        if exists:
            continue
        payload = {
            "user_id": user_id,
            "demo_tag": DEMO_TAG,
            **item,
        }
        await ai_usage_collection.insert_one(payload)
        inserted += 1

    print(f"AI Usage: {inserted} inserted")


async def seed_for_user(email: str, *, reset: bool = False) -> bool:
    """Seed complete demo dataset for the specified user email."""
    user = await _find_user_by_email(email)
    if not user:
        print(f"Error: User with email '{email}' not found in MongoDB.")
        return False

    user_id = str(user["_id"])
    print(f"Seeding demo data for {user.get('email')} (user_id={user_id})")

    if reset:
        await _reset_demo_data(user_id)

    now = datetime.now(timezone.utc)
    client_ids = await _seed_clients(user_id, now)
    case_ids = await _seed_cases(user_id, client_ids, now)
    await _seed_hearings(case_ids, now)
    doc_ids = _seed_documents(user_id, client_ids, case_ids, now)
    convo_id = await _seed_conversation(user_id, case_ids, now)
    await _seed_ai_usage(user_id, case_ids, doc_ids, convo_id, now)

    print("Demo data seeding complete.")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed TrialDesk demo data for a user.")
    parser.add_argument(
        "--email",
        default="Alex123@gmail.com",
        help="Target user email address (default: Alex123@gmail.com)",
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete existing user demo data (preserving non-demo conversations) before seeding.",
    )
    args = parser.parse_args()

    try:
        ok = asyncio.run(seed_for_user(args.email, reset=args.reset))
    finally:
        client.close()
        sync_client.close()

    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
