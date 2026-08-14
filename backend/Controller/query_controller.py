import os
from dotenv import load_dotenv
from langchain_mongodb import MongoDBAtlasVectorSearch
from langchain_core.prompts import ChatPromptTemplate
from langchain_community.document_loaders import PyPDFLoader
from DB.db_connect import doc_collection, case_collection, hearing_collection
from fastapi import HTTPException
from pymongo.errors import OperationFailure
from Utils.ai_usage_logger import log_ai_usage
from Utils.gemini_client import (
    build_chat_model,
    GeminiEmbeddings,
    DEFAULT_CHAT_MODEL,
)

load_dotenv()

llm = build_chat_model(model=DEFAULT_CHAT_MODEL, temperature=0)

embedding = GeminiEmbeddings()

vector_search = MongoDBAtlasVectorSearch(
    collection=doc_collection,
    embedding=embedding,
    index_name="rag_data_index",
)


def _response_text(response) -> str:
    content = getattr(response, "content", response)
    if isinstance(content, str):
        return content.strip()

    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                part_text = item.get("text") or item.get("content")
                if part_text:
                    parts.append(str(part_text))
            else:
                part_text = getattr(item, "text", None) or getattr(item, "content", None)
                if part_text:
                    parts.append(str(part_text))

        return "\n".join(part.strip() for part in parts if str(part).strip()).strip()

    return str(content).strip()

async def process_query(doc_id: str, query: str, user_id: str):
    record = doc_collection.find_one({
        "doc_id": doc_id,
        "user_id": user_id,
        "filename": {"$exists": True}
    })

    if not record:
        raise HTTPException(status_code=403, detail="Document not found or access denied.")

    print(f"DEBUG: Querying doc_id={doc_id}, user_id={user_id}")
    print(f"DEBUG: Found record: {record.get('filename')}")

    retriever = vector_search.as_retriever(
        search_kwargs={
            "k": 3,
            "pre_filter": {
                "doc_id": str(doc_id),
                "user_id": user_id
            },
        }
    )

    try:
        docs = retriever.invoke(query)
    except OperationFailure as err:
        # Backward-compatible fallback while vector index is being updated.
        if "Path 'user_id' needs to be indexed as filter" in str(err):
            fallback_retriever = vector_search.as_retriever(
                search_kwargs={
                    "k": 3,
                    "pre_filter": {
                        "doc_id": str(doc_id)
                    },
                }
            )
            docs = fallback_retriever.invoke(query)
        else:
            raise
    print(f"DEBUG: Retrieved {len(docs)} documents from vector search")

    if not docs:
        result = {"answer": "No relevant documents found."}
        await log_ai_usage(user_id, "doc_summary", doc_id=doc_id)
        return result

    context = "\n\n".join([doc.page_content for doc in docs])

    template = """You are a legal assistant AI. Answer the question using the context below.

    Format your response clearly using:
    - Bullet points for lists of items, facts, or features
    - Numbered steps for processes or sequences
    - Keep answers concise and well-structured

    question: {question}
    context: {context}
    """
    prompt = ChatPromptTemplate.from_template(template)

    chain = prompt | llm

    response = await chain.ainvoke({
        "question": query,
        "context": context,
    })

    result = {"answer": _response_text(response)}
    await log_ai_usage(user_id, "doc_summary", doc_id=doc_id)
    return result


# Get case summary
async def get_case_comprehensive_summary(case_id: str, user_id: str):
    case = await case_collection.find_one({
        "_id": case_id,
        "user_id": user_id
    })
    if not case:
        raise HTTPException(status_code=404, detail="Case not found.")
    try:
        # Fetch case details
        case = await case_collection.find_one({"_id": case_id})
        if not case:
            raise HTTPException(status_code=404, detail="Case not found.")

        # Fetch all documents for the case (synchronous driver)
        doc_cursor = doc_collection.find({
            "case_id": case_id,
            "filename": {"$exists": True}
        })
        documents = []
        for doc in doc_cursor:
            documents.append({
                "id": str(doc.get("_id")),
                "filename": doc.get("filename"),
                "description": doc.get("description"),
                "uploaded_at": doc.get("uploaded_at")
            })

        # Fetch all hearings for the case (async driver)
        hearing_cursor = hearing_collection.find({"case_id": case_id})
        hearings = []
        async for hearing in hearing_cursor:
            hearings.append({
                "date": hearing.get("date"),
                "judge": hearing.get("judge"),
                "outcome": hearing.get("outcome"),
                "next_date": hearing.get("next_date"),
                "notes": hearing.get("notes")
            })

        # Retrieve document contents from vector store for context
        retriever = vector_search.as_retriever(
            search_kwargs={
                "k": 10,
                "pre_filter": {
                    "case_id": case_id
                },
            }
        )

        doc_contents = retriever.invoke("Case documents and information")
        context = "\n\n".join([doc.page_content for doc in doc_contents]) if doc_contents else ""

        # Prepare data for AI summarization
        case_info = {
            "case_number": case.get("case_number"),
            "case_name": case.get("case_name"),
            "case_type": case.get("case_type"),
            "status": case.get("status"),
            "current_stage": case.get("current_stage"),
            "court": case.get("court"),
            "filing_date": case.get("filing_date"),
            "notes": case.get("notes"),
        }

        template = """You are an expert legal case analyst. Based on the following case information, documents, and hearing records, provide a professional, cohesive, and narrative summary of the case.
        
        CRITICAL RULES:
        1. DO NOT use markdown headers (no ## or ###).
        2. DO NOT use excessive symbols or bullet points.
        3. DO NOT use bold text (no **).
        4. Write in clean, well-structured paragraphs that read naturally.
        5. Provide a meaningful synthesis of the case's essence and trajectory, not just a list of fetched data.
        6. The output must be clean text that is easy to read in a standard text box without markdown rendering.

        Your summary should cover:
        - A professional overview of the case matter and its significance.
        - A narrative of the background and key developments based on the facts and documents.
        - A summary of the hearing history and its impact on the case status.
        - The current situation and what is realistically expected next.

        Case Information:
        {case_info}

        Documents Involved:
        {documents_info}

        Hearing Records:
        {hearings_info}

        Context from Documents:
        {document_content}
        """

        prompt = ChatPromptTemplate.from_template(template)
        chain = prompt | llm

        response = await chain.ainvoke({
            "case_info": str(case_info),
            "documents_info": str(documents),
            "hearings_info": str(hearings),
            "document_content": context[:3000] if context else "No document content available.",
        })

        result = {
            "case_id": case_id,
            "case_number": case.get("case_number"),
            "case_name": case.get("case_name"),
            "documents_count": len(documents),
            "hearings_count": len(hearings),
            "ai_summary": _response_text(response),
            "documents": documents,
            "hearings": hearings,
        }

        await log_ai_usage(user_id, "case_summary", case_id=case_id)
        return result

    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def get_document_summary(doc_id: str, user_id: str):
    record = doc_collection.find_one({
        "doc_id": doc_id,
        "user_id": user_id,
        "filename": {"$exists": True},
    })
    if not record:
        raise HTTPException(status_code=404, detail="Document not found.")

    try:
        stored_name = record.get("stored_filename") or record.get("filename")
        file_path = os.path.join("uploads", stored_name) if stored_name else None
        if not file_path or not os.path.exists(file_path):
            raise HTTPException(
                status_code=404,
                detail="Document file not found on server. Please re-upload this document.",
            )

        loader = PyPDFLoader(file_path)
        pages = loader.load()
        document_content = "\n\n".join(page.page_content for page in pages if page.page_content)
        if not document_content.strip():
            document_content = "No document content could be extracted from the PDF."

        template = """You are an expert legal document analyst. Based on the document metadata and content, provide a professional, cohesive, and narrative summary of the document.

        CRITICAL RULES:
        1. DO NOT use markdown headers (no ## or ###).
        2. DO NOT use excessive symbols or bullet points.
        3. DO NOT use bold text (no **).
        4. Write in clean, well-structured paragraphs that read naturally.
        5. Provide a meaningful synthesis of the document's purpose and legal relevance, not just a list of extracted details.
        6. The output must be clean text that is easy to read in a standard text box without markdown rendering.

        Your summary should cover:
        - A professional overview of what the document is and why it matters.
        - The key facts, entities, and dates reflected in the document.
        - Any legal, procedural, or evidentiary significance the document may have.
        - A concise closing summary of the document's overall importance.

        Document Metadata:
        {metadata}

        Document Content:
        {document_content}
        """

        prompt = ChatPromptTemplate.from_template(template)
        chain = prompt | llm

        response = await chain.ainvoke({
            "metadata": str({
                "doc_id": record.get("doc_id"),
                "filename": record.get("filename"),
                "case_id": record.get("case_id"),
                "client_id": record.get("client_id"),
                "description": record.get("description"),
                "uploaded_at": record.get("uploaded_at"),
            }),
            "document_content": document_content[:8000],
        })

        result = {
            "doc_id": record.get("doc_id"),
            "filename": record.get("filename"),
            "case_id": record.get("case_id"),
            "client_id": record.get("client_id"),
            "description": record.get("description"),
            "uploaded_at": record.get("uploaded_at"),
            "ai_summary": _response_text(response),
        }

        await log_ai_usage(user_id, "doc_summary", doc_id=doc_id, case_id=record.get("case_id"))
        return result

    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
