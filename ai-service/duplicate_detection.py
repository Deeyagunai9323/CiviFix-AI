import json
from sentence_transformers import SentenceTransformer

MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"

print("Loading MiniLM model...")

model = SentenceTransformer(
    MODEL_NAME,
    device="cpu"
)


def text_similarity(text1, text2):

    if not text1.strip() or not text2.strip():
        raise ValueError("Complaint cannot be empty")

    embeddings = model.encode(
        [text1, text2],
        normalize_embeddings=True
    )

    score = float(
        embeddings[0] @ embeddings[1]
    )

    return round(score, 4)


def compare_complaints(text1, text2):

    score = text_similarity(text1, text2)

    if score >= 0.85:
        status = "Highly similar"

    elif score >= 0.65:
        status = "Possibly similar"

    else:
        status = "Different complaints"

    return {
        "complaint_1": text1,
        "complaint_2": text2,
        "similarity_score": score,
        "similarity_status": status,
        "possible_duplicate": score >= 0.85
    }


if __name__ == "__main__":

    text1 = input("Enter first complaint: ")
    text2 = input("Enter second complaint: ")

    result = compare_complaints(text1, text2)

    print("\nComplaint Similarity Result:")

    print(json.dumps(
        result,
        indent=4,
        ensure_ascii=False
    ))