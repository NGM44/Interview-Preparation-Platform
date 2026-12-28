/**
 * The real Google accounts behind the made-up people on /live, from NEXT_PUBLIC_INTERVIEWERS in .env.local: one or two
 * emails with a comma between them. They are not kept in the code, because the code is public. Without them, the learner
 * picks one of the interviewers in the form.
 */
const emails = (process.env.NEXT_PUBLIC_INTERVIEWERS ?? "").split(",").map((email) => email.trim()).filter(Boolean);

export const [firstInterviewer, secondInterviewer = firstInterviewer]: (string | undefined)[] = emails;
