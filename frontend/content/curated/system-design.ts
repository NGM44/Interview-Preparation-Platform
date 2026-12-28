import type { QuestionList } from "../curated-lists";

export const systemDesign: QuestionList = {
  slug: "system-design",
  name: "System Design 15",
  summary: "Design a support bot, a refund agent, a voice booking line and more, out loud.",
  intro: "Open-ended design questions for AI roles: search over documents, agents that act, and keeping both alive in production.",
  groups: [
    {
      title: "Before you draw",
      questions: [
        {
          id: "sd-approach", level: "Basic", lesson: "agents/workflow-patterns",
          question: "How do you approach an AI system design question?",
          tests: "Whether you bring a method and not a favourite architecture.",
          answer: ["Ask first: who uses it, how often, on what data, how fast, and what a wrong answer costs.", "Say how you will measure success before you draw anything.", "Begin with the simplest version that could work, then name what would force you to add more.", "Finish with failures: what breaks, how you notice, and what the user sees."],
          trap: "Drawing a vector database in the first minute.",
        },
        {
          id: "sd-estimate", level: "Core", lesson: "rag/the-pipeline",
          question: "Estimate what a support assistant costs to run each month.",
          tests: "Whether you can turn vague usage into a number.",
          answer: ["State your guesses aloud, for example 10,000 chats a day with 4 model calls each.", "Count tokens per call: perhaps 3,000 in, for instructions, passages and history, and 300 out.", "Multiply. 40,000 calls a day is 120 million tokens in and 12 million out. Apply each price, then times 30.", "Name what moves the total most. Here it is usually the input, so trim passages and cache the fixed part."],
          trap: "Refusing to guess. They want to see the method, not the exact price.",
        },
      ],
    },
    {
      title: "Answering from documents",
      topic: "rag",
      questions: [
        {
          id: "sd-company-search", level: "Basic", lesson: "rag/the-pipeline",
          question: "Design an assistant that answers staff questions from company documents.",
          tests: "Whether you can lay out a full RAG system and its access rules.",
          answer: ["Ask about sources, formats, languages, who may see what, and how often documents change.", "Indexing: load each source, split by structure, embed, and store access groups with every chunk.", "Querying: rewrite, search by keyword and meaning within the user’s rights, rerank, then answer with links.", "Test on real staff questions, and track “not found” answers to see which documents are missing."],
          trap: "Forgetting permissions until the interviewer asks about salary files.",
        },
        {
          id: "sd-support-bot", level: "Core", lesson: "rag/query-rewriting",
          question: "Design a customer support assistant for an online shop.",
          tests: "Whether you separate knowledge, live data and people.",
          answer: ["Split the work. Policy questions go to document search, and order questions go to a tool that reads the order system.", "Take the customer’s identity from the login, so that they only ever see their own orders.", "Hand over to a person, with the conversation so far, when it is unsure or the customer asks.", "Measure problems solved without a second contact, and not only how many chats avoided a person."],
          trap: "Putting live order data in the vector index. It is soon out of date.",
        },
        {
          id: "sd-invoices", level: "Core", lesson: "agents/workflow-patterns",
          question: "Design a system that reads invoices and fills in a database.",
          tests: "Whether you surround the model with checks.",
          answer: ["Read the page with OCR or a model that accepts images, then extract into a fixed schema.", "Check in code: totals add up, dates are valid, and the supplier exists.", "Send doubtful ones to a person, with the source shown next to each value.", "Measure accuracy for each field on labelled invoices, and turn corrections into new test cases."],
          trap: "Trusting the model’s own confidence score without comparing it with real errors.",
        },
        {
          id: "sd-meetings", level: "Core", lesson: "agents/workflow-patterns",
          question: "Design a tool that summarises two-hour meetings.",
          tests: "Whether you think about long input, and about proof.",
          answer: ["Transcribe first, with speakers and times. Mistakes there reach everything after it.", "If the transcript fits the context, use one call. If not, summarise the parts and then combine them.", "Ask for a fixed shape: decisions, actions with owners and open questions, each with a time to check.", "Evaluate on meetings that people remember. Was a decision missed, or anything invented?"],
          trap: "Judging it by how well the summary reads. Smooth text can still leave out the one decision that mattered.",
        },
      ],
    },
    {
      title: "Agents that act",
      topic: "agents",
      questions: [
        {
          id: "sd-refund-agent", level: "Core", lesson: "agents/guardrails",
          question: "Design an agent that can issue refunds.",
          tests: "Whether money is protected by code and not by a prompt.",
          answer: ["The model proposes and code decides. The refund tool checks identity, eligibility and limits.", "Small refunds go through. Large or unusual ones wait for a person.", "Give every refund a unique key, so that a retry cannot pay twice.", "Log who asked, what the agent saw and what it did, and keep a switch that turns it off."],
          trap: "Writing the refund limit only in the prompt.",
        },
        {
          id: "sd-data-questions", level: "Core", lesson: "agents/tool-design",
          question: "Design a tool that lets managers ask a database questions in plain English.",
          tests: "Whether you plan for a query that runs but is wrong.",
          answer: ["Give the model the relevant tables, what the columns mean and a few example queries, not the entire schema.", "Use a read-only account limited to the user’s own rows, with a time limit and a row limit.", "Return errors to the model so that it can correct the query, for a few attempts.", "Show how terms such as “active customer” were understood, and test against questions with known answers."],
          trap: "Checking only that the query runs. It can run and still answer a different question.",
        },
        {
          id: "sd-coding-agent", level: "Advanced", lesson: "agents/planning",
          question: "Design an agent that fixes bugs in a code repository.",
          tests: "Whether you give it real feedback and a safe place to work.",
          answer: ["A few clear tools: search the code, read, edit, and run the tests.", "A sandbox with a copy of the code, no production secrets and limited network access.", "Tests are its feedback. It reproduces the bug first, then works until they pass or it reaches a limit.", "It opens a pull request for a person to review. Measure how many are merged without large changes."],
          trap: "Letting it edit the tests until they pass.",
        },
        {
          id: "sd-research-agent", level: "Advanced", lesson: "agents/multi-agent",
          question: "Design an agent that researches a company and writes a report.",
          tests: "Whether you can split the work and still trust the result.",
          answer: ["Start with one agent and a search tool. Split only if the questions are independent.", "If you split, a lead plans the questions, and workers return short notes with sources.", "Treat web pages as untrusted. Workers can read, but cannot act or send data out.", "Write only from the notes, check that each source supports its claim, and cap searches, time and spending."],
          trap: "Adding agents to look advanced, when one agent with search would do.",
        },
        {
          id: "sd-voice-agent", level: "Advanced",
          question: "Design a voice agent that books appointments by phone.",
          tests: "Whether you design for the ear and for the clock.",
          answer: ["Choose between a chain (speech to text, model, text to speech) and one speech model. The chain is easier to inspect, and the single model can respond faster.", "Set a time budget for each reply and stream every step, because callers notice even short silences.", "Let callers interrupt, and repeat names, dates and times back before booking.", "Say that it is automated, and offer a person when it fails to understand twice."],
          trap: "Designing it like a chat. Long answers and lists do not work by ear.",
        },
      ],
    },
    {
      title: "Keeping it running",
      questions: [
        {
          id: "sd-traffic", level: "Advanced",
          question: "Traffic grows ten times overnight. What breaks first?",
          tests: "Whether you know where the limits of an AI product are.",
          answer: ["Often the provider’s rate limits, before your own servers. Know your requests and tokens per minute.", "Put work that can wait in a queue, and retry with growing, slightly random delays.", "Fall back in order: a cached answer, a smaller model, a second provider, then an honest message.", "Set limits per user, and alert on spending as well as on errors."],
          trap: "Answering only “add more servers”. Most of the waiting is for the model.",
        },
        {
          id: "sd-answer-cache", level: "Core", lesson: "rag/the-pipeline",
          question: "Would you cache answers in an AI product?",
          tests: "Whether you see both the saving and the leak.",
          answer: ["Yes, for public questions that repeat. Matching the exact text is cheap and predictable.", "Matching by meaning catches more, but a near match can return the wrong answer, so keep it strict.", "Make access rights, language and document version part of the key.", "Expire entries when the source changes, and leave out personal or live data."],
          trap: "Sharing one cached answer between users who may see different documents.",
        },
        {
          id: "sd-model-change", level: "Core", lesson: "agents/evaluation",
          question: "Your provider retires the model you use. How do you move to a new one?",
          tests: "Whether a model change is routine for you or a gamble.",
          answer: ["Run your test set on both models, and compare case by case, not only the average.", "Adjust the prompts. Wording tuned for one model may not suit another.", "Send a small share of traffic first, watch quality, cost and time, and keep a way back while the old model is still there.", "Keep model names in settings, and fix the exact version where the provider allows it."],
          trap: "Changing the name and checking three examples by hand.",
        },
        {
          id: "sd-improve", level: "Basic", lesson: "rag/evaluation",
          question: "How do you keep improving an AI feature after launch?",
          tests: "Whether you have a loop and not only a launch.",
          answer: ["Log each request step by step: input, passages, tool calls, output, cost and time, with personal data removed.", "Collect signals: ratings, edits, repeated questions and handovers to a person.", "Read a sample every week, group the failures, and fix the largest group first.", "Add every fixed failure to the test set, and run it before each release."],
          trap: "Watching only the thumbs up and down. Few people press them, so they show a small part of the picture.",
        },
      ],
    },
  ],
};
