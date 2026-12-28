/**
 * What "Practice with Mate" teaches and asks.
 *
 * Mate explains a part from its `notes`, then asks its questions. An answer is marked against `points`, and the
 * points are read out word for word, so write them as short spoken sentences, one idea each. Three to five per
 * question. Always give the full form together with an abbreviation.
 *
 * The questions of RAG, Behaviour and Agents come from content/curated-30.ts, and Mate explains them from the lessons.
 * Product facts were checked against the official documentation in December 2026.
 */

/** Mate moves on when an answer reaches this, out of 10. */
export const PASS_MARK = 9;

export type PracticeQuestion = { id: string; question: string; points: string[]; trap?: string };
/** A string is the id of a question in content/curated-30.ts. */
export type PracticePart = { title: string; notes: string; questions: (PracticeQuestion | string)[] };

/** Names that speech recognition would otherwise get wrong. */
export const vocabulary = [
  "RAG", "LLM", "FAISS", "Pinecone", "Weaviate", "pgvector", "HNSW", "IVF", "nprobe", "BM25", "Reciprocal Rank Fusion", "reranker",
  "LangChain", "LangGraph", "LangSmith", "Semantic Kernel", "DSPy", "embeddings", "cosine similarity", "top-p", "STAR", "MCP",
];

/** Spelled out wherever Mate says one of the curated questions. */
export const fullForms: Record<string, string> = {
  RAG: "Retrieval-Augmented Generation",
  BM25: "Best Matching 25",
  HNSW: "Hierarchical Navigable Small World",
  IVF: "Inverted File",
  MRR: "Mean Reciprocal Rank",
  API: "Application Programming Interface",
  GB: "gigabytes",
};

/** Mate always says the full form together with an abbreviation. */
export const spellOut = (text: string) =>
  Object.entries(fullForms).reduce((all, [short, full]) => (all.includes(full) ? all : all.replace(new RegExp(`\\b${short}\\b`), `${full} (${short})`)), text);

export const genai: PracticePart[] = [
  {
    title: "How Large Language Models work",
    notes: `- Large Language Model (LLM): a neural network trained on huge amounts of text to predict the next token. Repeating that prediction writes a whole answer.
- Token: a small piece of text, often part of a word. In English, one token is about four characters. Models read, write and charge by the token.
- Transformer: the network design behind these models. Its main idea is attention.
- Attention: lets every token look at the other tokens and weigh which ones matter for its meaning. In "the bank of the river", "river" tells the model which kind of bank is meant.
- Context window: the most tokens a model can handle in one request, counting the instructions, the history, the documents and the answer.
- Everyday example: the next-word suggestions on a phone keyboard, but trained on far more text and able to look back much further.`,
    questions: [
      {
        id: "llm-how", question: "What is a Large Language Model, and how does it write an answer?",
        points: ["It is a neural network trained on huge amounts of text to predict the next token.", "A token is a small piece of text, often part of a word.", "It writes one token at a time, adding each one to the input before it predicts the next.", "After that first training, it is tuned to follow instructions, using good examples and human feedback."],
        trap: "Saying that it looks answers up in a database, or that it understands like a person.",
      },
      {
        id: "llm-attention", question: "What does attention do in a transformer?",
        points: ["It lets each token look at the other tokens and decide which ones matter most.", "Each token makes a query, a key and a value. Queries are matched with keys, and a better match uses more of that value.", "Several attention heads work side by side, so the model can follow different kinds of links at once.", "Older networks read word by word. Attention looks at the whole text together, so training can run in parallel."],
        trap: "Saying only that it focuses on important words, without saying how.",
      },
      {
        id: "llm-context", question: "What is a context window, and what do you do when your text does not fit?",
        points: ["It is the most tokens a model can handle in one request, counting both the input and the answer.", "Filling it costs more and takes longer, and details in the middle can be missed.", "Do not send everything. Retrieve only the passages that matter, or summarise the older conversation.", "Count the tokens before you send, and leave room for the answer."],
        trap: "Answering only that you would use a model with a bigger window.",
      },
    ],
  },
  {
    title: "Controlling what a model writes",
    notes: `- Temperature: a setting for how random the choice of the next token is. Low is steady, high is varied.
- Top-p, also called nucleus sampling: choose only from the smallest group of tokens whose probabilities add up to p.
- Hallucination: an answer that sounds sure but is not true. It happens because the model predicts likely text and does not check facts.
- Few-shot prompting: showing the model a few examples of good answers inside the prompt. With no examples it is called zero-shot.
- Structured output: making the model answer in a fixed shape, such as JavaScript Object Notation (JSON), so that code can check and use it.
- Fine-tuning: training an existing model a little more on your own examples. It is good for style, format and narrow repeated tasks, and poor for adding facts.
- Retrieval-Augmented Generation (RAG): finding relevant passages first and giving them to the model with the question. It is good for facts that are private or change often.
- Everyday example: temperature is like asking a cook to follow the recipe exactly, or to improvise.`,
    questions: [
      {
        id: "llm-temperature", question: "What do temperature and top-p change?",
        points: ["Both control how random the choice of the next token is.", "A low temperature picks the most likely tokens, so answers are steadier. A high one gives more variety.", "Top-p keeps only the smallest group of tokens whose probabilities add up to p, then picks from those.", "Use low values for facts and extraction, and higher ones for creative writing. Even zero does not promise the same answer every time."],
        trap: "Saying that a low temperature makes the answers true.",
      },
      {
        id: "llm-hallucination", question: "Why do Large Language Models hallucinate, and how do you reduce it?",
        points: ["The model predicts likely text. It does not check facts, so it can sound sure and still be wrong.", "Give it the facts. Retrieve trusted passages, and tell it to answer only from them.", "Allow it to say that it does not know, and ask for sources that you can check.", "Test it with real questions, and have code or a person check the important answers."],
        trap: "Promising that hallucination can be removed completely.",
      },
      {
        id: "llm-prompting", question: "How do you get reliable output from a prompt?",
        points: ["Say clearly what the task is, who it is for, and what a good answer looks like.", "Show a few examples. This is called few-shot prompting.", "Ask for a fixed structure, such as JavaScript Object Notation, JSON, and check it in code.", "Keep a set of test cases, and run them after every change to the prompt."],
        trap: "Listing magic phrases instead of a way to test.",
      },
      "rag-vs-fine-tuning",
      {
        id: "llm-cost", question: "Your Large Language Model feature is slow and expensive. What do you change?",
        points: ["Measure first: tokens in, tokens out, and the time each step takes.", "Send fewer tokens, and ask for shorter answers.", "Use a smaller model for easy requests, and keep the large one for the hard ones.", "Cache what repeats, and stream the answer so that people wait less for the first words."],
        trap: "Changing the model before measuring where the time and money go.",
      },
    ],
  },
  {
    title: "Embeddings",
    notes: `- Embedding: a list of numbers, called a vector, that represents the meaning of a text, an image or other data. Similar meanings get vectors that are close together.
- Embedding model: the model that makes these vectors. It is a different model from the one that writes answers.
- Dimensions: how many numbers are in the vector, often from a few hundred to a few thousand.
- Cosine similarity: compares the direction of two vectors and ignores their length.
- Dot product: uses direction and length. For vectors of length one it gives the same result as cosine similarity.
- Euclidean distance, also called L2: the straight-line distance between two vectors.
- Semantic search: finding text by meaning instead of by exact words.
- Everyday example: a supermarket. Apples are near bananas, and far from newspapers. An embedding is the shelf position of a meaning.`,
    questions: [
      {
        id: "emb-what", question: "What is an embedding, and what is it used for?",
        points: ["It is a list of numbers, a vector, that represents the meaning of a text, an image or other data.", "Things with a similar meaning get vectors that are close together.", "A separate embedding model makes it, not the model that writes the answers.", "It is used for semantic search, for grouping similar items, for recommendations and for finding duplicates."],
        trap: "Describing it as compression or encryption of the text.",
      },
      {
        id: "emb-similarity", question: "How do you compare two embeddings?",
        points: ["Cosine similarity compares the direction of the two vectors, and ignores their length.", "The dot product uses direction and length. For vectors of length one, it gives the same result as cosine similarity.", "Euclidean distance, also called L2, is the straight-line distance between them.", "Use the measure that the embedding model was made for."],
        trap: "Saying that cosine similarity is always the right choice.",
      },
      {
        id: "emb-choose", question: "How do you choose an embedding model?",
        points: ["Test a few of them on your own questions and documents. Public leaderboards are only a starting point.", "Check that it handles your language, your subject and the length of your texts.", "More dimensions can be more accurate, but they need more memory and time.", "Compare price, speed and privacy: a hosted service, or a model that you run yourself."],
        trap: "Naming one model without saying how you would test it.",
      },
      {
        id: "emb-change", question: "What happens if you change your embedding model?",
        points: ["Vectors from different models cannot be compared, even when they have the same number of dimensions.", "So every document has to be embedded again, and the queries must use the same new model.", "Build the new index beside the old one, compare both on test questions, then switch.", "Store the name and version of the model with the index."],
        trap: "Changing only the model that embeds the queries.",
      },
      {
        id: "emb-limits", question: "Where do embeddings fail?",
        points: ["Exact terms, such as product codes, names and error numbers.", "Negation and small details. Allowed and not allowed can look almost the same.", "Long texts about several topics, which blur into one average vector.", "So add keyword search, split the text well, and rerank the results."],
        trap: "Saying that a bigger embedding model fixes all of these.",
      },
    ],
  },
  {
    title: "Retrieval-Augmented Generation: the basics",
    notes: `- Retrieval-Augmented Generation (RAG): find relevant passages first, then give them to the model together with the question, so that it answers from your documents and not from memory.
- Indexing, done ahead of time: load the documents, split them into chunks, embed the chunks, and store the vectors with their text and metadata.
- Querying, done for every question: embed the question with the same model, search for the closest chunks, rerank them if needed, and let the model answer with citations.
- Chunk: one passage of a document. Too large, and one vector has to stand for several topics. Too small, and it loses its meaning. 300 to 500 tokens is a common first guess for normal text.
- Metadata: extra facts stored with a chunk, such as its title, date and who may read it.
- Grounded answer: one that is supported by the passages, with citations, and that says so when the answer is not there.
- Everyday example: an open-book exam. The model may look at the right pages before it answers.`,
    questions: ["rag-pipeline", "rag-chunking", "rag-hallucination"],
  },
  {
    title: "Better retrieval, and how to measure it",
    notes: `- Keyword search with Best Matching 25 (BM25): ranks passages by the exact words they share with the question. Strong for codes and names.
- Vector search: ranks passages by meaning. Strong when the wording is different.
- Hybrid search: runs both and merges the results, because each one misses what the other finds.
- Reciprocal Rank Fusion (RRF): merges ranked lists by position. A passage near the top of both lists wins. It ignores the scores, because the two scales cannot be compared.
- Reranker: a slower and more accurate model that reads the question and a passage together. It is used on a shortlist of perhaps 50, to put the best ones first.
- Recall at k: how often the right passage is among the first k results. Precision: how many of the results are relevant. Mean Reciprocal Rank (MRR): how high the first right passage is.
- Faithfulness: whether the answer is supported by the passages.
- Everyday example: hybrid search is asking two librarians, one who knows every title and one who knows every subject.`,
    questions: ["rag-hybrid", "rag-reranker", "rag-evaluate"],
  },
  {
    title: "How vector databases search",
    notes: `- Vector database: stores vectors with their text and metadata, and quickly finds the ones closest to a query vector.
- Exact search, also called a flat index: compares the query with every vector. Always right, but slow for large collections.
- Approximate Nearest Neighbour (ANN) search: gives up a little accuracy to be much faster.
- Hierarchical Navigable Small World (HNSW): a graph with several layers, where similar vectors are linked. The search starts at the small top layer and goes down, getting closer each time. Fast and accurate, but it needs a lot of memory. It is the default index in Weaviate. The setting ef trades speed for accuracy.
- Inverted File (IVF): groups vectors into clusters and searches only the closest clusters. The setting nprobe is how many clusters it looks in.
- Product Quantization (PQ): compresses each vector into a short code to save memory, and loses a little accuracy.
- Recall: how many of the true nearest vectors the approximate search finds.
- Everyday example: to find a house, you go to the city, then the area, then the street. You do not visit every house in the country. That is how HNSW searches.`,
    questions: [
      {
        id: "vdb-what", question: "What is a vector database, and why not use a normal database?",
        points: ["It stores vectors with their text and metadata, and quickly finds the ones closest to a query vector.", "A normal database index finds exact values and ranges. It is not made for finding the nearest meaning.", "It uses an approximate index, so it does not compare the query with every vector.", "It also handles filters, updates, deletes and growth, which you would otherwise build yourself."],
        trap: "Saying that a normal database can never do it. Extensions such as pgvector add vector search to PostgreSQL.",
      },
      {
        id: "vdb-hnsw", question: "What is Approximate Nearest Neighbour search, and how does Hierarchical Navigable Small World, HNSW, do it?",
        points: ["Approximate search gives up a little accuracy to be much faster than comparing every vector.", "HNSW, Hierarchical Navigable Small World, links similar vectors in a graph with several layers.", "The search starts in the small top layer, moves to closer neighbours, and goes down until it reaches the full bottom layer.", "It is fast and accurate, but needs a lot of memory. A setting called ef trades speed for accuracy."],
        trap: "Saying that it always returns the exact nearest vectors.",
      },
      {
        id: "vdb-ivf", question: "How do an Inverted File index and Product Quantization help with very large collections?",
        points: ["An Inverted File index, IVF, groups the vectors into clusters.", "A search looks only in the closest clusters. A setting called nprobe says how many, and trades speed for accuracy.", "Product Quantization, PQ, compresses each vector into a short code, which saves a lot of memory.", "Compression loses some accuracy, so the best results are often checked again with the full vectors."],
        trap: "Mixing the two up. One searches less, the other stores less.",
      },
      "rag-scale",
    ],
  },
  {
    title: "Pinecone, Weaviate and FAISS",
    notes: `- Pinecone: a fully managed vector database in the cloud. You run no servers. An index is divided into namespaces, and every read and write goes to one namespace, so one namespace per customer is common. It has metadata filters, and one index can combine vector search with keyword search. It can also create the embeddings for you.
- Weaviate: an open-source vector database. Run it yourself, or use Weaviate Cloud. It stores each object with its vector, and vectorizer modules can create the vectors. Hybrid search is built in, and a setting called alpha sets the balance: 0 is only keywords, 1 is only vectors. With multi-tenancy, each customer gets a separate shard. Its default index is Hierarchical Navigable Small World (HNSW).
- FAISS, Facebook AI Similarity Search: an open-source library from Meta, written in C++ with a Python interface. It is not a database. It runs inside your own program, keeps its index mainly in memory, and can use a Graphics Processing Unit (GPU). It knows vectors only by number ids, so you store the text and metadata somewhere else.
- pgvector: an extension that adds vector search to the PostgreSQL database.
- Everyday example: Pinecone is a serviced apartment, Weaviate is a house you can own or rent, and FAISS is a very good engine that you build a car around.`,
    questions: [
      {
        id: "vdb-pinecone", question: "What is Pinecone, and when would you choose it?",
        points: ["It is a fully managed vector database in the cloud, so you do not run any servers.", "An index is divided into namespaces, which keep each customer's data apart and make queries faster.", "It has metadata filters, and hybrid search that combines meaning with keywords.", "Choose it when a small team wants to go live quickly. In return, you pay for a service and your data sits with a provider."],
        trap: "Describing any vector database, with nothing that is specific to Pinecone.",
      },
      {
        id: "vdb-weaviate", question: "What is Weaviate, and what makes it different?",
        points: ["It is an open-source vector database. You can run it yourself, or use Weaviate Cloud.", "It stores each object together with its vector, and vectorizer modules can create the vectors for you.", "Hybrid search is built in. A setting called alpha sets the balance: 0 is only keywords, and 1 is only vectors.", "Multi-tenancy gives each customer a separate shard, so their data stays apart."],
        trap: "Saying that it is only a library, or only a cloud service.",
      },
      {
        id: "vdb-faiss", question: "What is FAISS, and how is it different from a vector database?",
        points: ["FAISS, Facebook AI Similarity Search, is an open-source library from Meta. It is not a database, and it runs inside your own program.", "It offers many index types, from exact search to compressed ones, and can use a Graphics Processing Unit, GPU.", "It knows vectors only by number ids. You keep the text and metadata somewhere else, and you save the index yourself.", "Choose it for research, offline jobs, or a collection that fits in memory on one machine."],
        trap: "Calling it a database, or saying that it stores your documents.",
      },
      {
        id: "vdb-choose", question: "How would you choose between Pinecone, Weaviate and FAISS?",
        points: ["Start from the needs: data size, speed, filters, privacy, budget, and who will run it.", "Pinecone when you want a managed service with little work.", "Weaviate when you want open source, built-in hybrid search, or to host it yourself.", "FAISS when you need a fast library inside one program, and can build the rest.", "Test with your own data. If you already use PostgreSQL, its pgvector extension may be enough."],
        trap: "Naming a favourite before asking about the problem.",
      },
      "rag-permissions",
    ],
  },
  {
    title: "Orchestration frameworks: LangChain and LangGraph",
    notes: `- Orchestration framework: a library that connects the parts of an application built on a model, such as prompts, models, retrieval, tools and memory.
- LangChain: an open-source framework for building applications and agents. It gives one interface to many model providers, and has ready integrations for tools, documents and vector stores.
- Agent: a model that works in a loop. It picks a tool, sees the result, and carries on until the task is done. In LangChain you build one with the function create_agent, from a model, tools, a prompt and middleware.
- Middleware: code that runs around the agent's loop, for example to summarise a long history, hide personal data, or ask a person to approve an action.
- LangGraph: the lower-level library under LangChain's agents. You describe the work as a graph: steps, the links between them, and a shared state. It can save the state, pause for a person, and continue after a failure.
- LangSmith: the product for tracing, testing and monitoring these applications.
- Everyday example: LangChain is a kit with instructions, and LangGraph is the box of parts for when you need your own design.`,
    questions: [
      {
        id: "orc-why", question: "What does an orchestration framework do, and when would you not use one?",
        points: ["It connects the parts of an application: models, prompts, retrieval, tools and memory.", "It has ready connectors, so you can change a model or a database without rewriting everything.", "It also helps with streaming, retries and tracing.", "Skip it when you only need one or two simple model calls, because extra layers make debugging harder."],
        trap: "Saying that every project needs a framework.",
      },
      {
        id: "orc-langchain", question: "What is LangChain, and what are its main parts?",
        points: ["It is an open-source framework for building applications and agents on Large Language Models.", "It gives one interface to many model providers, and has integrations for tools, documents and vector stores.", "An agent is built from a model, tools, a prompt and middleware, with a function called create agent.", "Middleware adds behaviour around the loop, such as summarising the history, hiding personal data, or asking a person to approve."],
        trap: "Describing only old-style chains. LangChain is now built around agents.",
      },
      {
        id: "orc-langgraph", question: "How is LangGraph different from LangChain?",
        points: ["LangGraph is the lower-level library. You describe the work as a graph of steps with a shared state.", "LangChain's agents are built on top of LangGraph.", "It can save its state, so a long job can pause, wait for a person to approve, and continue after a failure.", "Use LangChain to start quickly, and LangGraph when you need exact control over the steps."],
        trap: "Describing them as competitors.",
      },
    ],
  },
  {
    title: "Semantic Kernel, DSPy, and choosing a framework",
    notes: `- Semantic Kernel: an open-source Software Development Kit (SDK) from Microsoft for adding Artificial Intelligence (AI) to applications in C#, Python and Java.
- Kernel: the centre of Semantic Kernel. It holds the services, such as the chat model, and the plugins.
- Plugin: a group of your own functions that the model may ask for. Semantic Kernel runs the function and gives the result back to the model.
- Microsoft Agent Framework: the successor to Semantic Kernel, from the same teams. Version 1.0 came out in 2026.
- DSPy, Declarative Self-improving Python: a framework from Stanford for programming a model instead of writing prompts by hand.
- Signature: in DSPy, the inputs and outputs of a task. Module: how the task is run, such as Predict, Chain of Thought, or Reason and Act (ReAct). Optimizer: improves the prompts automatically, using examples and a metric. Names to know are MIPROv2 and GEPA.
- Metric: a function that scores an output, higher is better.
- Trace: a record of every step of one request, used for debugging.
- Everyday example: writing prompts by hand is like tuning a guitar by ear. DSPy is like using an electronic tuner, and the metric is the right note.`,
    questions: [
      {
        id: "orc-semantic-kernel", question: "What is Semantic Kernel, and what are its main parts?",
        points: ["It is an open-source Software Development Kit, SDK, from Microsoft for adding Artificial Intelligence, AI, to C#, Python and Java applications.", "The kernel is the centre. It holds your services, such as the chat model, and your plugins.", "Plugins are groups of your own functions. The model asks for one, and Semantic Kernel runs it and returns the result.", "Its successor is Microsoft Agent Framework, so a new project should look at that first."],
        trap: "Not knowing that Microsoft Agent Framework has replaced it.",
      },
      {
        id: "orc-dspy", question: "What is DSPy, and how is it different from writing prompts?",
        points: ["DSPy, Declarative Self-improving Python, lets you program a model instead of writing prompts by hand.", "A signature declares the inputs and outputs of a task.", "A module decides how the task is run, such as step-by-step reasoning or using tools, without changing the signature.", "An optimizer uses examples and a metric to improve the prompts automatically."],
        trap: "Calling it a library of ready-made prompts.",
      },
      {
        id: "orc-dspy-optimizer", question: "How does a DSPy optimizer improve a program?",
        points: ["You give it three things: your program, a metric that scores the output, and some training examples.", "It runs the program, sees what scores well, and tries better instructions and examples in the prompts.", "Some optimizers can also fine-tune the weights of the model.", "The result is only as good as the metric, so check it on examples that it has not seen."],
        trap: "Thinking that it always trains the model itself. Most optimizers change the prompts.",
      },
      {
        id: "orc-compare", question: "When would you pick LangChain, Semantic Kernel or DSPy?",
        points: ["LangChain for many ready integrations, and for building an agent quickly.", "Semantic Kernel, or now Microsoft Agent Framework, for teams that work in C# and with Microsoft tools.", "DSPy when you have examples and a metric, and want prompts improved by testing instead of by hand.", "They can be combined. For example, DSPy can tune one step inside a larger application."],
        trap: "Ranking them from best to worst. They solve different problems.",
      },
      {
        id: "orc-debug", question: "How do you debug an application built on a Large Language Model?",
        points: ["Trace every step: the prompt, the passages found, the tool calls, the answer, the tokens and the time.", "Find the first step that went wrong, instead of changing everything.", "Turn each failure into a test case, and run the tests after every change.", "In production, watch the quality, the cost, the speed and what users say."],
        trap: "Changing the prompt again and again without looking at a trace.",
      },
    ],
  },
];
