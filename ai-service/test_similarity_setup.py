from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "paraphrase-multilingual-MiniLM-L12-v2"
)

texts = [
    "There is a large pothole on the road in Wakad.",
    "A deep pothole has formed on the street in Wakad.",
    "There is garbage near the public garden.",
    "वाकड में सड़क पर एक बड़ा गड्ढा है।",
    "वाकडमध्ये रस्त्यावर मोठा खड्डा पडला आहे."
]

embeddings = model.encode(
    texts,
    normalize_embeddings=True
)

for i in range(1, len(texts)):
    score = float(embeddings[0] @ embeddings[i])

    print("\nComplaint:", texts[i])
    print("Similarity:", round(score, 4))