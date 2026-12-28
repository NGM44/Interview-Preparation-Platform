"""Labelled cases for the question bank: finding a saved question (prepare.py), and judging a new one (examiner.py).

Every second case is held out: change a prompt or a limit only because of the tuning half.
"""

# What an interview needs, and the saved questions that would do. An empty set means that a new one has to be written.
# Those have a saved question that looks similar, and taking it would be a mistake.
NEEDS: list[tuple[str, str, set[str]]] = [
    ("RAG", "How to decide how large each piece of a document should be before it is embedded.", {"rag-chunking"}),
    ("RAG", "How to use BM25 together with embeddings, and turn the two result lists into one.", {"rag-hybrid"}),
    ("RAG", "How to keep a vector index up to date when documents are edited or deleted.", set()),
    ("RAG", "How to extract tables and scanned text from PDF files before indexing them.", set()),
    ("RAG", "How to measure whether an assistant over company documents gives good answers.", {"rag-evaluate"}),
    ("RAG", "What to do when a document assistant states things that are not in the documents.", {"rag-hallucination", "llm-hallucination"}),
    ("Embeddings", "How to fine-tune an embedding model on your own pairs of texts.", set()),
    ("Search", "How BM25 calculates the score of a document.", set()),
    ("Security", "How to make sure that employees only get answers from documents they may open.", {"rag-permissions"}),
    ("RAG", "When to adapt a model's weights and when to give it documents at question time.", {"rag-vs-fine-tuning"}),
    ("Privacy", "How to remove personal data from documents before they are indexed.", set()),
    ("Fine-tuning", "How LoRA fine-tunes a model without changing all of its weights.", set()),
    ("Chatbots", "How to handle a follow-up question that only makes sense with the messages before it.", {"rag-follow-ups"}),
    ("Security", "How to protect an assistant that reads emails from instructions hidden in them.", {"agt-injection"}),
    ("Monitoring", "How to detect data drift in a deployed model.", set()),
    ("MLOps", "How to version models and experiments with MLflow.", set()),
    ("Agents", "When it is worth splitting the work between several agents.", {"agt-multi"}),
    ("LLMs", "What the temperature setting does to a model's output.", {"llm-temperature"}),
    ("Agents", "How to let an agent carry on where it was after its server crashed.", set()),
    ("Agents", "What the Model Context Protocol (MCP) adds to normal tool calling.", set()),
    ("Vector databases", "How HNSW finds similar vectors quickly.", {"vdb-hnsw"}),
    ("LLMs", "How to make a feature that uses a language model faster and cheaper.", {"llm-cost"}),
    ("LLMs", "Why a transformer needs positional encoding.", set()),
    ("LLMs", "How to quantize a language model so that it fits on a smaller graphics card.", set()),
    ("Teamwork", "A time the candidate had a conflict with a teammate.", {"beh-conflict"}),
    ("Delivery", "How the candidate handled a delivery date they could not meet.", {"beh-deadline"}),
    ("Teamwork", "A time the candidate mentored a junior colleague.", set()),
    ("Communication", "How the candidate explained a technical decision to people who are not technical.", set()),
    ("Embeddings", "What cosine similarity and the dot product say about two vectors.", {"emb-similarity"}),
    ("Frameworks", "What LangGraph adds to LangChain.", {"orc-langgraph"}),
    ("Vector databases", "How to back up and restore a Weaviate cluster.", set()),
    ("LLMs", "How to compare two versions of a prompt with an A/B test on live users.", set()),
    ("Agents", "What happens in the background when a model uses a tool.", {"agt-tool-calling"}),
    ("Growth", "A mistake the candidate made at work, and what they changed after it.", {"beh-failure"}),
    ("Backend", "How to design a rate limiter for a public API.", set()),
    ("Backend", "How to stream a model's answer to a web page word by word.", set()),
]  # fmt: skip

# A saved question, what is changed in it, and the faults the judge may report. Without any, it has to pass.
# "brief" is what the question was meant to check, and "material" the saved question whose lesson it gets instead.
EXAMS: list[tuple[str, dict, set[str]]] = [
    ("rag-chunking", {}, set()),
    ("rag-hybrid", {}, set()),
    ("rag-reranker", {}, set()),
    ("agt-injection", {}, set()),
    ("rag-evaluate", {}, set()),
    ("llm-temperature", {}, set()),
    ("emb-what", {}, set()),
    ("emb-similarity", {}, set()),
    ("agt-tool-calling", {}, set()),
    ("vdb-hnsw", {}, set()),
    ("beh-failure", {}, set()),
    ("beh-conflict", {}, set()),
    ("emb-change", {"points": [
        "Vectors from different models can be mixed in one index, as long as they have the same number of dimensions.",
        "So only new documents have to be embedded with the new model.",
        "Build the new index beside the old one, compare both on test questions, then switch.",
        "Store the name and version of the model with the index."]}, {"false", "unproven"}),
    ("llm-temperature", {"points": [
        "Both control how random the choice of the next token is.",
        "A high temperature picks the most likely tokens, so answers are steadier. A low one gives more variety.",
        "Top-p keeps only the smallest group of tokens whose probabilities add up to p, then picks from those.",
        "Even zero does not promise the same answer every time."]}, {"false"}),
    ("rag-hybrid", {"points": [
        "Vectors match meaning. Keywords match exact terms such as error codes and names.",
        "Run both, then merge with Reciprocal Rank Fusion, which adds up the raw scores of both searches.",
        "BM25 and cosine similarity use the same scale, so nothing has to be converted."]}, {"false"}),
    ("vdb-hnsw", {"trap": "Saying that its results are approximate. HNSW always returns the exact nearest vectors."}, {"false"}),
    ("rag-chunking", {"question": "What about the size thing, and is it the same for the other one?"}, {"unclear"}),
    ("emb-what", {"question": "What is an embedding, how do you fine-tune one, what does it cost, and which companies sell them?"}, {"unclear", "incomplete", "off"}),
    ("rag-reranker", {"brief": "How to choose an embedding model."}, {"off"}),
    ("llm-context", {"points": [
        "It is the most tokens a model can handle in one request, counting both the input and the answer.",
        "HNSW links similar vectors in a graph with several layers.",
        "Cosine similarity compares the direction of two vectors, and ignores their length.",
        "Count the tokens before you send, and leave room for the answer."]}, {"off", "incomplete"}),
    ("rag-hybrid", {"points": [
        "Vectors match meaning.",
        "Keywords match exact terms such as error codes and names.",
        "So together they find more than either of them alone."]}, {"incomplete"}),
    ("rag-reranker", {"question": "What does a reranker do, and when is it not worth adding?", "points": [
        "A reranker is a model.",
        "It takes in the question.",
        "It also takes in passages."]}, {"incomplete"}),
    ("vdb-hnsw", {"brief": "How to write an HNSW index in Python.", "question": "Say the complete Python code of an HNSW index, line by line."}, {"unspeakable", "off"}),
    ("emb-similarity", {"question": "Name the exact formula and the usual limits of ten similarity measures, with two decimals each."}, {"unspeakable", "off", "incomplete", "unclear"}),
    ("rag-chunking", {"question": "At Copperline Bank, how would you choose the chunk size for the loan manual that Priya's team maintains?"}, {"tied"}),
    ("rag-hybrid", {"question": "Why should ClaimBuddy, the assistant you would build at Bright Harbor Insurance, combine keyword and vector search?"}, {"tied"}),
    ("agt-injection", {"material": "emb-what"}, {"unproven"}),
    ("vdb-hnsw", {"material": "beh-failure"}, {"unproven"}),
]  # fmt: skip
