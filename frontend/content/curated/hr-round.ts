import type { QuestionList } from "../curated-lists";

export const hrRound: QuestionList = {
  slug: "hr-round",
  name: "HR Round 15",
  summary: "Strengths, salary, notice period and the other questions HR asks almost everyone.",
  intro: "The short questions that HR asks almost everyone, from strengths and weaknesses to salary and notice period.",
  groups: [
    {
      title: "About you",
      questions: [
        {
          id: "hr-strengths", level: "Basic", lesson: "behaviour/what-is-scored",
          question: "What are your strengths?",
          tests: "Whether you know what you are good at, and can prove it.",
          answer: ["Pick two that this job needs. Read the job description first.", "Prove each one with a short, real example.", "Say how it would help this team."],
          trap: "A list of words such as “hard-working” and “team player” with nothing behind them.",
        },
        {
          id: "hr-weakness", level: "Basic", lesson: "behaviour/failure",
          question: "What is your greatest weakness?",
          tests: "Self-knowledge, and whether you act on it.",
          answer: ["A real weakness that will not sink you in this role.", "One moment when it showed up in your work.", "The system you use to manage it: a habit you have now, not a plan.", "A sign that it is getting better."],
          trap: "“I am a perfectionist.” They have heard it many times.",
        },
        {
          id: "hr-described", level: "Basic", lesson: "behaviour/story-bank",
          question: "How would your last team describe you?",
          tests: "Whether your view of yourself matches what others say.",
          answer: ["Use words that someone really said, in a review or a message.", "Add the situation that made them say it.", "Include one honest rough edge.", "No job yet? Use a project group, a lecturer or an internship."],
          trap: "Praise that your references would not repeat.",
        },
        {
          id: "hr-enjoy", level: "Core",
          question: "What kind of work do you enjoy most, and least?",
          tests: "Whether you would be happy doing this job.",
          answer: ["Describe a real task that made the time pass quickly, and why.", "Name something you like less, and show that you still do it well.", "Link the part you enjoy to this role."],
          trap: "Saying that you enjoy everything, or disliking the main part of the job.",
        },
        {
          id: "hr-keep-up", level: "Core",
          question: "How do you keep up with changes in AI?",
          tests: "Whether you are curious enough to try things.",
          answer: ["Name the two or three sources that you really read.", "Describe something you tried recently, and what you learned from it.", "Say how you decide what to ignore."],
          trap: "Listing newsletters and tools without one thing that you built or tested.",
        },
        {
          id: "hr-pressure", level: "Core", lesson: "behaviour/star-method",
          question: "How do you handle pressure?",
          tests: "Whether you choose what matters, and speak up in time.",
          answer: ["One real busy period, with what was at stake in a sentence.", "How you chose what to do first, and what you dropped or moved.", "Who you told, and when.", "How it ended, and what you do earlier now."],
          trap: "“I work well under pressure”, with no example.",
        },
      ],
    },
    {
      title: "Why this job",
      questions: [
        {
          id: "hr-five-years", level: "Basic",
          question: "Where do you see yourself in five years?",
          tests: "Whether this job fits the direction you are going in.",
          answer: ["Talk about skills and responsibility, not about a title.", "Show that this role is a sensible step on the way.", "Admit that the details can change, above all in this field."],
          trap: "A plan in which this job is only a short stop.",
        },
        {
          id: "hr-leaving", level: "Core", lesson: "behaviour/tell-me-about-yourself",
          question: "Why are you leaving your current job?",
          tests: "Whether you are moving towards something, and speak fairly of others.",
          answer: ["Keep it to two or three sentences.", "Say what you are moving towards: more scope, a subject, a kind of product.", "Be truthful about a layoff or a contract that ended. Both are common.", "Be fair to the people you are leaving."],
          trap: "Complaining about your manager. They will imagine you saying it about them.",
        },
        {
          id: "hr-why-you", level: "Core", lesson: "behaviour/tell-me-about-yourself",
          question: "Why should we hire you?",
          tests: "Whether you understood what they need.",
          answer: ["Name the two or three things that this job needs most.", "Match each one with proof from your work.", "Add one thing about you that is less common.", "Finish in about a minute."],
          trap: "Saying how much you need the job, or comparing yourself with people you have not met.",
        },
        {
          id: "hr-career-change", level: "Core", lesson: "behaviour/tell-me-about-yourself",
          question: "You are new to AI. Why should we believe in the switch?",
          tests: "Whether the move is serious and already under way.",
          answer: ["Why you moved, in one sentence, with a real moment behind it.", "Proof: something you built, what was hard, and how you tested it.", "What you bring from before, such as testing, data or knowing the customers.", "One honest gap, and what you are doing about it."],
          trap: "Listing certificates in place of something you built.",
        },
      ],
    },
    {
      title: "Practical questions",
      questions: [
        {
          id: "hr-notice", level: "Basic",
          question: "When can you start?",
          tests: "Whether they can plan around you.",
          answer: ["Give your real notice period and the earliest date.", "Say whether it can be shortened, and who decides that.", "Mention booked leave or exams now, not after the offer."],
          trap: "Promising a date that your current contract does not allow.",
        },
        {
          id: "hr-gap", level: "Core", lesson: "behaviour/tell-me-about-yourself",
          question: "There is a gap on your CV. What happened?",
          tests: "Whether you are calm and honest about it.",
          answer: ["Give the reason in one calm sentence. You do not owe private details.", "Mention what you did to stay ready, if you did something.", "Say that you are ready now, then return to the job."],
          trap: "Hiding it by changing dates. A background check can compare them.",
        },
        {
          id: "hr-salary", level: "Advanced",
          question: "What salary do you expect?",
          tests: "Whether you know your value, and can talk about money calmly.",
          answer: ["Find out the usual range for the role, city and level before the call.", "Early on, ask politely what range they have in mind.", "If they want a number, give a range whose lowest figure you would accept.", "Discuss the whole offer: fixed pay, bonus, shares, benefits and room to grow."],
          trap: "Inventing a current salary. An employer may ask for proof.",
        },
        {
          id: "hr-other-offers", level: "Advanced",
          question: "Are you interviewing with other companies?",
          tests: "How quickly they must move, and how much you want this job.",
          answer: ["Be short and truthful: yes, with a few others, and at which stage.", "You do not have to name them.", "Share any real deadline early, so that they can plan.", "Say what attracts you to this job in particular."],
          trap: "Inventing an offer to create pressure. They may tell you to take it.",
        },
        {
          id: "hr-your-questions", level: "Basic",
          question: "Do you have any questions for us?",
          tests: "Whether you have thought about doing the job.",
          answer: ["Prepare at least three, since some will be answered along the way.", "Ask about the work: what should this person have done in six months?", "Ask about the team: how are decisions made, and what is hard right now?", "Ask what happens next, and by when."],
          trap: "“No, you covered everything”, or asking what their website already says.",
        },
      ],
    },
  ],
};
