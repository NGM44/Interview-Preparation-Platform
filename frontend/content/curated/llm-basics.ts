import type { ListQuestion, QuestionList } from "../curated-lists";
import type { Level } from "../curriculum";
import { genai } from "../practice";

const practised = new Map(genai.flatMap((part) => part.questions).flatMap((q) => (typeof q === "string" ? [] : [[q.id, q] as const])));

/** A question that Mate also asks in the GenAI practice set, so its text stays in content/practice.ts. */
function shared(id: string, level: Level, tests: string, lesson?: string): ListQuestion {
  const { question, points, trap = "" } = practised.get(id)!;
  return { id, level, lesson, question, tests, answer: points, trap };
}

export const llmBasics: QuestionList = {
  slug: "llm-basics",
  name: "LLM Basics 15",
  summary: "How language models work, how to control them, and what it takes to run one.",
  intro: "The questions that open most GenAI interviews: how a model works, how to control it, and what it takes to run one.",
  groups: [
    {
      title: "How models work",
      questions: [
        shared("llm-how", "Basic", "Whether you can explain the core idea in plain words."),
        {
          id: "llm-tokens", level: "Basic",
          question: "What is a token, and why does it matter?",
          tests: "Whether you know what you are paying for.",
          answer: ["A small piece of text, often part of a word. A tokenizer splits the text before the model sees it.", "Price, speed and the context limit are all counted in tokens, not in words.", "Code, numbers and many languages need more tokens than plain English for the same content.", "It explains some odd mistakes, such as miscounting letters: the model sees pieces, not single letters."],
          trap: "Treating tokens and words as the same thing when you estimate cost.",
        },
        shared("llm-attention", "Core", "Whether you know the idea behind the transformer, and not only its name."),
        shared("llm-context", "Basic", "Whether you treat the window as a budget.", "agents/memory"),
        {
          id: "llm-training-stages", level: "Core",
          question: "How does a raw base model become a helpful assistant?",
          tests: "Whether you can separate the stages of training.",
          answer: ["Pretraining: it learns to predict the next token over a huge amount of text. This gives it language and general knowledge.", "Supervised fine-tuning: it learns from example conversations, so that it follows instructions.", "Preference training: answers are compared, and the model learns to give the preferred kind. RLHF and DPO are two ways to do it.", "Many newer models add reinforcement learning on tasks with checkable answers, such as maths and code."],
          trap: "Saying that it learns from your chat as you talk. Its weights do not change while you use it.",
        },
      ],
    },
    {
      title: "Controlling the output",
      questions: [
        shared("llm-temperature", "Basic", "Whether you know what the settings do, and what they cannot do."),
        shared("llm-hallucination", "Core", "Whether you design around the problem instead of hoping it goes away.", "rag/grounded-answers"),
        shared("llm-prompting", "Core", "Whether you treat a prompt as something to test."),
        {
          id: "llm-structured-output", level: "Core", lesson: "agents/tool-design",
          question: "You need valid JSON from a model every time. How do you get it?",
          tests: "Whether you rely on checks and not on polite requests.",
          answer: ["Use the provider’s structured output or tool calling with a schema, which limits what the model can write.", "Validate the result in code anyway. The right shape can still hold wrong values.", "If it fails, send the error back and try again, with a limit on retries.", "Keep the schema small, name the fields clearly, and allow an empty value so that the model does not have to invent one."],
          trap: "Writing “return only JSON” in the prompt and hoping that it parses.",
        },
        {
          id: "llm-reasoning", level: "Core", lesson: "agents/planning",
          question: "When would you use a reasoning model, and when not?",
          tests: "Whether you match the model to the task.",
          answer: ["It spends extra tokens working through the problem before it answers.", "Worth it for maths, code, planning and questions with several steps.", "Often wasted on lookups, simple classification and short rewrites, where a fast model does as well.", "You pay for the thinking in time and tokens, so compare both on your own test set."],
          trap: "Using one for everything because its benchmark scores are higher.",
        },
      ],
    },
    {
      title: "Adapting and running a model",
      questions: [
        {
          id: "llm-open-or-hosted", level: "Core",
          question: "Would you use a hosted model or run an open one yourself?",
          tests: "Whether you can weigh cost, control and effort.",
          answer: ["Hosted: strong models, no servers to run, and you pay per token.", "Your own: data stays with you, you control the version, and you can fine-tune freely. You also own the GPUs and the uptime.", "Volume decides the cost. Your own GPU pays off only when it is busy for much of the day.", "Keep the model behind a thin layer of your own code, so that you can switch later."],
          trap: "Saying that open models are free. The hardware and the people who run it are not.",
        },
        {
          id: "llm-lora", level: "Advanced", lesson: "rag/what-is-rag",
          question: "What is LoRA, and why is it popular for fine-tuning?",
          tests: "Whether you know how fine-tuning is made affordable.",
          answer: ["It freezes the original weights and trains small added matrices beside them.", "Far fewer numbers are trained, so it needs much less memory than full fine-tuning.", "The result is a small adapter file, and one base model can serve several adapters.", "QLoRA also loads the base model in 4-bit form, so that a larger model fits on one GPU."],
          trap: "Explaining the method without saying why prompting or retrieval was not enough.",
        },
        {
          id: "llm-quantization", level: "Advanced",
          question: "What does quantization do to a model, and what can go wrong?",
          tests: "Whether you can do the memory arithmetic, and know the price.",
          answer: ["It stores the weights with fewer bits, for example 8 or 4 instead of 16.", "The model needs less memory. Seven billion weights take about 14 GB at 16 bits, and about 3.5 GB at 4 bits.", "It often runs faster too, because moving weights out of memory is usually the slow part.", "Quality drops a little, and more at very low bit counts. Test it on your own task."],
          trap: "Confusing it with distillation, which trains a smaller model to copy a larger one.",
        },
        {
          id: "llm-kv-cache", level: "Advanced",
          question: "Why does a long prompt delay the first word, and how does caching help?",
          tests: "Whether you know what happens while the model writes.",
          answer: ["The model processes the whole prompt first, and only then writes one token at a time.", "It keeps the keys and values of earlier tokens, called the KV cache, so that each new token does not repeat that work.", "The cache grows with the length of the text and the number of users, and takes up GPU memory.", "Prompt caching reuses it between requests that start the same way. Put fixed instructions first and the user’s message last."],
          trap: "Mixing this up with saving finished answers, which is a separate cache in your own code.",
        },
        shared("llm-cost", "Advanced", "Whether you measure before you change things.", "rag/the-pipeline"),
      ],
    },
  ],
};
