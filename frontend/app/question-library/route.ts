import { getLibrary } from "@/lib/practice-plan";

export const dynamic = "force-static";

/** The site's own interview questions, for the server that prepares mock interviews. */
export const GET = () => Response.json(getLibrary());
