import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CuratedPage } from "@/components/curated-page";
import { curated30, curatedLists } from "@/content/curated-lists";

// Curated 30 has its own page at /curated-30.
const lists = curatedLists.filter((l) => l !== curated30);

export const dynamicParams = false;
export const generateStaticParams = () => lists.map((l) => ({ list: l.slug }));

const find = async (params: PageProps<"/curated/[list]">["params"]) => {
  const { list: slug } = await params;
  return lists.find((l) => l.slug === slug);
};

export async function generateMetadata({ params }: PageProps<"/curated/[list]">): Promise<Metadata> {
  const list = await find(params);
  return { title: list?.name, description: list?.summary };
}

export default async function ListPage({ params }: PageProps<"/curated/[list]">) {
  const list = await find(params);
  if (!list) notFound();
  return <CuratedPage list={list} />;
}
